import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  CircuitBoard, ArrowLeft, FileImage, Loader2,
  Check, Cpu, Zap, AlertCircle, ShieldAlert, Package
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type AnalysisResult = {
  project_name: string;
  components: { name: string; value: string; package?: string; quantity: number }[];
  connections: { from: string; to: string; net_name?: string }[];
  topology: string;
  voltage_estimate: string;
  current_estimate: string;
  power_estimate: string;
  scale_category: string;
  risk_level: string;
  industry_sectors: string[];
  confidence: number;
  safety_warnings: string[];
  description: string;
  suggestions: string[];
};

const STAGES = [
  "Uploading image to AI vision...",
  "Identifying components...",
  "Tracing connections & topology...",
  "Generating analysis report...",
];

export default function UploadPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [stage, setStage] = useState(0);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [creating, setCreating] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith("image/")) {
      setFile(f);
      setPreview(URL.createObjectURL(f));
    }
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      setPreview(URL.createObjectURL(f));
    }
  };

  const fileToBase64 = (f: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(",")[1]); // strip data:...;base64, prefix
      };
      reader.onerror = reject;
      reader.readAsDataURL(f);
    });

  const processImage = async () => {
    if (!file) return;
    setProcessing(true);
    setStage(0);
    setAnalysis(null);

    try {
      // Stage 0: uploading
      const base64 = await fileToBase64(file);
      setStage(1);

      // Stage 1-2: AI processing (happens server-side)
      const stageTimer = setInterval(() => {
        setStage((s) => Math.min(s + 1, STAGES.length - 1));
      }, 2500);

      const { data, error } = await supabase.functions.invoke("analyze-circuit-image", {
        body: { image_base64: base64, mime_type: file.type },
      });

      clearInterval(stageTimer);

      if (error) throw new Error(error.message || "Analysis failed");
      if (data?.error) throw new Error(data.error);

      setStage(STAGES.length);
      setAnalysis(data as AnalysisResult);
    } catch (err: any) {
      toast.error(err.message || "Failed to analyze image");
    } finally {
      setProcessing(false);
    }
  };

  const createProject = async () => {
    if (!analysis || !user) return;
    setCreating(true);
    try {
      const { data: project, error } = await supabase
        .from("projects")
        .insert({
          name: analysis.project_name,
          description: analysis.description,
          user_id: user.id,
          scale_category: analysis.scale_category as any,
          risk_level: analysis.risk_level as any,
          industry_sectors: analysis.industry_sectors,
          status: "designing",
        })
        .select()
        .single();

      if (error) throw error;

      // Save requirements
      await supabase.from("project_requirements").insert({
        project_id: project.id,
        requirements_json: {
          source: "image_upload",
          components: analysis.components,
          connections: analysis.connections,
          topology: analysis.topology,
          suggestions: analysis.suggestions,
        },
        ai_analysis: analysis,
        topology_selected: analysis.topology,
      });

      toast.success("Project created from image analysis!");
      navigate(`/projects/${project.id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to create project");
    } finally {
      setCreating(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setAnalysis(null);
    setStage(0);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="h-14 border-b border-border flex items-center px-6 gap-4">
        <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <CircuitBoard className="h-5 w-5 text-primary" />
        <span className="font-semibold">Upload & Reverse Engineer</span>
      </header>

      <div className="container max-w-3xl mx-auto py-12 px-4">
        {!analysis ? (
          <>
            <h2 className="text-2xl font-bold mb-2">Upload Circuit Image</h2>
            <p className="text-muted-foreground mb-8">
              Upload any circuit diagram, hand-drawn sketch, or PCB photo. AI will extract components and connections.
            </p>

            {!preview ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="border-2 border-dashed border-border rounded-xl p-16 text-center hover:border-primary/30 transition-colors cursor-pointer"
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <FileImage className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="font-medium mb-1">Drop your circuit image here</p>
                <p className="text-sm text-muted-foreground">PNG, JPG — schematics, hand-drawn, PCB photos</p>
                <input id="file-input" type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </div>
            ) : (
              <div className="space-y-6">
                <div className="border border-border rounded-xl overflow-hidden bg-card">
                  <img src={preview} alt="Uploaded circuit" className="w-full object-contain max-h-80" />
                </div>

                {processing && (
                  <div className="bg-card border border-border rounded-xl p-6">
                    {STAGES.map((label, i) => (
                      <div key={label} className="flex items-center gap-3 py-2">
                        {i < stage ? (
                          <Check className="h-4 w-4 text-primary" />
                        ) : i === stage ? (
                          <Loader2 className="h-4 w-4 text-primary animate-spin" />
                        ) : (
                          <div className="h-4 w-4 rounded-full border border-muted-foreground/30" />
                        )}
                        <span className={`text-sm ${i <= stage ? "text-foreground" : "text-muted-foreground"}`}>
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-3">
                  <Button variant="outline" onClick={reset} disabled={processing}>
                    Choose Different Image
                  </Button>
                  <Button onClick={processImage} disabled={processing} className="glow-primary">
                    {processing ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</>
                    ) : (
                      <><Cpu className="mr-2 h-4 w-4" /> Analyze with AI</>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            {/* Summary header */}
            <div className="bg-card border border-primary/20 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Check className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">{analysis.project_name}</h2>
                  <p className="text-sm text-muted-foreground">{analysis.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                <div className="bg-secondary rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">Components</p>
                  <p className="text-xl font-bold font-mono text-primary">{analysis.components.length}</p>
                </div>
                <div className="bg-secondary rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">Connections</p>
                  <p className="text-xl font-bold font-mono text-primary">{analysis.connections.length}</p>
                </div>
                <div className="bg-secondary rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">Confidence</p>
                  <p className="text-xl font-bold font-mono text-primary">{analysis.confidence}%</p>
                </div>
                <div className="bg-secondary rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">Power</p>
                  <p className="text-xl font-bold font-mono text-primary">{analysis.power_estimate}</p>
                </div>
              </div>
            </div>

            {/* Components table */}
            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" /> Identified Components
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="text-left py-2 pr-4 font-medium">Component</th>
                      <th className="text-left py-2 pr-4 font-medium">Value</th>
                      <th className="text-left py-2 pr-4 font-medium">Package</th>
                      <th className="text-right py-2 font-medium">Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.components.map((c, i) => (
                      <tr key={i} className="border-b border-border/50">
                        <td className="py-2 pr-4 font-medium">{c.name}</td>
                        <td className="py-2 pr-4 font-mono text-muted-foreground">{c.value}</td>
                        <td className="py-2 pr-4 text-muted-foreground">{c.package || "—"}</td>
                        <td className="py-2 text-right font-mono">{c.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Safety warnings */}
            {analysis.safety_warnings.length > 0 && (
              <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-5">
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2 text-destructive">
                  <ShieldAlert className="h-4 w-4" /> Safety Warnings
                </h3>
                <ul className="space-y-1.5">
                  {analysis.safety_warnings.map((w, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <AlertCircle className="h-3.5 w-3.5 mt-0.5 text-destructive/60 shrink-0" />
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={createProject} disabled={creating} className="glow-primary">
                {creating ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...</>
                ) : (
                  <><Zap className="mr-2 h-4 w-4" /> Create Project from Analysis</>
                )}
              </Button>
              <Button variant="outline" onClick={reset}>
                Upload Different Image
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
