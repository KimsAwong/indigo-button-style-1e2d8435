import { useState } from "react";
import { ShieldCheck, Loader2, AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

export default function DfmChecker({ project, requirements }: Props) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || analysis.key_components || [];

  const runDfmCheck = async () => {
    setLoading(true);
    setResult("");

    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Risk: ${project.risk_level || "unknown"}, Components: ${JSON.stringify(components)}, Power: ${analysis.power_estimate || "unknown"}, Topology: ${analysis.topology || "unknown"}`;

    try {
      await streamChat({
        messages: [{
          role: "user",
          content: `You are CoPilot, a DFM/DFA/DFT expert engineer. Perform a comprehensive Design for Manufacturing analysis on this circuit.

Analyze and report in this EXACT structure:

## DFM Score: [X/100]

Overall manufacturability rating with justification.

## ✅ Passed Checks
| # | Check | Status | Details |
|---|---|---|---|
| 1 | Minimum trace width | ✅ PASS | ... |
| 2 | Minimum spacing | ✅ PASS | ... |
| ... | ... | ... | ... |

List at least 8 checks that pass for this design.

## ⚠️ Warnings
| # | Issue | Severity | Impact | Recommendation |
|---|---|---|---|---|
| 1 | ... | Medium | ... | ... |

List potential issues that won't block manufacturing but should be addressed.

## ❌ Critical Issues
| # | Issue | Severity | Impact | Required Action |
|---|---|---|---|---|
| 1 | ... | High | ... | ... |

List any issues that MUST be fixed before manufacturing. If none, say "No critical issues found."

## Design for Assembly (DFA)
| Check | Status | Notes |
|---|---|---|
| Component orientation consistency | ... | ... |
| Pick-and-place compatibility | ... | ... |
| Solder paste stencil feasibility | ... | ... |
| Reflow profile compatibility | ... | ... |
| Through-hole vs SMD ratio | ... | ... |

## Design for Test (DFT)
| Check | Status | Notes |
|---|---|---|
| Test point accessibility | ... | ... |
| Bed-of-nails feasibility | ... | ... |
| Boundary scan support | ... | ... |
| Power-on self-test capability | ... | ... |

## Cost Impact Analysis
| Factor | Current | Optimized | Savings |
|---|---|---|---|
| PCB fabrication class | ... | ... | ... |
| Assembly passes | ... | ... | ... |
| Unique part count | ... | ... | ... |
| Test time estimate | ... | ... | ... |

## Optimization Recommendations
Provide 5 specific, actionable recommendations to improve manufacturability, ranked by cost impact.

Context: ${context}`,
        }],
        onDelta: (chunk) => setResult((p) => p + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "DFM check failed");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 p-4 bg-secondary/30 border border-border rounded-lg">
        <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground">
          <p className="font-medium text-foreground mb-1">Design for Manufacturing Analysis</p>
          <p>Checks trace widths, spacing, via sizes, component placement, assembly feasibility, testability, and cost optimization against real PCB fabrication house capabilities.</p>
        </div>
      </div>

      <Button onClick={runDfmCheck} disabled={loading} className="gap-2">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
        {loading ? "Running DFM Analysis..." : "Run DFM / DFA / DFT Check"}
      </Button>

      {result && (
        <div className="bg-secondary/30 border border-border rounded-xl p-5">
          <div className="assembly-guide max-w-none text-sm text-foreground">
            <ReactMarkdown>{result}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
