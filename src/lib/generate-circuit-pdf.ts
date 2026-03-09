import jsPDF from "jspdf";

type AnalysisData = {
  project_name?: string;
  description?: string;
  components?: { name: string; value?: string; package?: string; quantity?: number }[];
  connections?: { from: string; to: string; net_name?: string }[];
  topology?: string;
  voltage_estimate?: string;
  current_estimate?: string;
  power_estimate?: string;
  scale_category?: string;
  risk_level?: string;
  industry_sectors?: string[];
  confidence?: number;
  safety_warnings?: string[];
  suggestions?: string[];
  topology_suggestions?: any[];
  key_components?: string[];
  functional_blocks?: any[];
  design_notes?: string[];
  operating_conditions?: Record<string, any>;
};

type ProjectData = {
  name: string;
  description?: string | null;
  scale_category?: string | null;
  risk_level?: string | null;
  status?: string | null;
  industry_sectors?: string[] | null;
};

type VerificationResult = {
  overall_score: number;
  overall_verdict: "PASS" | "FAIL" | "PARTIAL";
  summary: string;
  component_checks?: { component: string; present: boolean; correct_symbol: boolean; correct_label: boolean; notes: string }[];
  connection_checks?: { connection: string; present: boolean; correct_routing: boolean; notes: string }[];
  style_checks?: Record<string, boolean>;
  issues?: { severity: string; description: string }[];
  recommendations?: string[];
};

const C = {
  primary: [14, 165, 233] as [number, number, number],
  dark: [15, 23, 42] as [number, number, number],
  muted: [100, 116, 139] as [number, number, number],
  light: [241, 245, 249] as [number, number, number],
  danger: [239, 68, 68] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  accent: [34, 197, 94] as [number, number, number],
  warning: [234, 179, 8] as [number, number, number],
};

function header(doc: jsPDF, projectName: string) {
  doc.setFillColor(...C.dark);
  doc.rect(0, 0, 210, 32, "F");
  doc.setFillColor(...C.primary);
  doc.rect(0, 32, 210, 1.5, "F");
  doc.setTextColor(...C.white);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("AI Circuit Design CoPilot — Complete Build Package", 14, 15);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(projectName, 14, 23);
  doc.setFontSize(8);
  doc.text(`Generated: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, 196, 23, { align: "right" });
}

function section(doc: jsPDF, y: number, title: string): number {
  doc.setFillColor(...C.primary);
  doc.rect(14, y, 3, 7, "F");
  doc.setTextColor(...C.dark);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(title, 20, y + 5.5);
  return y + 12;
}

function pageCheck(doc: jsPDF, y: number, needed = 20): number {
  if (y + needed > 280) { doc.addPage(); return 15; }
  return y;
}

function trunc(s: string, max: number): string {
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

function kvRow(doc: jsPDF, y: number, label: string, value: string): number {
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.dark);
  doc.setFontSize(9);
  doc.text(`${label}:`, 20, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...C.muted);
  doc.text(String(value), 55, y);
  return y + 5.5;
}

// ======= SCHEMATIC DRAWING HELPERS =======

function drawResistor(doc: jsPDF, x: number, y: number, label: string, value?: string) {
  doc.setDrawColor(...C.dark);
  doc.setLineWidth(0.3);
  doc.line(x - 8, y, x - 5, y);
  const pts: [number, number][] = [[-5, 0], [-4, -2], [-2, 2], [0, -2], [2, 2], [4, -2], [5, 0]];
  for (let i = 0; i < pts.length - 1; i++) {
    doc.line(x + pts[i][0], y + pts[i][1], x + pts[i + 1][0], y + pts[i + 1][1]);
  }
  doc.line(x + 5, y, x + 8, y);
  doc.setFontSize(5);
  doc.setTextColor(...C.dark);
  doc.text(label, x, y - 4, { align: "center" });
  if (value) { doc.setTextColor(...C.muted); doc.text(value, x, y + 5, { align: "center" }); }
}

function drawCapacitor(doc: jsPDF, x: number, y: number, label: string, value?: string) {
  doc.setDrawColor(...C.dark);
  doc.setLineWidth(0.3);
  doc.line(x - 8, y, x - 1.5, y);
  doc.line(x - 1.5, y - 3, x - 1.5, y + 3);
  doc.line(x + 1.5, y - 3, x + 1.5, y + 3);
  doc.line(x + 1.5, y, x + 8, y);
  doc.setFontSize(5);
  doc.setTextColor(...C.dark);
  doc.text(label, x, y - 5, { align: "center" });
  if (value) { doc.setTextColor(...C.muted); doc.text(value, x, y + 6, { align: "center" }); }
}

function drawDiode(doc: jsPDF, x: number, y: number, label: string) {
  doc.setDrawColor(...C.dark);
  doc.setLineWidth(0.3);
  doc.line(x - 8, y, x - 2, y);
  doc.triangle(x - 2, y - 2.5, x - 2, y + 2.5, x + 2, y, "S");
  doc.line(x + 2, y - 2.5, x + 2, y + 2.5);
  doc.line(x + 2, y, x + 8, y);
  doc.setFontSize(5);
  doc.setTextColor(...C.dark);
  doc.text(label, x, y - 5, { align: "center" });
}

function drawMOSFET(doc: jsPDF, x: number, y: number, label: string) {
  doc.setDrawColor(...C.dark);
  doc.setLineWidth(0.3);
  doc.line(x - 8, y, x - 3, y);
  doc.line(x - 3, y - 4, x - 3, y + 4);
  doc.line(x - 1, y - 4, x - 1, y - 2);
  doc.line(x - 1, y - 1, x - 1, y + 1);
  doc.line(x - 1, y + 2, x - 1, y + 4);
  doc.line(x - 1, y - 3, x + 4, y - 3);
  doc.line(x + 4, y - 3, x + 4, y - 6);
  doc.line(x - 1, y + 3, x + 4, y + 3);
  doc.line(x + 4, y + 3, x + 4, y + 6);
  doc.setFontSize(5);
  doc.setTextColor(...C.dark);
  doc.text(label, x + 6, y - 4);
}

function drawIC(doc: jsPDF, x: number, y: number, label: string) {
  doc.setDrawColor(...C.dark);
  doc.setFillColor(...C.light);
  doc.setLineWidth(0.3);
  doc.roundedRect(x - 6, y - 5, 12, 10, 1, 1, "FD");
  doc.setFontSize(4);
  doc.setTextColor(...C.dark);
  doc.text(trunc(label, 8), x, y + 1, { align: "center" });
}

function drawSchematicPage(doc: jsPDF, a: AnalysisData, projectName: string) {
  doc.addPage();
  doc.setFillColor(...C.dark);
  doc.rect(0, 0, 210, 20, "F");
  doc.setTextColor(...C.white);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Circuit Schematic", 14, 13);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text(projectName, 196, 13, { align: "right" });
  doc.setFillColor(...C.primary);
  doc.rect(0, 20, 210, 1, "F");

  doc.setDrawColor(...C.muted);
  doc.setLineWidth(0.4);
  doc.rect(8, 25, 194, 258, "S");

  doc.setDrawColor(220, 220, 220);
  for (let gx = 18; gx < 196; gx += 10) {
    for (let gy = 35; gy < 275; gy += 10) {
      doc.circle(gx, gy, 0.2, "F");
    }
  }

  const components = a.components || [];
  if (components.length === 0) {
    doc.setFontSize(10);
    doc.setTextColor(...C.muted);
    doc.text("No component data available for schematic.", 105, 150, { align: "center" });
    return;
  }

  const cols = 4;
  const spacingX = 44;
  const spacingY = 35;
  const startX = 35;
  const startY = 50;

  const getSymType = (name: string): string => {
    const n = name.toLowerCase();
    if (n.includes("resistor") || n.startsWith("r")) return "resistor";
    if (n.includes("capacitor") || n.startsWith("c")) return "capacitor";
    if (n.includes("diode") || n.startsWith("d") || n.includes("led")) return "diode";
    if (n.includes("mosfet") || n.includes("transistor") || n.includes("fet") || n.startsWith("q")) return "mosfet";
    return "ic";
  };

  components.forEach((comp, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = startX + col * spacingX;
    const cy = startY + row * spacingY;

    if (cy > 270) return;

    const sym = getSymType(comp.name);
    switch (sym) {
      case "resistor": drawResistor(doc, cx, cy, comp.name, comp.value); break;
      case "capacitor": drawCapacitor(doc, cx, cy, comp.name, comp.value); break;
      case "diode": drawDiode(doc, cx, cy, comp.name); break;
      case "mosfet": drawMOSFET(doc, cx, cy, comp.name); break;
      default: drawIC(doc, cx, cy, comp.name); break;
    }

    if (i < components.length - 1 && col < cols - 1) {
      doc.setDrawColor(...C.muted);
      doc.setLineWidth(0.2);
      doc.line(cx + 8, cy, cx + spacingX - 8, cy);
    }
  });

  const connections = a.connections || [];
  if (connections.length > 0) {
    doc.setDrawColor(...C.primary);
    doc.setLineWidth(0.3);
    connections.slice(0, 20).forEach((conn, i) => {
      const ly = 265 - (i % 3) * 4;
      const lx = 15 + Math.floor(i / 3) * 50;
      if (lx < 190) {
        doc.setFontSize(4);
        doc.setTextColor(...C.primary);
        doc.text(`${conn.from} → ${conn.to} [${conn.net_name || "net"}]`, lx, ly);
      }
    });
  }

  doc.setFillColor(...C.light);
  doc.rect(130, 268, 72, 14, "F");
  doc.setDrawColor(...C.muted);
  doc.rect(130, 268, 72, 14, "S");
  doc.setFontSize(6);
  doc.setTextColor(...C.dark);
  doc.setFont("helvetica", "bold");
  doc.text(projectName, 134, 273);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(...C.muted);
  doc.text(`${a.topology || "Circuit"} | ${a.voltage_estimate || ""} | CoPilot`, 134, 278);
}

function drawBlockDiagramPage(doc: jsPDF, a: AnalysisData, projectName: string) {
  doc.addPage();
  doc.setFillColor(...C.dark);
  doc.rect(0, 0, 210, 20, "F");
  doc.setTextColor(...C.white);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("System Block Diagram", 14, 13);
  doc.setFillColor(...C.primary);
  doc.rect(0, 20, 210, 1, "F");

  const topology = a.topology || a.topology_suggestions?.[0]?.name || a.topology_suggestions?.[0] || "";
  const blocks: { label: string; detail: string; highlight?: boolean }[] = [
    { label: "Input Source", detail: a.voltage_estimate || "DC In", highlight: true },
  ];

  if (topology.toLowerCase().includes("inverter") || topology.toLowerCase().includes("h-bridge")) {
    blocks.push({ label: "DC-DC Boost", detail: "Step-up" });
    blocks.push({ label: "H-Bridge", detail: topology, highlight: true });
    blocks.push({ label: "Output Filter", detail: "LC Filter" });
  } else if (topology.toLowerCase().includes("buck")) {
    blocks.push({ label: "PWM Controller", detail: "Control" });
    blocks.push({ label: "Power Stage", detail: topology, highlight: true });
    blocks.push({ label: "Output Filter", detail: "LC Filter" });
  } else {
    const kc = a.key_components || [];
    kc.slice(0, 3).forEach((c) => blocks.push({ label: c, detail: "Stage" }));
    if (kc.length === 0) blocks.push({ label: "Processing", detail: topology || "Main", highlight: true });
  }
  blocks.push({ label: "Output Load", detail: a.power_estimate || "Load", highlight: true });

  const bw = 38;
  const bh = 18;
  const gap = 12;
  const totalW = blocks.length * (bw + gap) - gap;
  const sx = (210 - totalW) / 2;
  const by = 80;

  blocks.forEach((b, i) => {
    const bx = sx + i * (bw + gap);
    const fc = b.highlight ? C.primary : C.light;
    doc.setFillColor(fc[0], fc[1], fc[2]);
    doc.roundedRect(bx, by, bw, bh, 2, 2, "F");
    doc.setFontSize(6);
    doc.setFont("helvetica", "bold");
    const tc = b.highlight ? C.white : C.dark;
    doc.setTextColor(tc[0], tc[1], tc[2]);
    doc.text(trunc(b.label, 12), bx + bw / 2, by + 7, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5);
    const dc = b.highlight ? [200, 230, 255] as [number, number, number] : C.muted;
    doc.setTextColor(dc[0], dc[1], dc[2]);
    doc.text(trunc(b.detail, 14), bx + bw / 2, by + 13, { align: "center" });

    if (i < blocks.length - 1) {
      doc.setDrawColor(...C.primary);
      doc.setLineWidth(0.5);
      doc.line(bx + bw, by + bh / 2, bx + bw + gap, by + bh / 2);
      doc.setFillColor(...C.primary);
      doc.triangle(bx + bw + gap - 2, by + bh / 2 - 1.5, bx + bw + gap - 2, by + bh / 2 + 1.5, bx + bw + gap, by + bh / 2, "F");
    }
  });

  const cx = sx + Math.floor(blocks.length / 2) * (bw + gap);
  const cy = by + bh + 20;
  doc.setFillColor(...C.light);
  doc.setDrawColor(...C.muted);
  doc.setLineDashPattern([1, 1], 0);
  doc.roundedRect(cx, cy, bw, bh, 2, 2, "FD");
  doc.setLineDashPattern([], 0);
  doc.setFontSize(6);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.dark);
  doc.text("Control Logic", cx + bw / 2, cy + 7, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(...C.muted);
  doc.text("MCU / Driver IC", cx + bw / 2, cy + 13, { align: "center" });

  doc.setDrawColor(...C.muted);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(cx + bw / 2, cy, cx + bw / 2, by + bh);
  doc.setLineDashPattern([], 0);
}

// ======= AI RENDERED SCHEMATIC PAGE =======
async function drawRenderedSchematicPage(doc: jsPDF, imageUrl: string, verification: VerificationResult | null, projectName: string): Promise<number> {
  doc.addPage();
  doc.setFillColor(...C.dark);
  doc.rect(0, 0, 210, 20, "F");
  doc.setTextColor(...C.white);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("AI-Rendered Circuit Schematic", 14, 13);
  doc.setFillColor(...C.primary);
  doc.rect(0, 20, 210, 1, "F");

  let y = 28;

  // Verification badge
  if (verification) {
    const badgeColor = verification.overall_verdict === "PASS" ? C.accent :
                       verification.overall_verdict === "PARTIAL" ? C.warning : C.danger;
    doc.setFillColor(badgeColor[0], badgeColor[1], badgeColor[2]);
    doc.roundedRect(14, y, 50, 8, 2, 2, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    doc.text(`✓ VERIFIED: ${verification.overall_verdict}`, 16, y + 5.5);

    doc.setFillColor(...C.light);
    doc.roundedRect(68, y, 35, 8, 2, 2, "F");
    doc.setTextColor(...C.dark);
    doc.text(`Score: ${verification.overall_score}/100`, 70, y + 5.5);

    y += 12;
  }

  // Embed image
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });

    const imgWidth = 180;
    const imgHeight = 120;
    doc.addImage(dataUrl, "PNG", 15, y, imgWidth, imgHeight);
    y += imgHeight + 8;
  } catch {
    doc.setFontSize(10);
    doc.setTextColor(...C.muted);
    doc.text("AI-rendered schematic image could not be embedded.", 105, y + 50, { align: "center" });
    doc.setFontSize(8);
    doc.text(`Image URL: ${imageUrl}`, 105, y + 60, { align: "center" });
    y += 80;
  }

  // Title block
  doc.setFillColor(...C.light);
  doc.rect(14, y, 182, 12, "F");
  doc.setDrawColor(...C.muted);
  doc.rect(14, y, 182, 12, "S");
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.dark);
  doc.text(projectName, 18, y + 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(...C.muted);
  doc.text("AI-Generated & Verified Schematic | CoPilot Build Package", 18, y + 10);
  doc.text(new Date().toLocaleDateString(), 190, y + 5, { align: "right" });

  return y + 16;
}

// ======= VERIFICATION REPORT PAGE =======
function drawVerificationReportPage(doc: jsPDF, verification: VerificationResult) {
  doc.addPage();
  doc.setFillColor(...C.dark);
  doc.rect(0, 0, 210, 20, "F");
  doc.setTextColor(...C.white);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Circuit Verification Report", 14, 13);
  doc.setFillColor(...C.primary);
  doc.rect(0, 20, 210, 1, "F");

  let y = 28;

  // Summary box
  const verdictColor = verification.overall_verdict === "PASS" ? C.accent :
                       verification.overall_verdict === "PARTIAL" ? C.warning : C.danger;
  doc.setFillColor(verdictColor[0], verdictColor[1], verdictColor[2]);
  doc.roundedRect(14, y, 182, 18, 2, 2, "F");
  doc.setTextColor(...C.white);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(`Verdict: ${verification.overall_verdict}`, 20, y + 7);
  doc.setFontSize(18);
  doc.text(`${verification.overall_score}/100`, 180, y + 12, { align: "right" });
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  const summaryLines = doc.splitTextToSize(verification.summary, 150);
  doc.text(summaryLines[0] || "", 20, y + 14);
  y += 24;

  // Component Checks
  const compChecks = verification.component_checks || [];
  if (compChecks.length > 0) {
    y = section(doc, y, `Component Verification (${compChecks.length})`);
    doc.setFillColor(...C.dark);
    doc.rect(14, y, 182, 7, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    ["Component", "Present", "Symbol", "Label", "Notes"].forEach((h, i) => doc.text(h, 14 + i * 36 + 3, y + 5));
    y += 7;

    compChecks.forEach((check, i) => {
      y = pageCheck(doc, y, 7);
      if (i % 2 === 0) { doc.setFillColor(...C.light); doc.rect(14, y, 182, 6.5, "F"); }
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.dark);
      doc.text(trunc(check.component, 16), 17, y + 4.5);
      doc.setTextColor(check.present ? C.accent[0] : C.danger[0], check.present ? C.accent[1] : C.danger[1], check.present ? C.accent[2] : C.danger[2]);
      doc.text(check.present ? "✓" : "✗", 53, y + 4.5);
      doc.text(check.correct_symbol ? "✓" : "✗", 89, y + 4.5);
      doc.text(check.correct_label ? "✓" : "✗", 125, y + 4.5);
      doc.setTextColor(...C.muted);
      doc.text(trunc(check.notes || "—", 22), 161, y + 4.5);
      y += 6.5;
    });
    y += 4;
  }

  // Connection Checks
  const connChecks = verification.connection_checks || [];
  if (connChecks.length > 0) {
    y = pageCheck(doc, y, 30);
    y = section(doc, y, `Connection Verification (${connChecks.length})`);
    doc.setFillColor(...C.dark);
    doc.rect(14, y, 182, 7, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    ["Connection", "Present", "Routing", "Notes"].forEach((h, i) => doc.text(h, 14 + i * 45 + 3, y + 5));
    y += 7;

    connChecks.forEach((check, i) => {
      y = pageCheck(doc, y, 7);
      if (i % 2 === 0) { doc.setFillColor(...C.light); doc.rect(14, y, 182, 6.5, "F"); }
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.dark);
      doc.text(trunc(check.connection, 20), 17, y + 4.5);
      doc.setTextColor(check.present ? C.accent[0] : C.danger[0], check.present ? C.accent[1] : C.danger[1], check.present ? C.accent[2] : C.danger[2]);
      doc.text(check.present ? "✓" : "✗", 62, y + 4.5);
      doc.text(check.correct_routing ? "✓" : "✗", 107, y + 4.5);
      doc.setTextColor(...C.muted);
      doc.text(trunc(check.notes || "—", 28), 152, y + 4.5);
      y += 6.5;
    });
    y += 4;
  }

  // Style Checks
  const styleChecks = verification.style_checks || {};
  const styleKeys = Object.keys(styleChecks);
  if (styleKeys.length > 0) {
    y = pageCheck(doc, y, 30);
    y = section(doc, y, "Style & Convention Checks");
    styleKeys.forEach((key) => {
      y = pageCheck(doc, y, 6);
      const passed = styleChecks[key];
      doc.setTextColor(passed ? C.accent[0] : C.danger[0], passed ? C.accent[1] : C.danger[1], passed ? C.accent[2] : C.danger[2]);
      doc.setFontSize(8);
      doc.text(passed ? "✓" : "✗", 20, y);
      doc.setTextColor(...C.dark);
      doc.text(key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()), 28, y);
      y += 5;
    });
    y += 4;
  }

  // Issues
  const issues = verification.issues || [];
  if (issues.length > 0) {
    y = pageCheck(doc, y, 20);
    y = section(doc, y, "Issues Found");
    issues.forEach((issue) => {
      y = pageCheck(doc, y, 10);
      const ic = issue.severity === "critical" ? C.danger : issue.severity === "warning" ? C.warning : C.primary;
      doc.setFillColor(ic[0], ic[1], ic[2], 0.1);
      const lines = doc.splitTextToSize(issue.description, 165);
      const bh = lines.length * 4 + 4;
      doc.setFillColor(ic[0], ic[1], ic[2]);
      doc.roundedRect(14, y, 3, bh, 0.5, 0.5, "F");
      doc.setFontSize(7);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(ic[0], ic[1], ic[2]);
      doc.text(issue.severity.toUpperCase(), 20, y + 3);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.dark);
      doc.text(lines, 45, y + 3);
      y += bh + 2;
    });
    y += 4;
  }

  // Recommendations
  const recs = verification.recommendations || [];
  if (recs.length > 0) {
    y = pageCheck(doc, y, 20);
    y = section(doc, y, "Recommendations");
    doc.setFontSize(8);
    recs.forEach((rec, i) => {
      y = pageCheck(doc, y, 8);
      doc.setTextColor(...C.accent);
      doc.text(`${i + 1}.`, 20, y);
      doc.setTextColor(...C.dark);
      const lines = doc.splitTextToSize(rec, 160);
      doc.text(lines, 28, y);
      y += lines.length * 4 + 2;
    });
  }
}

// ======= BUILD INSTRUCTIONS PAGE =======
function drawBuildInstructionsPage(doc: jsPDF, a: AnalysisData, projectName: string) {
  doc.addPage();
  doc.setFillColor(...C.dark);
  doc.rect(0, 0, 210, 20, "F");
  doc.setTextColor(...C.white);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Complete Build Instructions", 14, 13);
  doc.setFillColor(...C.primary);
  doc.rect(0, 20, 210, 1, "F");

  let y = 28;

  // Pre-build Checklist
  y = section(doc, y, "Pre-Build Checklist");
  const checklist = [
    "Verify all components match the BOM specifications",
    "Inspect PCB/breadboard for defects",
    "Gather required tools: soldering iron, multimeter, wire strippers",
    "Set up ESD-safe workstation",
    "Review safety warnings before proceeding",
  ];
  doc.setFontSize(9);
  checklist.forEach((item) => {
    y = pageCheck(doc, y, 6);
    doc.setFillColor(...C.light);
    doc.rect(20, y - 3, 3, 3, "S");
    doc.setTextColor(...C.dark);
    doc.text(item, 26, y);
    y += 6;
  });
  y += 6;

  // Power Section Build Steps
  y = pageCheck(doc, y, 40);
  y = section(doc, y, "Assembly Sequence");

  const voltage = a.voltage_estimate || "specified voltage";
  const power = a.power_estimate || "rated power";
  const topology = a.topology || a.topology_suggestions?.[0]?.name || "circuit topology";

  const buildSteps = [
    `Step 1: Install power input components first. Ensure proper polarity for ${voltage} input.`,
    "Step 2: Mount all passive components (resistors, capacitors) according to the schematic.",
    `Step 3: Install active components (ICs, transistors) for ${topology} configuration.`,
    "Step 4: Connect all ground planes and ensure proper star-ground topology.",
    "Step 5: Install output stage components and load connections.",
    "Step 6: Double-check all solder joints and component orientations.",
    `Step 7: Perform continuity check before applying power (expected ${power} capacity).`,
  ];

  doc.setFontSize(9);
  buildSteps.forEach((step) => {
    y = pageCheck(doc, y, 12);
    doc.setTextColor(...C.primary);
    doc.setFont("helvetica", "bold");
    const stepNum = step.match(/Step \d+:/)?.[0] || "";
    doc.text(stepNum, 20, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.dark);
    const content = step.replace(/Step \d+: /, "");
    const lines = doc.splitTextToSize(content, 150);
    doc.text(lines, 38, y);
    y += lines.length * 4.5 + 4;
  });
  y += 4;

  // Key Components Reference
  const kc = a.key_components || [];
  if (kc.length > 0) {
    y = pageCheck(doc, y, 25);
    y = section(doc, y, "Critical Components Reference");
    doc.setFontSize(8);
    kc.forEach((comp, i) => {
      y = pageCheck(doc, y, 6);
      doc.setFillColor(...C.primary);
      doc.circle(22, y - 1, 1.5, "F");
      doc.setTextColor(...C.white);
      doc.setFontSize(6);
      doc.text(String(i + 1), 22, y, { align: "center" });
      doc.setTextColor(...C.dark);
      doc.setFontSize(8);
      doc.text(comp, 28, y);
      y += 5;
    });
    y += 4;
  }

  // Design Notes
  const notes = a.design_notes || [];
  if (notes.length > 0) {
    y = pageCheck(doc, y, 20);
    y = section(doc, y, "Design Notes");
    doc.setFontSize(8);
    notes.forEach((note) => {
      y = pageCheck(doc, y, 10);
      doc.setTextColor(...C.muted);
      doc.text("•", 20, y);
      doc.setTextColor(...C.dark);
      const lines = doc.splitTextToSize(note, 165);
      doc.text(lines, 26, y);
      y += lines.length * 4 + 2;
    });
  }

  // Functional Blocks
  const blocks = a.functional_blocks || [];
  if (blocks.length > 0) {
    y = pageCheck(doc, y, 30);
    y = section(doc, y, "Functional Blocks");
    blocks.forEach((block: any) => {
      y = pageCheck(doc, y, 12);
      doc.setFillColor(...C.light);
      doc.roundedRect(20, y - 3, 170, 10, 1, 1, "F");
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.dark);
      doc.text(block.name || block, 24, y + 2);
      if (block.description) {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...C.muted);
        doc.text(trunc(block.description, 60), 24, y + 6);
      }
      y += 12;
    });
  }
}

// ========== MAIN EXPORT ==========

export async function generateCircuitPDF(
  project: ProjectData,
  analysis: AnalysisData | null,
  options?: {
    simulationResults?: string;
    bomData?: any[];
    assemblySteps?: string[];
    testingProtocol?: string;
    renderedSchematicUrl?: string;
    verificationResult?: VerificationResult;
  }
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const a = analysis || ({} as AnalysisData);
  const opts = options || {};

  header(doc, project.name);
  let y = 42;

  // === Table of Contents ===
  y = section(doc, y, "Table of Contents");
  const tocItems = [
    "1. Project Overview",
    "2. Electrical Specifications",
    "3. AI-Rendered Schematic (Verified)",
    "4. System Block Diagram",
    "5. Detailed Circuit Schematic",
    "6. Verification Report",
    "7. Complete Build Instructions",
    "8. Components List",
    "9. Connections / Netlist",
    "10. Safety Warnings",
    "11. Improvement Suggestions",
  ];
  if (opts.simulationResults) tocItems.push("12. Simulation Results");
  if (opts.bomData && opts.bomData.length > 0) tocItems.push("13. Bill of Materials (BOM)");
  if (opts.assemblySteps) tocItems.push("14. Assembly Instructions");
  if (opts.testingProtocol) tocItems.push("15. Testing Protocol");

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...C.muted);
  tocItems.forEach((item) => {
    doc.text(item, 20, y);
    y += 5;
  });
  y += 6;

  // === Project Overview ===
  y = pageCheck(doc, y, 50);
  y = section(doc, y, "1. Project Overview");
  y = kvRow(doc, y, "Project", project.name);
  y = kvRow(doc, y, "Description", project.description || a.description || "N/A");
  y = kvRow(doc, y, "Scale", project.scale_category || a.scale_category || "N/A");
  y = kvRow(doc, y, "Risk Level", project.risk_level || a.risk_level || "N/A");
  y = kvRow(doc, y, "Status", project.status || "N/A");
  y = kvRow(doc, y, "Topology", a.topology || a.topology_suggestions?.[0]?.name || a.topology_suggestions?.[0] || "N/A");
  y = kvRow(doc, y, "Confidence", a.confidence != null ? `${a.confidence}%` : "N/A");
  if (opts.verificationResult) {
    y = kvRow(doc, y, "Verified", `${opts.verificationResult.overall_verdict} (${opts.verificationResult.overall_score}/100)`);
  }
  y += 4;

  // === Electrical Specifications ===
  y = pageCheck(doc, y, 30);
  y = section(doc, y, "2. Electrical Specifications");
  const specs = [["Voltage", a.voltage_estimate], ["Current", a.current_estimate], ["Power", a.power_estimate]].filter(([, v]) => v);
  if (specs.length > 0) {
    const bw = 55;
    specs.forEach(([label, value], i) => {
      const x = 14 + i * (bw + 5);
      doc.setFillColor(...C.light);
      doc.roundedRect(x, y, bw, 16, 2, 2, "F");
      doc.setFontSize(8);
      doc.setTextColor(...C.muted);
      doc.text(String(label), x + 4, y + 5);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.dark);
      doc.text(String(value), x + 4, y + 12);
      doc.setFont("helvetica", "normal");
    });
    y += 22;
  } else {
    doc.setFontSize(9);
    doc.setTextColor(...C.muted);
    doc.text("No electrical specifications available.", 20, y);
    y += 8;
  }

  // === AI-Rendered Schematic (NEW) ===
  if (opts.renderedSchematicUrl) {
    await drawRenderedSchematicPage(doc, opts.renderedSchematicUrl, opts.verificationResult || null, project.name);
  }

  // === Block Diagram ===
  drawBlockDiagramPage(doc, a, project.name);

  // === Detailed Schematic ===
  drawSchematicPage(doc, a, project.name);

  // === Verification Report (NEW) ===
  if (opts.verificationResult) {
    drawVerificationReportPage(doc, opts.verificationResult);
  }

  // === Build Instructions (NEW) ===
  drawBuildInstructionsPage(doc, a, project.name);

  // === Components Table ===
  doc.addPage();
  let cy = 15;
  cy = section(doc, cy, `8. Components (${(a.components || []).length})`);
  const components = a.components || [];
  if (components.length > 0) {
    doc.setFillColor(...C.dark);
    doc.rect(14, cy, 182, 7, "F");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    const cols = [14, 70, 110, 145, 170];
    ["Component", "Value", "Package", "Qty"].forEach((h, i) => doc.text(h, cols[i] + 3, cy + 5));
    cy += 7;

    components.forEach((comp, i) => {
      cy = pageCheck(doc, cy, 7);
      if (i % 2 === 0) { doc.setFillColor(...C.light); doc.rect(14, cy, 182, 6.5, "F"); }
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.dark);
      doc.text(trunc(comp.name, 30), cols[0] + 3, cy + 4.5);
      doc.setTextColor(...C.muted);
      doc.text(trunc(comp.value || "—", 20), cols[1] + 3, cy + 4.5);
      doc.text(trunc(comp.package || "—", 18), cols[2] + 3, cy + 4.5);
      doc.text(String(comp.quantity || 1), cols[3] + 3, cy + 4.5);
      cy += 6.5;
    });
    cy += 6;
  }

  // === Key Components ===
  const kc = a.key_components || [];
  if (kc.length > 0) {
    cy = pageCheck(doc, cy, 20);
    cy = section(doc, cy, "Key Components");
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.muted);
    const kcLines = doc.splitTextToSize(kc.join("  •  "), 170);
    doc.text(kcLines, 20, cy);
    cy += kcLines.length * 5 + 4;
  }

  // === Connections ===
  const connections = a.connections || [];
  if (connections.length > 0) {
    cy = pageCheck(doc, cy, 30);
    cy = section(doc, cy, `9. Connections / Netlist (${connections.length})`);
    doc.setFillColor(...C.dark);
    doc.rect(14, cy, 182, 7, "F");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    ["From", "To", "Net"].forEach((h, i) => doc.text(h, 14 + i * 62 + 3, cy + 5));
    cy += 7;

    connections.forEach((conn, i) => {
      cy = pageCheck(doc, cy, 7);
      if (i % 2 === 0) { doc.setFillColor(...C.light); doc.rect(14, cy, 182, 6.5, "F"); }
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.dark);
      doc.text(trunc(conn.from, 30), 17, cy + 4.5);
      doc.text(trunc(conn.to, 30), 79, cy + 4.5);
      doc.setTextColor(...C.primary);
      doc.text(trunc(conn.net_name || "—", 30), 141, cy + 4.5);
      cy += 6.5;
    });
    cy += 6;
  }

  // === Safety Warnings ===
  const warnings = a.safety_warnings || [];
  if (warnings.length > 0) {
    cy = pageCheck(doc, cy, 20);
    cy = section(doc, cy, "10. Safety Warnings");
    warnings.forEach((w) => {
      cy = pageCheck(doc, cy, 10);
      doc.setFillColor(254, 242, 242);
      const lines = doc.splitTextToSize(w, 165);
      const bh = lines.length * 4.5 + 5;
      doc.roundedRect(14, cy, 182, bh, 1.5, 1.5, "F");
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.danger);
      doc.text("!", 18, cy + 4.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.dark);
      doc.text(lines, 25, cy + 4.5);
      cy += bh + 3;
    });
    cy += 3;
  }

  // === Suggestions ===
  const suggestions = a.suggestions || [];
  if (suggestions.length > 0) {
    cy = pageCheck(doc, cy, 20);
    cy = section(doc, cy, "11. Improvement Suggestions");
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    suggestions.forEach((s, i) => {
      cy = pageCheck(doc, cy, 8);
      doc.setTextColor(...C.accent);
      doc.text(`${i + 1}.`, 20, cy);
      doc.setTextColor(...C.dark);
      const lines = doc.splitTextToSize(s, 160);
      doc.text(lines, 27, cy);
      cy += lines.length * 4.5 + 2;
    });
    cy += 4;
  }

  // === Simulation Results ===
  if (opts.simulationResults) {
    doc.addPage();
    let sy = 15;
    sy = section(doc, sy, "12. Simulation Results");
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.dark);
    const cleanText = opts.simulationResults
      .replace(/#{1,4}\s*/g, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/`(.*?)`/g, "$1")
      .replace(/\|/g, " | ");
    const simLines = doc.splitTextToSize(cleanText, 175);
    simLines.forEach((line: string) => {
      sy = pageCheck(doc, sy, 5);
      doc.text(line, 18, sy);
      sy += 4;
    });
  }

  // === BOM ===
  if (opts.bomData && opts.bomData.length > 0) {
    doc.addPage();
    let by2 = 15;
    by2 = section(doc, by2, `13. Bill of Materials (${opts.bomData.length} items)`);
    doc.setFillColor(...C.dark);
    doc.rect(14, by2, 182, 7, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    const bcols = [14, 55, 90, 120, 145, 165];
    ["Component", "Value", "Package", "Qty", "Cost", "Supplier"].forEach((h, i) => doc.text(h, bcols[i] + 2, by2 + 5));
    by2 += 7;

    opts.bomData.forEach((item: any, i: number) => {
      by2 = pageCheck(doc, by2, 7);
      if (i % 2 === 0) { doc.setFillColor(...C.light); doc.rect(14, by2, 182, 6.5, "F"); }
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.dark);
      doc.text(trunc(item.name || "", 20), bcols[0] + 2, by2 + 4.5);
      doc.setTextColor(...C.muted);
      doc.text(trunc(item.value || "—", 16), bcols[1] + 2, by2 + 4.5);
      doc.text(trunc(item.package_type || "—", 14), bcols[2] + 2, by2 + 4.5);
      doc.text(String(item.quantity || 1), bcols[3] + 2, by2 + 4.5);
      doc.text(trunc(item.estimated_cost || "—", 10), bcols[4] + 2, by2 + 4.5);
      doc.text(trunc(item.supplier || "—", 12), bcols[5] + 2, by2 + 4.5);
      by2 += 6.5;
    });
  }

  // === Assembly Instructions ===
  if (opts.assemblySteps && opts.assemblySteps.length > 0) {
    doc.addPage();
    let ay = 15;
    ay = section(doc, ay, "14. Assembly Instructions");
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    opts.assemblySteps.forEach((step, i) => {
      ay = pageCheck(doc, ay, 8);
      doc.setTextColor(...C.primary);
      doc.text(`Step ${i + 1}.`, 20, ay);
      doc.setTextColor(...C.dark);
      const lines = doc.splitTextToSize(step, 155);
      doc.text(lines, 38, ay);
      ay += lines.length * 4.5 + 3;
    });
  }

  // === Testing Protocol ===
  if (opts.testingProtocol) {
    doc.addPage();
    let ty = 15;
    ty = section(doc, ty, "15. Testing Protocol");
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.dark);
    const cleanTest = opts.testingProtocol.replace(/#{1,4}\s*/g, "").replace(/\*\*(.*?)\*\*/g, "$1").replace(/`(.*?)`/g, "$1");
    const tLines = doc.splitTextToSize(cleanTest, 175);
    tLines.forEach((line: string) => {
      ty = pageCheck(doc, ty, 5);
      doc.text(line, 18, ty);
      ty += 4;
    });
  }

  // === Industry Sectors ===
  const sectors = project.industry_sectors || a.industry_sectors || [];
  if (sectors.length > 0) {
    cy = pageCheck(doc, 250, 14);
    cy = section(doc, cy, "Industry Sectors");
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.muted);
    doc.text(sectors.join("  •  "), 20, cy);
  }

  // === Footer on every page ===
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFillColor(...C.light);
    doc.rect(0, 290, 210, 7, "F");
    doc.setFontSize(7);
    doc.setTextColor(...C.muted);
    doc.text("AI Circuit Design CoPilot | Complete Build Package", 14, 294);
    doc.text(`Page ${p} of ${pages}`, 196, 294, { align: "right" });
  }

  const filename = `${project.name.replace(/\s+/g, "_")}_build_package.pdf`;
  doc.save(filename);
}
