import { Bug, Search, Zap, ThermometerSun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Props = { project: any };

export default function DebugTab({ project }: Props) {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Bug className="h-5 w-5 text-primary" /> Debug Assistant
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          Describe a problem with your circuit and get AI-powered troubleshooting guidance.
        </p>

        <Textarea
          placeholder="Describe the issue you're experiencing... (e.g., 'My circuit heats up after 5 minutes of operation' or 'The output voltage drops under load')"
          className="min-h-[120px] bg-secondary border-border resize-none mb-4"
        />

        <Button disabled className="glow-primary gap-2">
          <Search className="h-4 w-4" /> Diagnose Issue
        </Button>
      </div>

      {/* Common debug categories */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { icon: Zap, title: "Electrical Issues", desc: "Short circuits, open circuits, incorrect voltage/current" },
          { icon: ThermometerSun, title: "Thermal Issues", desc: "Overheating, thermal runaway, inadequate cooling" },
          { icon: Bug, title: "Signal Issues", desc: "Noise, oscillation, timing, interference" },
        ].map((cat) => (
          <div key={cat.title} className="bg-card border border-border rounded-xl p-4 hover:border-primary/20 transition-colors cursor-pointer">
            <cat.icon className="h-5 w-5 text-primary mb-2" />
            <h4 className="font-medium text-sm">{cat.title}</h4>
            <p className="text-xs text-muted-foreground mt-1">{cat.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
