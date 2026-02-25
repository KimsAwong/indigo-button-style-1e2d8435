import { useState } from "react";
import { Activity, Play, BarChart3, Settings2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { streamChat } from "@/lib/stream-chat";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Props = { project: any; requirements?: any };

const SIM_TYPES = [
  { value: "dc", title: "DC Analysis", desc: "Sweep DC operating points and bias conditions", prompt: "Perform a DC operating point and sweep analysis." },
  { value: "ac", title: "AC Analysis", desc: "Frequency response, gain, phase & Bode plots", prompt: "Perform an AC frequency response analysis with Bode plot data." },
  { value: "transient", title: "Transient", desc: "Time-domain waveform analysis", prompt: "Perform a transient time-domain analysis." },
];

export default function SimulateTab({ project, requirements }: Props) {
  const [simType, setSimType] = useState("dc");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState("");
  const [params, setParams] = useState({ startVal: "0", endVal: "10", steps: "20" });

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;
  const components = analysis.components || [];

  const runSimulation = async () => {
    setLoading(true);
    setResults("");

    const simInfo = SIM_TYPES.find((s) => s.value === simType)!;
    const context = `Project: "${project.name}", Scale: ${project.scale_category}, Components: ${JSON.stringify(components)}, Topology: ${analysis.topology || "unknown"}`;

    try {
      await streamChat({
        messages: [
          {
            role: "user",
            content: `You are ACDE, a circuit simulation AI. ${simInfo.prompt}

Simulation parameters: Start=${params.startVal}, End=${params.endVal}, Steps=${params.steps}

Provide:
1. **Setup**: Key assumptions and models used
2. **Results Table**: Tabulated data points (use markdown table)
3. **Key Findings**: Voltage/current at critical nodes, operating regions
4. **Waveform Description**: Describe what the waveform/plot would look like (since we can't render actual graphs)
5. **Warnings**: Any potential issues (clipping, saturation, instability)
6. **Recommendations**: Design improvements based on simulation results

Context: ${context}`,
          },
        ],
        onDelta: (chunk) => setResults((p) => p + chunk),
        onDone: () => setLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "Simulation failed");
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" /> Circuit Simulation
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Run AI-powered simulations to verify your design before building.
        </p>

        {/* Simulation type selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          {SIM_TYPES.map((sim) => (
            <button
              key={sim.value}
              onClick={() => setSimType(sim.value)}
              className={`border rounded-xl p-4 text-left transition-colors ${
                simType === sim.value
                  ? "bg-primary/10 border-primary/40 text-primary"
                  : "bg-card border-border hover:border-primary/20"
              }`}
            >
              <h4 className="font-medium text-sm">{sim.title}</h4>
              <p className="text-xs text-muted-foreground mt-1">{sim.desc}</p>
            </button>
          ))}
        </div>

        {/* Parameters */}
        <div className="bg-secondary border border-border rounded-lg p-4 mb-4">
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-primary" /> Parameters
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                {simType === "ac" ? "Start Freq (Hz)" : simType === "transient" ? "Start Time (ms)" : "Start (V)"}
              </label>
              <Input value={params.startVal} onChange={(e) => setParams({ ...params, startVal: e.target.value })} className="h-8 text-sm bg-background" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                {simType === "ac" ? "End Freq (Hz)" : simType === "transient" ? "End Time (ms)" : "End (V)"}
              </label>
              <Input value={params.endVal} onChange={(e) => setParams({ ...params, endVal: e.target.value })} className="h-8 text-sm bg-background" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Steps</label>
              <Input value={params.steps} onChange={(e) => setParams({ ...params, steps: e.target.value })} className="h-8 text-sm bg-background" />
            </div>
          </div>
        </div>

        <Button onClick={runSimulation} disabled={loading} className="glow-primary gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {loading ? "Simulating..." : "Run Simulation"}
        </Button>
      </div>

      {/* Results */}
      {results && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" /> Simulation Results
          </h3>
          <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground">
            <ReactMarkdown>{results}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
