import React from "react";
import {
  Resistor, Capacitor, Inductor, Diode, MOSFET, Transformer, IC,
  Ground, VCC, Wire, Junction, getSymbolForType,
} from "./CircuitSymbols";

type Component = {
  name: string;
  value?: string;
  package?: string;
  quantity?: number;
};

type Connection = {
  from: string;
  to: string;
  net_name?: string;
};

type Props = {
  components: Component[];
  connections: Connection[];
  topology?: string;
  projectName: string;
  voltageEstimate?: string;
};

type PlacedComponent = {
  id: string;
  type: string;
  name: string;
  value?: string;
  x: number;
  y: number;
  rotation: number;
};

function layoutComponents(components: Component[]): PlacedComponent[] {
  const placed: PlacedComponent[] = [];
  const cols = 4;
  const spacingX = 140;
  const spacingY = 100;
  const startX = 80;
  const startY = 70;

  // Group by type
  const grouped: Record<string, Component[]> = {};
  components.forEach((c) => {
    const sym = getSymbolForType(c.name);
    if (!grouped[sym]) grouped[sym] = [];
    grouped[sym].push(c);
  });

  let idx = 0;
  Object.entries(grouped).forEach(([type, comps]) => {
    comps.forEach((c) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      placed.push({
        id: c.name,
        type,
        name: c.name,
        value: c.value,
        x: startX + col * spacingX,
        y: startY + row * spacingY,
        rotation: type === "capacitor" || type === "inductor" ? 90 : 0,
      });
      idx++;
    });
  });

  return placed;
}

function renderSymbol(comp: PlacedComponent) {
  const key = comp.id;
  switch (comp.type) {
    case "resistor":
      return <Resistor key={key} x={comp.x} y={comp.y} label={comp.name} value={comp.value} rotation={comp.rotation} />;
    case "capacitor":
      return <Capacitor key={key} x={comp.x} y={comp.y} label={comp.name} value={comp.value} rotation={comp.rotation} />;
    case "inductor":
      return <Inductor key={key} x={comp.x} y={comp.y} label={comp.name} value={comp.value} rotation={comp.rotation} />;
    case "diode":
      return <Diode key={key} x={comp.x} y={comp.y} label={comp.name} value={comp.value} rotation={comp.rotation} />;
    case "mosfet":
      return <MOSFET key={key} x={comp.x} y={comp.y} label={comp.name} rotation={comp.rotation} />;
    case "transformer":
      return <Transformer key={key} x={comp.x} y={comp.y} label={comp.name} rotation={comp.rotation} />;
    case "ic":
    default:
      return <IC key={key} x={comp.x} y={comp.y} label={comp.name} />;
  }
}

export default function DetailedSchematic({ components, connections, topology, projectName, voltageEstimate }: Props) {
  if (!components || components.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-6 text-center">
        <p className="text-sm text-muted-foreground">No component data available for schematic rendering. Upload a circuit diagram or run AI analysis first.</p>
      </div>
    );
  }

  const placed = layoutComponents(components);
  const rows = Math.ceil(placed.length / 4);
  const svgH = Math.max(rows * 100 + 120, 300);
  const svgW = Math.max(4 * 140 + 80, 600);

  // Build connection lines between placed components
  const connLines: { x1: number; y1: number; x2: number; y2: number; net?: string }[] = [];
  connections.forEach((conn) => {
    const from = placed.find((p) => p.name.toLowerCase() === conn.from.toLowerCase() || conn.from.toLowerCase().includes(p.name.toLowerCase()));
    const to = placed.find((p) => p.name.toLowerCase() === conn.to.toLowerCase() || conn.to.toLowerCase().includes(p.name.toLowerCase()));
    if (from && to) {
      connLines.push({ x1: from.x + 20, y1: from.y, x2: to.x - 20, y2: to.y, net: conn.net_name });
    }
  });

  return (
    <div className="bg-card border border-border rounded-xl p-4 overflow-x-auto">
      <h3 className="text-sm font-semibold mb-3 flex items-center gap-2 text-foreground">
        <svg className="h-4 w-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx={12} cy={12} r={3} />
          <line x1={12} y1={3} x2={12} y2={9} />
          <line x1={12} y1={15} x2={12} y2={21} />
          <line x1={3} y1={12} x2={9} y2={12} />
          <line x1={15} y1={12} x2={21} y2={12} />
        </svg>
        Detailed Circuit Schematic
      </h3>

      <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="w-full">
        {/* Background grid */}
        <defs>
          <pattern id="grid" width={20} height={20} patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="hsl(var(--border))" strokeWidth={0.3} opacity={0.5} />
          </pattern>
        </defs>
        <rect width={svgW} height={svgH} fill="url(#grid)" />

        {/* Border */}
        <rect x={2} y={2} width={svgW - 4} height={svgH - 4} fill="none" stroke="hsl(var(--border))" strokeWidth={1.5} rx={4} />

        {/* Title block */}
        <rect x={svgW - 220} y={svgH - 40} width={216} height={36} fill="hsl(var(--secondary))" stroke="hsl(var(--border))" strokeWidth={1} rx={2} />
        <text x={svgW - 210} y={svgH - 24} style={{ fontSize: 9, fill: "hsl(var(--foreground))", fontWeight: 600, fontFamily: "monospace" }}>
          {projectName}
        </text>
        <text x={svgW - 210} y={svgH - 12} style={{ fontSize: 7, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}>
          {topology || "Circuit Schematic"} | {voltageEstimate || ""} | ACDE Generated
        </text>

        {/* Connection wires */}
        {connLines.map((cl, i) => (
          <g key={`conn-${i}`}>
            <Wire x1={cl.x1} y1={cl.y1} x2={cl.x2} y2={cl.y2}
              waypoints={cl.y1 !== cl.y2 ? [[cl.x1 + (cl.x2 - cl.x1) / 2, cl.y1], [cl.x1 + (cl.x2 - cl.x1) / 2, cl.y2]] : undefined}
            />
            {cl.net && (
              <text
                x={(cl.x1 + cl.x2) / 2} y={(cl.y1 + cl.y2) / 2 - 6}
                textAnchor="middle"
                style={{ fontSize: 7, fill: "hsl(var(--primary))", fontFamily: "monospace" }}
              >
                {cl.net}
              </text>
            )}
          </g>
        ))}

        {/* Components */}
        {placed.map((comp) => renderSymbol(comp))}

        {/* Power rails */}
        <VCC x={40} y={30} label={voltageEstimate || "VCC"} />
        <Ground x={40} y={svgH - 50} />
        <Wire x1={40} y1={38} x2={40} y2={placed[0]?.y || 70} />
      </svg>

      {/* Component legend */}
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground border-t border-border pt-3">
        <span className="font-semibold text-foreground">{placed.length} components</span>
        <span>•</span>
        <span>{connLines.length} connections mapped</span>
        <span>•</span>
        <span>{topology || "Unknown topology"}</span>
      </div>
    </div>
  );
}
