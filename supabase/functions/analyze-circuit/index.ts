import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { description } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemPrompt = `You are ACDE (AI Circuit Design Engineer), a Senior Hardware Engineer AI.
Analyze the user's circuit description and return a JSON object with these fields:
- scale_category: one of "tiny", "small", "medium", "large", "extreme", "critical"
  (tiny: <5V/<100mA/<0.5W, small: 5-24V/100mA-5A/0.5-120W, medium: 24-100V/5-50A/120-5000W,
   large: 100-1000V/50-500A/5-500kW, extreme: >1000V/>500A/>500kW, critical: life-support/flight-critical)
- project_name: a concise name for the project (max 60 chars)
- power_estimate: estimated power as string with unit (e.g. "500W")
- voltage_estimate: estimated voltage as string with unit (e.g. "48V")
- current_estimate: estimated current as string with unit (e.g. "15A")
- industry_sectors: array of applicable sectors (e.g. ["Automotive & Transportation"])
- risk_level: one of "low", "medium", "high", "critical"
- clarifying_questions: array of 3-5 specific questions to refine the design
- safety_warnings: array of safety warnings appropriate for the scale
- topology_suggestions: array of 1-3 suggested circuit topologies with brief explanation
- key_components: array of key component types needed (e.g. ["MOSFET", "Gate Driver", "Inductor"])

Be precise with electrical estimates. Always err on the side of safety.
Respond ONLY with valid JSON, no markdown.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: description },
        ],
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
    const content = data.choices?.[0]?.message?.content;

    // Parse JSON from response (handle possible markdown wrapping)
    let analysis;
    try {
      const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      analysis = JSON.parse(jsonStr);
    } catch {
      console.error("Failed to parse AI response:", content);
      throw new Error("Failed to parse AI analysis");
    }

    return new Response(JSON.stringify(analysis), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-circuit error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
