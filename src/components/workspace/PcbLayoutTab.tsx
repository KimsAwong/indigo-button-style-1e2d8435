import { useState } from "react";
import { Layout, Layers, MapPin, ShieldCheck, Package } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import StackupDesigner from "./pcb/StackupDesigner";
import PlacementRouter from "./pcb/PlacementRouter";
import DfmChecker from "./pcb/DfmChecker";
import ManufacturingPackage from "./pcb/ManufacturingPackage";

type Props = { project: any; requirements?: any };

const SUB_TABS = [
  { value: "stackup", label: "Stackup", icon: Layers },
  { value: "placement", label: "Placement & Routing", icon: MapPin },
  { value: "dfm", label: "DFM Check", icon: ShieldCheck },
  { value: "manufacturing", label: "Manufacturing", icon: Package },
];

export default function PcbLayoutTab({ project, requirements }: Props) {
  const [subTab, setSubTab] = useState("stackup");

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Layout className="h-5 w-5 text-primary" /> PCB Engineering
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Layer stackup design, component placement, DFM analysis, and manufacturing package generation.
        </p>

        <Tabs value={subTab} onValueChange={setSubTab}>
          <TabsList className="bg-secondary/50 mb-5">
            {SUB_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5 text-xs">
                <tab.icon className="h-3.5 w-3.5" /> {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="stackup" className="mt-0">
            <StackupDesigner project={project} requirements={requirements} />
          </TabsContent>
          <TabsContent value="placement" className="mt-0">
            <PlacementRouter project={project} requirements={requirements} />
          </TabsContent>
          <TabsContent value="dfm" className="mt-0">
            <DfmChecker project={project} requirements={requirements} />
          </TabsContent>
          <TabsContent value="manufacturing" className="mt-0">
            <ManufacturingPackage project={project} requirements={requirements} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
