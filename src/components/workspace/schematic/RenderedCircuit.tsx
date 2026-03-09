import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, ImageIcon, RefreshCw, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Props = {
  analysis: Record<string, any> | null;
  projectName: string;
};

export default function RenderedCircuit({ analysis, projectName }: Props) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [description, setDescription] = useState("");

  const generateImage = async () => {
    if (!analysis) {
      toast.error("No circuit analysis data available");
      return;
    }

    setLoading(true);
    try {
      // Extract topology name from various formats
      const topologyName = analysis.topology 
        || (typeof analysis.topology_suggestions?.[0] === 'string' 
            ? analysis.topology_suggestions[0] 
            : analysis.topology_suggestions?.[0]?.name)
        || "";

      const { data, error } = await supabase.functions.invoke("generate-circuit-image", {
        body: {
          components: analysis.components || [],
          connections: analysis.connections || [],
          topology: topologyName,
          projectName,
          voltageEstimate: analysis.voltage_estimate,
          powerEstimate: analysis.power_estimate,
          keyComponents: analysis.key_components || [],
          topologySuggestions: analysis.topology_suggestions || [],
          functionalBlocks: analysis.functional_blocks || [],
          designNotes: analysis.design_notes || [],
          safetyWarnings: analysis.safety_warnings || [],
          operatingConditions: analysis.operating_conditions || {},
          pinouts: analysis.pinouts || [],
          netlist: analysis.netlist || [],
        },
      });

      if (error) throw error;

      if (data?.error) {
        if (data.error.includes("Rate limited")) {
          toast.error("Rate limited — please wait a moment and try again");
        } else if (data.error.includes("credits")) {
          toast.error("AI credits exhausted. Add credits in Settings → Workspace → Usage.");
        } else {
          toast.error(data.error);
        }
        return;
      }

      if (data?.image_url) {
        setImageUrl(data.image_url);
        setDescription(data.description || "");
        toast.success("Circuit image generated");
      } else {
        toast.error("No image was generated");
      }
    } catch (e: any) {
      console.error("Generate circuit image error:", e);
      toast.error(e.message || "Failed to generate circuit image");
    } finally {
      setLoading(false);
    }
  };

  const downloadImage = () => {
    if (!imageUrl) return;
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `${projectName.replace(/\s+/g, "_")}_schematic.png`;
    a.click();
  };

  if (!analysis) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center">
        <ImageIcon className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
        <p className="text-sm text-muted-foreground">
          No analysis data available. Upload a circuit or run AI analysis first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!imageUrl && !loading && (
        <div className="bg-card border border-border rounded-xl p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
            <ImageIcon className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-1">AI Circuit Rendering</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Generate a professional schematic image from your circuit data using AI. 
              This creates a realistic EDA-style circuit diagram.
            </p>
          </div>
          <Button onClick={generateImage} className="gap-2">
            <ImageIcon className="h-4 w-4" /> Generate Circuit Image
          </Button>
        </div>
      )}

      {loading && (
        <div className="bg-card border border-border rounded-xl p-12 text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Generating circuit schematic image...</p>
          <p className="text-xs text-muted-foreground/60">This may take 10-30 seconds</p>
        </div>
      )}

      {imageUrl && !loading && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-primary" />
              AI-Generated Schematic
            </h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs h-7" onClick={generateImage}>
                <RefreshCw className="h-3 w-3" /> Regenerate
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs h-7" onClick={downloadImage}>
                <Download className="h-3 w-3" /> Download
              </Button>
            </div>
          </div>
          <div className="p-2 bg-white dark:bg-zinc-900">
            <img
              src={imageUrl}
              alt={`${projectName} circuit schematic`}
              className="w-full h-auto rounded-lg"
            />
          </div>
          {description && (
            <div className="px-4 py-2 border-t border-border">
              <p className="text-xs text-muted-foreground">{description}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
