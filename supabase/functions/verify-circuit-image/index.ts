import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const MAX_COMPONENTS = 16;
const MAX_CONNECTIONS = 20;
const MAX_IMAGE_URL_LENGTH = 2_500_000;

function summarizeComponent(component: any): string {
  if (typeof component === "string") return component;

  let description = component?.reference || component?.name || component?.type || "Unknown";
  if (component?.value) description += ` (${component.value})`;
  if (component?.package) description += ` [${component.package}]`;
  return description;
}

function summarizeConnection(connection: any): string {
  if (!connection) return "";

  const from = connection.from || connection.source || connection.name || "Unknown";
  const to = connection.to || connection.target || "Unknown";
  let description = `${from} → ${to}`;
  if (connection.net_name || connection.net) description += ` [net: ${connection.net_name || connection.net}]`;
  if (connection.type) description += ` (${connection.type})`;
  return description;
}

function buildVerificationPrompt({
  projectName,
  topology,
  componentList,
  connectionList,
}: {
  projectName: string;
  topology: string;
  componentList: string[];
  connectionList: string[];
}) {
  const hasStructure = componentList.length > 0 || connectionList.length > 0;

  return `You are an expert electronics engineer verifying a circuit schematic image.

PROJECT: "${projectName || "Circuit"}"
${topology ? `EXPECTED TOPOLOGY: ${topology}` : ""}

${hasStructure ? `EXPECTED COMPONENTS (${componentList.length} total):
${componentList.map((component, index) => `  ${index + 1}. ${component}`).join("\n")}

EXPECTED CONNECTIONS (${connectionList.length} total):
${connectionList.map((connection, index) => `  ${index + 1}. ${connection}`).join("\n")}` : `No structured BOM or netlist was provided. Focus on the visible circuit quality, symbol usage, labeling, routing, power rails, title block, and floating pins.`}

CHECKS:
- Confirm each listed component is present when component expectations are provided
- Confirm listed connections only when connection expectations are provided
- Verify correct symbol usage, readable labels, and sensible placement
- Verify Manhattan routing, labeled power rails, title block, signal flow, and no obvious floating pins
- Keep notes concise and engineering-focused

You MUST respond using the verify_circuit tool.`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const rawBody = await req.text();
    if (!rawBody) throw new Error("Empty request body");

    if (rawBody.length > MAX_IMAGE_URL_LENGTH + 150000) {
      return new Response(JSON.stringify({ error: "Verification image is too large. Please regenerate and try again." }), {
        status: 413,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsedBody = JSON.parse(rawBody);
    const image_url = typeof parsedBody.image_url === "string" ? parsedBody.image_url : "";
    const expected_components = Array.isArray(parsedBody.expected_components) ? parsedBody.expected_components : [];
    const expected_connections = Array.isArray(parsedBody.expected_connections) ? parsedBody.expected_connections : [];
    const topology = typeof parsedBody.topology === "string" ? parsedBody.topology : "";
    const projectName = typeof parsedBody.projectName === "string" ? parsedBody.projectName : "Circuit";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    if (!image_url) throw new Error("No image URL provided for verification");
    if (image_url.length > MAX_IMAGE_URL_LENGTH) {
      return new Response(JSON.stringify({ error: "Verification image is too large. Please regenerate and try again." }), {
        status: 413,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build expected components list for verification
    const componentList = expected_components.slice(0, MAX_COMPONENTS).map(summarizeComponent).filter(Boolean);

    // Build expected connections list
    const connectionList = expected_connections.slice(0, MAX_CONNECTIONS).map(summarizeConnection).filter(Boolean);

    const verificationPrompt = buildVerificationPrompt({
      projectName,
      topology,
      componentList,
      connectionList,
    });

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        temperature: 0.1,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: verificationPrompt },
              { type: "image_url", image_url: { url: image_url } },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "verify_circuit",
              description: "Return the complete verification results for a circuit schematic image.",
              parameters: {
                type: "object",
                properties: {
                  overall_score: {
                    type: "number",
                    description: "Overall accuracy score from 0 to 100",
                  },
                  overall_verdict: {
                    type: "string",
                    enum: ["PASS", "FAIL", "PARTIAL"],
                    description: "Overall verdict: PASS (>90%), PARTIAL (50-90%), FAIL (<50%)",
                  },
                  summary: {
                    type: "string",
                    description: "Brief overall assessment of the schematic quality",
                  },
                  component_checks: {
                    type: "array",
                    description: "Verification result for each expected component",
                    items: {
                      type: "object",
                      properties: {
                        component: { type: "string", description: "Component reference/name" },
                        present: { type: "boolean", description: "Whether the component is found in the image" },
                        correct_symbol: { type: "boolean", description: "Whether the correct IEEE/IEC symbol is used" },
                        correct_label: { type: "boolean", description: "Whether reference designator and value are labeled" },
                        correct_position: { type: "boolean", description: "Whether positioned logically" },
                        notes: { type: "string", description: "Any issues or observations" },
                      },
                      required: ["component", "present", "correct_symbol", "correct_label", "correct_position", "notes"],
                      additionalProperties: false,
                    },
                  },
                  connection_checks: {
                    type: "array",
                    description: "Verification result for each expected connection",
                    items: {
                      type: "object",
                      properties: {
                        connection: { type: "string", description: "Connection description (from → to)" },
                        present: { type: "boolean", description: "Whether the wire/connection is visible" },
                        correct_routing: { type: "boolean", description: "Whether Manhattan routing is used" },
                        correct_junctions: { type: "boolean", description: "Whether junction dots are correct" },
                        notes: { type: "string", description: "Any issues or observations" },
                      },
                      required: ["connection", "present", "correct_routing", "correct_junctions", "notes"],
                      additionalProperties: false,
                    },
                  },
                  style_checks: {
                    type: "object",
                    description: "Style and formatting verification",
                    properties: {
                      manhattan_routing: { type: "boolean", description: "All wires use right-angle routing" },
                      power_rails_labeled: { type: "boolean", description: "VCC/GND labeled correctly" },
                      title_block: { type: "boolean", description: "Title block present" },
                      signal_flow: { type: "boolean", description: "Input left, output right" },
                      no_floating_pins: { type: "boolean", description: "No unconnected pins detected" },
                      professional_quality: { type: "boolean", description: "Overall professional appearance" },
                    },
                    required: ["manhattan_routing", "power_rails_labeled", "title_block", "signal_flow", "no_floating_pins", "professional_quality"],
                    additionalProperties: false,
                  },
                  issues: {
                    type: "array",
                    description: "List of critical issues found",
                    items: {
                      type: "object",
                      properties: {
                        severity: { type: "string", enum: ["critical", "warning", "info"] },
                        description: { type: "string" },
                      },
                      required: ["severity", "description"],
                      additionalProperties: false,
                    },
                  },
                  recommendations: {
                    type: "array",
                    description: "Recommendations for improving the schematic",
                    items: { type: "string" },
                  },
                },
                required: ["overall_score", "overall_verdict", "summary", "component_checks", "connection_checks", "style_checks", "issues", "recommendations"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "verify_circuit" } },
      }),
    });

    const responseText = await response.text();
    console.log("Verify response status:", response.status, "length:", responseText.length);

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.error("AI gateway error:", responseText.substring(0, 500));
      throw new Error(`AI gateway error: ${response.status}`);
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error("Failed to parse response:", responseText.substring(0, 500));
      throw new Error("Invalid JSON response from AI gateway");
    }

    // Extract tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      console.error("No tool call in response:", JSON.stringify(data).substring(0, 1000));
      throw new Error("AI did not return structured verification results");
    }

    let verification;
    try {
      verification = JSON.parse(toolCall.function.arguments);
    } catch {
      console.error("Failed to parse tool arguments:", toolCall.function.arguments.substring(0, 500));
      throw new Error("Invalid verification result format");
    }

    return new Response(JSON.stringify(verification), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("verify-circuit-image error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
