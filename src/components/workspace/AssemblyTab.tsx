import { useState } from "react";
import { Wrench, ClipboardList, Package, Truck, Loader2, ExternalLink, Camera, Activity, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

import GuidedAssembly from "./assembly/GuidedAssembly";
import TestingMentor from "./assembly/TestingMentor";
import PhotoVerification from "./assembly/PhotoVerification";

type Props = { project: any; requirements?: any };

type BomItem = {
  name: string;
  value: string;
  package_type: string;
  quantity: number;
  estimated_cost: string;
  supplier: string;
  supplier_url?: string;
  alternatives?: string;
};

export default function AssemblyTab({ project, requirements }: Props) {
  const [subTab, setSubTab] = useState("guide");
  const [bom, setBom] = useState<BomItem[]>([]);
  const [bomLoading, setBomLoading] = useState(false);
  const [mfgData, setMfgData] = useState("");
  const [mfgLoading, setMfgLoading] = useState(false);

  const analysis = requirements?.ai_analysis as Record<string, any> | null;
  const components = analysis?.components || [];

  const generateBom = async () => {
    setBomLoading(true);
    setBom([]);
    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Components: ${JSON.stringify(components)}`;
    let raw = "";

    try {
      await streamChat({
        messages: [
          { role: "user", content: `You are ACDE, a hardware engineer AI. Generate a detailed Bill of Materials (BOM) for this circuit. Return ONLY a JSON array of objects with fields: name, value, package_type, quantity, estimated_cost (string with currency), supplier (e.g. Mouser, DigiKey, LCSC), supplier_url (real URL), alternatives (string of alternative parts). Be realistic with pricing.\n\nContext: ${context}` },
        ],
        onDelta: (chunk) => { raw += chunk; },
        onDone: () => {
          try {
            const jsonStr = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
            const parsed = JSON.parse(jsonStr);
            setBom(Array.isArray(parsed) ? parsed : []);
          } catch {
            toast.error("Failed to parse BOM data");
          }
          setBomLoading(false);
        },
      });
    } catch (e: any) {
      toast.error(e.message || "BOM generation failed");
      setBomLoading(false);
    }
  };

  const generateMfgFiles = async () => {
    setMfgLoading(true);
    setMfgData("");
    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Components: ${JSON.stringify(components)}`;

    try {
      await streamChat({
        messages: [
          { role: "user", content: `You are ACDE. Generate manufacturing preparation data for this circuit. Include: 1) Gerber file layer descriptions and specifications, 2) Pick-and-place file format (CSV) with component positions, 3) Manufacturing notes (board thickness, surface finish, solder mask color), 4) Assembly checklist, 5) Quality control test points. Format as structured markdown.\n\nContext: ${context}` },
        ],
        onDelta: (chunk) => setMfgData((p) => p + chunk),
        onDone: () => setMfgLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Manufacturing data generation failed");
      setMfgLoading(false);
    }
  };

  const totalCost = bom.reduce((sum, item) => {
    const num = parseFloat(item.estimated_cost?.replace(/[^0-9.]/g, "") || "0");
    return sum + num * (item.quantity || 1);
  }, 0);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Wrench className="h-5 w-5 text-primary" /> Assembly & Testing Mentor
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Guided assembly, testing protocols, and AI-powered inspection for your circuit.
        </p>

        <Tabs value={subTab} onValueChange={setSubTab}>
          <TabsList className="bg-secondary/50 mb-4">
            <TabsTrigger value="guide" className="gap-1.5 text-xs">
              <ListChecks className="h-3.5 w-3.5" /> Assembly Guide
            </TabsTrigger>
            <TabsTrigger value="bom" className="gap-1.5 text-xs">
              <ClipboardList className="h-3.5 w-3.5" /> BOM
            </TabsTrigger>
            <TabsTrigger value="testing" className="gap-1.5 text-xs">
              <Activity className="h-3.5 w-3.5" /> Testing
            </TabsTrigger>
            <TabsTrigger value="inspect" className="gap-1.5 text-xs">
              <Camera className="h-3.5 w-3.5" /> Photo Inspect
            </TabsTrigger>
            <TabsTrigger value="mfg" className="gap-1.5 text-xs">
              <Truck className="h-3.5 w-3.5" /> Manufacturing
            </TabsTrigger>
          </TabsList>

          <TabsContent value="guide" className="mt-0">
            <GuidedAssembly project={project} requirements={requirements} />
          </TabsContent>

          <TabsContent value="bom" className="mt-0 space-y-4">
            {bom.length === 0 && !bomLoading && (
              <div className="text-center py-8">
                <ClipboardList className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-3">Generate a complete parts list with supplier links and pricing.</p>
                <Button onClick={generateBom} size="sm" className="gap-1.5">
                  <ClipboardList className="h-3.5 w-3.5" /> Generate BOM
                </Button>
              </div>
            )}
            {bomLoading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-6 justify-center">
                <Loader2 className="h-4 w-4 animate-spin" /> Generating bill of materials...
              </div>
            )}
            {bom.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold">{bom.length} Components</h3>
                  <span className="text-sm font-medium text-primary">Est. Total: ${totalCost.toFixed(2)}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground text-xs">
                        <th className="text-left py-2 pr-3">Component</th>
                        <th className="text-left py-2 pr-3">Value</th>
                        <th className="text-left py-2 pr-3">Package</th>
                        <th className="text-center py-2 pr-3">Qty</th>
                        <th className="text-right py-2 pr-3">Unit Cost</th>
                        <th className="text-left py-2">Supplier</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bom.map((item, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td className="py-2 pr-3 font-medium">{item.name}</td>
                          <td className="py-2 pr-3 text-muted-foreground">{item.value}</td>
                          <td className="py-2 pr-3 text-muted-foreground">{item.package_type}</td>
                          <td className="py-2 pr-3 text-center">{item.quantity}</td>
                          <td className="py-2 pr-3 text-right">{item.estimated_cost}</td>
                          <td className="py-2">
                            {item.supplier_url ? (
                              <a href={item.supplier_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                                {item.supplier} <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : item.supplier}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="testing" className="mt-0">
            <TestingMentor project={project} requirements={requirements} />
          </TabsContent>

          <TabsContent value="inspect" className="mt-0">
            <PhotoVerification project={project} />
          </TabsContent>

          <TabsContent value="mfg" className="mt-0 space-y-4">
            {!mfgData && !mfgLoading && (
              <div className="text-center py-8">
                <Truck className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-3">Generate Gerber specs, pick-and-place data, and manufacturing notes.</p>
                <Button onClick={generateMfgFiles} size="sm" className="gap-1.5">
                  <Truck className="h-3.5 w-3.5" /> Generate Manufacturing Files
                </Button>
              </div>
            )}
            {mfgLoading && !mfgData && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-6 justify-center">
                <Loader2 className="h-4 w-4 animate-spin" /> Generating manufacturing data...
              </div>
            )}
            {mfgData && (
              <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground">
                <ReactMarkdown>{mfgData}</ReactMarkdown>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
