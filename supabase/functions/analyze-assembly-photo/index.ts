import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { image_base64, mime_type, project_context } = await req.json();
    if (!image_base64) throw new Error("No image provided");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemPrompt = `You are ACDE (AI Circuit Design Engineer), a Senior Hardware Engineer AI specializing in assembly quality inspection.

Analyze the uploaded photo of a circuit assembly (breadboard, perfboard, or PCB) and return a JSON object with:
- overall_quality: "excellent" | "good" | "fair" | "poor" | "critical"
- confidence: number 0-100
- solder_quality: object with { rating: 1-10, issues: string[] }
- component_placement: object with { correct: string[], suspect: string[], missing: string[] }
- wiring: object with { rating: 1-10, issues: string[] }
- safety_concerns: string[] (any immediate safety issues)
- suggestions: string[] (improvements to make)
- detailed_notes: string (paragraph with detailed analysis)
- ready_for_power: boolean (is it safe to power up?)
- pre_power_warnings: string[] (things to check before powering)

Project context: ${project_context || "General circuit assembly"}

Be thorough and safety-focused. If you see potential shorts, cold joints, or reversed polarity, flag them prominently.
Respond ONLY with valid JSON.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "text", text: "Inspect this circuit assembly photo. Check solder quality, component placement, wiring, and safety." },
              {
                type: "image_url",
                image_url: { url: `data:${mime_type || "image/png"};base64,${image_base64}` },
              },
            ],
          },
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

    let analysis;
    try {
      const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      analysis = JSON.parse(jsonStr);
    } catch {
      console.error("Failed to parse AI response:", content);
      throw new Error("Failed to parse assembly analysis");
    }

    return new Response(JSON.stringify(analysis), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-assembly-photo error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
