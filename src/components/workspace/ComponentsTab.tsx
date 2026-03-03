import { useState } from "react";
import { Cpu, Search, ThermometerSun, RefreshCw } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import PartSelector from "./components/PartSelector";
import DeratingAnalyzer from "./components/DeratingAnalyzer";
import SubstitutionEngine from "./components/SubstitutionEngine";

type Props = { project: any; requirements?: any };

const SUB_TABS = [
  { value: "select", label: "Part Selection", icon: Search },
  { value: "derating", label: "Derating Analysis", icon: ThermometerSun },
  { value: "substitute", label: "Substitution", icon: RefreshCw },
];

export default function ComponentsTab({ project, requirements }: Props) {
  const [subTab, setSubTab] = useState("select");

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Cpu className="h-5 w-5 text-primary" /> Component Intelligence
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          AI-powered part selection, derating verification, and intelligent substitution with multi-source availability.
        </p>

        <Tabs value={subTab} onValueChange={setSubTab}>
          <TabsList className="bg-secondary/50 mb-5">
            {SUB_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5 text-xs">
                <tab.icon className="h-3.5 w-3.5" /> {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="select" className="mt-0">
            <PartSelector project={project} requirements={requirements} />
          </TabsContent>
          <TabsContent value="derating" className="mt-0">
            <DeratingAnalyzer project={project} requirements={requirements} />
          </TabsContent>
          <TabsContent value="substitute" className="mt-0">
            <SubstitutionEngine project={project} requirements={requirements} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
