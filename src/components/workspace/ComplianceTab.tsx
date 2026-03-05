import { useState } from "react";
import { Shield, FileCheck, AlertTriangle, Award, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

const STANDARDS = [
  { icon: FileCheck, title: "CE Marking", desc: "European conformity assessment", key: "ce" },
  { icon: FileCheck, title: "FCC Compliance", desc: "US electromagnetic compatibility", key: "fcc" },
  { icon: Award, title: "UL Certification", desc: "Underwriters Laboratories safety", key: "ul" },
  { icon: Shield, title: "RoHS / REACH", desc: "Hazardous substances compliance", key: "rohs" },
];

export default function ComplianceTab({ project, requirements }: Props) {
  const riskLevel = project.risk_level || "low";
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState("");
  const [activeStandard, setActiveStandard] = useState<string | null>(null);

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || [];

  const generateReport = async (standard?: string) => {
    setLoading(true);
    setReport("");
    setActiveStandard(standard || "full");

    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Risk: ${project.risk_level}, Industry: ${(project.industry_sectors || []).join(", ") || "general"}, Components: ${JSON.stringify(components)}, Power: ${analysis.power_estimate || "unknown"}, Voltage: ${analysis.voltage_estimate || "unknown"}`;

    const standardPrompt = standard
      ? `Focus specifically on **${STANDARDS.find(s => s.key === standard)?.title}** requirements.`
      : "Provide a comprehensive compliance overview for all applicable standards.";

    try {
      await streamChat({
        messages: [
          {
            role: "user",
            content: `You are CoPilot, a regulatory compliance AI for electronics. Generate a detailed compliance analysis for this circuit design.

${standardPrompt}

Provide:
1. **Applicable Standards**: Which specific standards apply (IEC, EN, ANSI numbers)
2. **Requirements Checklist**: Specific tests and documentation needed
3. **Design Gaps**: Potential compliance issues based on the current design
4. **Testing Plan**: Required lab tests, estimated costs, and timeline
5. **Documentation**: Required technical files and declarations
6. **Recommendations**: Design changes to improve compliance likelihood

Context: ${context}`,
          },
        ],
        onDelta: (chunk) => setReport((p) => p + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Compliance analysis failed");
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" /> Compliance & Certification
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          AI-powered regulatory analysis and certification pathway guidance.
        </p>

        {/* Risk summary */}
        <div className="bg-secondary border border-border rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className={`h-4 w-4 ${riskLevel === "critical" || riskLevel === "high" ? "text-destructive" : "text-primary"}`} />
            <span className="font-medium text-sm capitalize">Risk Level: {riskLevel}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {riskLevel === "low" && "This project has minimal regulatory requirements. Basic CE/FCC compliance may apply."}
            {riskLevel === "medium" && "This project requires standard safety testing and may need UL/CE certification."}
            {riskLevel === "high" && "This project requires comprehensive safety analysis, professional review, and mandatory certifications."}
            {riskLevel === "critical" && "This project requires regulatory body approval (FDA, FAA, etc.), independent safety audits, and FMEA documentation."}
          </p>
        </div>

        {/* Certification cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          {STANDARDS.map((cert) => (
            <button
              key={cert.key}
              onClick={() => generateReport(cert.key)}
              disabled={loading}
              className={`bg-card border rounded-xl p-4 flex items-start gap-3 text-left transition-colors hover:border-primary/40 disabled:opacity-50 ${
                activeStandard === cert.key ? "border-primary/40 bg-primary/5" : "border-border"
              }`}
            >
              <cert.icon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-sm">{cert.title}</h4>
                <p className="text-xs text-muted-foreground mt-0.5">{cert.desc}</p>
              </div>
            </button>
          ))}
        </div>

        <Button onClick={() => generateReport()} disabled={loading} className="glow-primary gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          {loading ? "Analyzing..." : "Full Compliance Report"}
        </Button>
      </div>

      {/* Report result */}
      {report && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" /> Compliance Report
          </h3>
          <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground">
            <ReactMarkdown>{report}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
