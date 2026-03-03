import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  CircuitBoard, ArrowLeft, Pencil, Cpu, Activity, Layout,
  Wrench, Bug, Shield, Send, Bot, Clock, AlertTriangle,
  Download, Share2, MoreHorizontal, Loader2, Trash2
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { streamChat } from "@/lib/stream-chat";
import { toast } from "sonner";
import { generateCircuitPDF } from "@/lib/generate-circuit-pdf";
import ReactMarkdown from "react-markdown";

import DesignTab from "@/components/workspace/DesignTab";
import SimulateTab from "@/components/workspace/SimulateTab";
import PcbLayoutTab from "@/components/workspace/PcbLayoutTab";
import AssemblyTab from "@/components/workspace/AssemblyTab";
import DebugTab from "@/components/workspace/DebugTab";
import ComplianceTab from "@/components/workspace/ComplianceTab";
import ComponentsTab from "@/components/workspace/ComponentsTab";

type Project = {
  id: string;
  name: string;
  description: string | null;
  scale_category: string | null;
  status: string | null;
  risk_level: string | null;
  industry_sectors: string[] | null;
  created_at: string | null;
  updated_at: string | null;
};

type Requirements = {
  id: string;
  requirements_json: any;
  ai_analysis: any;
  topology_selected: string | null;
};

type ChatMsg = { role: "user" | "assistant"; content: string };

const STATUS_LABELS: Record<string, string> = {
  requirements: "Requirements",
  designing: "Designing",
  simulating: "Simulating",
  pcb_layout: "PCB Layout",
  manufacturing_ready: "Manufacturing Ready",
  archived: "Archived",
};

const SCALE_COLORS: Record<string, string> = {
  tiny: "bg-scale-tiny",
  small: "bg-scale-small",
  medium: "bg-scale-medium",
  large: "bg-scale-large",
  extreme: "bg-scale-extreme",
  critical: "bg-scale-critical",
};

const TAB_ITEMS = [
  { value: "design", label: "Design", icon: Pencil },
  { value: "components", label: "Components", icon: Cpu },
  { value: "simulate", label: "Simulate", icon: Activity },
  { value: "pcb", label: "PCB Layout", icon: Layout },
  { value: "assembly", label: "Assembly", icon: Wrench },
  { value: "debug", label: "Debug", icon: Bug },
  { value: "compliance", label: "Compliance", icon: Shield },
];

export default function ProjectWorkspace() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [requirements, setRequirements] = useState<Requirements | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("design");

  // AI Chat
  const [aiMessage, setAiMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatMsg[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (projectId) fetchProject();
  }, [projectId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const fetchProject = async () => {
    const [projRes, reqRes] = await Promise.all([
      supabase.from("projects").select("*").eq("id", projectId!).single(),
      supabase.from("project_requirements").select("*").eq("project_id", projectId!).maybeSingle(),
    ]);

    if (projRes.error) {
      toast.error("Project not found");
      navigate("/dashboard");
      return;
    }

    setProject(projRes.data as Project);
    setRequirements(reqRes.data as Requirements | null);

    // Initialize chat with project context
    const analysis = reqRes.data?.ai_analysis;
    const a = analysis as Record<string, any> | null;
    setChatHistory([{
      role: "assistant",
      content: `I'm your AI assistant for **${projRes.data.name}**. ${
        a ? `This is a **${a.scale_category}** scale project (${a.power_estimate}). ` : ""
      }I can help with circuit design, component selection, simulation setup, and debugging. What would you like to work on?`,
    }]);

    setLoading(false);
  };

  const sendMessage = async () => {
    if (!aiMessage.trim() || chatLoading) return;
    const userMsg: ChatMsg = { role: "user", content: aiMessage };
    const allMessages = [...chatHistory, userMsg];
    setChatHistory(allMessages);
    setAiMessage("");
    setChatLoading(true);

    let assistantSoFar = "";
    const upsert = (chunk: string) => {
      assistantSoFar += chunk;
      setChatHistory(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && prev.length > allMessages.length) {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev.slice(0, allMessages.length), { role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      // Include project context in messages
      const contextMsg = project ? `[Project context: "${project.name}" - ${project.description || "No description"}, Scale: ${project.scale_category}, Status: ${project.status}]` : "";
      const messagesWithContext = [
        { role: "user" as const, content: contextMsg },
        ...allMessages.filter(m => m.role === "user" || m.role === "assistant"),
      ];

      await streamChat({
        messages: messagesWithContext,
        onDelta: upsert,
        onDone: () => setChatLoading(false),
      });
    } catch (e: any) {
      toast.error(e.message || "AI chat failed");
      setChatLoading(false);
    }
  };

  const exportProject = () => {
    const data = {
      project,
      requirements: requirements?.requirements_json,
      ai_analysis: requirements?.ai_analysis,
      exported_at: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project?.name?.replace(/\s+/g, "_") || "project"}_export.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Project exported");
  };

  const shareProject = () => {
    const url = `${window.location.origin}/projects/${project?.id}`;
    navigator.clipboard.writeText(url);
    toast.success("Project link copied to clipboard");
  };

  const deleteProject = async () => {
    if (!project || !confirm(`Delete "${project.name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("projects").delete().eq("id", project.id);
    if (error) {
      toast.error("Failed to delete project");
    } else {
      toast.success("Project deleted");
      navigate("/dashboard");
    }
  };

  const updateStatus = async (newStatus: string) => {
    if (!project) return;
    const { error } = await supabase
      .from("projects")
      .update({ status: newStatus as any })
      .eq("id", project.id);
    if (error) {
      toast.error("Failed to update status");
    } else {
      setProject({ ...project, status: newStatus });
      toast.success(`Status updated to ${STATUS_LABELS[newStatus] || newStatus}`);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!project) return null;

  const analysis = requirements?.ai_analysis;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Main workspace */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 border-b border-border flex items-center px-4 gap-3 shrink-0">
          <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <CircuitBoard className="h-5 w-5 text-primary" />
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="font-semibold truncate">{project.name}</h1>
            {project.scale_category && (
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${SCALE_COLORS[project.scale_category]}`} />
            )}
            <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full capitalize shrink-0">
              {STATUS_LABELS[project.status || "requirements"]}
            </span>
          </div>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="hidden sm:flex gap-1.5" onClick={exportProject}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button variant="outline" size="sm" className="hidden sm:flex gap-1.5" onClick={shareProject}>
              <Share2 className="h-3.5 w-3.5" /> Share
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={exportProject}><Download className="h-3.5 w-3.5 mr-2" /> Export JSON</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { if (project) { generateCircuitPDF(project, requirements?.ai_analysis); toast.success("PDF downloaded"); } }}><Download className="h-3.5 w-3.5 mr-2" /> Export Circuit PDF</DropdownMenuItem>
                <DropdownMenuItem onClick={shareProject}><Share2 className="h-3.5 w-3.5 mr-2" /> Copy Link</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={deleteProject} className="text-destructive focus:text-destructive">
                  <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete Project
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <div className="border-b border-border px-4 shrink-0">
            <TabsList className="h-10 bg-transparent gap-1">
              {TAB_ITEMS.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary gap-1.5 text-xs"
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto">
            <TabsContent value="design" className="mt-0 h-full">
              <DesignTab project={project} requirements={requirements} onStatusChange={updateStatus} />
            </TabsContent>
            <TabsContent value="components" className="mt-0 h-full">
              <ComponentsTab project={project} requirements={requirements} />
            </TabsContent>
            <TabsContent value="simulate" className="mt-0 h-full">
              <SimulateTab project={project} requirements={requirements} />
            </TabsContent>
            <TabsContent value="pcb" className="mt-0 h-full">
              <PcbLayoutTab project={project} requirements={requirements} />
            </TabsContent>
            <TabsContent value="assembly" className="mt-0 h-full">
              <AssemblyTab project={project} requirements={requirements} />
            </TabsContent>
            <TabsContent value="debug" className="mt-0 h-full">
              <DebugTab project={project} />
            </TabsContent>
            <TabsContent value="compliance" className="mt-0 h-full">
              <ComplianceTab project={project} requirements={requirements} />
            </TabsContent>
          </div>
        </Tabs>
      </div>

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
              <div className={`rounded-xl px-3 py-2 text-sm max-w-[85%] ${
                msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
              }`}>
                {msg.role === "assistant" ? (
                  <div className="prose prose-sm prose-invert max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : msg.content}
              </div>
            </div>
          ))}
          {chatLoading && (
            <div className="flex gap-2">
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                <Bot className="h-3.5 w-3.5 text-primary animate-pulse" />
              </div>
              <div className="rounded-xl px-3 py-2 text-sm bg-secondary text-muted-foreground">Thinking...</div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="p-3 border-t border-border">
          <div className="flex gap-2">
            <Input
              placeholder="Ask about this project..."
              value={aiMessage}
              onChange={(e) => setAiMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
              className="text-sm h-9 bg-secondary border-border"
              disabled={chatLoading}
            />
            <Button size="icon" className="h-9 w-9 shrink-0" onClick={sendMessage} disabled={chatLoading}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
