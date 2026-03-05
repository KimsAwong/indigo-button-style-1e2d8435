import { useState } from "react";
import { Search, Loader2, Cpu, Zap, ThermometerSun, DollarSign, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

const COMPONENT_TYPES = [
  { value: "mosfet", label: "MOSFET" },
  { value: "bjt", label: "BJT Transistor" },
  { value: "opamp", label: "Op-Amp" },
  { value: "voltage_regulator", label: "Voltage Regulator" },
  { value: "microcontroller", label: "Microcontroller" },
  { value: "capacitor", label: "Capacitor" },
  { value: "inductor", label: "Inductor" },
  { value: "resistor", label: "Resistor" },
  { value: "diode", label: "Diode / Rectifier" },
  { value: "connector", label: "Connector" },
  { value: "ic_driver", label: "Gate / Motor Driver" },
  { value: "sensor", label: "Sensor" },
  { value: "crystal", label: "Crystal / Oscillator" },
  { value: "transformer", label: "Transformer" },
  { value: "relay", label: "Relay" },
  { value: "led", label: "LED" },
];

const OPTIMIZATION_GOALS = [
  { value: "balanced", label: "Balanced (Default)" },
  { value: "lowest_cost", label: "Lowest Cost" },
  { value: "highest_reliability", label: "Highest Reliability" },
  { value: "smallest_size", label: "Smallest Size" },
  { value: "best_availability", label: "Best Availability" },
  { value: "highest_performance", label: "Highest Performance" },
];

export default function PartSelector({ project, requirements }: Props) {
  const [componentType, setComponentType] = useState("mosfet");
  const [customReq, setCustomReq] = useState("");
  const [optimization, setOptimization] = useState("balanced");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || analysis.key_components || [];

  const selectPart = async () => {
    setLoading(true);
    setResult("");

    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Risk: ${project.risk_level || "unknown"}, Components: ${JSON.stringify(components)}, Power: ${analysis.power_estimate || "unknown"}, Topology: ${analysis.topology || "unknown"}`;

    try {
      await streamChat({
        messages: [{
          role: "user",
          content: `You are CoPilot, a senior component engineer with deep knowledge of electronic parts. Perform multi-variable optimization to select the best ${COMPONENT_TYPES.find(c => c.value === componentType)?.label} for this circuit.

Optimization goal: ${OPTIMIZATION_GOALS.find(o => o.value === optimization)?.label}
${customReq ? `Additional requirements: ${customReq}` : ""}

Use this EXACT format:

## Component Selection: ${COMPONENT_TYPES.find(c => c.value === componentType)?.label}

### Selection Criteria Weighting
| Criterion | Weight | Rationale |
|---|---|---|
| Electrical Performance | 30% | Must meet specs with margin |
| Thermal Performance | 20% | Operate within temperature limits |
| Reliability | 15% | MTBF, field failure data |
| Availability | 15% | In-stock, multiple sources |
| Cost | 10% | BOM cost target |
| Package/Size | 5% | Board area constraint |
| Compliance | 5% | RoHS, AEC-Q, etc. |

### 🏆 Top Recommendation
| Parameter | Value |
|---|---|
| **Part Number** | [Exact MPN] |
| **Manufacturer** | [Name] |
| **Score** | [X/100] |
| **Key Specs** | [3-4 critical parameters with values] |
| **Package** | [Package type and dimensions] |
| **Unit Price (1pc)** | $X.XX |
| **Unit Price (100pc)** | $X.XX |
| **Unit Price (1000pc)** | $X.XX |
| **DigiKey** | [Part number or "Search: MPN"] |
| **Mouser** | [Part number or "Search: MPN"] |
| **LCSC** | [Part number or "Search: MPN"] |
| **Lifecycle** | Active / NRND / EOL |

**Why this part:**
[2-3 sentences of detailed engineering reasoning — explain WHY this is the best choice considering real-world tradeoffs, not just specs]

### Alternative 1
| Parameter | Value |
|---|---|
| **Part Number** | [Exact MPN] |
| **Manufacturer** | [Name] |
| **Score** | [X/100] |
| **Key Specs** | [3-4 critical parameters] |
| **Package** | [Package type] |
| **Unit Price (1pc)** | $X.XX |
| **Tradeoff** | [What you gain/lose vs top pick] |

### Alternative 2
| Parameter | Value |
|---|---|
| **Part Number** | [Exact MPN] |
| **Manufacturer** | [Name] |
| **Score** | [X/100] |
| **Key Specs** | [3-4 critical parameters] |
| **Package** | [Package type] |
| **Unit Price (1pc)** | $X.XX |
| **Tradeoff** | [What you gain/lose vs top pick] |

### Derating Summary (Top Pick)
| Parameter | Absolute Max | Design Value | Margin | Status |
|---|---|---|---|---|
| Voltage | ... | ... | ...% | ✅ / ⚠️ / ❌ |
| Current | ... | ... | ...% | ✅ / ⚠️ / ❌ |
| Power | ... | ... | ...% | ✅ / ⚠️ / ❌ |
| Temperature | ... | ... | ...°C margin | ✅ / ⚠️ / ❌ |

### Application Notes
- **PCB Footprint**: [Recommended land pattern, any special requirements]
- **Thermal Management**: [Heatsink needed? Thermal vias? Copper pour?]
- **Gate Drive** (if applicable): [Drive voltage, Qg, rise/fall time]
- **Decoupling**: [Required bypass capacitors, placement]
- **ESD Protection**: [Recommended protection if needed]

Context: ${context}`,
        }],
        onDelta: (chunk) => setResult((p) => p + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Part selection failed");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Component Type</p>
          <Select value={componentType} onValueChange={setComponentType}>
            <SelectTrigger className="h-8 text-xs bg-background border-border"><SelectValue /></SelectTrigger>
            <SelectContent>
              {COMPONENT_TYPES.map(c => (
                <SelectItem key={c.value} value={c.value} className="text-xs">{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Optimize For</p>
          <Select value={optimization} onValueChange={setOptimization}>
            <SelectTrigger className="h-8 text-xs bg-background border-border"><SelectValue /></SelectTrigger>
            <SelectContent>
              {OPTIMIZATION_GOALS.map(o => (
                <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Extra Requirements</p>
          <Input
            value={customReq}
            onChange={(e) => setCustomReq(e.target.value)}
            placeholder="e.g. 60V, 20A, automotive"
            className="h-8 text-xs bg-background border-border"
          />
        </div>
      </div>

      <Button onClick={selectPart} disabled={loading} className="gap-2">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
        {loading ? "Analyzing Components..." : "Find Best Component"}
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
