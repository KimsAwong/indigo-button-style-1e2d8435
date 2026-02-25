import { useState } from "react";
import { Wrench, Package, ClipboardList, Truck, Loader2, ExternalLink, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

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
  const [bom, setBom] = useState<BomItem[]>([]);
  const [bomLoading, setBomLoading] = useState(false);
  const [buildGuide, setBuildGuide] = useState("");
  const [buildLoading, setBuildLoading] = useState(false);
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

  const generateBuildGuide = async () => {
    setBuildLoading(true);
    setBuildGuide("");
    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Components: ${JSON.stringify(components)}`;

    try {
      await streamChat({
        messages: [
          { role: "user", content: `You are ACDE. Generate multi-method construction instructions for this circuit. Include: 1) Breadboard prototype steps, 2) Perfboard assembly steps, 3) Professional PCB assembly notes. Include safety precautions and required tools for each method.\n\nContext: ${context}` },
        ],
        onDelta: (chunk) => setBuildGuide((p) => p + chunk),
        onDone: () => setBuildLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Build guide generation failed");
      setBuildLoading(false);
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
          <Wrench className="h-5 w-5 text-primary" /> Assembly & Manufacturing
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          Generate parts lists, build instructions, and manufacturing files for your circuit.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={generateBom}
            disabled={bomLoading}
            className="bg-secondary border border-border rounded-xl p-5 flex flex-col items-center text-center hover:border-primary/40 transition-colors disabled:opacity-50"
          >
            {bomLoading ? <Loader2 className="h-8 w-8 text-primary animate-spin mb-3" /> : <ClipboardList className="h-8 w-8 text-primary mb-3" />}
            <h4 className="font-medium text-sm mb-1">Bill of Materials</h4>
            <p className="text-xs text-muted-foreground">Complete parts list with supplier links and pricing</p>
          </button>

          <button
            onClick={generateBuildGuide}
            disabled={buildLoading}
            className="bg-secondary border border-border rounded-xl p-5 flex flex-col items-center text-center hover:border-primary/40 transition-colors disabled:opacity-50"
          >
            {buildLoading ? <Loader2 className="h-8 w-8 text-primary animate-spin mb-3" /> : <Package className="h-8 w-8 text-primary mb-3" />}
            <h4 className="font-medium text-sm mb-1">Build Instructions</h4>
            <p className="text-xs text-muted-foreground">Multi-method guides: breadboard, perfboard, or PCB</p>
          </button>

          <button
            onClick={generateMfgFiles}
            disabled={mfgLoading}
            className="bg-secondary border border-border rounded-xl p-5 flex flex-col items-center text-center hover:border-primary/40 transition-colors disabled:opacity-50"
          >
            {mfgLoading ? <Loader2 className="h-8 w-8 text-primary animate-spin mb-3" /> : <Truck className="h-8 w-8 text-primary mb-3" />}
            <h4 className="font-medium text-sm mb-1">Manufacturing Files</h4>
            <p className="text-xs text-muted-foreground">Gerber specs, pick-and-place, and BOM for PCB fab</p>
          </button>
        </div>
      </div>

      {/* BOM Table */}
      {bom.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" /> Bill of Materials ({bom.length} items)
            </h3>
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

      {/* Build Guide */}
      {buildGuide && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" /> Build Instructions
          </h3>
          <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground">
            <ReactMarkdown>{buildGuide}</ReactMarkdown>
          </div>
        </div>
      )}

      {/* Manufacturing Data */}
      {mfgData && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Truck className="h-4 w-4 text-primary" /> Manufacturing Specifications
          </h3>
          <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground">
            <ReactMarkdown>{mfgData}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
