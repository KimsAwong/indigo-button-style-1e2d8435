import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, ImageIcon, RefreshCw, Download, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";

type Props = {
  analysis: Record<string, any> | null;
  projectName: string;
};

type ComponentCheck = {
  component: string;
  present: boolean;
  correct_symbol: boolean;
  correct_label: boolean;
  correct_position: boolean;
  notes: string;
};

type ConnectionCheck = {
  connection: string;
  present: boolean;
  correct_routing: boolean;
  correct_junctions: boolean;
  notes: string;
};

type StyleChecks = {
  manhattan_routing: boolean;
  power_rails_labeled: boolean;
  title_block: boolean;
  signal_flow: boolean;
  no_floating_pins: boolean;
  professional_quality: boolean;
};

type Issue = {
  severity: "critical" | "warning" | "info";
  description: string;
};

type VerificationResult = {
  overall_score: number;
  overall_verdict: "PASS" | "FAIL" | "PARTIAL";
  summary: string;
  component_checks: ComponentCheck[];
  connection_checks: ConnectionCheck[];
  style_checks: StyleChecks;
  issues: Issue[];
  recommendations: string[];
};

export default function RenderedCircuit({ analysis, projectName }: Props) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [description, setDescription] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState<VerificationResult | null>(null);

  const generateImage = async () => {
    if (!analysis) {
      toast.error("No circuit analysis data available");
      return;
    }

    setLoading(true);
    setVerification(null);
    try {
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

  const verifyImage = async () => {
    if (!imageUrl || !analysis) return;

    setVerifying(true);
    try {
      const topologyName = analysis.topology
        || (typeof analysis.topology_suggestions?.[0] === 'string'
            ? analysis.topology_suggestions[0]
            : analysis.topology_suggestions?.[0]?.name)
        || "";

      const { data, error } = await supabase.functions.invoke("verify-circuit-image", {
        body: {
          image_url: imageUrl,
          expected_components: analysis.components || analysis.key_components || [],
          expected_connections: analysis.connections || [],
          topology: topologyName,
          projectName,
        },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      setVerification(data as VerificationResult);
      if (data.overall_verdict === "PASS") {
        toast.success(`Verification PASSED — Score: ${data.overall_score}/100`);
      } else if (data.overall_verdict === "PARTIAL") {
        toast.warning(`Verification PARTIAL — Score: ${data.overall_score}/100`);
      } else {
        toast.error(`Verification FAILED — Score: ${data.overall_score}/100`);
      }
    } catch (e: any) {
      console.error("Verify circuit error:", e);
      toast.error(e.message || "Failed to verify circuit image");
    } finally {
      setVerifying(false);
    }
  };

  const downloadImage = () => {
    if (!imageUrl) return;
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `${projectName.replace(/\s+/g, "_")}_schematic.png`;
    a.click();
  };

  const verdictColor = (v: string) => {
    if (v === "PASS") return "bg-green-500/10 text-green-400 border-green-500/30";
    if (v === "PARTIAL") return "bg-yellow-500/10 text-yellow-400 border-yellow-500/30";
    return "bg-red-500/10 text-red-400 border-red-500/30";
  };

  const boolIcon = (v: boolean) =>
    v ? <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" /> : <XCircle className="h-4 w-4 text-red-400 shrink-0" />;

  const severityIcon = (s: string) => {
    if (s === "critical") return <XCircle className="h-4 w-4 text-red-400 shrink-0" />;
    if (s === "warning") return <AlertTriangle className="h-4 w-4 text-yellow-400 shrink-0" />;
    return <Info className="h-4 w-4 text-blue-400 shrink-0" />;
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
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-7"
                onClick={verifyImage}
                disabled={verifying}
              >
                {verifying ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />}
                {verifying ? "Verifying..." : "Verify Accuracy"}
              </Button>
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

      {/* Verification Results */}
      {verification && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          {/* Header with score */}
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <div>
                <h3 className="text-sm font-semibold text-foreground">Verification Report</h3>
                <p className="text-xs text-muted-foreground">{verification.summary}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Score</p>
                <p className="text-lg font-bold text-foreground">{verification.overall_score}/100</p>
              </div>
              <Badge className={`${verdictColor(verification.overall_verdict)} text-xs px-2 py-1`}>
                {verification.overall_verdict}
              </Badge>
            </div>
          </div>

          <div className="px-4 py-2">
            <Progress value={verification.overall_score} className="h-2" />
          </div>

          <Accordion type="multiple" className="px-4 pb-2">
            {/* Component Checks */}
            <AccordionItem value="components">
              <AccordionTrigger className="text-sm py-2">
                <span className="flex items-center gap-2">
                  Components
                  <Badge variant="outline" className="text-xs">
                    {verification.component_checks.filter(c => c.present).length}/{verification.component_checks.length} found
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {verification.component_checks.map((c, i) => (
                    <div key={i} className="bg-muted/30 rounded-lg p-3 space-y-1.5">
                      <div className="flex items-center gap-2">
                        {boolIcon(c.present)}
                        <span className="text-sm font-medium text-foreground">{c.component}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 ml-6">
                        <span className="text-xs flex items-center gap-1">
                          {boolIcon(c.correct_symbol)} Symbol
                        </span>
                        <span className="text-xs flex items-center gap-1">
                          {boolIcon(c.correct_label)} Label
                        </span>
                        <span className="text-xs flex items-center gap-1">
                          {boolIcon(c.correct_position)} Position
                        </span>
                      </div>
                      {c.notes && (
                        <p className="text-xs text-muted-foreground ml-6">{c.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Connection Checks */}
            <AccordionItem value="connections">
              <AccordionTrigger className="text-sm py-2">
                <span className="flex items-center gap-2">
                  Connections
                  <Badge variant="outline" className="text-xs">
                    {verification.connection_checks.filter(c => c.present).length}/{verification.connection_checks.length} verified
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {verification.connection_checks.map((c, i) => (
                    <div key={i} className="bg-muted/30 rounded-lg p-3 space-y-1.5">
                      <div className="flex items-center gap-2">
                        {boolIcon(c.present)}
                        <span className="text-sm font-mono text-foreground">{c.connection}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 ml-6">
                        <span className="text-xs flex items-center gap-1">
                          {boolIcon(c.correct_routing)} Routing
                        </span>
                        <span className="text-xs flex items-center gap-1">
                          {boolIcon(c.correct_junctions)} Junctions
                        </span>
                      </div>
                      {c.notes && (
                        <p className="text-xs text-muted-foreground ml-6">{c.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Style Checks */}
            <AccordionItem value="style">
              <AccordionTrigger className="text-sm py-2">
                <span className="flex items-center gap-2">
                  Style & Formatting
                  <Badge variant="outline" className="text-xs">
                    {Object.values(verification.style_checks).filter(Boolean).length}/{Object.values(verification.style_checks).length} pass
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(verification.style_checks).map(([key, val]) => (
                    <div key={key} className="flex items-center gap-2 bg-muted/30 rounded-lg p-2">
                      {boolIcon(val)}
                      <span className="text-xs text-foreground capitalize">{key.replace(/_/g, " ")}</span>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Issues */}
            {verification.issues.length > 0 && (
              <AccordionItem value="issues">
                <AccordionTrigger className="text-sm py-2">
                  <span className="flex items-center gap-2">
                    Issues
                    <Badge variant="outline" className="text-xs border-red-500/30 text-red-400">
                      {verification.issues.filter(i => i.severity === "critical").length} critical
                    </Badge>
                    {verification.issues.filter(i => i.severity === "warning").length > 0 && (
                      <Badge variant="outline" className="text-xs border-yellow-500/30 text-yellow-400">
                        {verification.issues.filter(i => i.severity === "warning").length} warnings
                      </Badge>
                    )}
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2">
                    {verification.issues.map((issue, i) => (
                      <div key={i} className="flex items-start gap-2 bg-muted/30 rounded-lg p-3">
                        {severityIcon(issue.severity)}
                        <div>
                          <Badge
                            className={`text-[10px] mb-1 ${
                              issue.severity === "critical"
                                ? "bg-red-500/10 text-red-400 border-red-500/30"
                                : issue.severity === "warning"
                                ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
                                : "bg-blue-500/10 text-blue-400 border-blue-500/30"
                            }`}
                          >
                            {issue.severity}
                          </Badge>
                          <p className="text-xs text-foreground">{issue.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Recommendations */}
            {verification.recommendations.length > 0 && (
              <AccordionItem value="recommendations">
                <AccordionTrigger className="text-sm py-2">
                  Recommendations ({verification.recommendations.length})
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-1.5">
                    {verification.recommendations.map((rec, i) => (
                      <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                        <span className="text-primary mt-0.5">•</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            )}
          </Accordion>
        </div>
      )}
    </div>
  );
}
