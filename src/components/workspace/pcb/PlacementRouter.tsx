import { useState } from "react";
import { MapPin, Loader2, Waypoints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

export default function PlacementRouter({ project, requirements }: Props) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [traceWidth, setTraceWidth] = useState("0.25");
  const [viaSize, setViaSize] = useState("0.3");
  const [boardShape, setBoardShape] = useState("rectangular");

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || analysis.key_components || [];

  const generatePlacement = async () => {
    setLoading(true);
    setResult("");

    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Components: ${JSON.stringify(components)}, Power: ${analysis.power_estimate || "unknown"}, Topology: ${analysis.topology || "unknown"}`;

    try {
      await streamChat({
        messages: [{
          role: "user",
          content: `You are CoPilot, a PCB layout and placement engineer. Generate an optimal component placement and routing strategy.

Board specs: trace width ${traceWidth}mm, via size ${viaSize}mm, shape: ${boardShape}

Provide in this EXACT format:

## Board Dimensions
| Parameter | Value | Justification |
|---|---|---|
| Width | ... mm | ... |
| Height | ... mm | ... |
| Area | ... mm² | ... |
| Shape | ${boardShape} | ... |

## Component Placement Strategy

### Placement Zones (ASCII Art)
\`\`\`
Create an ASCII art board layout (at least 20 chars wide) showing:
- Component zones labeled [POWER], [CONTROL], [IO], [SENSOR], etc.
- Connector positions along edges
- Keep-out zones marked with XXX
- Ground plane breaks (if any)
- Mounting hole positions (⊙)
\`\`\`

### Placement Rules Applied
| Rule | Rationale |
|---|---|
| Power components near input connector | Short high-current paths |
| Decoupling caps within 3mm of IC pins | Effective noise suppression |
| ... | ... |

## Component Placement Table
| Ref | Component | X (mm) | Y (mm) | Layer | Rotation | Zone |
|---|---|---|---|---|---|---|
| U1 | ... | ... | ... | Top | 0° | Control |
| ... | ... | ... | ... | ... | ... | ... |

## Critical Routing
| Net | Type | Width (mm) | Layer | Priority | Notes |
|---|---|---|---|---|---|
| VCC | Power | ... | ... | 1 | Wide trace, via stitching |
| GND | Power plane | Plane | ... | 1 | Continuous pour |
| CLK | Signal | ... | ... | 2 | Length matched |
| ... | ... | ... | ... | ... | ... |

## Routing Strategy
1. **Power Distribution**: How power planes/traces are routed
2. **Signal Routing**: Priority order, impedance requirements
3. **Return Path**: Ground plane integrity, split plane management
4. **Thermal Management**: Copper pours, thermal vias, relief patterns

## Copper Pour Strategy
| Layer | Pour Type | Net | Purpose |
|---|---|---|---|
| L1 (Top) | ... | ... | ... |
| L2 (Bottom) | ... | ... | ... |

## Design Metrics
| Metric | Value | Target | Status |
|---|---|---|---|
| Board area utilization | ...% | <70% | ... |
| Routing completion | ...% | 100% | ... |
| Via count | ... | Minimize | ... |
| Longest trace | ... mm | <50mm | ... |

Context: ${context}`,
        }],
        onDelta: (chunk) => setResult((p) => p + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Placement generation failed");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Trace Width</p>
          <Select value={traceWidth} onValueChange={setTraceWidth}>
            <SelectTrigger className="h-8 text-xs bg-background border-border"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["0.1", "0.15", "0.2", "0.25", "0.3", "0.5", "1.0"].map(v => (
                <SelectItem key={v} value={v} className="text-xs">{v}mm</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Via Size</p>
          <Select value={viaSize} onValueChange={setViaSize}>
            <SelectTrigger className="h-8 text-xs bg-background border-border"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["0.2", "0.25", "0.3", "0.4", "0.6"].map(v => (
                <SelectItem key={v} value={v} className="text-xs">{v}mm</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Board Shape</p>
          <Select value={boardShape} onValueChange={setBoardShape}>
            <SelectTrigger className="h-8 text-xs bg-background border-border"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[{ v: "rectangular", l: "Rectangular" }, { v: "circular", l: "Circular" }, { v: "l-shaped", l: "L-Shaped" }, { v: "irregular", l: "Irregular" }].map(s => (
                <SelectItem key={s.v} value={s.v} className="text-xs">{s.l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={generatePlacement} disabled={loading} className="gap-2">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
        {loading ? "Generating Placement & Routing..." : "Generate Placement & Routing"}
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
