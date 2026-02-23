import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  CircuitBoard, Plus, Upload, Database, FolderOpen,
  Settings, LogOut, Bug, Shield, Factory, Award,
  ChevronRight, Zap, Clock, MoreVertical, Search,
  MessageSquare, Send, Bot, User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const SCALE_COLORS: Record<string, string> = {
  tiny: "bg-scale-tiny",
  small: "bg-scale-small",
  medium: "bg-scale-medium",
  large: "bg-scale-large",
  extreme: "bg-scale-extreme",
  critical: "bg-scale-critical",
};

const MOCK_PROJECTS = [
  { id: "1", name: "LED Flasher Toy", scale: "tiny", status: "designing", updated: "2h ago" },
  { id: "2", name: "48V E-Bike Controller", scale: "medium", status: "simulating", updated: "1d ago" },
  { id: "3", name: "5V USB Charger", scale: "small", status: "manufacturing_ready", updated: "3d ago" },
];

const NAV_ITEMS = [
  { icon: FolderOpen, label: "Projects", active: true },
  { icon: Upload, label: "Upload Image" },
  { icon: Database, label: "Components" },
  { icon: Bug, label: "Debug Assistant" },
  { icon: Shield, label: "Compliance" },
  { icon: Factory, label: "Manufacturing" },
  { icon: Award, label: "Certifications" },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [aiMessage, setAiMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<{ role: "user" | "assistant"; content: string }[]>([
    { role: "assistant", content: "Welcome to ACDE! I'm your AI hardware engineering assistant. Describe a circuit you'd like to design, or ask me anything about electronics." },
  ]);

  const sendMessage = () => {
    if (!aiMessage.trim()) return;
    setChatHistory((prev) => [
      ...prev,
      { role: "user", content: aiMessage },
      { role: "assistant", content: "I'd be happy to help with that! To get started with a full design, click **New Project** and describe your circuit requirements in detail. I'll guide you through topology selection, component selection, and construction." },
    ]);
    setAiMessage("");
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Left Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col shrink-0">
        <div className="h-14 border-b border-border flex items-center px-4 gap-2">
          <CircuitBoard className="h-6 w-6 text-primary" />
          <span className="font-bold text-gradient-accent">ACDE</span>
        </div>

        <div className="p-3">
          <Button
            className="w-full justify-start gap-2 glow-primary"
            onClick={() => navigate("/projects/new")}
          >
            <Plus className="h-4 w-4" /> New Project
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors mb-0.5 ${
                item.active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
              onClick={() => {
                if (item.label === "Upload Image") navigate("/upload");
              }}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
            <Settings className="h-4 w-4" /> Settings
          </button>
          <Link to="/">
            <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </Link>
        </div>
      </aside>

      {/* Center Panel */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 border-b border-border flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold">Projects</h1>
            <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
              {MOCK_PROJECTS.length} projects
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search projects..." className="pl-9 w-64 h-9 bg-secondary border-border" />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid gap-3">
            {MOCK_PROJECTS.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="group flex items-center gap-4 bg-card border border-border rounded-xl p-4 hover:border-primary/30 transition-all cursor-pointer"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${SCALE_COLORS[project.scale]}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium truncate">{project.name}</h3>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                      {project.scale}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 capitalize">{project.status.replace("_", " ")}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {project.updated}
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </motion.div>
            ))}
          </div>

          {/* Empty state prompt */}
          <div className="mt-8 text-center">
            <div className="bg-card border border-dashed border-border rounded-xl p-10">
              <Zap className="h-10 w-10 text-primary/40 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">Create your first real project</h3>
              <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
                Describe any electronic system in plain English and get a complete design.
              </p>
              <Button onClick={() => navigate("/projects/new")} className="glow-primary">
                <Plus className="mr-2 h-4 w-4" /> New Project
              </Button>
            </div>
          </div>
        </div>
      </main>

      {/* Right Panel - AI Assistant */}
      <aside className="w-80 border-l border-border bg-card flex flex-col shrink-0 hidden lg:flex">
        <div className="h-14 border-b border-border flex items-center px-4 gap-2">
          <Bot className="h-5 w-5 text-primary" />
          <span className="font-semibold text-sm">AI Assistant</span>
          <span className="ml-auto text-[10px] text-muted-foreground bg-primary/10 text-primary px-2 py-0.5 rounded-full">Online</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {chatHistory.map((msg, i) => (
            <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : ""}`}>
              {msg.role === "assistant" && (
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="h-3.5 w-3.5 text-primary" />
                </div>
              )}
              <div
                className={`rounded-xl px-3 py-2 text-sm max-w-[85%] ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-border">
          <div className="flex gap-2">
            <Input
              placeholder="Ask anything..."
              value={aiMessage}
              onChange={(e) => setAiMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              className="text-sm h-9 bg-secondary border-border"
            />
            <Button size="icon" className="h-9 w-9 shrink-0" onClick={sendMessage}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
