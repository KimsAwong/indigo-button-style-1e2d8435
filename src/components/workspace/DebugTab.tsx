import { useState } from "react";
import { Bug, Search, Zap, ThermometerSun, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any };

const CATEGORIES = [
  { icon: Zap, title: "Electrical Issues", desc: "Short circuits, open circuits, incorrect voltage/current", prompt: "I'm experiencing electrical issues with my circuit. Help me diagnose potential short circuits, open circuits, or incorrect voltage/current problems." },
  { icon: ThermometerSun, title: "Thermal Issues", desc: "Overheating, thermal runaway, inadequate cooling", prompt: "My circuit has thermal issues. Help me diagnose overheating, thermal runaway, or inadequate cooling problems." },
  { icon: Bug, title: "Signal Issues", desc: "Noise, oscillation, timing, interference", prompt: "I'm having signal integrity issues. Help me diagnose noise, oscillation, timing, or interference problems." },
];

export default function DebugTab({ project }: Props) {
  const [issue, setIssue] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [loading, setLoading] = useState(false);

  const diagnose = async (text: string) => {
    if (!text.trim() || loading) return;
    setLoading(true);
    setDiagnosis("");

    const context = `[Project: "${project.name}" - ${project.description || "No description"}, Scale: ${project.scale_category}, Risk: ${project.risk_level}]`;

    try {
      await streamChat({
        messages: [
          { role: "user", content: context },
          { role: "user", content: `You are CoPilot, an expert hardware debugging AI. The user is reporting an issue with their circuit. Provide a structured diagnosis with: 1) Likely root causes (ranked by probability), 2) Diagnostic steps to isolate the problem, 3) Recommended fixes, 4) Safety warnings if applicable. Be specific and actionable.\n\nIssue: ${text}` },
        ],
        onDelta: (chunk) => setDiagnosis((prev) => prev + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Diagnosis failed");
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Bug className="h-5 w-5 text-primary" /> Debug Assistant
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          Describe a problem with your circuit and get AI-powered troubleshooting guidance.
        </p>

        <Textarea
          placeholder="Describe the issue you're experiencing... (e.g., 'My circuit heats up after 5 minutes of operation' or 'The output voltage drops under load')"
          className="min-h-[120px] bg-secondary border-border resize-none mb-4"
          value={issue}
          onChange={(e) => setIssue(e.target.value)}
          disabled={loading}
        />

        <Button onClick={() => diagnose(issue)} disabled={loading || !issue.trim()} className="glow-primary gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          {loading ? "Diagnosing..." : "Diagnose Issue"}
        </Button>
      </div>

      {/* Quick category buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.title}
            onClick={() => { setIssue(cat.prompt); diagnose(cat.prompt); }}
            disabled={loading}
            className="bg-card border border-border rounded-xl p-4 hover:border-primary/40 transition-colors text-left disabled:opacity-50"
          >
            <cat.icon className="h-5 w-5 text-primary mb-2" />
            <h4 className="font-medium text-sm">{cat.title}</h4>
            <p className="text-xs text-muted-foreground mt-1">{cat.desc}</p>
          </button>
        ))}
      </div>

      {/* Diagnosis result */}
      {diagnosis && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Bug className="h-4 w-4 text-primary" /> Diagnosis
          </h3>
          <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground">
            <ReactMarkdown>{diagnosis}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
