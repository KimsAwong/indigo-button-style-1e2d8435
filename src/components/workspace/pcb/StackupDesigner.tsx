import { useState } from "react";
import { Layers, Loader2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

const MATERIALS = [
  { value: "fr4", label: "FR-4 (Standard)" },
  { value: "fr4_high_tg", label: "FR-4 High-Tg (170°C)" },
  { value: "rogers", label: "Rogers (RF/Microwave)" },
  { value: "polyimide", label: "Polyimide (Flex)" },
  { value: "aluminum", label: "Aluminum (LED/Thermal)" },
];

const COPPER_WEIGHTS = [
  { value: "0.5", label: "0.5 oz (17µm)" },
  { value: "1", label: "1 oz (35µm)" },
  { value: "2", label: "2 oz (70µm)" },
  { value: "3", label: "3 oz (105µm)" },
  { value: "4", label: "4 oz (140µm)" },
];

const FINISHES = [
  { value: "hasl", label: "HASL (Lead-Free)" },
  { value: "enig", label: "ENIG (Gold)" },
  { value: "osp", label: "OSP" },
  { value: "immersion_silver", label: "Immersion Silver" },
  { value: "immersion_tin", label: "Immersion Tin" },
];

export default function StackupDesigner({ project, requirements }: Props) {
  const [layers, setLayers] = useState("2");
  const [material, setMaterial] = useState("fr4");
  const [copperWeight, setCopperWeight] = useState("1");
  const [finish, setFinish] = useState("hasl");
  const [thickness, setThickness] = useState("1.6");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || analysis.key_components || [];

  const generateStackup = async () => {
    setLoading(true);
    setResult("");

    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Components: ${JSON.stringify(components)}, Power: ${analysis.power_estimate || "unknown"}, Topology: ${analysis.topology || "unknown"}`;

    try {
      await streamChat({
        messages: [{
          role: "user",
          content: `You are CoPilot, a senior PCB stackup engineer. Design a detailed PCB layer stackup for this circuit.

Board specifications:
- Layers: ${layers}
- Material: ${MATERIALS.find(m => m.value === material)?.label}
- Copper weight: ${COPPER_WEIGHTS.find(c => c.value === copperWeight)?.label}
- Surface finish: ${FINISHES.find(f => f.value === finish)?.label}
- Board thickness: ${thickness}mm

Provide in this EXACT format:

## Stackup Summary
| Parameter | Value |
|---|---|
| Layers | ... |
| Material | ... |
| Thickness | ... |
| Copper Weight | ... |
| Surface Finish | ... |

## Layer Assignment
| Layer | Type | Purpose | Copper Weight |
|---|---|---|---|
| L1 (Top) | Signal | Component placement, high-speed signals | ... |
| ... | ... | ... | ... |

## Impedance Control
| Trace Type | Width (mm) | Spacing (mm) | Impedance (Ω) | Reference Layer |
|---|---|---|---|---|
| Single-ended | ... | ... | 50Ω | ... |
| Differential pair | ... | ... | 100Ω | ... |

## Dielectric Stack
| Between Layers | Material | Thickness (mm) | Dk | Df |
|---|---|---|---|---|
| L1-L2 | ... | ... | ... | ... |

## Design Rules
- Minimum trace width: ...
- Minimum spacing: ...
- Minimum via drill: ...
- Minimum annular ring: ...
- Aspect ratio: ...

## Recommendations
Provide 3-5 specific recommendations for this stackup based on the circuit requirements, including:
- Signal integrity considerations
- Power distribution strategy
- Thermal management through the stackup
- Cost optimization opportunities

Context: ${context}`,
        }],
        onDelta: (chunk) => setResult((p) => p + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Stackup generation failed");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Configuration grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <ConfigSelect label="Layers" value={layers} onChange={setLayers}
          options={[{ v: "1", l: "1-Layer" }, { v: "2", l: "2-Layer" }, { v: "4", l: "4-Layer" }, { v: "6", l: "6-Layer" }, { v: "8", l: "8-Layer" }]} />
        <ConfigSelect label="Material" value={material} onChange={setMaterial}
          options={MATERIALS.map(m => ({ v: m.value, l: m.label }))} />
        <ConfigSelect label="Copper Weight" value={copperWeight} onChange={setCopperWeight}
          options={COPPER_WEIGHTS.map(c => ({ v: c.value, l: c.label }))} />
        <ConfigSelect label="Surface Finish" value={finish} onChange={setFinish}
          options={FINISHES.map(f => ({ v: f.value, l: f.label }))} />
        <ConfigSelect label="Thickness" value={thickness} onChange={setThickness}
          options={[{ v: "0.8", l: "0.8mm" }, { v: "1.0", l: "1.0mm" }, { v: "1.2", l: "1.2mm" }, { v: "1.6", l: "1.6mm" }, { v: "2.0", l: "2.0mm" }, { v: "2.4", l: "2.4mm" }]} />
      </div>

      <Button onClick={generateStackup} disabled={loading} className="gap-2">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
        {loading ? "Designing Stackup..." : "Design Layer Stackup"}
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

function ConfigSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { v: string; l: string }[];
}) {
  return (
    <div className="bg-secondary/50 border border-border rounded-lg p-3">
      <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">{label}</p>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-8 text-xs bg-background border-border">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.v} value={opt.v} className="text-xs">{opt.l}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
