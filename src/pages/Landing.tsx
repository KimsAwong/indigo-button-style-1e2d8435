import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Zap, Cpu, Shield, Upload, ChevronRight, CircuitBoard,
  Factory, Car, Heart, Rocket, Lightbulb, Wrench, ArrowRight,
  Check, Menu, X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/hero-circuit.jpg";

const SCALES = [
  { label: "Tiny", color: "bg-scale-tiny", desc: "LED toys, wearables", power: "<0.5W" },
  { label: "Small", color: "bg-scale-small", desc: "Arduino, chargers", power: "0.5-120W" },
  { label: "Medium", color: "bg-scale-medium", desc: "E-bikes, power tools", power: "120-5kW" },
  { label: "Large", color: "bg-scale-large", desc: "EV drives, solar inverters", power: "5-500kW" },
  { label: "Extreme", color: "bg-scale-extreme", desc: "Power plants, grid", power: ">500kW" },
  { label: "Critical", color: "bg-scale-critical", desc: "Medical, aerospace", power: "Life-critical" },
];

const FEATURES = [
  { icon: Cpu, title: "AI Circuit Design", desc: "Describe any circuit in plain English. Get a complete, manufacturable design." },
  { icon: Upload, title: "Reverse Engineer", desc: "Upload any circuit image. AI extracts components, traces, and topology." },
  { icon: Wrench, title: "Construction Guides", desc: "Step-by-step for breadboard, PCB, and industrial assembly." },
  { icon: Shield, title: "Safety First", desc: "Scale-appropriate safety protocols from toys to power plants." },
  { icon: Factory, title: "Manufacturing Ready", desc: "Export Gerber files, BOMs, and order directly from fab houses." },
  { icon: Lightbulb, title: "Mentor Mode", desc: "Every decision explained. Learn why, not just what." },
];

const INDUSTRIES = [
  { icon: Lightbulb, label: "Consumer" },
  { icon: Car, label: "Automotive" },
  { icon: Factory, label: "Industrial" },
  { icon: Zap, label: "Power & Grid" },
  { icon: Rocket, label: "Aerospace" },
  { icon: Heart, label: "Medical" },
];

export default function Landing() {
  const [activeScale, setActiveScale] = useState(2);
  const [mobileMenu, setMobileMenu] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto flex items-center justify-between h-16 px-4">
          <Link to="/" className="flex items-center gap-2">
            <CircuitBoard className="h-7 w-7 text-primary" />
            <span className="text-xl font-bold tracking-tight">
              <span className="text-gradient-accent">CoPilot</span>
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#scales" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Scales</a>
            <a href="#industries" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Industries</a>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">Log in</Button>
            </Link>
            <Link to="/login">
              <Button size="sm" className="glow-primary">Start Designing</Button>
            </Link>
          </div>
          <button className="md:hidden text-foreground" onClick={() => setMobileMenu(!mobileMenu)}>
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>
        <AnimatePresence>
          {mobileMenu && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-border bg-background overflow-hidden"
            >
              <div className="p-4 flex flex-col gap-3">
                <Link to="/dashboard" onClick={() => setMobileMenu(false)}>
                  <Button className="w-full">Start Designing</Button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-30" />
        <div
          className="absolute inset-0 opacity-20"
          style={{ backgroundImage: `url(${heroImage})`, backgroundSize: "cover", backgroundPosition: "center" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" />

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-4xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 mb-8">
              <Zap className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-medium text-primary">AI-Powered Hardware Engineering</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-[1.1] mb-6">
              Design Any Electronic System{" "}
              <span className="text-gradient-accent">with AI</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              From toys to power plants. Describe your circuit in plain English
              and get complete, manufacturable designs with step-by-step construction guides.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/login">
                <Button size="lg" className="text-base px-8 h-12 glow-primary">
                  Start Designing <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/upload">
                <Button size="lg" variant="outline" className="text-base px-8 h-12 border-border hover:border-primary/50">
                  <Upload className="mr-2 h-4 w-4" /> Upload Circuit Image
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Scale Slider */}
      <section id="scales" className="py-20 relative">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Every Scale. Every Industry.</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              From milliwatts to megawatts, CoPilot scales its intelligence, safety, and guidance.
            </p>
          </motion.div>

          <div className="max-w-3xl mx-auto">
            <div className="flex justify-between mb-4">
              {SCALES.map((s, i) => (
                <button
                  key={s.label}
                  onClick={() => setActiveScale(i)}
                  className="flex flex-col items-center gap-1 group"
                >
                  <div className={`w-4 h-4 rounded-full transition-all ${s.color} ${
                    activeScale === i ? "scale-125 ring-2 ring-offset-2 ring-offset-background" : "opacity-40"
                  }`}
                    
                  />
                  <span className={`text-xs font-medium transition-colors ${
                    activeScale === i ? "text-foreground" : "text-muted-foreground"
                  }`}>{s.label}</span>
                </button>
              ))}
            </div>

            <div className="relative h-2 bg-secondary rounded-full mb-8">
              <motion.div
                className="absolute h-full rounded-full"
                style={{
                  background: `linear-gradient(90deg, hsl(160 60% 45%), hsl(38 92% 50%), hsl(25 95% 53%), hsl(0 84% 60%), hsl(258 90% 66%), hsl(0 0% 90%))`,
                  width: `${((activeScale + 1) / SCALES.length) * 100}%`,
                }}
                layout
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
              <input
                type="range"
                min={0}
                max={SCALES.length - 1}
                value={activeScale}
                onChange={(e) => setActiveScale(Number(e.target.value))}
                className="absolute inset-0 w-full opacity-0 cursor-pointer"
              />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeScale}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-card border border-border rounded-xl p-6 text-center"
              >
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold mb-3 ${SCALES[activeScale].color} text-background`}>
                  {SCALES[activeScale].label} Scale
                </div>
                <p className="text-lg text-foreground font-medium">{SCALES[activeScale].desc}</p>
                <p className="text-sm text-muted-foreground mt-1">Power range: {SCALES[activeScale].power}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Your AI Senior Hardware Engineer</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Complete design pipeline from idea to manufacturing.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="group bg-card border border-border rounded-xl p-6 hover:border-primary/30 hover:glow-border transition-all duration-300"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <f.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Industries */}
      <section id="industries" className="py-20 border-t border-border/50">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Built for Every Industry</h2>
          </motion.div>
          <div className="flex flex-wrap justify-center gap-4 max-w-3xl mx-auto">
            {INDUSTRIES.map((ind, i) => (
              <motion.div
                key={ind.label}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 bg-card border border-border rounded-lg px-5 py-3 hover:border-primary/30 transition-colors"
              >
                <ind.icon className="h-5 w-5 text-primary" />
                <span className="font-medium text-sm">{ind.label}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center bg-card border border-primary/20 rounded-2xl p-12 relative overflow-hidden">
            <div className="absolute inset-0 bg-grid-pattern opacity-10" />
            <div className="relative z-10">
              <CircuitBoard className="h-12 w-12 text-primary mx-auto mb-6" />
              <h2 className="text-3xl font-bold mb-4">Ready to design?</h2>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                From a child's first blinking LED to a utility-scale power system. One platform, all of electronics.
              </p>
              <Link to="/login">
                <Button size="lg" className="px-10 h-12 glow-primary">
                  Start Designing <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <CircuitBoard className="h-5 w-5 text-primary" />
            <span className="font-semibold text-sm">CoPilot</span>
            <span className="text-xs text-muted-foreground">AI Circuit Design CoPilot</span>
          </div>
          <p className="text-xs text-muted-foreground">© 2026 AI Circuit Design CoPilot. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
