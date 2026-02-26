import React from "react";

// Standard IEEE-style circuit symbols as SVG components

type SymbolProps = {
  x: number;
  y: number;
  label?: string;
  value?: string;
  rotation?: number;
};

const LABEL_STYLE: React.CSSProperties = { fontSize: 9, fill: "hsl(var(--foreground))", fontFamily: "monospace" };
const VALUE_STYLE: React.CSSProperties = { fontSize: 8, fill: "hsl(var(--muted-foreground))", fontFamily: "monospace" };
const STROKE = "hsl(var(--foreground))";
const PRIMARY = "hsl(var(--primary))";

export function Resistor({ x, y, label, value, rotation = 0 }: SymbolProps) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rotation})`}>
      <line x1={-20} y1={0} x2={-14} y2={0} stroke={STROKE} strokeWidth={1.5} />
      <polyline
        points="-14,0 -12,-6 -8,6 -4,-6 0,6 4,-6 8,6 12,-6 14,0"
        fill="none" stroke={STROKE} strokeWidth={1.5} strokeLinejoin="round"
      />
      <line x1={14} y1={0} x2={20} y2={0} stroke={STROKE} strokeWidth={1.5} />
      {label && <text x={0} y={-12} textAnchor="middle" style={LABEL_STYLE}>{label}</text>}
      {value && <text x={0} y={16} textAnchor="middle" style={VALUE_STYLE}>{value}</text>}
      <circle cx={-20} cy={0} r={2} fill={PRIMARY} />
      <circle cx={20} cy={0} r={2} fill={PRIMARY} />
    </g>
  );
}

export function Capacitor({ x, y, label, value, rotation = 0 }: SymbolProps) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rotation})`}>
      <line x1={-20} y1={0} x2={-3} y2={0} stroke={STROKE} strokeWidth={1.5} />
      <line x1={-3} y1={-8} x2={-3} y2={8} stroke={STROKE} strokeWidth={2} />
      <line x1={3} y1={-8} x2={3} y2={8} stroke={STROKE} strokeWidth={2} />
      <line x1={3} y1={0} x2={20} y2={0} stroke={STROKE} strokeWidth={1.5} />
      {label && <text x={0} y={-14} textAnchor="middle" style={LABEL_STYLE}>{label}</text>}
      {value && <text x={0} y={18} textAnchor="middle" style={VALUE_STYLE}>{value}</text>}
      <circle cx={-20} cy={0} r={2} fill={PRIMARY} />
      <circle cx={20} cy={0} r={2} fill={PRIMARY} />
    </g>
  );
}

export function Inductor({ x, y, label, value, rotation = 0 }: SymbolProps) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rotation})`}>
      <line x1={-20} y1={0} x2={-12} y2={0} stroke={STROKE} strokeWidth={1.5} />
      <path
        d="M-12,0 C-12,-8 -6,-8 -6,0 C-6,-8 0,-8 0,0 C0,-8 6,-8 6,0 C6,-8 12,-8 12,0"
        fill="none" stroke={STROKE} strokeWidth={1.5}
      />
      <line x1={12} y1={0} x2={20} y2={0} stroke={STROKE} strokeWidth={1.5} />
      {label && <text x={0} y={-12} textAnchor="middle" style={LABEL_STYLE}>{label}</text>}
      {value && <text x={0} y={16} textAnchor="middle" style={VALUE_STYLE}>{value}</text>}
      <circle cx={-20} cy={0} r={2} fill={PRIMARY} />
      <circle cx={20} cy={0} r={2} fill={PRIMARY} />
    </g>
  );
}

export function Diode({ x, y, label, value, rotation = 0 }: SymbolProps) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rotation})`}>
      <line x1={-20} y1={0} x2={-6} y2={0} stroke={STROKE} strokeWidth={1.5} />
      <polygon points="-6,-7 -6,7 6,0" fill="none" stroke={STROKE} strokeWidth={1.5} />
      <line x1={6} y1={-7} x2={6} y2={7} stroke={STROKE} strokeWidth={2} />
      <line x1={6} y1={0} x2={20} y2={0} stroke={STROKE} strokeWidth={1.5} />
      {label && <text x={0} y={-14} textAnchor="middle" style={LABEL_STYLE}>{label}</text>}
      {value && <text x={0} y={18} textAnchor="middle" style={VALUE_STYLE}>{value}</text>}
      <circle cx={-20} cy={0} r={2} fill={PRIMARY} />
      <circle cx={20} cy={0} r={2} fill={PRIMARY} />
    </g>
  );
}

export function MOSFET({ x, y, label, rotation = 0 }: SymbolProps) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rotation})`}>
      {/* Gate */}
      <line x1={-20} y1={0} x2={-8} y2={0} stroke={STROKE} strokeWidth={1.5} />
      <line x1={-8} y1={-12} x2={-8} y2={12} stroke={STROKE} strokeWidth={2} />
      {/* Channel */}
      <line x1={-4} y1={-12} x2={-4} y2={-5} stroke={STROKE} strokeWidth={1.5} />
      <line x1={-4} y1={-2} x2={-4} y2={5} stroke={STROKE} strokeWidth={1.5} />
      <line x1={-4} y1={8} x2={-4} y2={12} stroke={STROKE} strokeWidth={1.5} />
      {/* Drain */}
      <line x1={-4} y1={-8} x2={10} y2={-8} stroke={STROKE} strokeWidth={1.5} />
      <line x1={10} y1={-8} x2={10} y2={-18} stroke={STROKE} strokeWidth={1.5} />
      {/* Source */}
      <line x1={-4} y1={8} x2={10} y2={8} stroke={STROKE} strokeWidth={1.5} />
      <line x1={10} y1={8} x2={10} y2={18} stroke={STROKE} strokeWidth={1.5} />
      {/* Arrow */}
      <polygon points="-4,1 2,-1 2,3" fill={STROKE} />
      {label && <text x={16} y={-12} style={LABEL_STYLE}>{label}</text>}
      <circle cx={-20} cy={0} r={2} fill={PRIMARY} />
      <circle cx={10} cy={-18} r={2} fill={PRIMARY} />
      <circle cx={10} cy={18} r={2} fill={PRIMARY} />
    </g>
  );
}

export function Transformer({ x, y, label, rotation = 0 }: SymbolProps) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rotation})`}>
      {/* Primary coil */}
      <line x1={-24} y1={-14} x2={-10} y2={-14} stroke={STROKE} strokeWidth={1.5} />
      <path d="M-10,-14 C-10,-20 -4,-20 -4,-14 C-4,-8 2,-8 2,-14 C2,-20 8,-20 8,-14" fill="none" stroke={STROKE} strokeWidth={1.5} />
      <line x1={8} y1={-14} x2={8} y2={14} stroke={STROKE} strokeWidth={1.5} strokeDasharray="2,2" opacity={0} />
      <line x1={-24} y1={14} x2={-10} y2={14} stroke={STROKE} strokeWidth={1.5} />
      <path d="M-10,14 C-10,8 -4,8 -4,14 C-4,20 2,20 2,14 C2,8 8,8 8,14" fill="none" stroke={STROKE} strokeWidth={1.5} />
      {/* Core lines */}
      <line x1={-1} y1={-22} x2={-1} y2={22} stroke={STROKE} strokeWidth={1} />
      <line x1={1} y1={-22} x2={1} y2={22} stroke={STROKE} strokeWidth={1} />
      {/* Secondary coil */}
      <path d="M-8,-14 C-8,-20 -2,-20 -2,-14 C-2,-8 4,-8 4,-14 C4,-20 10,-20 10,-14" fill="none" stroke={STROKE} strokeWidth={1.5} transform="translate(16,0)" />
      <line x1={26} y1={-14} x2={36} y2={-14} stroke={STROKE} strokeWidth={1.5} />
      <path d="M-8,14 C-8,8 -2,8 -2,14 C-2,20 4,20 4,14 C4,8 10,8 10,14" fill="none" stroke={STROKE} strokeWidth={1.5} transform="translate(16,0)" />
      <line x1={26} y1={14} x2={36} y2={14} stroke={STROKE} strokeWidth={1.5} />
      {label && <text x={6} y={-26} textAnchor="middle" style={LABEL_STYLE}>{label}</text>}
      <circle cx={-24} cy={-14} r={2} fill={PRIMARY} />
      <circle cx={-24} cy={14} r={2} fill={PRIMARY} />
      <circle cx={36} cy={-14} r={2} fill={PRIMARY} />
      <circle cx={36} cy={14} r={2} fill={PRIMARY} />
    </g>
  );
}

export function IC({ x, y, label, pins = 4 }: SymbolProps & { pins?: number }) {
  const h = Math.max(30, pins * 8);
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-18} y={-h / 2} width={36} height={h} rx={2} fill="hsl(var(--secondary))" stroke={STROKE} strokeWidth={1.5} />
      {/* Pin notch */}
      <path d={`M-4,${-h / 2} A4,4 0 0,1 4,${-h / 2}`} fill="hsl(var(--background))" stroke={STROKE} strokeWidth={1} />
      {/* Left pins */}
      {Array.from({ length: Math.ceil(pins / 2) }).map((_, i) => {
        const py = -h / 2 + 12 + i * 14;
        return (
          <g key={`l${i}`}>
            <line x1={-30} y1={py} x2={-18} y2={py} stroke={STROKE} strokeWidth={1.5} />
            <circle cx={-30} cy={py} r={2} fill={PRIMARY} />
          </g>
        );
      })}
      {/* Right pins */}
      {Array.from({ length: Math.floor(pins / 2) }).map((_, i) => {
        const py = -h / 2 + 12 + i * 14;
        return (
          <g key={`r${i}`}>
            <line x1={18} y1={py} x2={30} y2={py} stroke={STROKE} strokeWidth={1.5} />
            <circle cx={30} cy={py} r={2} fill={PRIMARY} />
          </g>
        );
      })}
      {label && <text x={0} y={3} textAnchor="middle" style={{ ...LABEL_STYLE, fontSize: 7 }}>{label}</text>}
    </g>
  );
}

export function Ground({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <line x1={0} y1={-8} x2={0} y2={0} stroke={STROKE} strokeWidth={1.5} />
      <line x1={-8} y1={0} x2={8} y2={0} stroke={STROKE} strokeWidth={1.5} />
      <line x1={-5} y1={3} x2={5} y2={3} stroke={STROKE} strokeWidth={1.5} />
      <line x1={-2} y1={6} x2={2} y2={6} stroke={STROKE} strokeWidth={1.5} />
    </g>
  );
}

export function VCC({ x, y, label = "VCC" }: { x: number; y: number; label?: string }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <line x1={0} y1={8} x2={0} y2={0} stroke={STROKE} strokeWidth={1.5} />
      <polygon points="0,-6 -6,2 6,2" fill="none" stroke={PRIMARY} strokeWidth={1.5} />
      <text x={0} y={-10} textAnchor="middle" style={{ ...LABEL_STYLE, fontSize: 8, fill: PRIMARY }}>{label}</text>
    </g>
  );
}

export function Wire({ x1, y1, x2, y2, waypoints }: { x1: number; y1: number; x2: number; y2: number; waypoints?: [number, number][] }) {
  if (waypoints && waypoints.length > 0) {
    const points = [[x1, y1], ...waypoints, [x2, y2]].map(p => p.join(",")).join(" ");
    return <polyline points={points} fill="none" stroke={STROKE} strokeWidth={1.2} />;
  }
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={STROKE} strokeWidth={1.2} />;
}

export function Junction({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={3} fill={STROKE} />;
}

// Map component type to symbol
export function getSymbolForType(type: string): string {
  const t = type.toLowerCase();
  if (t.includes("resistor") || t.startsWith("r")) return "resistor";
  if (t.includes("capacitor") || t.startsWith("c")) return "capacitor";
  if (t.includes("inductor") || t.startsWith("l") || t.includes("coil")) return "inductor";
  if (t.includes("diode") || t.startsWith("d") || t.includes("led")) return "diode";
  if (t.includes("mosfet") || t.includes("transistor") || t.includes("fet") || t.startsWith("q") || t.startsWith("m")) return "mosfet";
  if (t.includes("transformer") || t.startsWith("t")) return "transformer";
  if (t.includes("ic") || t.includes("chip") || t.includes("driver") || t.includes("controller") || t.includes("mcu") || t.includes("regulator") || t.includes("opamp") || t.includes("op-amp")) return "ic";
  return "ic";
}
