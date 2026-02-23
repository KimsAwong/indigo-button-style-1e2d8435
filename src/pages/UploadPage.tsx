import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  CircuitBoard, ArrowLeft, Upload, FileImage, Loader2,
  Check, Cpu, Zap, AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UploadPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [stage, setStage] = useState(0);
  const [done, setDone] = useState(false);

  const STAGES = [
    "Identifying components...",
    "Tracing connections...",
    "Understanding topology...",
    "Generating clean schematic...",
  ];

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f && f.type.startsWith("image/")) {
      setFile(f);
      setPreview(URL.createObjectURL(f));
    }
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      setPreview(URL.createObjectURL(f));
    }
  };

  const processImage = () => {
    setProcessing(true);
    setStage(0);
    let s = 0;
    const interval = setInterval(() => {
      s++;
      if (s >= STAGES.length) {
        clearInterval(interval);
        setDone(true);
        setProcessing(false);
      } else {
        setStage(s);
      }
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="h-14 border-b border-border flex items-center px-6 gap-4">
        <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <CircuitBoard className="h-5 w-5 text-primary" />
        <span className="font-semibold">Upload & Reverse Engineer</span>
      </header>

      <div className="container max-w-2xl mx-auto py-12 px-4">
        {!done ? (
          <>
            <h2 className="text-2xl font-bold mb-2">Upload Circuit Image</h2>
            <p className="text-muted-foreground mb-8">
              Upload any circuit diagram, hand-drawn sketch, or PCB photo. AI will extract components and connections.
            </p>

            {!preview ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="border-2 border-dashed border-border rounded-xl p-16 text-center hover:border-primary/30 transition-colors cursor-pointer"
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <FileImage className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="font-medium mb-1">Drop your circuit image here</p>
                <p className="text-sm text-muted-foreground">PNG, JPG, PDF — schematics, hand-drawn, PCB photos</p>
                <input id="file-input" type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </div>
            ) : (
              <div className="space-y-6">
                <div className="border border-border rounded-xl overflow-hidden bg-card">
                  <img src={preview} alt="Uploaded circuit" className="w-full object-contain max-h-80" />
                </div>

                {processing && (
                  <div className="bg-card border border-border rounded-xl p-6">
                    {STAGES.map((label, i) => (
                      <div key={label} className="flex items-center gap-3 py-2">
                        {i < stage ? (
                          <Check className="h-4 w-4 text-scale-tiny" />
                        ) : i === stage ? (
                          <Loader2 className="h-4 w-4 text-primary animate-spin" />
                        ) : (
                          <div className="h-4 w-4 rounded-full border border-muted-foreground/30" />
                        )}
                        <span className={`text-sm ${i <= stage ? "text-foreground" : "text-muted-foreground"}`}>
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => { setFile(null); setPreview(null); }}>
                    Choose Different Image
                  </Button>
                  <Button onClick={processImage} disabled={processing} className="glow-primary">
                    {processing ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</>
                    ) : (
                      <><Cpu className="mr-2 h-4 w-4" /> Process Diagram</>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="bg-card border border-primary/20 rounded-xl p-8 text-center">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Check className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Analysis Complete</h2>
              <p className="text-muted-foreground mb-6">
                Successfully identified components and traced connections.
              </p>

              <div className="grid grid-cols-3 gap-4 mb-8 text-sm">
                <div className="bg-secondary rounded-lg p-3">
                  <p className="text-muted-foreground">Components</p>
                  <p className="text-2xl font-bold font-mono text-primary">24</p>
                </div>
                <div className="bg-secondary rounded-lg p-3">
                  <p className="text-muted-foreground">Connections</p>
                  <p className="text-2xl font-bold font-mono text-primary">38</p>
                </div>
                <div className="bg-secondary rounded-lg p-3">
                  <p className="text-muted-foreground">Confidence</p>
                  <p className="text-2xl font-bold font-mono text-scale-tiny">92%</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => navigate("/projects/new")} className="glow-primary">
                  <Zap className="mr-2 h-4 w-4" /> Generate Construction Guides
                </Button>
                <Button variant="outline">
                  <AlertCircle className="mr-2 h-4 w-4" /> Review & Correct
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
