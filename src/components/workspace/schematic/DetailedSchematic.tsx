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
  pins: { name: string; x: number; y: number }[];
};

// Categorize components into functional groups for schematic layout
function categorizeComponent(name: string, type: string): "power" | "control" | "passive" | "protection" | "connector" {
  const n = name.toLowerCase();
  if (n.includes("fuse") || n.includes("tvs") || n.includes("protection") || n.includes("ptc")) return "protection";
  if (type === "mosfet" || type === "transformer" || n.includes("driver") || n.includes("regulator")) return "power";
  if (type === "ic" || n.includes("mcu") || n.includes("controller") || n.includes("timer")) return "control";
  if (n.includes("connector") || n.includes("header") || n.includes("terminal")) return "connector";
  return "passive";
}

function layoutComponents(components: Component[], connections: Connection[]): PlacedComponent[] {
  const placed: PlacedComponent[] = [];

  // Group components by functional category
  const groups: Record<string, { comp: Component; type: string }[]> = {
    power: [], control: [], passive: [], protection: [], connector: [],
  };

  components.forEach((c) => {
    const type = getSymbolForType(c.name);
    const cat = categorizeComponent(c.name, type);
    groups[cat].push({ comp: c, type });
  });

  // Layout zones — mimicking real schematic layout
  // Power section on the left, control center, passives around them, protection at bottom
  const zones: Record<string, { startX: number; startY: number; direction: "horizontal" | "vertical" }> = {
    power: { startX: 80, startY: 100, direction: "vertical" },
    control: { startX: 340, startY: 80, direction: "vertical" },
    passive: { startX: 200, startY: 60, direction: "horizontal" },
    protection: { startX: 120, startY: 320, direction: "horizontal" },
    connector: { startX: 540, startY: 100, direction: "vertical" },
  };

  Object.entries(groups).forEach(([cat, items]) => {
    const zone = zones[cat];
    items.forEach((item, idx) => {
      const { comp, type } = item;
      let x: number, y: number, rotation = 0;

      if (zone.direction === "horizontal") {
        x = zone.startX + idx * 130;
        y = zone.startY;
      } else {
        x = zone.startX;
        y = zone.startY + idx * 90;
      }

      // Rotate passives that connect vertically
      if ((type === "capacitor" || type === "resistor") && cat === "passive") {
        rotation = 0;
      }

      // Calculate pin positions based on type
      const pins = getPinPositions(type, x, y, rotation);

      placed.push({
        id: comp.name,
        type,
        name: comp.name,
        value: comp.value,
        x, y, rotation,
        pins,
      });
    });
  });

  return placed;
}

function getPinPositions(type: string, x: number, y: number, rotation: number): { name: string; x: number; y: number }[] {
  // Pin positions relative to component center, pre-rotated
  const rad = (rotation * Math.PI) / 180;
  const rotate = (px: number, py: number) => ({
    x: x + px * Math.cos(rad) - py * Math.sin(rad),
    y: y + px * Math.sin(rad) + py * Math.cos(rad),
  });

  switch (type) {
    case "resistor":
    case "capacitor":
    case "inductor":
      return [
        { name: "1", ...rotate(-20, 0) },
        { name: "2", ...rotate(20, 0) },
      ];
    case "diode":
      return [
        { name: "A", ...rotate(-20, 0) },
        { name: "K", ...rotate(20, 0) },
      ];
    case "mosfet":
      return [
        { name: "G", ...rotate(-20, 0) },
        { name: "D", ...rotate(10, -18) },
        { name: "S", ...rotate(10, 18) },
      ];
    case "transformer":
      return [
        { name: "P1", ...rotate(-24, -14) },
        { name: "P2", ...rotate(-24, 14) },
        { name: "S1", ...rotate(36, -14) },
        { name: "S2", ...rotate(36, 14) },
      ];
    case "ic":
    default:
      return [
        { name: "1", ...rotate(-30, -4) },
        { name: "2", ...rotate(-30, 10) },
        { name: "3", ...rotate(30, -4) },
        { name: "4", ...rotate(30, 10) },
      ];
  }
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

// Route a wire between two points with Manhattan routing (right-angle bends only)
function routeWire(
  x1: number, y1: number, x2: number, y2: number,
  offset: number = 0
): [number, number][] {
  const waypoints: [number, number][] = [];
  
  if (Math.abs(y1 - y2) < 2) {
    // Horizontal — direct
    return [];
  }
  if (Math.abs(x1 - x2) < 2) {
    // Vertical — direct
    return [];
  }

  // Manhattan routing: go horizontal to midpoint, then vertical
  const midX = (x1 + x2) / 2 + offset;
  waypoints.push([midX, y1]);
  waypoints.push([midX, y2]);
  
  return waypoints;
}

export default function DetailedSchematic({ components, connections, topology, projectName, voltageEstimate }: Props) {
  if (!components || components.length === 0) {
    return (
      <div className="bg-card border border-border rounded-xl p-6 text-center">
        <p className="text-sm text-muted-foreground">No component data available for schematic rendering. Upload a circuit diagram or run AI analysis first.</p>
      </div>
    );
  }

  const placed = layoutComponents(components, connections);
  
  // Calculate SVG dimensions from placed components
  const maxX = Math.max(...placed.map(p => p.x)) + 120;
  const maxY = Math.max(...placed.map(p => p.y)) + 100;
  const svgW = Math.max(maxX, 700);
  const svgH = Math.max(maxY, 440);

  // Build connection lines using pin-to-pin routing
  const connLines: { x1: number; y1: number; x2: number; y2: number; waypoints: [number, number][]; net?: string }[] = [];
  
  connections.forEach((conn, idx) => {
    const fromComp = placed.find((p) => {
      const pn = p.name.toLowerCase();
      const cn = conn.from.toLowerCase();
      return pn === cn || cn.includes(pn) || pn.includes(cn);
    });
    const toComp = placed.find((p) => {
      const pn = p.name.toLowerCase();
      const cn = conn.to.toLowerCase();
      return pn === cn || cn.includes(pn) || pn.includes(cn);
    });

    if (fromComp && toComp) {
      // Find nearest pins between the two components
      let bestDist = Infinity;
      let bestFrom = fromComp.pins[0] || { x: fromComp.x + 20, y: fromComp.y };
      let bestTo = toComp.pins[0] || { x: toComp.x - 20, y: toComp.y };

      for (const fp of fromComp.pins) {
        for (const tp of toComp.pins) {
          const d = Math.hypot(fp.x - tp.x, fp.y - tp.y);
          if (d < bestDist) {
            bestDist = d;
            bestFrom = fp;
            bestTo = tp;
          }
        }
      }

      const waypoints = routeWire(bestFrom.x, bestFrom.y, bestTo.x, bestTo.y, idx * 4 - connections.length * 2);
      connLines.push({
        x1: bestFrom.x, y1: bestFrom.y,
        x2: bestTo.x, y2: bestTo.y,
        waypoints,
        net: conn.net_name,
      });
    }
  });

  // Find power and ground nodes
  const hasVCC = placed.some(p => p.name.toLowerCase().includes("vcc") || p.name.toLowerCase().includes("vin"));
  const powerY = 25;
  const gndY = svgH - 35;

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
        {topology && <span className="text-xs font-normal text-muted-foreground ml-2">— {topology}</span>}
      </h3>

      <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minHeight: 400 }}>
        {/* Background grid */}
        <defs>
          <pattern id="schematic-grid" width={10} height={10} patternUnits="userSpaceOnUse">
            <circle cx={5} cy={5} r={0.4} fill="hsl(var(--border))" opacity={0.3} />
          </pattern>
          <pattern id="schematic-grid-major" width={50} height={50} patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="hsl(var(--border))" strokeWidth={0.3} opacity={0.4} />
          </pattern>
        </defs>
        <rect width={svgW} height={svgH} fill="url(#schematic-grid)" />
        <rect width={svgW} height={svgH} fill="url(#schematic-grid-major)" />

        {/* Outer border */}
        <rect x={4} y={4} width={svgW - 8} height={svgH - 8} fill="none" stroke="hsl(var(--border))" strokeWidth={1.5} rx={3} />
        <rect x={6} y={6} width={svgW - 12} height={svgH - 12} fill="none" stroke="hsl(var(--border))" strokeWidth={0.5} rx={2} />

        {/* Zone labels */}
        <text x={80} y={50} style={{ fontSize: 8, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace", letterSpacing: 2 }} textAnchor="middle">
          POWER
        </text>
        <text x={340} y={50} style={{ fontSize: 8, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace", letterSpacing: 2 }} textAnchor="middle">
          CONTROL
        </text>
        <text x={200} y={40} style={{ fontSize: 8, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace", letterSpacing: 2 }} textAnchor="middle">
          PASSIVE
        </text>
        <text x={540} y={50} style={{ fontSize: 8, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace", letterSpacing: 2 }} textAnchor="middle">
          OUTPUT
        </text>
        <text x={200} y={310} style={{ fontSize: 8, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace", letterSpacing: 2 }} textAnchor="middle">
          PROTECTION
        </text>

        {/* Power rails — horizontal lines across top and bottom */}
        <line x1={20} y1={powerY} x2={svgW - 20} y2={powerY} stroke="hsl(var(--destructive))" strokeWidth={1.2} strokeDasharray="6,3" opacity={0.5} />
        <text x={svgW - 22} y={powerY - 4} textAnchor="end" style={{ fontSize: 7, fill: "hsl(var(--destructive))", fontFamily: "monospace" }}>
          {voltageEstimate || "VCC"}
        </text>
        <line x1={20} y1={gndY} x2={svgW - 20} y2={gndY} stroke="hsl(var(--muted-foreground))" strokeWidth={1.2} strokeDasharray="6,3" opacity={0.5} />
        <text x={svgW - 22} y={gndY - 4} textAnchor="end" style={{ fontSize: 7, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}>
          GND
        </text>

        {/* Connection wires with Manhattan routing */}
        {connLines.map((cl, i) => (
          <g key={`conn-${i}`}>
            <Wire
              x1={cl.x1} y1={cl.y1} x2={cl.x2} y2={cl.y2}
              waypoints={cl.waypoints.length > 0 ? cl.waypoints : undefined}
            />
            {/* Junction dots at bends */}
            {cl.waypoints.map((wp, wi) => (
              <circle key={`wp-${i}-${wi}`} cx={wp[0]} cy={wp[1]} r={1.5} fill="hsl(var(--foreground))" />
            ))}
            {/* Net label */}
            {cl.net && (
              <g>
                <rect
                  x={(cl.x1 + cl.x2) / 2 - 16}
                  y={(cl.y1 + cl.y2) / 2 - 12}
                  width={32} height={10} rx={2}
                  fill="hsl(var(--background))" stroke="hsl(var(--primary))" strokeWidth={0.5} opacity={0.9}
                />
                <text
                  x={(cl.x1 + cl.x2) / 2} y={(cl.y1 + cl.y2) / 2 - 4}
                  textAnchor="middle"
                  style={{ fontSize: 6, fill: "hsl(var(--primary))", fontFamily: "monospace", fontWeight: 600 }}
                >
                  {cl.net}
                </text>
              </g>
            )}
          </g>
        ))}

        {/* Components */}
        {placed.map((comp) => renderSymbol(comp))}

        {/* Power symbols */}
        <VCC x={40} y={powerY} label={voltageEstimate || "VCC"} />
        <Ground x={40} y={gndY} />
        
        {/* VCC to first power component */}
        {placed.filter(p => categorizeComponent(p.name, p.type) === "power")[0] && (
          <Wire
            x1={40} y1={powerY + 8}
            x2={placed.filter(p => categorizeComponent(p.name, p.type) === "power")[0].x}
            y2={placed.filter(p => categorizeComponent(p.name, p.type) === "power")[0].y - 20}
            waypoints={[[40, placed.filter(p => categorizeComponent(p.name, p.type) === "power")[0].y - 20]]}
          />
        )}

        {/* Ground connections for power components */}
        {placed.filter(p => categorizeComponent(p.name, p.type) === "power").map((comp, i) => (
          <g key={`gnd-${i}`}>
            <Wire x1={comp.x} y1={comp.y + 20} x2={comp.x} y2={gndY - 8} />
            <Ground x={comp.x} y={gndY} />
          </g>
        ))}

        {/* Title block */}
        <rect x={svgW - 250} y={svgH - 48} width={242} height={42} fill="hsl(var(--secondary))" stroke="hsl(var(--border))" strokeWidth={1} rx={2} />
        <line x1={svgW - 250} y1={svgH - 30} x2={svgW - 8} y2={svgH - 30} stroke="hsl(var(--border))" strokeWidth={0.5} />
        <text x={svgW - 240} y={svgH - 34} style={{ fontSize: 10, fill: "hsl(var(--foreground))", fontWeight: 700, fontFamily: "monospace" }}>
          {projectName}
        </text>
        <text x={svgW - 240} y={svgH - 16} style={{ fontSize: 7, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}>
          {topology || "Schematic"} | {voltageEstimate || ""} | CoPilot v2.0
        </text>
        <text x={svgW - 16} y={svgH - 16} textAnchor="end" style={{ fontSize: 7, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}>
          Sheet 1/1
        </text>

        {/* Component count badge */}
        <rect x={12} y={svgH - 28} width={100} height={18} rx={3} fill="hsl(var(--secondary))" stroke="hsl(var(--border))" strokeWidth={0.5} />
        <text x={62} y={svgH - 16} textAnchor="middle" style={{ fontSize: 7, fill: "hsl(var(--foreground))", fontFamily: "monospace" }}>
          {placed.length} components
        </text>
      </svg>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground border-t border-border pt-3">
        <span className="font-semibold text-foreground">{placed.length} components</span>
        <span>•</span>
        <span>{connLines.length} nets routed</span>
        <span>•</span>
        <span>{topology || "Unknown topology"}</span>
        <span>•</span>
        <span className="text-destructive/70">— VCC rail</span>
        <span className="text-muted-foreground">— GND rail</span>
      </div>
    </div>
  );
}
