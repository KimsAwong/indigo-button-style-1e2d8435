import { useState } from "react";
import {
  Zap, Cpu, Shield, Thermometer, CheckCircle2, Circle, ChevronDown, ChevronRight,
  Loader2, AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

type Phase = {
  id: string;
  title: string;
  icon: React.ElementType;
  description: string;
  prompt: string;
};

const ASSEMBLY_INSTRUCTION_RULES = `
CRITICAL FORMATTING RULES — follow these exactly:
- Every wiring step MUST specify exact terminals: "Connect the NEGATIVE terminal (shorter leg / marked with stripe) of C1 to the POSITIVE terminal of the battery (red wire / + marked terminal)"
- Never say vague things like "connect the capacitor to power". Always say WHICH terminal of WHICH component to WHICH terminal of WHICH other component.
- For every component placed, include a VERIFICATION step immediately after using a multimeter:
  - For resistors: "🔍 TEST: Set multimeter to Ω (resistance) mode. Touch RED probe to one end of R1 and BLACK probe to the other end. Expected reading: 10kΩ ±5%"
  - For capacitors: "🔍 TEST: Set multimeter to capacitance mode (if available). Touch RED probe to + terminal and BLACK probe to − terminal of C1. Expected reading: ~100µF"
  - For diodes: "🔍 TEST: Set multimeter to diode mode. Touch RED probe to ANODE (triangle side) and BLACK probe to CATHODE (stripe/bar side). Expected reading: 0.5–0.7V forward drop"
  - For voltage checks: "🔍 TEST: Set multimeter to DC Voltage mode. Touch RED probe to [specific pin/node] and BLACK probe to GND. Expected reading: [value]V ±10%"
  - For continuity: "🔍 TEST: Set multimeter to continuity/beep mode. Touch RED probe to [point A] and BLACK probe to [point B]. You should hear a continuous beep confirming the connection."
- Use this format for each step:

### Step N: [Action Title]
**Component:** [component name with designator, e.g., R1 (10kΩ resistor)]
**Action:** [Exact physical instruction with terminal names, colors, pin numbers]
**Orientation:** [Polarity/direction if applicable — which leg is positive, which is pin 1]
**Solder:** [Temperature, technique, duration]
🔍 **Verify:** [Exact multimeter test with probe placement and expected reading]
⚠️ **Warning:** [Safety note if applicable]

- After completing all steps in a sub-section, include a "✅ CHECKPOINT" block with a table of ALL expected measurements.
- Use markdown tables for measurement summaries.
`;

const PHASES: Phase[] = [
  {
    id: "power",
    title: "Phase 1: Power Section",
    icon: Zap,
    description: "Assemble power input, regulation, and distribution components first. This ensures stable power for all other sections.",
    prompt: `Generate extremely detailed, terminal-by-terminal assembly instructions for the POWER SECTION of this circuit.
${ASSEMBLY_INSTRUCTION_RULES}
Cover these in order:
1. Input connector wiring (which wire to which terminal, screw torque if applicable)
2. Bulk capacitor installation (identify + and − legs, correct orientation on PCB/breadboard)
3. Voltage regulator placement (pin 1 = IN, pin 2 = GND, pin 3 = OUT — specify for the actual part)
4. Decoupling capacitors near regulator (specify exact pin proximity)
5. Power LED indicator with current-limiting resistor (calculate R value, specify anode/cathode)
6. Post-assembly voltage verification at every power node`,
  },
  {
    id: "control",
    title: "Phase 2: Control Section",
    icon: Cpu,
    description: "Install microcontroller, gate drivers, and signal conditioning circuitry.",
    prompt: `Generate extremely detailed, pin-by-pin assembly instructions for the CONTROL SECTION of this circuit.
${ASSEMBLY_INSTRUCTION_RULES}
Cover these in order:
1. IC socket placement (if used) — pin 1 notch orientation
2. Microcontroller/driver IC insertion — align pin 1 dot with socket notch
3. Crystal oscillator wiring — connect pin X1 to OSC_IN, pin X2 to OSC_OUT with load caps to GND
4. Pull-up/pull-down resistors — specify which MCU pin each connects to and which rail (VCC or GND)
5. Signal filtering capacitors — specify exact placement between signal pin and nearest GND
6. Programming header connections — which wire goes to MOSI, MISO, SCK, RESET, VCC, GND
7. Post-assembly: verify logic levels at each output pin with multimeter in DC voltage mode`,
  },
  {
    id: "protection",
    title: "Phase 3: Protection & Safety",
    icon: Shield,
    description: "Add fuses, TVS diodes, current limiting, thermal protection, and safety interlocks.",
    prompt: `Generate extremely detailed, terminal-by-terminal assembly instructions for the PROTECTION SECTION.
${ASSEMBLY_INSTRUCTION_RULES}
Cover these in order:
1. Fuse holder installation — connect LINE-IN to one terminal, other terminal feeds the circuit. Verify fuse rating matches design.
2. TVS diode placement — CATHODE (stripe) toward protected rail, ANODE to GND. Verify with diode mode.
3. Current sense resistor — connect in series with load path. Verify resistance value (typically 0.01Ω–0.1Ω).
4. Reverse polarity protection diode or MOSFET — specify exact gate/source/drain connections
5. Thermal fuse or PTC placement if applicable
6. Creepage/clearance check for high-voltage sections — measure gap with ruler, minimum 2.5mm/kV
7. Post-assembly: run continuity test on every protection path`,
  },
  {
    id: "integration",
    title: "Phase 4: Integration & Final Assembly",
    icon: Thermometer,
    description: "Connect all sections, add connectors, enclosure mounting, and perform final checks.",
    prompt: `Generate extremely detailed final integration instructions, wire-by-wire.
${ASSEMBLY_INSTRUCTION_RULES}
Cover these in order:
1. Inter-section wiring — "Connect wire from Power Section output terminal (TP1) to Control Section VCC pin. Use [wire gauge] wire, strip 5mm, tin before soldering."
2. Ground bus wiring — "Connect GND from Power Section (TP_GND) to Control Section GND pin, then daisy-chain to Protection Section GND."
3. Signal wiring — "Connect Control Section PWM output (pin X) to gate driver input (pin Y) using twisted pair or shielded wire."
4. Heatsink mounting — "Apply thermal paste (rice grain size) to MOSFET tab. Secure heatsink with M3 bolt, torque to 0.5 Nm. Verify thermal pad alignment."
5. Connector crimping — "Strip wire 3mm, insert into crimp terminal, crimp with ratchet tool, tug-test."
6. FULL SYSTEM TEST TABLE — measure and record: input voltage, output voltage, no-load current, full-load current, ripple voltage, temperature after 5 min run.
7. Include a "First Power-Up Procedure" with current-limited supply starting at 50% rated voltage.`,
  },
];

export default function GuidedAssembly({ project, requirements }: Props) {
  const [expandedPhase, setExpandedPhase] = useState<string | null>(null);
  const [phaseGuides, setPhaseGuides] = useState<Record<string, string>>({});
  const [loadingPhase, setLoadingPhase] = useState<string | null>(null);
  const [completedPhases, setCompletedPhases] = useState<Set<string>>(new Set());

  const analysis = requirements?.ai_analysis as Record<string, any> | null;
  const components = analysis?.components || analysis?.key_components || [];

  const generatePhaseGuide = async (phase: Phase) => {
    setLoadingPhase(phase.id);
    setPhaseGuides((prev) => ({ ...prev, [phase.id]: "" }));
    setExpandedPhase(phase.id);

    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Risk: ${project.risk_level || "unknown"}, Components: ${JSON.stringify(components)}`;

    try {
      await streamChat({
        messages: [
          { role: "user", content: `You are ACDE, a senior hardware engineer AI mentor. ${phase.prompt}\n\nProject context: ${context}` },
        ],
        onDelta: (chunk) => setPhaseGuides((prev) => ({ ...prev, [phase.id]: (prev[phase.id] || "") + chunk })),
        onDone: () => setLoadingPhase(null),
      });
    } catch (e: any) {
      toast.error(e.message || "Failed to generate guide");
      setLoadingPhase(null);
    }
  };

  const toggleComplete = (phaseId: string) => {
    setCompletedPhases((prev) => {
      const next = new Set(prev);
      if (next.has(phaseId)) next.delete(phaseId);
      else next.add(phaseId);
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <div className="text-xs text-muted-foreground">
          {completedPhases.size}/{PHASES.length} phases complete
        </div>
        <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${(completedPhases.size / PHASES.length) * 100}%` }}
          />
        </div>
      </div>

      {PHASES.map((phase, idx) => {
        const isExpanded = expandedPhase === phase.id;
        const isCompleted = completedPhases.has(phase.id);
        const isLoading = loadingPhase === phase.id;
        const hasGuide = !!phaseGuides[phase.id];
        const Icon = phase.icon;

        return (
          <div key={phase.id} className={`border rounded-xl transition-colors ${isCompleted ? "border-primary/40 bg-primary/5" : "border-border bg-card"}`}>
            <button
              onClick={() => setExpandedPhase(isExpanded ? null : phase.id)}
              className="w-full flex items-center gap-3 p-4 text-left"
            >
              <button
                onClick={(e) => { e.stopPropagation(); toggleComplete(phase.id); }}
                className="shrink-0"
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground" />
                )}
              </button>
              <Icon className={`h-5 w-5 shrink-0 ${isCompleted ? "text-primary" : "text-muted-foreground"}`} />
              <div className="flex-1 min-w-0">
                <h4 className={`text-sm font-medium ${isCompleted ? "line-through text-muted-foreground" : ""}`}>{phase.title}</h4>
                <p className="text-xs text-muted-foreground truncate">{phase.description}</p>
              </div>
              {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
            </button>

            {isExpanded && (
              <div className="px-4 pb-4 border-t border-border/50">
                {!hasGuide && !isLoading && (
                  <div className="pt-4 text-center">
                    <Button onClick={() => generatePhaseGuide(phase)} size="sm" className="gap-1.5">
                      <Icon className="h-3.5 w-3.5" /> Generate {phase.title} Guide
                    </Button>
                  </div>
                )}
                {isLoading && !hasGuide && (
                  <div className="pt-4 flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Generating assembly guide...
                  </div>
                )}
                {hasGuide && (
                  <div className="pt-4 prose prose-sm prose-invert max-w-none text-sm text-foreground">
                    <ReactMarkdown>{phaseGuides[phase.id]}</ReactMarkdown>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {project.risk_level === "high" || project.risk_level === "critical" ? (
        <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-sm">
          <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
          <div>
            <span className="font-medium text-destructive">High-Risk Assembly</span>
            <p className="text-muted-foreground text-xs mt-0.5">
              This circuit involves hazardous voltage/current levels. Use proper PPE, work with a buddy, and keep a fire extinguisher nearby.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
