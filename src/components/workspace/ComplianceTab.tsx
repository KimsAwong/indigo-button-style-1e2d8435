import { Shield, FileCheck, AlertTriangle, Award } from "lucide-react";

type Props = { project: any };

export default function ComplianceTab({ project }: Props) {
  const riskLevel = project.risk_level || "low";

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" /> Compliance & Certification
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          Review regulatory requirements and certification pathways for your design.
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { icon: FileCheck, title: "CE Marking", desc: "European conformity assessment" },
            { icon: FileCheck, title: "FCC Compliance", desc: "US electromagnetic compatibility" },
            { icon: Award, title: "UL Certification", desc: "Underwriters Laboratories safety" },
            { icon: Shield, title: "RoHS / REACH", desc: "Hazardous substances compliance" },
          ].map((cert) => (
            <div key={cert.title} className="bg-card border border-border rounded-xl p-4 flex items-start gap-3 opacity-70">
              <cert.icon className="h-5 w-5 text-primary/40 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-sm">{cert.title}</h4>
                <p className="text-xs text-muted-foreground mt-0.5">{cert.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
