import { useState } from "react";
import { CircuitBoard, Zap, Cpu, AlertTriangle, CheckCircle2, FileDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateCircuitPDF } from "@/lib/generate-circuit-pdf";
import { toast } from "sonner";
import SchematicView from "./schematic/SchematicView";

type Props = {
  project: any;
  requirements: any;
  onStatusChange: (status: string) => void;
};

type VerificationResult = {
  overall_score: number;
  overall_verdict: "PASS" | "FAIL" | "PARTIAL";
  summary: string;
  component_checks?: any[];
  connection_checks?: any[];
  style_checks?: Record<string, boolean>;
  issues?: { severity: string; description: string }[];
  recommendations?: string[];
};

export default function DesignTab({ project, requirements, onStatusChange }: Props) {
  const analysis = requirements?.ai_analysis;
  const [generatingPdf, setGeneratingPdf] = useState(false);
  
  // State to receive from SchematicView
  const [renderedSchematicUrl, setRenderedSchematicUrl] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      await generateCircuitPDF(project, analysis, {
        renderedSchematicUrl: renderedSchematicUrl || undefined,
        verificationResult: verificationResult || undefined,
      });
      toast.success("Complete build package PDF downloaded with verified schematic!");
    } catch (error) {
      console.error("PDF generation error:", error);
      toast.error("Failed to generate PDF");
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Project Overview */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <CircuitBoard className="h-5 w-5 text-primary" /> Design Overview
        </h2>
        <p className="text-sm text-muted-foreground mb-4">{project.description || "No description provided."}</p>

        {analysis && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div className="bg-secondary rounded-lg p-3">
              <p className="text-muted-foreground text-xs">Power</p>
              <p className="font-semibold font-mono">{analysis.power_estimate || "—"}</p>
            </div>
            <div className="bg-secondary rounded-lg p-3">
              <p className="text-muted-foreground text-xs">Voltage</p>
              <p className="font-semibold font-mono">{analysis.voltage_estimate || "—"}</p>
            </div>
            <div className="bg-secondary rounded-lg p-3">
              <p className="text-muted-foreground text-xs">Current</p>
              <p className="font-semibold font-mono">{analysis.current_estimate || "—"}</p>
            </div>
            <div className="bg-secondary rounded-lg p-3">
              <p className="text-muted-foreground text-xs">Risk Level</p>
              <p className="font-semibold capitalize">{analysis.risk_level || project.risk_level || "—"}</p>
            </div>
          </div>
        )}
      </div>

      {/* Circuit Schematic */}
      {analysis && (
        <SchematicView 
          project={project} 
          analysis={analysis}
          onSchematicGenerated={setRenderedSchematicUrl}
          onVerificationComplete={setVerificationResult}
        />
      )}

      {/* Topology */}
      {analysis?.topology_suggestions?.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-primary" /> Topology Options
          </h3>
          <div className="space-y-2">
            {analysis.topology_suggestions.map((t: any, i: number) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-secondary border border-transparent hover:border-primary/20 cursor-pointer transition-colors">
                <div className="w-5 h-5 rounded-full border border-muted-foreground flex items-center justify-center shrink-0 mt-0.5">
                  {requirements?.topology_selected === (typeof t === "string" ? t : t.name) && (
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-sm">{typeof t === "string" ? t : t.name}</p>
                  {typeof t !== "string" && t.explanation && (
                    <p className="text-xs text-muted-foreground mt-0.5">{t.explanation}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Key Components */}
      {analysis?.key_components?.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" /> Key Components
          </h3>
          <div className="flex flex-wrap gap-2">
            {analysis.key_components.map((c: string) => (
              <span key={c} className="text-xs bg-secondary px-3 py-1.5 rounded-lg font-mono border border-border">
                {c}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Safety Warnings */}
      {analysis?.safety_warnings?.length > 0 && (
        <div className="bg-card border border-destructive/20 rounded-xl p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4" /> Safety Warnings
          </h3>
          <ul className="space-y-1.5">
            {analysis.safety_warnings.map((w: string, i: number) => (
              <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                <span className="text-destructive mt-1">•</span> {w}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Status Controls */}
      <div className="flex gap-3 flex-wrap">
        <Button
          variant="outline"
          onClick={handleDownloadPdf}
          disabled={generatingPdf}
          className="gap-1.5"
        >
          {generatingPdf ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Generating PDF...
            </>
          ) : (
            <>
              <FileDown className="h-4 w-4" /> Download Build Package PDF
              {verificationResult?.overall_verdict === "PASS" && (
                <CheckCircle2 className="h-3 w-3 text-green-500 ml-1" />
              )}
            </>
          )}
        </Button>
        {project.status === "designing" && (
          <Button onClick={() => onStatusChange("simulating")} className="glow-primary">
            Move to Simulation →
          </Button>
        )}
        {project.status === "requirements" && (
          <Button onClick={() => onStatusChange("designing")} className="glow-primary">
            Start Design →
          </Button>
        )}
      </div>
    </div>
  );
}
