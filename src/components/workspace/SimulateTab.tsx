import { useState, useRef } from "react";
import {
  Activity, Play, BarChart3, Settings2, Loader2, Thermometer,
  Radio, TrendingUp, AlertTriangle, Zap, Gauge, Shuffle, Save,
  ChevronDown, ChevronUp, Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

type Props = { project: any; requirements?: any };

const SIM_CATEGORIES = [
  {
    category: "Electrical",
    sims: [
      { value: "dc", title: "DC Analysis", icon: Gauge, desc: "Operating points, bias conditions, power dissipation", color: "text-blue-400" },
      { value: "ac", title: "AC / Bode Plot", icon: TrendingUp, desc: "Frequency response, gain/phase margins, bandwidth", color: "text-emerald-400" },
      { value: "transient", title: "Transient", icon: Activity, desc: "Time-domain waveforms, switching, ripple", color: "text-amber-400" },
    ],
  },
  {
    category: "Thermal & Stress",
    sims: [
      { value: "thermal", title: "Thermal Analysis", icon: Thermometer, desc: "Junction temps, heatsink sizing, derating", color: "text-red-400" },
      { value: "stress", title: "Stress Analysis", icon: AlertTriangle, desc: "Worst-case voltage/current/power stress vs ratings", color: "text-orange-400" },
    ],
  },
  {
    category: "Advanced",
    sims: [
      { value: "emi", title: "EMI / EMC", icon: Radio, desc: "Emissions prediction, filter requirements, CISPR compliance", color: "text-purple-400" },
      { value: "stability", title: "Stability", icon: Zap, desc: "Loop gain, phase/gain margin, compensation design", color: "text-cyan-400" },
      { value: "monte_carlo", title: "Monte Carlo", icon: Shuffle, desc: "Statistical tolerance analysis, yield prediction", color: "text-pink-400" },
    ],
  },
];

const PARAM_LABELS: Record<string, Record<string, { start: string; end: string; steps: string }>> = {
  dc: { labels: { start: "Start Voltage (V)", end: "End Voltage (V)", steps: "Points" } },
  ac: { labels: { start: "Start Freq (Hz)", end: "End Freq (Hz)", steps: "Points/Decade" } },
  transient: { labels: { start: "Start Time (µs)", end: "End Time (µs)", steps: "Time Steps" } },
  thermal: { labels: { start: "Ambient Temp (°C)", end: "Max Ambient (°C)", steps: "Intervals" } },
  emi: { labels: { start: "Start Freq (kHz)", end: "End Freq (MHz)", steps: "Points" } },
  stability: { labels: { start: "Start Freq (Hz)", end: "End Freq (Hz)", steps: "Points/Decade" } },
  stress: { labels: { start: "Min Input (V)", end: "Max Input (V)", steps: "Conditions" } },
  monte_carlo: { labels: { start: "Tolerance (%)", end: "Iterations", steps: "Confidence (%)" } },
};

const DEFAULT_PARAMS: Record<string, { startVal: string; endVal: string; steps: string }> = {
  dc: { startVal: "0", endVal: "48", steps: "25" },
  ac: { startVal: "10", endVal: "10000000", steps: "20" },
  transient: { startVal: "0", endVal: "1000", steps: "500" },
  thermal: { startVal: "25", endVal: "85", steps: "10" },
  emi: { startVal: "150", endVal: "1000", steps: "50" },
  stability: { startVal: "1", endVal: "10000000", steps: "20" },
  stress: { startVal: "36", endVal: "60", steps: "5" },
  monte_carlo: { startVal: "5", endVal: "10000", steps: "99.7" },
};

const SIMULATE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/simulate-circuit`;

async function streamSimulation({
  simType,
  parameters,
  projectContext,
  onDelta,
  onDone,
}: {
  simType: string;
  parameters: any;
  projectContext: any;
  onDelta: (text: string) => void;
  onDone: () => void;
}) {
  const resp = await fetch(SIMULATE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ simType, parameters, projectContext }),
  });

  if (!resp.ok) {
    const body = await resp.text();
    try {
      const parsed = JSON.parse(body);
      throw new Error(parsed.error || "Simulation failed");
    } catch (e) {
      if (e instanceof Error && e.message !== "Simulation failed") throw e;
      throw new Error(`Simulation failed (${resp.status})`);
    }
  }
  if (!resp.body) throw new Error("No response body");

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let textBuffer = "";
  let streamDone = false;

  while (!streamDone) {
    const { done, value } = await reader.read();
    if (done) break;
    textBuffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
      let line = textBuffer.slice(0, newlineIndex);
      textBuffer = textBuffer.slice(newlineIndex + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6).trim();
      if (jsonStr === "[DONE]") { streamDone = true; break; }
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch {
        textBuffer = line + "\n" + textBuffer;
        break;
      }
    }
  }

  if (textBuffer.trim()) {
    for (let raw of textBuffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (raw.startsWith(":") || raw.trim() === "") continue;
      if (!raw.startsWith("data: ")) continue;
      const jsonStr = raw.slice(6).trim();
      if (jsonStr === "[DONE]") continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch { /* ignore */ }
    }
  }

  onDone();
}

export default function SimulateTab({ project, requirements }: Props) {
  const [simType, setSimType] = useState("dc");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState("");
  const [params, setParams] = useState(DEFAULT_PARAMS.dc);
  const [expandedCategory, setExpandedCategory] = useState<string>("Electrical");
  const [history, setHistory] = useState<Array<{ type: string; results: string; timestamp: string }>>([]);
  const [showHistory, setShowHistory] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const analysis = (requirements?.ai_analysis || {}) as Record<string, any>;

  const handleSimTypeChange = (value: string) => {
    setSimType(value);
    setParams(DEFAULT_PARAMS[value] || DEFAULT_PARAMS.dc);
  };

  const runSimulation = async () => {
    setLoading(true);
    setResults("");

    const projectContext = {
      name: project.name,
      description: project.description,
      scale: project.scale_category,
      status: project.status,
      components: analysis.key_components || analysis.components || [],
      topology: analysis.topology || analysis.topology_suggestions?.[0] || "unknown",
      power: analysis.power_estimate,
      voltage: analysis.voltage_estimate,
      current: analysis.current_estimate,
      risk: analysis.risk_level || project.risk_level,
      safety_warnings: analysis.safety_warnings || [],
    };

    try {
      let fullResult = "";
      await streamSimulation({
        simType,
        parameters: params,
        projectContext,
        onDelta: (chunk) => {
          fullResult += chunk;
          setResults((p) => p + chunk);
        },
        onDone: () => {
          setLoading(false);
          setHistory((prev) => [
            { type: simType, results: fullResult, timestamp: new Date().toISOString() },
            ...prev.slice(0, 9),
          ]);
          toast.success("Simulation complete");
        },
      });
    } catch (e: any) {
      toast.error(e.message || "Simulation failed");
      setLoading(false);
    }
  };

  const exportResults = () => {
    if (!results) return;
    const blob = new Blob([results], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name?.replace(/\s+/g, "_")}_${simType}_simulation.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Simulation results exported");
  };

  const currentSim = SIM_CATEGORIES.flatMap((c) => c.sims).find((s) => s.value === simType);
  const paramLabels = (PARAM_LABELS[simType] as any)?.labels || PARAM_LABELS.dc.labels;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" /> Advanced Simulation Engine
          </h2>
          {history.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setShowHistory(!showHistory)} className="text-xs gap-1">
              <Save className="h-3.5 w-3.5" /> History ({history.length})
              {showHistory ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Physics-based circuit analysis with real calculations, derating, and compliance checks.
        </p>
      </div>

      {/* History dropdown */}
      {showHistory && history.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">Previous Simulations</h3>
          {history.map((h, i) => {
            const sim = SIM_CATEGORIES.flatMap((c) => c.sims).find((s) => s.value === h.type);
            return (
              <button
                key={i}
                onClick={() => { setSimType(h.type); setResults(h.results); setShowHistory(false); }}
                className="w-full text-left flex items-center gap-3 p-2 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors"
              >
                {sim && <sim.icon className={`h-4 w-4 ${sim.color}`} />}
                <span className="text-sm font-medium">{sim?.title || h.type}</span>
                <span className="text-xs text-muted-foreground ml-auto">
                  {new Date(h.timestamp).toLocaleTimeString()}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Simulation Type Selector */}
      <div className="space-y-3">
        {SIM_CATEGORIES.map((cat) => (
          <div key={cat.category}>
            <button
              onClick={() => setExpandedCategory(expandedCategory === cat.category ? "" : cat.category)}
              className="flex items-center gap-2 w-full text-left mb-2"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {cat.category}
              </span>
              {expandedCategory === cat.category ? (
                <ChevronUp className="h-3 w-3 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              )}
            </button>
            {expandedCategory === cat.category && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {cat.sims.map((sim) => (
                  <button
                    key={sim.value}
                    onClick={() => handleSimTypeChange(sim.value)}
                    className={`border rounded-xl p-4 text-left transition-all ${
                      simType === sim.value
                        ? "bg-primary/10 border-primary/40 ring-1 ring-primary/20"
                        : "bg-card border-border hover:border-primary/20"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <sim.icon className={`h-4 w-4 ${sim.color}`} />
                      <h4 className="font-medium text-sm">{sim.title}</h4>
                    </div>
                    <p className="text-xs text-muted-foreground">{sim.desc}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Parameters Panel */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-primary" />
          {currentSim?.title} Parameters
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">{paramLabels.start}</label>
            <Input
              value={params.startVal}
              onChange={(e) => setParams({ ...params, startVal: e.target.value })}
              className="h-9 text-sm bg-secondary border-border font-mono"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">{paramLabels.end}</label>
            <Input
              value={params.endVal}
              onChange={(e) => setParams({ ...params, endVal: e.target.value })}
              className="h-9 text-sm bg-secondary border-border font-mono"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">{paramLabels.steps}</label>
            <Input
              value={params.steps}
              onChange={(e) => setParams({ ...params, steps: e.target.value })}
              className="h-9 text-sm bg-secondary border-border font-mono"
            />
          </div>
        </div>

        {/* Circuit context summary */}
        {analysis && (
          <div className="mt-4 p-3 bg-secondary rounded-lg">
            <p className="text-xs text-muted-foreground mb-2">Circuit Context (auto-detected)</p>
            <div className="flex flex-wrap gap-2">
              {analysis.power_estimate && (
                <span className="text-xs bg-background px-2 py-1 rounded border border-border font-mono">
                  ⚡ {analysis.power_estimate}
                </span>
              )}
              {analysis.voltage_estimate && (
                <span className="text-xs bg-background px-2 py-1 rounded border border-border font-mono">
                  🔋 {analysis.voltage_estimate}
                </span>
              )}
              {analysis.current_estimate && (
                <span className="text-xs bg-background px-2 py-1 rounded border border-border font-mono">
                  ⚡ {analysis.current_estimate}
                </span>
              )}
              {(analysis.key_components || []).slice(0, 4).map((c: string) => (
                <span key={c} className="text-xs bg-background px-2 py-1 rounded border border-border font-mono">
                  🔧 {c}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3 mt-4">
          <Button onClick={runSimulation} disabled={loading} className="glow-primary gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {loading ? "Running Simulation..." : `Run ${currentSim?.title || "Simulation"}`}
          </Button>
          {results && (
            <Button variant="outline" onClick={exportResults} className="gap-2">
              <Download className="h-4 w-4" /> Export Results
            </Button>
          )}
        </div>
      </div>

      {/* Results */}
      {results && (
        <div ref={resultsRef} className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" /> Simulation Results — {currentSim?.title}
            </h3>
            {loading && (
              <span className="text-xs text-primary flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" /> Calculating...
              </span>
            )}
          </div>
          <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground overflow-x-auto">
            <ReactMarkdown>{results}</ReactMarkdown>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!results && !loading && (
        <div className="bg-card border border-border border-dashed rounded-xl p-12 text-center">
          <Activity className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold text-muted-foreground mb-1">No Simulation Results Yet</h3>
          <p className="text-sm text-muted-foreground/60 max-w-md mx-auto">
            Select a simulation type, configure parameters, and click Run to perform
            physics-based analysis of your circuit design.
          </p>
        </div>
      )}
    </div>
  );
}
