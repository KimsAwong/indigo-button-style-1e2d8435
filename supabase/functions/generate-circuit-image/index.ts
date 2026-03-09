import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function buildDetailedPrompt(payload: any): string {
  const {
    components = [],
    connections = [],
    topology = "",
    projectName = "Circuit",
    voltageEstimate = "",
    powerEstimate = "",
    keyComponents = [],
    topologySuggestions = [],
    functionalBlocks = [],
    designNotes = [],
    safetyWarnings = [],
    operatingConditions = {},
    pinouts = [],
    netlist = [],
    correctionInstructions = [],
    previousImageUrl = "",
  } = payload;

  // Build rich component descriptions with values, packages, and pins
  const componentDescriptions = components.length > 0
    ? components.map((c: any) => {
        let desc = c.name || c.type || "Unknown";
        if (c.reference) desc = `${c.reference}: ${desc}`;
        if (c.value) desc += ` (${c.value})`;
        if (c.package) desc += ` [${c.package}]`;
        if (c.pins && Array.isArray(c.pins)) desc += ` pins: ${c.pins.join(", ")}`;
        return desc;
      }).join("\n  - ")
    : keyComponents.map((k: any) => typeof k === "string" ? k : k.name || JSON.stringify(k)).join("\n  - ");

  // Build connection/net descriptions
  const connectionDescriptions = connections.length > 0
    ? connections.slice(0, 30).map((c: any) => {
        let desc = `${c.from} → ${c.to}`;
        if (c.net_name) desc += ` [net: ${c.net_name}]`;
        if (c.type) desc += ` (${c.type})`;
        return desc;
      }).join("\n  - ")
    : "";

  // Build netlist if available (more precise than connections)
  const netlistDescription = netlist.length > 0
    ? netlist.slice(0, 20).map((n: any) => {
        if (typeof n === "string") return n;
        return `${n.net || n.name}: ${(n.pins || n.nodes || []).join(", ")}`;
      }).join("\n  - ")
    : "";

  // Build functional block descriptions
  const blockDescriptions = functionalBlocks.length > 0
    ? functionalBlocks.map((b: any) => {
        if (typeof b === "string") return b;
        return `${b.name || b.block}: ${b.description || b.components?.join(", ") || ""}`;
      }).join("\n  - ")
    : "";

  // Topology details
  const topologyDetail = topology
    || (topologySuggestions.length > 0
        ? (typeof topologySuggestions[0] === "string"
            ? topologySuggestions[0]
            : topologySuggestions[0]?.name + (topologySuggestions[0]?.description ? ` — ${topologySuggestions[0].description}` : ""))
        : "");

  // Operating conditions
  const opConditions = Object.entries(operatingConditions)
    .filter(([_, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");

  return `You are an expert electronics engineer and technical illustrator. Generate a PRECISE, ACCURATE electronic circuit schematic diagram.

CIRCUIT: "${projectName}"
${topologyDetail ? `TOPOLOGY: ${topologyDetail}` : ""}
${voltageEstimate ? `OPERATING VOLTAGE: ${voltageEstimate}` : ""}
${powerEstimate ? `POWER RATING: ${powerEstimate}` : ""}
${opConditions ? `CONDITIONS: ${opConditions}` : ""}

COMPONENTS (draw each one with correct symbol and label):
  - ${componentDescriptions || "Derive appropriate components from the topology"}

${connectionDescriptions ? `CONNECTIONS (wire these exactly as specified):
  - ${connectionDescriptions}` : ""}

${netlistDescription ? `NETLIST (use these net names on the schematic):
  - ${netlistDescription}` : ""}

${blockDescriptions ? `FUNCTIONAL BLOCKS (group components accordingly):
  - ${blockDescriptions}` : ""}

${designNotes.length > 0 ? `DESIGN NOTES:\n  - ${designNotes.join("\n  - ")}` : ""}

${correctionInstructions.length > 0 ? `
!!! CRITICAL CORRECTIONS FROM PREVIOUS VERIFICATION !!!
The previous rendering was verified and found to have these specific errors that MUST be fixed:
${correctionInstructions.map((c: string, i: number) => `  ${i + 1}. ${c}`).join("\n")}

You MUST address ALL of the above corrections. These are mandatory fixes from an engineering audit.
` : ""}

CRITICAL ACCURACY REQUIREMENTS:
1. Every listed component MUST appear in the schematic with its correct IEEE/IEC symbol:
   - Resistors: zigzag (US) or rectangle (EU)
   - Capacitors: two parallel plates (polarized with + mark if electrolytic)
   - Inductors: coiled loops
   - Diodes: triangle with bar (anode→cathode direction matters)
   - MOSFETs: correct N-ch/P-ch symbol with gate, drain, source labeled
   - Op-amps: triangle with +/- inputs
   - Transformers: two coupled inductors with dot convention
   - ICs: rectangle with labeled pin numbers and names
2. Every listed connection MUST be drawn as a wire between the specified nodes
3. Wire junctions (T-connections) MUST have a filled dot; crossovers without connection must NOT have a dot
4. Power rails: VCC/VDD at TOP, GND at BOTTOM with standard ground symbol
5. Signal flow: INPUT on LEFT, OUTPUT on RIGHT
6. Use Manhattan routing (horizontal and vertical wires only, right-angle bends)
7. Label every component with its reference designator (R1, C1, U1, etc.) AND its value
8. Label important nets (VCC, GND, VOUT, etc.)
9. Add a title block in the bottom-right: "${projectName}"
10. NO artistic embellishments — this must look like a real EDA tool output (KiCad/Altium style)

STYLE: Black lines on white background. Clean, high contrast. 2D flat schematic. Professional engineering quality. Consistent line weights. Text must be readable.`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const payload = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = buildDetailedPrompt(payload);
    const hasPreviousImage = !!payload.previousImageUrl;
    console.log("Generating circuit image with prompt length:", prompt.length, "correction mode:", hasPreviousImage);

    // Build messages - include previous image for correction mode
    const userContent: any[] = [{ type: "text", text: prompt }];
    if (hasPreviousImage) {
      userContent.push({
        type: "image_url",
        image_url: { url: payload.previousImageUrl },
      });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-pro-image-preview",
        messages: [
          { role: "user", content: userContent },
        ],
        modalities: ["image", "text"],
      }),
    });

    const responseText = await response.text();
    console.log("AI gateway response status:", response.status);
    console.log("AI gateway response length:", responseText.length);

    if (!response.ok) {
      console.error("AI gateway error response:", responseText.substring(0, 500));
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
      throw new Error(`AI gateway error: ${response.status}`);
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error("Failed to parse AI response:", responseText.substring(0, 500));
      throw new Error("Invalid JSON response from AI gateway");
    }

    const message = data.choices?.[0]?.message;
    const imageUrl = message?.images?.[0]?.image_url?.url;
    const textContent = message?.content || "";

    console.log("Parsed response - has image:", !!imageUrl, "text length:", textContent.length);

    if (!imageUrl) {
      console.error("No image in response. Full structure:", JSON.stringify(data).substring(0, 1000));
      throw new Error("AI did not generate an image");
    }

    return new Response(JSON.stringify({ image_url: imageUrl, description: textContent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-circuit-image error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
