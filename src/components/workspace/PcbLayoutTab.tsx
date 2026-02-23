import { Layout, Layers, Grid3X3, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = { project: any };

export default function PcbLayoutTab({ project }: Props) {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Layout className="h-5 w-5 text-primary" /> PCB Layout
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          Design your printed circuit board layout with AI-assisted placement and routing.
        </p>

        {/* PCB viewport placeholder */}
        <div className="bg-secondary border border-border rounded-lg aspect-square max-h-[400px] flex flex-col items-center justify-center text-muted-foreground bg-grid-pattern">
          <Grid3X3 className="h-12 w-12 mb-3 opacity-40" />
          <p className="text-sm font-medium">PCB Editor</p>
          <p className="text-xs mt-1">Schematic-to-PCB conversion will appear here</p>
        </div>
      </div>

      {/* Board specs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: Layers, label: "Layers", value: "2-layer" },
          { icon: Ruler, label: "Board Size", value: "Auto" },
          { icon: Grid3X3, label: "Trace Width", value: "0.25mm" },
          { icon: Layout, label: "Via Size", value: "0.3mm" },
        ].map((spec) => (
          <div key={spec.label} className="bg-card border border-border rounded-xl p-4">
            <spec.icon className="h-4 w-4 text-primary mb-2" />
            <p className="text-xs text-muted-foreground">{spec.label}</p>
            <p className="text-sm font-medium font-mono">{spec.value}</p>
          </div>
        ))}
      </div>

      <Button disabled className="glow-primary">Generate PCB Layout</Button>
    </div>
  );
}
