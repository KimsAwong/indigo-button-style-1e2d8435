import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { components, connections, topology, projectName, voltageEstimate, powerEstimate } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Build a detailed prompt for the image generation model
    const componentList = (components || [])
      .map((c: any) => `${c.name}${c.value ? ` (${c.value})` : ""}`)
      .join(", ");

    const connectionList = (connections || [])
      .slice(0, 15)
      .map((c: any) => `${c.from} → ${c.to}${c.net_name ? ` [${c.net_name}]` : ""}`)
      .join("; ");

    const prompt = `Generate a professional, clean electronic circuit schematic diagram image. 
The circuit is called "${projectName || "Circuit"}".
Topology: ${topology || "general circuit"}.
${voltageEstimate ? `Operating voltage: ${voltageEstimate}.` : ""}
${powerEstimate ? `Power rating: ${powerEstimate}.` : ""}

Components: ${componentList || "various electronic components"}.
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
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const message = data.choices?.[0]?.message;
    const imageUrl = message?.images?.[0]?.image_url?.url;
    const textContent = message?.content || "";

    if (!imageUrl) {
      console.error("No image in response:", JSON.stringify(data).slice(0, 500));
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
