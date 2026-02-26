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
};

type ProjectData = {
  name: string;
  description?: string | null;
  scale_category?: string | null;
  risk_level?: string | null;
  status?: string | null;
  industry_sectors?: string[] | null;
};

const COLORS = {
  primary: [14, 165, 233] as [number, number, number],     // sky-500
  dark: [15, 23, 42] as [number, number, number],           // slate-900
  muted: [100, 116, 139] as [number, number, number],       // slate-500
  light: [241, 245, 249] as [number, number, number],       // slate-100
  danger: [239, 68, 68] as [number, number, number],        // red-500
  white: [255, 255, 255] as [number, number, number],
  accent: [34, 197, 94] as [number, number, number],        // green-500
};

function drawHeader(doc: jsPDF, projectName: string) {
  // Header bar
  doc.setFillColor(...COLORS.dark);
  doc.rect(0, 0, 210, 32, "F");

  // Accent line
  doc.setFillColor(...COLORS.primary);
  doc.rect(0, 32, 210, 1.5, "F");

  // Title
  doc.setTextColor(...COLORS.white);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("ACDE — Circuit Diagram Report", 14, 15);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(projectName, 14, 23);

  // Date
  doc.setFontSize(8);
  doc.text(`Generated: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, 210 - 14, 23, { align: "right" });
}

function sectionTitle(doc: jsPDF, y: number, title: string): number {
  doc.setFillColor(...COLORS.primary);
  doc.rect(14, y, 3, 7, "F");
  doc.setTextColor(...COLORS.dark);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(title, 20, y + 5.5);
  return y + 12;
}

function checkPage(doc: jsPDF, y: number, needed = 20): number {
  if (y + needed > 280) {
    doc.addPage();
    return 15;
  }
  return y;
}

export function generateCircuitPDF(project: ProjectData, analysis: AnalysisData | null) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const a = analysis || ({} as AnalysisData);

  drawHeader(doc, project.name);

  let y = 42;

  // === Project Overview ===
  y = sectionTitle(doc, y, "Project Overview");
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.muted);

  const overview = [
    ["Project", project.name],
    ["Description", project.description || a.description || "N/A"],
    ["Scale", project.scale_category || a.scale_category || "N/A"],
    ["Risk Level", project.risk_level || a.risk_level || "N/A"],
    ["Status", project.status || "N/A"],
    ["Topology", a.topology || a.topology_suggestions?.[0]?.name || a.topology_suggestions?.[0] || "N/A"],
    ["Confidence", a.confidence != null ? `${a.confidence}%` : "N/A"],
  ];

  overview.forEach(([label, value]) => {
    y = checkPage(doc, y, 6);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.dark);
    doc.text(`${label}:`, 20, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...COLORS.muted);
    doc.text(String(value), 55, y);
    y += 5.5;
  });

  y += 4;

  // === Electrical Specifications ===
  y = checkPage(doc, y, 30);
  y = sectionTitle(doc, y, "Electrical Specifications");

  const specs = [
    ["Voltage", a.voltage_estimate],
    ["Current", a.current_estimate],
    ["Power", a.power_estimate],
  ].filter(([, v]) => v);

  if (specs.length > 0) {
    const boxW = 55;
    specs.forEach(([label, value], i) => {
      const x = 14 + i * (boxW + 5);
      doc.setFillColor(...COLORS.light);
      doc.roundedRect(x, y, boxW, 16, 2, 2, "F");
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.muted);
      doc.text(String(label), x + 4, y + 5);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...COLORS.dark);
      doc.text(String(value), x + 4, y + 12);
      doc.setFont("helvetica", "normal");
    });
    y += 22;
  } else {
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.muted);
    doc.text("No electrical specifications available.", 20, y);
    y += 8;
  }

  // === Components Table ===
  const components = a.components || [];
  if (components.length > 0) {
    y = checkPage(doc, y, 30);
    y = sectionTitle(doc, y, `Components (${components.length})`);

    // Table header
    doc.setFillColor(...COLORS.dark);
    doc.rect(14, y, 182, 7, "F");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.white);
    const cols = [14, 70, 110, 145, 170];
    ["Component", "Value", "Package", "Qty"].forEach((h, i) => {
      doc.text(h, cols[i] + 3, y + 5);
    });
    y += 7;

    components.forEach((c, i) => {
      y = checkPage(doc, y, 7);
      if (i % 2 === 0) {
        doc.setFillColor(...COLORS.light);
        doc.rect(14, y, 182, 6.5, "F");
      }
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...COLORS.dark);
      doc.text(truncate(c.name, 30), cols[0] + 3, y + 4.5);
      doc.setTextColor(...COLORS.muted);
      doc.text(truncate(c.value || "—", 20), cols[1] + 3, y + 4.5);
      doc.text(truncate(c.package || "—", 18), cols[2] + 3, y + 4.5);
      doc.text(String(c.quantity || 1), cols[3] + 3, y + 4.5);
      y += 6.5;
    });
    y += 6;
  }

  // === Key Components ===
  const keyComponents = a.key_components || [];
  if (keyComponents.length > 0) {
    y = checkPage(doc, y, 20);
    y = sectionTitle(doc, y, "Key Components");
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...COLORS.muted);
    const kcText = keyComponents.join("  •  ");
    const lines = doc.splitTextToSize(kcText, 170);
    doc.text(lines, 20, y);
    y += lines.length * 5 + 4;
  }

  // === Connections / Netlist ===
  const connections = a.connections || [];
  if (connections.length > 0) {
    y = checkPage(doc, y, 30);
    y = sectionTitle(doc, y, `Connections / Netlist (${connections.length})`);

    doc.setFillColor(...COLORS.dark);
    doc.rect(14, y, 182, 7, "F");
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...COLORS.white);
    ["From", "To", "Net"].forEach((h, i) => {
      doc.text(h, 14 + i * 62 + 3, y + 5);
    });
    y += 7;

    connections.forEach((c, i) => {
      y = checkPage(doc, y, 7);
      if (i % 2 === 0) {
        doc.setFillColor(...COLORS.light);
        doc.rect(14, y, 182, 6.5, "F");
      }
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...COLORS.dark);
      doc.text(truncate(c.from, 30), 17, y + 4.5);
      doc.text(truncate(c.to, 30), 79, y + 4.5);
      doc.setTextColor(...COLORS.primary);
      doc.text(truncate(c.net_name || "—", 30), 141, y + 4.5);
      y += 6.5;
    });
    y += 6;
  }

  // === Safety Warnings ===
  const warnings = a.safety_warnings || [];
  if (warnings.length > 0) {
    y = checkPage(doc, y, 20);
    y = sectionTitle(doc, y, "Safety Warnings");

    warnings.forEach((w) => {
      y = checkPage(doc, y, 10);
      doc.setFillColor(254, 242, 242);
      const lines = doc.splitTextToSize(w, 165);
      const boxH = lines.length * 4.5 + 5;
      doc.roundedRect(14, y, 182, boxH, 1.5, 1.5, "F");
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...COLORS.danger);
      doc.text("⚠", 18, y + 4.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...COLORS.dark);
      doc.text(lines, 25, y + 4.5);
      y += boxH + 3;
    });
    y += 3;
  }

  // === Suggestions ===
  const suggestions = a.suggestions || [];
  if (suggestions.length > 0) {
    y = checkPage(doc, y, 20);
    y = sectionTitle(doc, y, "Improvement Suggestions");
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");

    suggestions.forEach((s, i) => {
      y = checkPage(doc, y, 8);
      doc.setTextColor(...COLORS.accent);
      doc.text(`${i + 1}.`, 20, y);
      doc.setTextColor(...COLORS.dark);
      const lines = doc.splitTextToSize(s, 160);
      doc.text(lines, 27, y);
      y += lines.length * 4.5 + 2;
    });
    y += 4;
  }

  // === Industry Sectors ===
  const sectors = project.industry_sectors || a.industry_sectors || [];
  if (sectors.length > 0) {
    y = checkPage(doc, y, 14);
    y = sectionTitle(doc, y, "Industry Sectors");
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...COLORS.muted);
    doc.text(sectors.join("  •  "), 20, y);
    y += 8;
  }

  // === Footer on every page ===
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFillColor(...COLORS.light);
    doc.rect(0, 290, 210, 7, "F");
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.muted);
    doc.text("ACDE — AI Circuit Design Engineer", 14, 294);
    doc.text(`Page ${p} of ${pages}`, 196, 294, { align: "right" });
  }

  // Save
  const filename = `${project.name.replace(/\s+/g, "_")}_circuit_diagram.pdf`;
  doc.save(filename);
}

function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}
