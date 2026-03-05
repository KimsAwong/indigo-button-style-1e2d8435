import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { simType, parameters, projectContext } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const simPrompts: Record<string, string> = {
      dc: `Perform a comprehensive DC operating point and sweep analysis. Calculate:
- All node voltages and branch currents
- Power dissipation in each component
- Operating regions of all semiconductors (saturation, triode, cutoff)
- Sensitivity to component tolerances (±5% resistors, ±20% capacitors)
Present results as markdown tables with calculated values.`,

      ac: `Perform a detailed AC frequency response analysis. Calculate:
- Magnitude and phase at each frequency point (Bode plot data)
- -3dB bandwidth, gain margin, phase margin
- Input and output impedance vs frequency
- Resonant frequencies and Q factors
- Pole-zero locations
Present gain/phase tables and describe the Bode plot shape precisely.`,

      transient: `Perform a transient time-domain analysis. Calculate:
- Voltage and current waveforms at all critical nodes
- Rise time, fall time, overshoot, settling time
- Ripple voltage/current (peak-to-peak and RMS)
- Duty cycle, switching losses per cycle
- Steady-state vs startup behavior
Present time-stepped data tables and describe waveform shapes.`,

      thermal: `Perform a comprehensive thermal analysis. Calculate:
- Junction temperature for each semiconductor (Tj = Ta + Pd × Rth_ja)
- PCB temperature rise (copper area, thermal vias needed)
- Thermal resistance network (junction→case→board→ambient)
- Power dissipation breakdown (conduction, switching, quiescent)
- Derating curves at elevated temperatures
- Heatsink requirements if Tj exceeds limits
- MTBF impact of operating temperature
Present thermal map data and temperature margins.`,

      emi: `Perform an EMI/EMC pre-compliance analysis. Calculate:
- Switching frequency harmonics and amplitudes
- Common-mode and differential-mode noise sources
- Loop areas and estimated radiated emissions
- Conducted emissions on power lines
- Near-field coupling between traces
- Filter requirements (CM choke, DM filter)
- Estimated margin vs CISPR 32 / FCC Part 15 limits
Present frequency-domain data tables and recommendations.`,

      stability: `Perform a control loop stability analysis. Calculate:
- Open-loop transfer function (gain and phase)
- Crossover frequency and gain at crossover
- Phase margin (target >45°) and gain margin (target >10dB)
- Compensation network values (Type II or Type III)
- Step load response prediction (overshoot, settling)
- Nyquist stability criterion check
- Sensitivity to component variation
Present Bode plot data and pole-zero analysis.`,

      stress: `Perform a worst-case stress analysis. Calculate:
- Voltage stress on each component vs rated voltage (derating to 80%)
- Current stress vs rated current (derating to 70%)
- Power stress vs rated power (derating to 60%)
- Temperature rise at max ambient + max load
- SOA (Safe Operating Area) check for all semiconductors
- Capacitor ripple current vs rated ripple current
- Inductor peak current vs saturation current
Present stress tables with margin calculations.`,

      monte_carlo: `Perform a Monte Carlo tolerance analysis. Calculate:
- Output voltage/current variation with component tolerances
- Statistical distribution of key parameters (mean, σ, 3σ limits)
- Worst-case combinations (all tolerances adverse)
- Yield prediction for specified output tolerance
- Sensitivity ranking (which components affect output most)
- Recommended tighter tolerances for critical components
Present statistical data tables and distribution descriptions.`,
    };

    const systemPrompt = `You are CoPilot Simulation Engine, an expert circuit simulation AI that performs rigorous, physics-based analysis of electronic circuits.

CRITICAL RULES:
1. Use REAL physics equations - Ohm's law, Kirchhoff's laws, semiconductor equations, thermal models
2. Show ALL calculations with actual numbers - no hand-waving
3. Use proper units throughout (V, A, W, °C, Hz, dB, Ω)
4. Present data in markdown tables with precise values
5. Flag any parameter that exceeds safe limits with ⚠️ WARNING
6. Compare results against component ratings and design targets
7. Provide actionable recommendations for any issues found
8. Use engineering notation (mA, µF, kHz, MΩ)
9. For thermal: always calculate junction temperature and compare to Tj_max
10. For EMI: reference specific standards (CISPR 32, FCC Part 15)

FORMAT:
## 📊 Simulation Setup
Brief description of circuit model and assumptions

## 📈 Results
Detailed tables with calculated data points

## 🔍 Analysis
Interpretation of results, operating regions, margins

## ⚡ Waveform Description
Precise description of what oscilloscope/analyzer would show

## ⚠️ Warnings
Any parameters near or exceeding limits

## ✅ Recommendations
Specific design improvements with component values`;

    const userPrompt = `${simPrompts[simType] || simPrompts.dc}

Simulation Parameters:
${JSON.stringify(parameters, null, 2)}

Circuit Context:
${JSON.stringify(projectContext, null, 2)}

Perform the analysis with real calculations. Show your work.`;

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
          { role: "user", content: userPrompt },
        ],
        stream: true,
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
      console.error("Simulation AI error:", response.status, t);
      return new Response(JSON.stringify({ error: "Simulation engine error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("simulate error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
