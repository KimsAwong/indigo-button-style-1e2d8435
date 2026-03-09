import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Layers, CircuitBoard, ImageIcon } from "lucide-react";
import BlockDiagram from "./BlockDiagram";
import DetailedSchematic from "./DetailedSchematic";
import RenderedCircuit from "./RenderedCircuit";

type Props = {
  project: any;
  analysis: Record<string, any> | null;
  onSchematicGenerated?: (url: string) => void;
  onVerificationComplete?: (result: any) => void;
};

export default function SchematicView({ project, analysis, onSchematicGenerated, onVerificationComplete }: Props) {
  const [view, setView] = useState("rendered");

  const components = analysis?.components || [];
  const connections = analysis?.connections || [];

  return (
    <div className="space-y-4">
      <Tabs value={view} onValueChange={setView}>
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="rendered" className="gap-1.5 text-xs">
            <ImageIcon className="h-3.5 w-3.5" /> Rendered
          </TabsTrigger>
          <TabsTrigger value="block" className="gap-1.5 text-xs">
            <Layers className="h-3.5 w-3.5" /> Block Diagram
          </TabsTrigger>
          <TabsTrigger value="detailed" className="gap-1.5 text-xs">
            <CircuitBoard className="h-3.5 w-3.5" /> Detailed Schematic
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rendered" className="mt-3">
          <RenderedCircuit 
            analysis={analysis} 
            projectName={project.name}
            onImageGenerated={onSchematicGenerated}
            onVerificationComplete={onVerificationComplete}
          />
        </TabsContent>

        <TabsContent value="block" className="mt-3">
          <BlockDiagram analysis={analysis} projectName={project.name} />
        </TabsContent>

        <TabsContent value="detailed" className="mt-3">
          <DetailedSchematic
            components={components}
            connections={connections}
            topology={analysis?.topology || analysis?.topology_suggestions?.[0]?.name || analysis?.topology_suggestions?.[0]}
            projectName={project.name}
            voltageEstimate={analysis?.voltage_estimate}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
