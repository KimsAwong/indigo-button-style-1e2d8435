import { useState } from "react";
import { motion } from "framer-motion";
import { Send, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const CATEGORIES = [
  { label: "Bug Report", value: "bug" },
  { label: "Feature Request", value: "feature" },
  { label: "UX / Design", value: "ux" },
  { label: "General", value: "general" },
];

interface FeedbackFormProps {
  onBack: () => void;
}

export default function FeedbackForm({ onBack }: FeedbackFormProps) {
  const [category, setCategory] = useState("general");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    const trimmed = message.trim();
    if (!trimmed || trimmed.length < 5) {
      toast({ title: "Please enter at least 5 characters.", variant: "destructive" });
      return;
    }
    if (trimmed.length > 2000) {
      toast({ title: "Feedback must be under 2000 characters.", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase.from("feedback" as any).insert({
        user_id: user?.id ?? null,
        category,
        message: trimmed,
        page_url: window.location.pathname,
      } as any);

      if (error) throw error;
      setSubmitted(true);
    } catch (err: any) {
      toast({ title: "Failed to send feedback", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-3 py-4"
      >
        <CheckCircle2 className="h-8 w-8 text-primary" />
        <p className="text-sm font-medium text-foreground">Thank you!</p>
        <p className="text-xs text-muted-foreground text-center">
          Your feedback has been submitted and will help us improve.
        </p>
        <Button size="sm" variant="outline" className="text-xs h-8 mt-2" onClick={onBack}>
          Close
        </Button>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors w-fit"
      >
        <ArrowLeft className="h-3 w-3" />
        Back
      </button>

      <p className="text-xs font-medium text-foreground">Send Feedback</p>

      {/* Category chips */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setCategory(cat.value)}
            className={`text-[11px] rounded-full px-2.5 py-1 border transition-colors ${
              category === cat.value
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Message */}
      <Textarea
        placeholder="Describe your feedback..."
        value={message}
        onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
        className="text-xs min-h-[80px] resize-none bg-secondary border-border"
        maxLength={2000}
      />
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-muted-foreground">{message.length}/2000</span>
        <Button
          size="sm"
          className="text-xs h-8 gap-1.5"
          onClick={handleSubmit}
          disabled={submitting || message.trim().length < 5}
        >
          <Send className="h-3 w-3" />
          {submitting ? "Sending..." : "Submit"}
        </Button>
      </div>
    </div>
  );
}
