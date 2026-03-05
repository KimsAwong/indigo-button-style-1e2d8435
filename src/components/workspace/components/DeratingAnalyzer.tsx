import { useState } from "react";
import { ThermometerSun, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

export default function DeratingAnalyzer({ project, requirements }: Props) {
  const [partNumber, setPartNumber] = useState("");
  const [ambientTemp, setAmbientTemp] = useState("25");
  const [operatingVoltage, setOperatingVoltage] = useState("");
  const [operatingCurrent, setOperatingCurrent] = useState("");
  const [deratingStandard, setDeratingStandard] = useState("generic");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || analysis.key_components || [];

  const runDerating = async () => {
    if (!partNumber.trim()) {
      toast.error("Enter a part number or component description");
      return;
    }

    setLoading(true);
    setResult("");

    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Risk: ${project.risk_level || "unknown"}, Components: ${JSON.stringify(components)}`;

    try {
      await streamChat({
        messages: [{
          role: "user",
          content: `You are CoPilot, a reliability and derating engineer. Perform a comprehensive derating analysis for:

**Component:** ${partNumber}
**Ambient Temperature:** ${ambientTemp}°C
**Operating Voltage:** ${operatingVoltage || "from circuit requirements"}
**Operating Current:** ${operatingCurrent || "from circuit requirements"}
**Derating Standard:** ${deratingStandard === "generic" ? "Generic best practice" : deratingStandard === "mil" ? "MIL-STD-975 / MIL-HDBK-338" : deratingStandard === "nasa" ? "NASA EEE-INST-002" : "ECSS-Q-ST-30-11C (Space)"}

Provide in this EXACT format:

## Derating Analysis: ${partNumber}

### Component Specifications
| Parameter | Absolute Maximum | Recommended Operating |
|---|---|---|
| Voltage (V) | ... | ... |
| Current (A) | ... | ... |
| Power (W) | ... | ... |
| Junction Temp (°C) | ... | ... |
| Storage Temp (°C) | ... | ... |

### Derating Requirements
| Parameter | Max Rating | Derating Factor | Derated Limit | Design Value | Margin | Status |
|---|---|---|---|---|---|---|
| Voltage | ... | 80% | ... | ... | ...% | ✅ / ⚠️ / ❌ |
| Current | ... | 75% | ... | ... | ...% | ✅ / ⚠️ / ❌ |
| Power Dissipation | ... | 75% | ... | ... | ...% | ✅ / ⚠️ / ❌ |
| Junction Temperature | ... | 80% | ... | ... | ...°C | ✅ / ⚠️ / ❌ |

### Thermal Analysis
| Parameter | Value |
|---|---|
| Power dissipation | ... W |
| Thermal resistance (Rθ_JA) | ... °C/W |
| Thermal resistance (Rθ_JC) | ... °C/W |
| Junction temperature (no heatsink) | ... °C |
| Junction temperature (with heatsink) | ... °C |
| Heatsink required? | Yes / No |
| Required Rθ_SA if heatsink needed | ... °C/W |

### Temperature Derating Curve
| Ambient Temp (°C) | Max Allowed Power (W) | Max Allowed Current (A) | Status |
|---|---|---|---|
| 25 | ... | ... | ✅ |
| 40 | ... | ... | ✅ / ⚠️ |
| 55 | ... | ... | ⚠️ |
| 70 | ... | ... | ⚠️ / ❌ |
| 85 | ... | ... | ❌ |
| 105 | ... | ... | ❌ |

### Worst-Case Analysis
| Condition | Parameter | Nominal | Worst Case | Impact |
|---|---|---|---|---|
| High temp + max load | Junction temp | ... | ... | ... |
| Input overvoltage | VDS/VCE stress | ... | ... | ... |
| Transient events | Peak current | ... | ... | ... |
| Component tolerance | Power dissipation | ... | ... | ... |

### Reliability Impact
| Derating Level | Expected FIT Rate | MTBF (hours) | Relative Lifetime |
|---|---|---|---|
| No derating (100%) | ... | ... | 1× (baseline) |
| Moderate (80%) | ... | ... | ...× improvement |
| Conservative (60%) | ... | ... | ...× improvement |
| Your design | ... | ... | ...× |

### Recommendations
Provide 3-5 specific, actionable recommendations to improve reliability through proper derating. Include:
- Whether the current design passes or fails derating requirements
- Specific changes needed if any parameters are over-stressed
- Thermal management recommendations
- Alternative parts if derating cannot be achieved

Context: ${context}`,
        }],
        onDelta: (chunk) => setResult((p) => p + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Derating analysis failed");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 p-4 bg-secondary/30 border border-border rounded-lg">
        <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground">
          <p className="font-medium text-foreground mb-1">Component Derating Analysis</p>
          <p>Calculates voltage, current, power, and thermal margins against industry derating standards. Ensures components operate well within safe limits for maximum reliability.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-secondary/50 border border-border rounded-lg p-3 col-span-2 sm:col-span-1">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Part Number</p>
          <Input
            value={partNumber}
            onChange={(e) => setPartNumber(e.target.value)}
            placeholder="e.g. IRFZ44N, LM7805"
            className="h-8 text-xs bg-background border-border"
          />
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Ambient Temp (°C)</p>
          <Input value={ambientTemp} onChange={(e) => setAmbientTemp(e.target.value)} className="h-8 text-xs bg-background border-border" />
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Voltage (V)</p>
          <Input value={operatingVoltage} onChange={(e) => setOperatingVoltage(e.target.value)} placeholder="Optional" className="h-8 text-xs bg-background border-border" />
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Current (A)</p>
          <Input value={operatingCurrent} onChange={(e) => setOperatingCurrent(e.target.value)} placeholder="Optional" className="h-8 text-xs bg-background border-border" />
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Standard</p>
          <Select value={deratingStandard} onValueChange={setDeratingStandard}>
            <SelectTrigger className="h-8 text-xs bg-background border-border"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="generic" className="text-xs">Generic Best Practice</SelectItem>
              <SelectItem value="mil" className="text-xs">MIL-STD-975</SelectItem>
              <SelectItem value="nasa" className="text-xs">NASA EEE-INST-002</SelectItem>
              <SelectItem value="ecss" className="text-xs">ECSS (Space)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={runDerating} disabled={loading} className="gap-2">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ThermometerSun className="h-4 w-4" />}
        {loading ? "Analyzing Derating..." : "Run Derating Analysis"}
      </Button>

      {result && (
        <div className="bg-secondary/30 border border-border rounded-xl p-5">
          <div className="assembly-guide max-w-none text-sm text-foreground">
            <ReactMarkdown>{result}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
