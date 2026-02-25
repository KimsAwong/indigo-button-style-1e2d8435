import { useState } from "react";
import { Layout, Layers, Grid3X3, Ruler, Loader2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

export default function PcbLayoutTab({ project, requirements }: Props) {
  const [loading, setLoading] = useState(false);
  const [layoutData, setLayoutData] = useState("");
  const [layers, setLayers] = useState("2");
  const [traceWidth, setTraceWidth] = useState("0.25");
  const [viaSize, setViaSize] = useState("0.3");

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || [];

  const generateLayout = async () => {
    setLoading(true);
    setLayoutData("");
    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Components: ${JSON.stringify(components)}, Topology: ${analysis.topology || "unknown"}, Power: ${analysis.power_estimate || "unknown"}`;

    try {
      await streamChat({
        messages: [
          {
            role: "user",
            content: `You are ACDE, a PCB layout engineer AI. Generate a detailed PCB layout plan for this circuit.

Board specs: ${layers}-layer, trace width ${traceWidth}mm, via size ${viaSize}mm

Provide:
1. **Board Dimensions**: Recommended size with justification
2. **Layer Stack-up**: What goes on each layer (signal, ground, power planes)
3. **Component Placement**: ASCII art or description of optimal placement with coordinates
4. **Critical Routing**: Key signal paths, power distribution strategy, ground plane design
5. **Thermal Considerations**: Heat dissipation zones, copper pours, thermal vias
6. **Design Rule Check**: Clearance, creepage distances for the voltage/current levels
7. **EMI/EMC Notes**: Shielding, filtering, trace length matching if applicable
8. **Manufacturing Notes**: Minimum feature sizes, recommended surface finish

Context: ${context}`,
          },
        ],
        onDelta: (chunk) => setLayoutData((p) => p + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Layout generation failed");
      setLoading(false);
    }
  };

  const specs = [
    { icon: Layers, label: "Layers", value: `${layers}-layer`, setter: setLayers, options: [{ v: "1", l: "1-layer" }, { v: "2", l: "2-layer" }, { v: "4", l: "4-layer" }, { v: "6", l: "6-layer" }] },
    { icon: Grid3X3, label: "Trace Width", value: `${traceWidth}mm`, setter: setTraceWidth, options: [{ v: "0.15", l: "0.15mm" }, { v: "0.25", l: "0.25mm" }, { v: "0.5", l: "0.5mm" }, { v: "1.0", l: "1.0mm" }] },
    { icon: Layout, label: "Via Size", value: `${viaSize}mm`, setter: setViaSize, options: [{ v: "0.2", l: "0.2mm" }, { v: "0.3", l: "0.3mm" }, { v: "0.4", l: "0.4mm" }, { v: "0.6", l: "0.6mm" }] },
  ];

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Layout className="h-5 w-5 text-primary" /> PCB Layout
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          AI-assisted PCB placement, routing, and design rule verification.
        </p>

        {/* Board spec selectors */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {specs.map((spec) => (
            <div key={spec.label} className="bg-secondary border border-border rounded-xl p-4">
              <spec.icon className="h-4 w-4 text-primary mb-2" />
              <p className="text-xs text-muted-foreground mb-2">{spec.label}</p>
              <Select value={spec.value.replace("mm", "").replace("-layer", "")} onValueChange={spec.setter}>
                <SelectTrigger className="h-8 text-sm bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {spec.options.map((opt) => (
                    <SelectItem key={opt.v} value={opt.v}>{opt.l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>

        <Button onClick={generateLayout} disabled={loading} className="glow-primary gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Grid3X3 className="h-4 w-4" />}
          {loading ? "Generating Layout..." : "Generate PCB Layout"}
        </Button>
      </div>

      {/* Layout result */}
      {layoutData && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Layout className="h-4 w-4 text-primary" /> PCB Layout Plan
          </h3>
          <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground">
            <ReactMarkdown>{layoutData}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
