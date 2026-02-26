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

const PHASES: Phase[] = [
  {
    id: "power",
    title: "Phase 1: Power Section",
    icon: Zap,
    description: "Assemble power input, regulation, and distribution components first. This ensures stable power for all other sections.",
    prompt: `Generate detailed step-by-step assembly instructions for the POWER SECTION of this circuit. Include:
1. Component placement order (input connectors, voltage regulators, bulk capacitors, decoupling caps)
2. Soldering instructions with specific tip temperature (e.g. 350°C for leaded, 380°C for lead-free)
3. Solder type recommendation (63/37, SAC305, etc.)
4. Polarity warnings for all polarized components (electrolytic caps, diodes)
5. A pre-test checklist before moving to the next phase
6. Expected voltage measurements at key test points after powering this section
Use markdown with clear numbered steps, ⚠️ warnings, and ✅ checkpoints.`,
  },
  {
    id: "control",
    title: "Phase 2: Control Section",
    icon: Cpu,
    description: "Install microcontroller, gate drivers, and signal conditioning circuitry.",
    prompt: `Generate detailed step-by-step assembly instructions for the CONTROL SECTION of this circuit. Include:
1. Component placement order (ICs, crystal oscillators, signal resistors/caps)
2. ESD handling precautions for sensitive ICs
3. Pin 1 orientation guidance
4. Soldering technique for fine-pitch components (drag soldering, hot air)
5. Clock signal verification steps
6. Expected logic levels and signals after powering this section
Use markdown with clear numbered steps, ⚠️ warnings, and ✅ checkpoints.`,
  },
  {
    id: "protection",
    title: "Phase 3: Protection & Safety",
    icon: Shield,
    description: "Add fuses, TVS diodes, current limiting, thermal protection, and safety interlocks.",
    prompt: `Generate detailed step-by-step assembly instructions for the PROTECTION SECTION of this circuit. Include:
1. Fuse installation and rating verification
2. TVS diode and clamping circuit placement
3. Current sense resistor installation with kelvin connections if applicable
4. Thermal shutdown circuit assembly
5. Creepage and clearance verification for high-voltage sections
6. Final safety checklist before full power-up
Use markdown with clear numbered steps, ⚠️ warnings, and ✅ checkpoints.`,
  },
  {
    id: "integration",
    title: "Phase 4: Integration & Final Assembly",
    icon: Thermometer,
    description: "Connect all sections, add connectors, enclosure mounting, and perform final checks.",
    prompt: `Generate detailed step-by-step instructions for FINAL INTEGRATION of this circuit. Include:
1. Inter-section wiring and connector installation
2. Ground plane / ground wire connections
3. Heatsink mounting with thermal compound application
4. Strain relief for external cables
5. Complete system power-up sequence (current-limited supply first)
6. Full functional test procedure
7. Thermal verification under load
Use markdown with clear numbered steps, ⚠️ warnings, and ✅ checkpoints.`,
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
