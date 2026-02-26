import { useState, useRef } from "react";
import { Camera, Upload, Loader2, CheckCircle, XCircle, AlertTriangle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Props = { project: any };

type InspectionResult = {
  overall_quality: string;
  confidence: number;
  solder_quality: { rating: number; issues: string[] };
  component_placement: { correct: string[]; suspect: string[]; missing: string[] };
  wiring: { rating: number; issues: string[] };
  safety_concerns: string[];
  suggestions: string[];
  detailed_notes: string;
  ready_for_power: boolean;
  pre_power_warnings: string[];
};

const QUALITY_CONFIG: Record<string, { color: string; icon: React.ElementType }> = {
  excellent: { color: "text-green-400", icon: CheckCircle },
  good: { color: "text-primary", icon: CheckCircle },
  fair: { color: "text-yellow-400", icon: AlertTriangle },
  poor: { color: "text-orange-400", icon: XCircle },
  critical: { color: "text-destructive", icon: XCircle },
};

export default function PhotoVerification({ project }: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  const analyzePhoto = async () => {
    if (!preview) return;
    setLoading(true);
    setResult(null);

    try {
      const base64 = preview.split(",")[1];
      const mimeMatch = preview.match(/data:(.*?);/);
      const mimeType = mimeMatch?.[1] || "image/png";

      const { data, error } = await supabase.functions.invoke("analyze-assembly-photo", {
        body: {
          image_base64: base64,
          mime_type: mimeType,
          project_context: `"${project.name}" - Scale: ${project.scale_category}, Risk: ${project.risk_level || "unknown"}`,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setResult(data as InspectionResult);
    } catch (e: any) {
      toast.error(e.message || "Photo analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const quality = result ? QUALITY_CONFIG[result.overall_quality] || QUALITY_CONFIG.fair : null;

  return (
    <div className="space-y-5">
      {/* Upload Area */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <Camera className="h-4 w-4 text-primary" /> Assembly Photo Inspection
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          Upload a photo of your assembled circuit and AI will inspect solder quality, component placement, and safety.
        </p>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />

        {!preview ? (
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full border-2 border-dashed border-border rounded-xl p-10 flex flex-col items-center gap-3 hover:border-primary/40 transition-colors"
          >
            <Upload className="h-10 w-10 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Click to upload or take a photo</span>
            <span className="text-xs text-muted-foreground">JPG, PNG up to 10MB</span>
          </button>
        ) : (
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-border">
              <img src={preview} alt="Assembly" className="w-full max-h-80 object-contain bg-black/20" />
            </div>
            <div className="flex gap-2">
              <Button onClick={analyzePhoto} disabled={loading} size="sm" className="gap-1.5 flex-1">
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                {loading ? "Inspecting..." : "Inspect Assembly"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => { setPreview(null); setResult(null); }}>
                Clear
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {result && quality && (
        <div className="space-y-4">
          {/* Overall Quality */}
          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <quality.icon className={`h-5 w-5 ${quality.color}`} />
                <h3 className="text-sm font-semibold capitalize">{result.overall_quality} Quality</h3>
              </div>
              <span className="text-xs text-muted-foreground">Confidence: {result.confidence}%</span>
            </div>

            {/* Ready for power */}
            <div className={`p-3 rounded-lg mb-4 ${result.ready_for_power ? "bg-green-500/10 border border-green-500/30" : "bg-destructive/10 border border-destructive/30"}`}>
              <div className="flex items-center gap-2 text-sm font-medium">
                {result.ready_for_power ? (
                  <><CheckCircle className="h-4 w-4 text-green-400" /> Ready for Power-Up</>
                ) : (
                  <><XCircle className="h-4 w-4 text-destructive" /> NOT Ready for Power-Up</>
                )}
              </div>
              {result.pre_power_warnings.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {result.pre_power_warnings.map((w, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5 text-yellow-400" /> {w}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Ratings */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-secondary rounded-lg p-3">
                <div className="text-xs text-muted-foreground mb-1">Solder Quality</div>
                <div className="text-lg font-bold">{result.solder_quality.rating}/10</div>
                {result.solder_quality.issues.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {result.solder_quality.issues.map((issue, i) => (
                      <li key={i} className="text-xs text-muted-foreground">• {issue}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="bg-secondary rounded-lg p-3">
                <div className="text-xs text-muted-foreground mb-1">Wiring Quality</div>
                <div className="text-lg font-bold">{result.wiring.rating}/10</div>
                {result.wiring.issues.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {result.wiring.issues.map((issue, i) => (
                      <li key={i} className="text-xs text-muted-foreground">• {issue}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Safety Concerns */}
            {result.safety_concerns.length > 0 && (
              <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 mb-4">
                <h4 className="text-xs font-semibold text-destructive mb-1.5 flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> Safety Concerns
                </h4>
                <ul className="space-y-1">
                  {result.safety_concerns.map((c, i) => (
                    <li key={i} className="text-xs text-muted-foreground">⚠️ {c}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Suggestions */}
            {result.suggestions.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold mb-1.5">Improvement Suggestions</h4>
                <ul className="space-y-1">
                  {result.suggestions.map((s, i) => (
                    <li key={i} className="text-xs text-muted-foreground">💡 {s}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Detailed Notes */}
            {result.detailed_notes && (
              <div className="mt-4 pt-4 border-t border-border">
                <h4 className="text-xs font-semibold mb-1.5">Detailed Analysis</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{result.detailed_notes}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
