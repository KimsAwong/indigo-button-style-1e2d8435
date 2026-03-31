import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, ImageIcon, RefreshCw, Download, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, Info, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";

type Props = {
  analysis: Record<string, any> | null;
  projectName: string;
  onImageGenerated?: (url: string) => void;
  onVerificationComplete?: (result: any) => void;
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

type UpgradeStep = "idle" | "generating" | "verifying" | "upgrading" | "done";

const MAX_AUTO_UPGRADE_ITERATIONS = 2;
const MAX_VERIFY_COMPONENTS = 16;
const MAX_VERIFY_CONNECTIONS = 20;
const MAX_VERIFY_IMAGE_DIMENSION = 1280;
const VERIFY_RETRY_DELAYS_MS = [15000, 25000, 35000];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const hasItems = (value: unknown): value is any[] => Array.isArray(value) && value.length > 0;

const pickExpectedComponents = (analysis: Record<string, any> | null) => {
  if (!analysis) return [];

  const source = hasItems(analysis.components)
    ? analysis.components
    : hasItems(analysis.key_components)
      ? analysis.key_components
      : [];

  return source.slice(0, MAX_VERIFY_COMPONENTS).map((component: any) => {
    if (typeof component === "string") return { name: component };

    return {
      reference: component.reference,
      name: component.name,
      type: component.type,
      value: component.value,
      package: component.package,
    };
  });
};

const pickExpectedConnections = (analysis: Record<string, any> | null) => {
  if (!analysis || !hasItems(analysis.connections)) return [];

  return analysis.connections.slice(0, MAX_VERIFY_CONNECTIONS).map((connection: any) => ({
    from: connection.from,
    to: connection.to,
    net_name: connection.net_name,
    type: connection.type,
  }));
};

const normalizeImageForVerification = (imageUrl: string) =>
  new Promise<string>((resolve) => {
    if (typeof window === "undefined" || !imageUrl.startsWith("data:image/")) {
      resolve(imageUrl);
      return;
    }

    const image = new Image();

    image.onload = () => {
      const largestDimension = Math.max(image.width, image.height);
      const scale = largestDimension > MAX_VERIFY_IMAGE_DIMENSION ? MAX_VERIFY_IMAGE_DIMENSION / largestDimension : 1;
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d");
      if (!context) {
        resolve(imageUrl);
        return;
      }

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };

    image.onerror = () => resolve(imageUrl);
    image.src = imageUrl;
  });

export default function RenderedCircuit({ analysis, projectName, onImageGenerated, onVerificationComplete }: Props) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [description, setDescription] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState<VerificationResult | null>(null);
  const [upgradeStep, setUpgradeStep] = useState<UpgradeStep>("idle");
  const [upgradeIteration, setUpgradeIteration] = useState(0);
  const maxIterations = MAX_AUTO_UPGRADE_ITERATIONS;

  const getTopologyName = useCallback(() => {
    if (!analysis) return "";
    return analysis.topology
      || (typeof analysis.topology_suggestions?.[0] === 'string'
          ? analysis.topology_suggestions[0]
          : analysis.topology_suggestions?.[0]?.name)
      || "";
  }, [analysis]);

  const buildPayload = useCallback((corrections: string[] = [], previousImage?: string) => {
    if (!analysis) return null;
    return {
      components: analysis.components || [],
      connections: analysis.connections || [],
      topology: getTopologyName(),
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
      correctionInstructions: corrections,
      previousImageUrl: previousImage || "",
    };
  }, [analysis, projectName, getTopologyName]);

  const callGenerate = async (corrections: string[] = [], previousImage?: string) => {
    const payload = buildPayload(corrections, previousImage);
    if (!payload) throw new Error("No analysis data");

    const { data, error } = await supabase.functions.invoke("generate-circuit-image", { body: payload });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    if (!data?.image_url) throw new Error("No image generated");
    return { image_url: data.image_url, description: data.description || "" };
  };

  const callVerify = async (imgUrl: string, retries = VERIFY_RETRY_DELAYS_MS.length + 1): Promise<VerificationResult> => {
    const optimizedImageUrl = await normalizeImageForVerification(imgUrl);
    const payload = {
      image_url: optimizedImageUrl,
      expected_components: pickExpectedComponents(analysis),
      expected_connections: pickExpectedConnections(analysis),
      topology: getTopologyName(),
      projectName,
    };

    const readInvokeDiagnostics = async (invokeError: unknown, responseData: unknown) => {
      const errorRecord = invokeError && typeof invokeError === "object"
        ? (invokeError as Record<string, unknown>)
        : null;
      const context = errorRecord?.context;
      const responseContext = context
        && typeof context === "object"
        && "status" in context
        && typeof (context as Record<string, unknown>).text === "function"
          ? (context as unknown as { status?: number; text: () => Promise<string> })
          : null;

      let status: number | null = null;
      let bodyText = "";

      if (responseContext) {
        status = Number(responseContext.status) || null;
        try {
          bodyText = await responseContext.text();
        } catch {
          bodyText = "";
        }
      }

      const message = typeof errorRecord?.message === "string" ? errorRecord.message : "";
      const contextText = typeof context === "string" ? context : "";
      const dataError = responseData && typeof responseData === "object" && "error" in responseData && typeof (responseData as { error?: unknown }).error === "string"
        ? (responseData as { error: string }).error
        : "";

      const diagnosticText = [message, contextText, bodyText, dataError, status ? String(status) : ""]
        .filter((value): value is string => Boolean(value))
        .join(" ");

      return {
        status,
        diagnosticText,
        isRateLimit: status === 429 || /429|rate limited/i.test(diagnosticText),
        isWorkerLimit: status === 546 || /546|worker_limit|compute resources/i.test(diagnosticText),
      };
    };

    for (let attempt = 0; attempt < retries; attempt++) {
      if (attempt > 0) {
        const delayMs = VERIFY_RETRY_DELAYS_MS[Math.min(attempt - 1, VERIFY_RETRY_DELAYS_MS.length - 1)];
        toast.info(`Verification hit a temporary limit. Retrying in ${Math.round(delayMs / 1000)}s...`);
        await sleep(delayMs);
      }

      const { data, error } = await supabase.functions.invoke("verify-circuit-image", { body: payload });
      const { diagnosticText, isRateLimit, isWorkerLimit } = await readInvokeDiagnostics(error, data);

      if ((isRateLimit || isWorkerLimit) && attempt < retries - 1) {
        continue;
      }

      if (error) {
        throw new Error(
          isRateLimit
            ? "Verification hit rate limits after retrying. Please wait a minute and try again."
            : isWorkerLimit
              ? "Verification exceeded compute limits after retrying. Please try again in a moment."
              : diagnosticText || "Failed to verify circuit image",
        );
      }

      if (data && typeof data === "object" && "error" in data && typeof (data as { error?: unknown }).error === "string") {
        throw new Error((data as { error: string }).error);
      }

      return data as VerificationResult;
    }

    throw new Error("Verification could not complete after retrying. Please try again in a minute.");
  };

  const extractCorrections = (result: VerificationResult): string[] => {
    const corrections: string[] = [];

    // From failed component checks
    result.component_checks.forEach(c => {
      if (!c.present) corrections.push(`MISSING COMPONENT: ${c.component} must be added to the schematic. ${c.notes}`);
      else {
        if (!c.correct_symbol) corrections.push(`WRONG SYMBOL for ${c.component}: Use correct IEEE/IEC symbol. ${c.notes}`);
        if (!c.correct_label) corrections.push(`MISSING LABEL for ${c.component}: Add reference designator and value. ${c.notes}`);
        if (!c.correct_position) corrections.push(`BAD POSITION for ${c.component}: Reposition logically. ${c.notes}`);
      }
    });

    // From failed connection checks
    result.connection_checks.forEach(c => {
      if (!c.present) corrections.push(`MISSING CONNECTION: ${c.connection} — draw this wire. ${c.notes}`);
      else {
        if (!c.correct_routing) corrections.push(`BAD ROUTING for ${c.connection}: Use Manhattan routing (right angles only). ${c.notes}`);
        if (!c.correct_junctions) corrections.push(`JUNCTION ERROR for ${c.connection}: Fix junction dots. ${c.notes}`);
      }
    });

    // From style checks
    const sc = result.style_checks;
    if (!sc.manhattan_routing) corrections.push("STYLE: All wires must use Manhattan routing (horizontal/vertical only, right-angle bends)");
    if (!sc.power_rails_labeled) corrections.push("STYLE: Label power rails VCC/VDD at top and GND at bottom with ground symbol");
    if (!sc.title_block) corrections.push("STYLE: Add title block in bottom-right corner");
    if (!sc.signal_flow) corrections.push("STYLE: Signal flow must go left (input) to right (output)");
    if (!sc.no_floating_pins) corrections.push("STYLE: Connect all floating/unconnected pins");
    if (!sc.professional_quality) corrections.push("STYLE: Improve overall professional quality and readability");

    // From critical/warning issues
    result.issues
      .filter(i => i.severity === "critical" || i.severity === "warning")
      .forEach(i => corrections.push(`${i.severity.toUpperCase()}: ${i.description}`));

    return corrections;
  };

  // Simple generate (no auto-upgrade)
  const generateImage = async () => {
    if (!analysis) { toast.error("No circuit analysis data available"); return; }
    setLoading(true);
    setVerification(null);
    setUpgradeStep("idle");
    setUpgradeIteration(0);
    try {
      const result = await callGenerate();
      setImageUrl(result.image_url);
      setDescription(result.description);
      onImageGenerated?.(result.image_url);
      toast.success("Circuit image generated");
    } catch (e: any) {
      console.error("Generate error:", e);
      toast.error(e.message || "Failed to generate circuit image");
    } finally {
      setLoading(false);
    }
  };

  // Verify only
  const verifyImage = async () => {
    if (!imageUrl || !analysis) return;
    setVerifying(true);
    try {
      const result = await callVerify(imageUrl);
      setVerification(result);
      onVerificationComplete?.(result);
      if (result.overall_verdict === "PASS") toast.success(`Verification PASSED — Score: ${result.overall_score}/100`);
      else if (result.overall_verdict === "PARTIAL") toast.warning(`Verification PARTIAL — Score: ${result.overall_score}/100`);
      else toast.error(`Verification FAILED — Score: ${result.overall_score}/100`);
    } catch (e: any) {
      console.error("Verify error:", e);
      toast.error(e.message || "Failed to verify circuit image");
    } finally {
      setVerifying(false);
    }
  };

  // Full auto-upgrade loop: Generate → Verify → Fix → Verify → ... until PASS or max iterations
  const generateAndUpgrade = async () => {
    if (!analysis) { toast.error("No circuit analysis data available"); return; }
    setVerification(null);
    setUpgradeIteration(0);

    let currentImageUrl: string | null = null;
    let currentDesc = "";
    let lastVerification: VerificationResult | null = null;

    try {
      // Step 1: Generate initial image
      setUpgradeStep("generating");
      const genResult = await callGenerate();
      currentImageUrl = genResult.image_url;
      currentDesc = genResult.description;
      setImageUrl(currentImageUrl);
      setDescription(currentDesc);
      onImageGenerated?.(currentImageUrl);

      for (let iteration = 1; iteration <= maxIterations; iteration++) {
        setUpgradeIteration(iteration);

        // Step 2: Wait before verifying to avoid rate limits
        setUpgradeStep("verifying");
        toast.info(`Waiting 10s before verification to avoid rate limits...`);
        await sleep(10000);
        lastVerification = await callVerify(currentImageUrl);
        setVerification(lastVerification);
        onVerificationComplete?.(lastVerification);

        if (lastVerification.overall_verdict === "PASS") {
          toast.success(`✅ Verified PASS on iteration ${iteration} — Score: ${lastVerification.overall_score}/100`);
          setUpgradeStep("done");
          return;
        }

        // If we've hit max iterations, stop
        if (iteration >= maxIterations) {
          toast.warning(`Reached max ${maxIterations} upgrade iterations. Best score: ${lastVerification.overall_score}/100`);
          setUpgradeStep("done");
          return;
        }

        // Step 3: Extract corrections and regenerate
        const corrections = extractCorrections(lastVerification);
        if (corrections.length === 0) {
          toast.info("No specific corrections found to apply.");
          setUpgradeStep("done");
          return;
        }

        setUpgradeStep("upgrading");
        toast.info(`Iteration ${iteration}: Applying ${corrections.length} corrections...`);

        const upgradeResult = await callGenerate(corrections, currentImageUrl);
        currentImageUrl = upgradeResult.image_url;
        currentDesc = upgradeResult.description;
        setImageUrl(currentImageUrl);
        setDescription(currentDesc);
        onImageGenerated?.(currentImageUrl);
      }
    } catch (e: any) {
      console.error("Auto-upgrade error:", e);
      toast.error(e.message || "Auto-upgrade failed");
    } finally {
      setUpgradeStep("done");
    }
  };

  const downloadImage = () => {
    if (!imageUrl) return;
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `${projectName.replace(/\s+/g, "_")}_schematic.png`;
    a.click();
  };

  const isProcessing = upgradeStep === "generating" || upgradeStep === "verifying" || upgradeStep === "upgrading";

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

  const stepLabel = () => {
    if (upgradeStep === "generating") return `Generating circuit image...`;
    if (upgradeStep === "verifying") return `Verifying accuracy (iteration ${upgradeIteration})...`;
    if (upgradeStep === "upgrading") return `Upgrading with ${upgradeIteration} corrections applied...`;
    return "";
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
      {!imageUrl && !loading && !isProcessing && (
        <div className="bg-card border border-border rounded-xl p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
            <ImageIcon className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-1">AI Circuit Rendering</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Generate a professional schematic image with built-in verification and auto-correction.
            </p>
          </div>
          <div className="flex gap-3 justify-center">
            <Button onClick={generateImage} variant="outline" className="gap-2">
              <ImageIcon className="h-4 w-4" /> Quick Generate
            </Button>
            <Button onClick={generateAndUpgrade} className="gap-2">
              <Zap className="h-4 w-4" /> Generate, Verify & Upgrade
            </Button>
          </div>
        </div>
      )}

      {(loading || isProcessing) && (
        <div className="bg-card border border-border rounded-xl p-8 text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-foreground font-medium">
            {loading ? "Generating circuit schematic..." : stepLabel()}
          </p>
          {isProcessing && (
            <div className="max-w-xs mx-auto space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Generate</span>
                <span>Verify</span>
                <span>Upgrade</span>
              </div>
              <div className="flex gap-1">
                <div className={`h-2 flex-1 rounded-l-full ${upgradeStep === "generating" ? "bg-primary animate-pulse" : "bg-primary"}`} />
                <div className={`h-2 flex-1 ${upgradeStep === "verifying" ? "bg-primary animate-pulse" : ["upgrading", "done"].includes(upgradeStep) ? "bg-primary" : "bg-muted"}`} />
                <div className={`h-2 flex-1 rounded-r-full ${upgradeStep === "upgrading" ? "bg-primary animate-pulse" : upgradeStep === "done" as string ? "bg-primary" : "bg-muted"}`} />
              </div>
              {upgradeIteration > 0 && (
                <p className="text-xs text-muted-foreground">Iteration {upgradeIteration}/{maxIterations}</p>
              )}
            </div>
          )}
          <p className="text-xs text-muted-foreground/60">This may take 30-90 seconds for full verification</p>
        </div>
      )}

      {imageUrl && !loading && !isProcessing && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-primary" />
              AI-Generated Schematic
              {verification?.overall_verdict === "PASS" && (
                <Badge className="bg-green-500/10 text-green-400 border-green-500/30 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Verified
                </Badge>
              )}
            </h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs h-7" onClick={verifyImage} disabled={verifying}>
                {verifying ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />}
                {verifying ? "Verifying..." : "Verify"}
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs h-7" onClick={generateAndUpgrade} disabled={isProcessing}>
                <Zap className="h-3 w-3" /> Auto-Upgrade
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
            <img src={imageUrl} alt={`${projectName} circuit schematic`} className="w-full h-auto rounded-lg" />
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
                        <span className="text-xs flex items-center gap-1">{boolIcon(c.correct_symbol)} Symbol</span>
                        <span className="text-xs flex items-center gap-1">{boolIcon(c.correct_label)} Label</span>
                        <span className="text-xs flex items-center gap-1">{boolIcon(c.correct_position)} Position</span>
                      </div>
                      {c.notes && <p className="text-xs text-muted-foreground ml-6">{c.notes}</p>}
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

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
                        <span className="text-xs flex items-center gap-1">{boolIcon(c.correct_routing)} Routing</span>
                        <span className="text-xs flex items-center gap-1">{boolIcon(c.correct_junctions)} Junctions</span>
                      </div>
                      {c.notes && <p className="text-xs text-muted-foreground ml-6">{c.notes}</p>}
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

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

            {verification.issues.length > 0 && (
              <AccordionItem value="issues">
                <AccordionTrigger className="text-sm py-2">
                  <span className="flex items-center gap-2">
                    Issues
                    <Badge variant="outline" className="text-xs border-red-500/30 text-red-400">
                      {verification.issues.filter(i => i.severity === "critical").length} critical
                    </Badge>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2">
                    {verification.issues.map((issue, i) => (
                      <div key={i} className="flex items-start gap-2 bg-muted/30 rounded-lg p-3">
                        {severityIcon(issue.severity)}
                        <div>
                          <Badge className={`text-[10px] mb-1 ${
                            issue.severity === "critical" ? "bg-red-500/10 text-red-400 border-red-500/30"
                            : issue.severity === "warning" ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
                            : "bg-blue-500/10 text-blue-400 border-blue-500/30"
                          }`}>{issue.severity}</Badge>
                          <p className="text-xs text-foreground">{issue.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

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
