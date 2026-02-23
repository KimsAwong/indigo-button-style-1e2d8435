import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  CircuitBoard, ArrowLeft, ArrowRight, Zap, AlertTriangle,
  Shield, CheckCircle2, Lightbulb, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

const SCALE_INFO: Record<string, { color: string; bg: string; label: string; warnings: string[] }> = {
  tiny: { color: "text-scale-tiny", bg: "bg-scale-tiny", label: "Tiny Scale", warnings: ["Basic ESD precautions", "Button battery choking hazard warning"] },
  small: { color: "text-scale-small", bg: "bg-scale-small", label: "Small Scale", warnings: ["Safety glasses recommended", "Fire extinguisher nearby", "Proper ventilation for soldering"] },
  medium: { color: "text-scale-medium", bg: "bg-scale-medium", label: "Medium Scale", warnings: ["MANDATORY: Safety glasses", "Insulated tools required", "Current-limited supply for first power-up", "Fire extinguisher (Class C) within reach"] },
  large: { color: "text-scale-large", bg: "bg-scale-large", label: "Large Scale", warnings: ["MANDATORY: High-voltage safety training", "MANDATORY: Arc flash PPE", "MANDATORY: Insulated gloves", "Second person present for rescue"] },
  extreme: { color: "text-scale-extreme", bg: "bg-scale-extreme", label: "Extreme Scale", warnings: ["MANDATORY: Licensed professional engineer", "MANDATORY: Utility disconnect authorization", "MANDATORY: Arc flash study completed", "Remote operation from control room"] },
  critical: { color: "text-scale-critical", bg: "bg-scale-critical", label: "Critical Scale", warnings: ["MANDATORY: Regulatory body approval (FDA/FAA)", "MANDATORY: Independent safety audit", "MANDATORY: FMEA/FMEDA documentation", "MANDATORY: Redundant safety systems"] },
};

const EXAMPLES = [
  "I want a blinking LED toy for my 5-year old",
  "Need a 48V 500W motor controller for an e-bike with regenerative braking",
  "Design a 100kW solar inverter for grid connection",
  "Build a patient vital signs monitor with ECG and pulse oximetry",
];

export default function NewProject() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [description, setDescription] = useState("");
  const [projectName, setProjectName] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<{
    scale: string;
    power: string;
    voltage: string;
    current: string;
    questions: string[];
    warnings: string[];
    sectors: string[];
  } | null>(null);
  const [acknowledged, setAcknowledged] = useState<Set<number>>(new Set());

  const analyzeProject = () => {
    if (!description.trim()) return;
    setAnalyzing(true);

    // Simulated AI analysis
    setTimeout(() => {
      const desc = description.toLowerCase();
      let scale = "small";
      let power = "5W";
      let voltage = "5V";
      let current = "1A";
      let sectors = ["Consumer Electronics"];
      let questions = [
        "What is the target operating temperature range?",
        "Do you need an enclosure design?",
        "What is your approximate budget?",
      ];
      let warnings = ["Standard lab safety practices apply"];

      if (desc.includes("led") || desc.includes("toy") || desc.includes("blink")) {
        scale = "tiny"; power = "0.1W"; voltage = "3.3V"; current = "20mA";
        sectors = ["Consumer & Entertainment"];
        questions = ["What age group is this for?", "Battery powered or USB?", "How many LEDs?"];
      } else if (desc.includes("motor") || desc.includes("e-bike") || desc.includes("48v")) {
        scale = "medium"; power = "500W"; voltage = "48V"; current = "15A";
        sectors = ["Automotive & Transportation"];
        questions = ["Motor type (BLDC, brushed, PMSM)?", "Required torque?", "Regenerative braking needed?", "Waterproofing (IP rating)?"];
      } else if (desc.includes("solar") || desc.includes("inverter") || desc.includes("grid") || desc.includes("100kw")) {
        scale = "extreme"; power = "100kW"; voltage = "800V"; current = "200A";
        sectors = ["Power Generation & Distribution"];
        questions = ["Grid voltage (120/240/480V)?", "Single or three-phase?", "Anti-islanding required?", "String or central topology?"];
      } else if (desc.includes("patient") || desc.includes("ecg") || desc.includes("medical") || desc.includes("monitor")) {
        scale = "critical"; power = "15W"; voltage = "5V"; current = "3A";
        sectors = ["Medical Electronics"];
        questions = ["Target regulatory market (US FDA, EU MDR)?", "Patient contact type (direct, indirect)?", "Portable or bedside?", "Display requirements?"];
      } else if (desc.includes("ev") || desc.includes("vehicle") || desc.includes("charger")) {
        scale = "large"; power = "50kW"; voltage = "400V"; current = "150A";
        sectors = ["Automotive & Transportation"];
        questions = ["Vehicle voltage (400V/800V)?", "Charging standard (CCS/CHAdeMO)?", "Cooling method?"];
      }

      setAnalysis({
        scale,
        power,
        voltage,
        current,
        questions,
        warnings: SCALE_INFO[scale]?.warnings || warnings,
        sectors,
      });
      setProjectName(description.slice(0, 50));
      setAnalyzing(false);
      setStep(1);
    }, 2000);
  };

  const scaleInfo = analysis ? SCALE_INFO[analysis.scale] : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="h-14 border-b border-border flex items-center px-6 gap-4">
        <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <CircuitBoard className="h-5 w-5 text-primary" />
        <span className="font-semibold">New Project</span>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          {[0, 1, 2].map((s) => (
            <div key={s} className={`w-2 h-2 rounded-full transition-colors ${
              step >= s ? "bg-primary" : "bg-secondary"
            }`} />
          ))}
        </div>
      </header>

      <div className="container max-w-3xl mx-auto py-12 px-4">
        <AnimatePresence mode="wait">
          {/* Step 0: Description */}
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className="text-2xl font-bold mb-2">Describe Your Circuit</h2>
              <p className="text-muted-foreground mb-8">
                Tell us what you want to build in plain English. Be as detailed as possible.
              </p>

              <Textarea
                placeholder="Describe your circuit in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[160px] bg-card border-border text-base resize-none mb-4"
              />

              <div className="mb-8">
                <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1">
                  <Lightbulb className="h-3 w-3" /> Try an example:
                </p>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      onClick={() => setDescription(ex)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-border bg-secondary text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                onClick={analyzeProject}
                disabled={!description.trim() || analyzing}
                className="glow-primary"
                size="lg"
              >
                {analyzing ? (
                  <>
                    <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    Analyze Project <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </motion.div>
          )}

          {/* Step 1: Clarification */}
          {step === 1 && analysis && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className="text-2xl font-bold mb-2">Project Analysis</h2>
              <p className="text-muted-foreground mb-8">
                AI has classified your project. Review and answer clarifying questions.
              </p>

              {/* Scale Badge */}
              <div className="bg-card border border-border rounded-xl p-5 mb-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-4 h-4 rounded-full ${scaleInfo?.bg}`} />
                  <span className={`text-lg font-bold ${scaleInfo?.color}`}>
                    {scaleInfo?.label}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Voltage</p>
                    <p className="font-semibold font-mono">{analysis.voltage}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Current</p>
                    <p className="font-semibold font-mono">{analysis.current}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Power</p>
                    <p className="font-semibold font-mono">{analysis.power}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {analysis.sectors.map((s) => (
                    <span key={s} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Clarifying Questions */}
              <div className="bg-card border border-border rounded-xl p-5 mb-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" /> Clarifying Questions
                </h3>
                <div className="space-y-3">
                  {analysis.questions.map((q, i) => (
                    <div key={i}>
                      <label className="text-sm text-muted-foreground mb-1 block">{q}</label>
                      <Input className="bg-secondary border-border" placeholder="Your answer..." />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(0)}>
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button onClick={() => setStep(2)} className="glow-primary">
                  Continue <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Safety Acknowledgment */}
          {step === 2 && analysis && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className="text-2xl font-bold mb-2">Safety Acknowledgment</h2>
              <p className="text-muted-foreground mb-8">
                Review and acknowledge safety requirements for your{" "}
                <span className={`font-semibold ${scaleInfo?.color}`}>{scaleInfo?.label}</span> project.
              </p>

              {(analysis.scale === "large" || analysis.scale === "extreme" || analysis.scale === "critical") && (
                <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-5 mb-6 flex gap-3">
                  <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-destructive">High-Risk Project</h4>
                    <p className="text-sm text-destructive/80 mt-1">
                      This project involves potentially lethal voltages and/or currents.
                      Professional training and certification may be required.
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-3 mb-8">
                {analysis.warnings.map((warning, i) => (
                  <label
                    key={i}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                      acknowledged.has(i)
                        ? "border-primary/30 bg-primary/5"
                        : "border-border bg-card hover:border-border"
                    }`}
                    onClick={() => {
                      setAcknowledged((prev) => {
                        const next = new Set(prev);
                        next.has(i) ? next.delete(i) : next.add(i);
                        return next;
                      });
                    }}
                  >
                    <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                      acknowledged.has(i) ? "bg-primary border-primary" : "border-muted-foreground"
                    }`}>
                      {acknowledged.has(i) && <CheckCircle2 className="h-3.5 w-3.5 text-primary-foreground" />}
                    </div>
                    <span className={`text-sm ${warning.startsWith("MANDATORY") ? "font-semibold" : ""}`}>
                      {warning}
                    </span>
                  </label>
                ))}
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button
                  onClick={() => navigate("/dashboard")}
                  disabled={acknowledged.size < analysis.warnings.length}
                  className="glow-primary"
                >
                  <Shield className="mr-2 h-4 w-4" />
                  Create Project
                </Button>
              </div>

              {acknowledged.size < analysis.warnings.length && (
                <p className="text-xs text-muted-foreground mt-3">
                  Acknowledge all {analysis.warnings.length} safety requirements to continue.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
