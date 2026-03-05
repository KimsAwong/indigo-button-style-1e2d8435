import { useState } from "react";
import { RefreshCw, Loader2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

export default function SubstitutionEngine({ project, requirements }: Props) {
  const [originalPart, setOriginalPart] = useState("");
  const [reason, setReason] = useState("unavailable");
  const [constraints, setConstraints] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || analysis.key_components || [];

  const findSubstitutes = async () => {
    if (!originalPart.trim()) {
      toast.error("Enter a part number to find substitutes for");
      return;
    }

    setLoading(true);
    setResult("");

    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Risk: ${project.risk_level || "unknown"}, Components: ${JSON.stringify(components)}, Power: ${analysis.power_estimate || "unknown"}`;
    const reasonLabel = reason === "unavailable" ? "Part is unavailable / out of stock"
      : reason === "cost" ? "Need a lower-cost alternative"
      : reason === "obsolete" ? "Part is obsolete / end-of-life"
      : reason === "performance" ? "Need better performance"
      : "Need different package/footprint";

    try {
      await streamChat({
        messages: [{
          role: "user",
          content: `You are CoPilot, a component substitution expert. Find intelligent substitutes for:

**Original Part:** ${originalPart}
**Reason for substitution:** ${reasonLabel}
${constraints ? `**Additional constraints:** ${constraints}` : ""}

Think like an engineer — don't just find parts with similar specs. Consider electrical equivalence, thermal implications, switching performance, layout impact, and real-world availability.

Provide in this EXACT format:

## Substitution Analysis: ${originalPart}

### Original Part Specifications
| Parameter | Value |
|---|---|
| Manufacturer | ... |
| Package | ... |
| Key Spec 1 | ... |
| Key Spec 2 | ... |
| Key Spec 3 | ... |
| Key Spec 4 | ... |
| Status | Active / NRND / EOL |
| Typical Price | $... |

### 🟢 Drop-In Replacement (Pin-Compatible)
| Parameter | Original | Substitute | Difference |
|---|---|---|---|
| **Part Number** | ${originalPart} | [MPN] | - |
| **Manufacturer** | ... | ... | - |
| Spec 1 | ... | ... | +/-...% |
| Spec 2 | ... | ... | +/-...% |
| Spec 3 | ... | ... | +/-...% |
| Spec 4 | ... | ... | +/-...% |
| Package | ... | ... | ✅ Same / ⚠️ Different |
| Pinout | ... | ... | ✅ Same / ⚠️ Different |
| Price | $... | $... | ... |

**Engineering Assessment:**
[Detailed paragraph: Will this work in the existing circuit without changes? What are the implications for thermal performance, switching behavior, reliability? Be specific with numbers.]

**Layout Impact:** [None / Minor rework / New layout required]

### 🟡 Near-Equivalent (Minor Changes Required)
| Parameter | Original | Substitute | Difference |
|---|---|---|---|
| **Part Number** | ${originalPart} | [MPN] | - |
| **Manufacturer** | ... | ... | - |
| Spec 1 | ... | ... | +/-...% |
| Spec 2 | ... | ... | +/-...% |
| Package | ... | ... | ... |
| Price | $... | $... | ... |

**Engineering Assessment:**
[What changes are needed to use this part? Modified gate resistance? Different thermal design? Updated compensation network?]

**Required Circuit Changes:**
1. [Specific change with values]
2. [Specific change with values]

### 🔴 Functional Alternative (Different Approach)
| Parameter | Original | Alternative | Notes |
|---|---|---|---|
| **Part Number** | ${originalPart} | [MPN] | - |
| **Architecture** | ... | ... | [e.g., discrete vs integrated] |
| **Advantages** | - | ... | ... |
| **Disadvantages** | - | ... | ... |
| Price | $... | $... | ... |

**Engineering Assessment:**
[Why consider this fundamentally different approach? When is it better than the original?]

### Cross-Reference Summary
| Substitute | Compatibility | Price | Availability | Risk | Recommendation |
|---|---|---|---|---|---|
| [MPN 1] | Drop-in | $... | ✅ High | Low | ⭐ Best |
| [MPN 2] | Near-equiv | $... | ✅ High | Medium | Good |
| [MPN 3] | Alternative | $... | ✅ High | Higher | Consider |

### Verification Checklist
After substitution, verify:
- [ ] Electrical parameters within original design margins
- [ ] Thermal performance adequate (junction temp < derated limit)
- [ ] PCB footprint compatible (or rework plan in place)
- [ ] Switching performance acceptable (efficiency, EMI)
- [ ] Gate drive compatible (if applicable)
- [ ] Protection circuits still effective
- [ ] No new failure modes introduced

Context: ${context}`,
        }],
        onDelta: (chunk) => setResult((p) => p + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Substitution search failed");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 p-4 bg-secondary/30 border border-border rounded-lg">
        <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground">
          <p className="font-medium text-foreground mb-1">Intelligent Component Substitution</p>
          <p>Finds pin-compatible, near-equivalent, and functional alternatives with detailed engineering analysis of electrical, thermal, and layout implications.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Original Part Number</p>
          <Input
            value={originalPart}
            onChange={(e) => setOriginalPart(e.target.value)}
            placeholder="e.g. IRFZ44N, LM317T"
            className="h-8 text-xs bg-background border-border"
          />
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Reason</p>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full h-8 text-xs bg-background border border-border rounded-md px-2"
          >
            <option value="unavailable">Unavailable / Out of Stock</option>
            <option value="cost">Lower Cost Needed</option>
            <option value="obsolete">Obsolete / EOL</option>
            <option value="performance">Better Performance</option>
            <option value="package">Different Package</option>
          </select>
        </div>
        <div className="bg-secondary/50 border border-border rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wider">Constraints</p>
          <Input
            value={constraints}
            onChange={(e) => setConstraints(e.target.value)}
            placeholder="e.g. must be TO-220, AEC-Q"
            className="h-8 text-xs bg-background border-border"
          />
        </div>
      </div>

      <Button onClick={findSubstitutes} disabled={loading} className="gap-2">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        {loading ? "Finding Substitutes..." : "Find Substitutes"}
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
