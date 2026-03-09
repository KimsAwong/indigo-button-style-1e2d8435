import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { image_url, expected_components, expected_connections, topology, projectName } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    if (!image_url) throw new Error("No image URL provided for verification");

    // Build expected components list for verification
    const componentList = (expected_components || []).map((c: any) => {
      let desc = c.reference || c.name || c.type || "Unknown";
      if (c.value) desc += ` (${c.value})`;
      if (c.package) desc += ` [${c.package}]`;
      return desc;
    });

    // Build expected connections list
    const connectionList = (expected_connections || []).map((c: any) => {
      let desc = `${c.from} → ${c.to}`;
      if (c.net_name) desc += ` [net: ${c.net_name}]`;
      if (c.type) desc += ` (${c.type})`;
      return desc;
    });

    const verificationPrompt = `You are an expert electronics engineer performing a RIGOROUS QUALITY AUDIT of a circuit schematic image.

TASK: Analyze the provided circuit schematic image and verify it against the expected design specification below. Check EVERY component and EVERY connection.

PROJECT: "${projectName || "Circuit"}"
${topology ? `EXPECTED TOPOLOGY: ${topology}` : ""}

EXPECTED COMPONENTS (${componentList.length} total):
${componentList.map((c: string, i: number) => `  ${i + 1}. ${c}`).join("\n")}

EXPECTED CONNECTIONS (${connectionList.length} total):
${connectionList.map((c: string, i: number) => `  ${i + 1}. ${c}`).join("\n")}

VERIFICATION INSTRUCTIONS:
For each expected component, check:
1. Is it present in the schematic image?
2. Is the correct IEEE/IEC symbol used? (resistor=zigzag, capacitor=parallel plates, etc.)
3. Is it labeled correctly with reference designator AND value?
4. Is it positioned logically (inputs left, outputs right, power top, ground bottom)?

For each expected connection, check:
1. Is there a visible wire between the two nodes?
2. Are junction dots present at T-connections?
3. Are crossovers without connection drawn correctly (no dot)?
4. Is the signal flow direction correct?

Also verify:
- Manhattan routing (right-angle wires only, no diagonal)
- Power rails labeled (VCC/VDD top, GND bottom)
- Title block present
- Overall professional quality and readability
- No floating/unconnected pins
- No missing ground connections

You MUST respond using the verify_circuit tool with your complete findings.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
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
