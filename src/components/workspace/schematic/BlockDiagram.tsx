import React from "react";

type Block = {
  id: string;
  label: string;
  detail?: string;
  color?: string;
};

type Props = {
  analysis: Record<string, any> | null;
  projectName: string;
};

export default function BlockDiagram({ analysis, projectName }: Props) {
  if (!analysis) return null;

  // Build blocks from topology and components
  const blocks: Block[] = [];
  const topology = analysis.topology || analysis.topology_suggestions?.[0]?.name || analysis.topology_suggestions?.[0] || "";

  // Input stage
  blocks.push({
    id: "input",
    label: "Input Source",
    detail: analysis.voltage_estimate || "DC In",
    color: "hsl(var(--primary))",
  });

  // Main processing stages from topology
  if (topology.toLowerCase().includes("inverter") || topology.toLowerCase().includes("h-bridge")) {
    blocks.push({ id: "boost", label: "DC-DC Boost", detail: "Step-up Converter" });
    blocks.push({ id: "hbridge", label: "H-Bridge", detail: topology, color: "hsl(var(--primary))" });
    blocks.push({ id: "filter", label: "Output Filter", detail: "LC Filter" });
  } else if (topology.toLowerCase().includes("buck")) {
    blocks.push({ id: "controller", label: "PWM Controller", detail: "Switching Control" });
    blocks.push({ id: "power", label: "Power Stage", detail: topology, color: "hsl(var(--primary))" });
    blocks.push({ id: "filter", label: "Output Filter", detail: "LC Filter" });
  } else if (topology.toLowerCase().includes("amplifier") || topology.toLowerCase().includes("amp")) {
    blocks.push({ id: "preamp", label: "Pre-Amp", detail: "Signal Conditioning" });
    blocks.push({ id: "power", label: "Power Amp", detail: topology, color: "hsl(var(--primary))" });
  } else {
    // Generic blocks from key components
    const kc = analysis.key_components || [];
    if (kc.length > 0) {
      kc.slice(0, 3).forEach((c: string, i: number) => {
        blocks.push({ id: `stage${i}`, label: c, detail: "Processing Stage" });
      });
    } else {
      blocks.push({ id: "process", label: "Processing", detail: topology || "Main Circuit", color: "hsl(var(--primary))" });
    }
  }

  // Control block
  blocks.push({ id: "control", label: "Control Logic", detail: "MCU / Driver IC" });

  // Output
  blocks.push({
    id: "output",
    label: "Output",
    detail: analysis.power_estimate || "Load",
    color: "hsl(var(--accent))",
  });

  const blockW = 120;
  const blockH = 50;
  const gap = 30;
  const mainBlocks = blocks.filter(b => b.id !== "control");
  const totalW = mainBlocks.length * (blockW + gap) - gap;
  const startX = 40;
  const mainY = 60;

  return (
    <div className="bg-card border border-border rounded-xl p-4 overflow-x-auto">
      <h3 className="text-sm font-semibold mb-3 flex items-center gap-2 text-foreground">
        <svg className="h-4 w-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <rect x={3} y={3} width={7} height={7} rx={1} />
          <rect x={14} y={3} width={7} height={7} rx={1} />
          <rect x={3} y={14} width={7} height={7} rx={1} />
          <line x1={10} y1={6.5} x2={14} y2={6.5} />
          <line x1={6.5} y1={10} x2={6.5} y2={14} />
        </svg>
        System Block Diagram
      </h3>
      <svg
        width={Math.max(totalW + 80, 500)}
        height={180}
        viewBox={`0 0 ${Math.max(totalW + 80, 500)} 180`}
        className="w-full"
      >
        {/* Title */}
        <text x={startX} y={20} style={{ fontSize: 11, fill: "hsl(var(--foreground))", fontWeight: 600 }}>
          {projectName} — Signal Flow
        </text>

        {/* Main flow blocks */}
        {mainBlocks.map((block, i) => {
          const bx = startX + i * (blockW + gap);
          const by = mainY;
          return (
            <g key={block.id}>
              <rect
                x={bx} y={by} width={blockW} height={blockH} rx={6}
                fill={block.color ? block.color.replace(")", " / 0.12)").replace("hsl(", "hsl(") : "hsl(var(--secondary))"}
                stroke={block.color || "hsl(var(--border))"}
                strokeWidth={block.color ? 2 : 1}
              />
              <text
                x={bx + blockW / 2} y={by + 22}
                textAnchor="middle"
                style={{ fontSize: 10, fill: "hsl(var(--foreground))", fontWeight: 600, fontFamily: "monospace" }}
              >
                {block.label}
              </text>
              <text
                x={bx + blockW / 2} y={by + 36}
                textAnchor="middle"
                style={{ fontSize: 8, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}
              >
                {block.detail}
              </text>
              {/* Arrow to next */}
              {i < mainBlocks.length - 1 && (
                <g>
                  <line
                    x1={bx + blockW} y1={by + blockH / 2}
                    x2={bx + blockW + gap} y2={by + blockH / 2}
                    stroke="hsl(var(--primary))" strokeWidth={2}
                  />
                  <polygon
                    points={`${bx + blockW + gap - 6},${by + blockH / 2 - 4} ${bx + blockW + gap},${by + blockH / 2} ${bx + blockW + gap - 6},${by + blockH / 2 + 4}`}
                    fill="hsl(var(--primary))"
                  />
                </g>
              )}
            </g>
          );
        })}

        {/* Control block below */}
        {(() => {
          const cx = startX + Math.floor(mainBlocks.length / 2) * (blockW + gap);
          const cy = mainY + blockH + 25;
          return (
            <g>
              <rect
                x={cx} y={cy} width={blockW} height={38} rx={6}
                fill="hsl(var(--secondary))"
                stroke="hsl(var(--border))"
                strokeWidth={1}
                strokeDasharray="4,3"
              />
              <text
                x={cx + blockW / 2} y={cy + 16}
                textAnchor="middle"
                style={{ fontSize: 10, fill: "hsl(var(--foreground))", fontWeight: 600, fontFamily: "monospace" }}
              >
                Control Logic
              </text>
              <text
                x={cx + blockW / 2} y={cy + 28}
                textAnchor="middle"
                style={{ fontSize: 8, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}
              >
                MCU / Driver IC
              </text>
              {/* Dashed line up to main flow */}
              <line
                x1={cx + blockW / 2} y1={cy}
                x2={cx + blockW / 2} y2={mainY + blockH}
                stroke="hsl(var(--muted-foreground))" strokeWidth={1} strokeDasharray="4,3"
              />
            </g>
          );
        })()}

        {/* Legend */}
        <g transform={`translate(${startX}, 170)`}>
          <text style={{ fontSize: 7, fill: "hsl(var(--muted-foreground))" }}>
            ■ Primary Path  ┄ Control/Feedback
          </text>
        </g>
      </svg>
    </div>
  );
}
