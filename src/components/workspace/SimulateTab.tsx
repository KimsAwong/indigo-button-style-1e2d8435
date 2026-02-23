import { Activity, Play, Square, BarChart3, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = { project: any };

export default function SimulateTab({ project }: Props) {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" /> Circuit Simulation
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          Run SPICE-like simulations to verify your design before building.
        </p>

        {/* Simulation viewport placeholder */}
        <div className="bg-secondary border border-border rounded-lg aspect-[16/9] flex flex-col items-center justify-center text-muted-foreground">
          <BarChart3 className="h-12 w-12 mb-3 opacity-40" />
          <p className="text-sm font-medium">Simulation Viewport</p>
          <p className="text-xs mt-1">Configure parameters below to run your first simulation</p>
        </div>

        <div className="flex gap-3 mt-4">
          <Button disabled className="gap-2">
            <Play className="h-4 w-4" /> Run Simulation
          </Button>
          <Button variant="outline" disabled className="gap-2">
            <Settings2 className="h-4 w-4" /> Parameters
          </Button>
        </div>
      </div>

      {/* Simulation types */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { title: "DC Analysis", desc: "Sweep DC operating points" },
          { title: "AC Analysis", desc: "Frequency response & Bode plots" },
          { title: "Transient", desc: "Time-domain waveform analysis" },
        ].map((sim) => (
          <div key={sim.title} className="bg-card border border-border rounded-xl p-4 hover:border-primary/20 transition-colors cursor-pointer">
            <h4 className="font-medium text-sm">{sim.title}</h4>
            <p className="text-xs text-muted-foreground mt-1">{sim.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
