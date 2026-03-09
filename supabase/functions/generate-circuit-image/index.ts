import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { components, connections, topology, projectName, voltageEstimate, powerEstimate, keyComponents } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Build a detailed prompt for the image generation model
    // Use keyComponents if components array is empty
    const componentList = (components && components.length > 0)
      ? components.map((c: any) => `${c.name}${c.value ? ` (${c.value})` : ""}`).join(", ")
      : (keyComponents || []).join(", ");

    const connectionList = (connections || [])
      .slice(0, 15)
      .map((c: any) => `${c.from} → ${c.to}${c.net_name ? ` [${c.net_name}]` : ""}`)
      .join("; ");

    const prompt = `Generate a professional, clean electronic circuit schematic diagram image. 
The circuit is called "${projectName || "Circuit"}".
Topology: ${topology || "power electronics circuit"}.
${voltageEstimate ? `Operating voltage: ${voltageEstimate}.` : ""}
${powerEstimate ? `Power rating: ${powerEstimate}.` : ""}

Components to include: ${componentList || "MOSFETs, transformer, capacitors, inductors, controller IC"}.
${connectionList ? `Key connections: ${connectionList}.` : ""}

Style requirements:
- Professional EDA-style schematic on a white background
- Use standard IEEE/IEC circuit symbols (resistor zigzag, capacitor parallel plates, etc.)
- Include component reference designators and values as labels
- Show power rails (VCC/VDD at top, GND at bottom)
- Manhattan-style routing (right-angle wires only)
- Include a title block in the bottom-right corner with the project name
- Clean, high contrast black lines on white background
- Net labels on important connections
- No 3D effects, keep it flat 2D schematic style`;

    console.log("Generating circuit image with prompt length:", prompt.length);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [
          { role: "user", content: prompt },
        ],
        modalities: ["image", "text"],
      }),
    });

    // Read response body as text first to handle errors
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

    // Parse the response JSON
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error("Failed to parse AI response:", responseText.substring(0, 500));
      throw new Error("Invalid JSON response from AI gateway");
    }

    const message = data.choices?.[0]?.message;
    const imageUrl = message?.images?.[0]?.image_url?.url;
    const textContent = message?.content || "";

    console.log("Parsed response - has image:", !!imageUrl, "text length:", textContent.length);

    if (!imageUrl) {
      console.error("No image in response. Message keys:", message ? Object.keys(message) : "no message");
      console.error("Full response structure:", JSON.stringify(data).substring(0, 1000));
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
