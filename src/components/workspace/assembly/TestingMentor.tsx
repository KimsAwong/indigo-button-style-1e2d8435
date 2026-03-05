import { useState } from "react";
import {
  Activity, Loader2, CheckSquare, Square, Gauge, Waves, Thermometer,
  AlertTriangle, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

type ChecklistItem = {
  id: string;
  text: string;
  category: "pre-power" | "first-power" | "signal" | "thermal";
};

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: "c1", text: "Visual inspection — no solder bridges or cold joints", category: "pre-power" },
  { id: "c2", text: "Continuity test on power rails (no shorts to ground)", category: "pre-power" },
  { id: "c3", text: "Resistance check across power input (should NOT be near 0Ω)", category: "pre-power" },
  { id: "c4", text: "Verify all polarized components orientation (caps, diodes, ICs)", category: "pre-power" },
  { id: "c5", text: "Check fuse/protection circuits are in place", category: "pre-power" },
  { id: "c6", text: "Use current-limited power supply for first power-up", category: "first-power" },
  { id: "c7", text: "Series bulb test (for mains circuits)", category: "first-power" },
  { id: "c8", text: "Monitor current draw — should match expectations", category: "first-power" },
  { id: "c9", text: "Measure all voltage rails against expected values", category: "first-power" },
  { id: "c10", text: "Touch-test components for unexpected heating", category: "first-power" },
  { id: "c11", text: "Verify PWM frequency and duty cycle with oscilloscope", category: "signal" },
  { id: "c12", text: "Check ripple voltage on power rails (<50mV typical)", category: "signal" },
  { id: "c13", text: "Verify clock signals present and correct frequency", category: "signal" },
  { id: "c14", text: "Thermal scan after 15 min operation", category: "thermal" },
  { id: "c15", text: "Verify thermal shutdown triggers if implemented", category: "thermal" },
];

const CATEGORY_LABELS: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  "pre-power": { label: "Pre-Power Checks", icon: AlertTriangle, color: "text-yellow-500" },
  "first-power": { label: "First Power-Up Protocol", icon: Zap, color: "text-primary" },
  "signal": { label: "Signal Verification", icon: Waves, color: "text-blue-400" },
  "thermal": { label: "Thermal Verification", icon: Thermometer, color: "text-orange-400" },
};

export default function TestingMentor({ project, requirements }: Props) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [testGuide, setTestGuide] = useState("");
  const [testLoading, setTestLoading] = useState(false);

  const analysis = requirements?.ai_analysis as Record<string, any> | null;
  const components = analysis?.components || analysis?.key_components || [];

  const toggleCheck = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const generateTestGuide = async () => {
    setTestLoading(true);
    setTestGuide("");
    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Risk: ${project.risk_level || "unknown"}, Voltage: ${analysis?.voltage_estimate || "unknown"}, Current: ${analysis?.current_estimate || "unknown"}, Components: ${JSON.stringify(components)}`;

    try {
      await streamChat({
        messages: [
          {
            role: "user",
            content: `You are CoPilot, a senior hardware engineer AI mentor in Testing Mode. Generate a comprehensive measurement and testing guide for this circuit. Include:

1. **Pre-Power Safety Checklist** specific to this circuit
2. **First Power-Up Protocol** with current-limited supply settings, expected readings
3. **Multimeter Measurement Points** — where to place probes, expected values with tolerances
4. **Oscilloscope Verification** — which signals to check, expected waveforms (frequency, amplitude, duty cycle)
5. **Expected Ripple Voltage** on each power rail
6. **Load Testing Procedure** — how to gradually increase load
7. **Thermal Verification** — which components to monitor, maximum safe temperatures
8. **Common Failure Modes** — what to look for if readings are off
9. **Debugging Decision Tree** — "If voltage is X instead of Y, check Z"

Format with clear headers, tables where helpful, and ⚠️ safety warnings.

Context: ${context}`,
          },
        ],
        onDelta: (chunk) => setTestGuide((p) => p + chunk),
        onDone: () => setTestLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Failed to generate test guide");
      setTestLoading(false);
    }
  };

  const categories = ["pre-power", "first-power", "signal", "thermal"] as const;
  const progress = (checked.size / DEFAULT_CHECKLIST.length) * 100;

  return (
    <div className="space-y-5">
      {/* Checklist */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Gauge className="h-4 w-4 text-primary" /> Testing Checklist
          </h3>
          <span className="text-xs text-muted-foreground">{checked.size}/{DEFAULT_CHECKLIST.length} complete</span>
        </div>

        <div className="h-1.5 bg-secondary rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="space-y-4">
          {categories.map((cat) => {
            const { label, icon: Icon, color } = CATEGORY_LABELS[cat];
            const items = DEFAULT_CHECKLIST.filter((i) => i.category === cat);
            const catComplete = items.every((i) => checked.has(i.id));

            return (
              <div key={cat}>
                <h4 className={`text-xs font-medium mb-2 flex items-center gap-1.5 ${color}`}>
                  <Icon className="h-3.5 w-3.5" /> {label}
                  {catComplete && <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full ml-1">Done</span>}
                </h4>
                <div className="space-y-1.5">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => toggleCheck(item.id)}
                      className="w-full flex items-start gap-2 text-left p-2 rounded-lg hover:bg-secondary/50 transition-colors"
                    >
                      {checked.has(item.id) ? (
                        <CheckSquare className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      ) : (
                        <Square className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <span className={`text-sm ${checked.has(item.id) ? "line-through text-muted-foreground" : ""}`}>
                        {item.text}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Test Guide */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" /> AI Measurement & Testing Guide
        </h3>
        {!testGuide && !testLoading && (
          <div className="text-center py-6">
            <p className="text-sm text-muted-foreground mb-3">
              Generate a custom testing guide with probe placement, expected readings, and debugging decision trees.
            </p>
            <Button onClick={generateTestGuide} size="sm" className="gap-1.5">
              <Activity className="h-3.5 w-3.5" /> Generate Testing Guide
            </Button>
          </div>
        )}
        {testLoading && !testGuide && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
            <Loader2 className="h-4 w-4 animate-spin" /> Generating measurement guide...
          </div>
        )}
        {testGuide && (
          <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground">
            <ReactMarkdown>{testGuide}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
