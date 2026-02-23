import { Wrench, Package, ClipboardList, Truck } from "lucide-react";

type Props = { project: any };

export default function AssemblyTab({ project }: Props) {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Wrench className="h-5 w-5 text-primary" /> Assembly Guide
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          Step-by-step construction instructions tailored to your experience level and available tools.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { icon: ClipboardList, title: "Bill of Materials", desc: "Complete parts list with supplier links and alternatives", disabled: true },
            { icon: Package, title: "Build Instructions", desc: "Multi-method guides: breadboard, perfboard, or PCB", disabled: true },
            { icon: Truck, title: "Manufacturing Files", desc: "Gerber files, pick-and-place, and BOM for PCB fabrication", disabled: true },
          ].map((item) => (
            <div key={item.title} className="bg-secondary border border-border rounded-xl p-5 flex flex-col items-center text-center opacity-70">
              <item.icon className="h-8 w-8 text-primary/40 mb-3" />
              <h4 className="font-medium text-sm mb-1">{item.title}</h4>
              <p className="text-xs text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
