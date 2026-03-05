import { useState } from "react";
import { Package, Loader2, Factory, Grid3X3, FileText, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

type SubView = "gerber" | "panelization" | "fabquote";

export default function ManufacturingPackage({ project, requirements }: Props) {
  const [subView, setSubView] = useState<SubView>("gerber");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Record<SubView, string>>({ gerber: "", panelization: "", fabquote: "" });
  const [quantity, setQuantity] = useState("10");

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || analysis.key_components || [];
  const context = `Project: "${project.name}", Scale: ${project.scale_category}, Components: ${JSON.stringify(components)}, Power: ${analysis.power_estimate || "unknown"}`;

  const generate = async (view: SubView) => {
    setLoading(true);
    setResult((p) => ({ ...p, [view]: "" }));

    const prompts: Record<SubView, string> = {
      gerber: `You are CoPilot, a PCB manufacturing expert. Generate a complete Gerber file specification package.

Provide in this EXACT format:

## Gerber Layer Files
| File | Layer | Extension | Description |
|---|---|---|---|
| Top Copper | L1 | .GTL | Component side copper |
| Bottom Copper | L2 | .GBL | Solder side copper |
| Top Solder Mask | - | .GTS | ... |
| Bottom Solder Mask | - | .GBS | ... |
| Top Silkscreen | - | .GTO | ... |
| Bottom Silkscreen | - | .GBO | ... |
| Board Outline | - | .GKO | ... |
| Top Paste | - | .GTP | ... |
| Bottom Paste | - | .GBP | ... |

## NC Drill Files
| File | Type | Description |
|---|---|---|
| .DRL | Plated through-holes | ... |
| .DRL | Non-plated holes | ... |

## Pick-and-Place File (CSV Format)
| Column | Description | Example |
|---|---|---|
| Designator | Component reference | R1 |
| Mid X | Center X position (mm) | 25.400 |
| Mid Y | Center Y position (mm) | 12.700 |
| Rotation | Placement angle | 90 |
| Layer | Top/Bottom | Top |
| Value | Component value | 10kΩ |
| Package | Footprint | 0402 |

## Fabrication Notes
Provide detailed fab notes including: board dimensions, layer count, material, thickness, copper weight, surface finish, solder mask color, silkscreen color, minimum trace/space, minimum drill, impedance control requirements, and special instructions.

## Assembly Notes
Provide detailed assembly notes including: solder paste type, reflow profile, component placement sequence, selective soldering requirements, and conformal coating (if applicable).

Context: ${context}`,

      panelization: `You are CoPilot, a PCB panelization expert. Design an optimal panel layout for production.

Quantity: ${quantity} boards

Provide in this EXACT format:

## Panel Design
| Parameter | Value |
|---|---|
| Panel Size | ... × ... mm |
| Boards per Panel | ... |
| Array Layout | ... × ... |
| Utilization | ...% |
| Panel Thickness | ... mm |

## Panel Layout (ASCII)
\`\`\`
Create an ASCII art representation of the panel layout showing:
- Board positions
- Tooling holes (⊙)
- Fiducial marks (◎)
- V-score lines (----)
- Tab routes if applicable
- Rail areas
\`\`\`

## Tooling Features
| Feature | Quantity | Size | Position |
|---|---|---|---|
| Tooling holes | ... | ... mm dia | Corners |
| Fiducial marks | ... | ... mm pad | ... |
| Test coupons | ... | ... | ... |

## De-paneling Method
| Method | Description | Pros | Cons |
|---|---|---|---|
| V-Score | ... | ... | ... |
| Tab Route | ... | ... | ... |
| Recommended | ... | ... | ... |

## Panel Cost Analysis
| Item | Per Panel | Per Board |
|---|---|---|
| Raw panel | ... | ... |
| De-paneling | ... | ... |
| Handling | ... | ... |
| **Total** | ... | ... |

Context: ${context}`,

      fabquote: `You are CoPilot, a PCB procurement expert. Generate a fabrication house comparison for this design.

Quantity: ${quantity} boards

Provide in this EXACT format:

## Fab House Comparison
| Fab House | Region | Min Trace | Min Drill | Max Layers | Lead Time | Estimated Cost (${quantity} pcs) |
|---|---|---|---|---|---|---|
| JLCPCB | China | 0.1mm | 0.2mm | 20 | 3-5 days | $... |
| PCBWay | China | 0.1mm | 0.2mm | 14 | 3-5 days | $... |
| OSH Park | USA | 0.15mm | 0.25mm | 6 | 5-12 days | $... |
| Advanced Circuits | USA | 0.1mm | 0.2mm | 24 | 1-5 days | $... |
| Eurocircuits | Europe | 0.1mm | 0.2mm | 16 | 3-7 days | $... |
| ALLPCB | China | 0.1mm | 0.15mm | 32 | 2-4 days | $... |

## Recommended Fab House
Based on your project requirements (scale: ${project.scale_category}), recommend the best option with justification.

## Assembly Service Comparison
| Service | SMD | Through-hole | BGA | Min Size | Lead Time | Est. Cost (${quantity} pcs) |
|---|---|---|---|---|---|---|
| JLCPCB SMT | ✅ | ✅ | ✅ | 0201 | 3-5 days | $... |
| PCBWay Assembly | ✅ | ✅ | ✅ | 0201 | 3-7 days | $... |
| MacroFab | ✅ | ✅ | ✅ | 0402 | 5-10 days | $... |

## Total Production Cost Estimate
| Phase | Cost (${quantity} pcs) | Per Unit |
|---|---|---|
| PCB fabrication | $... | $... |
| Components (BOM) | $... | $... |
| Assembly | $... | $... |
| Testing | $... | $... |
| Shipping | $... | $... |
| **Total** | **$...** | **$...** |

## Order Checklist
- [ ] Gerber files verified (DRC clean)
- [ ] BOM finalized with alternates
- [ ] Pick-and-place file generated
- [ ] Assembly drawing reviewed
- [ ] Panelization approved
- [ ] Impedance requirements communicated
- [ ] Special instructions noted

Context: ${context}`,
    };

    try {
      await streamChat({
        messages: [{ role: "user", content: prompts[view] }],
        onDelta: (chunk) => setResult((p) => ({ ...p, [view]: (p[view] || "") + chunk })),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
      setLoading(false);
    }
  };

  const views: { id: SubView; label: string; icon: React.ElementType; desc: string }[] = [
    { id: "gerber", label: "Gerber & Files", icon: FileText, desc: "Generate manufacturing file specifications" },
    { id: "panelization", label: "Panelization", icon: Grid3X3, desc: "Optimize panel layout for production" },
    { id: "fabquote", label: "Fab Quote", icon: DollarSign, desc: "Compare fab houses and get cost estimates" },
  ];

  return (
    <div className="space-y-5">
      {/* Quantity selector */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground font-medium">Production Quantity:</span>
        <Select value={quantity} onValueChange={setQuantity}>
          <SelectTrigger className="w-32 h-8 text-xs bg-secondary border-border">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["5", "10", "25", "50", "100", "250", "500", "1000", "5000", "10000"].map(q => (
              <SelectItem key={q} value={q} className="text-xs">{q} boards</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* View selector cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {views.map((v) => {
          const hasData = !!result[v.id];
          return (
            <button
              key={v.id}
              onClick={() => setSubView(v.id)}
              className={`text-left p-4 rounded-lg border transition-all ${
                subView === v.id
                  ? "border-primary bg-primary/5"
                  : "border-border bg-secondary/30 hover:border-primary/50"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <v.icon className={`h-4 w-4 ${subView === v.id ? "text-primary" : "text-muted-foreground"}`} />
                <span className="text-sm font-medium">{v.label}</span>
                {hasData && <span className="ml-auto text-[10px] text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">Ready</span>}
              </div>
              <p className="text-[11px] text-muted-foreground">{v.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Generate button */}
      <Button onClick={() => generate(subView)} disabled={loading} className="gap-2">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
        {loading ? "Generating..." : `Generate ${views.find(v => v.id === subView)?.label}`}
      </Button>

      {/* Result */}
      {result[subView] && (
        <div className="bg-secondary/30 border border-border rounded-xl p-5">
          <div className="assembly-guide max-w-none text-sm text-foreground">
            <ReactMarkdown>{result[subView]}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
