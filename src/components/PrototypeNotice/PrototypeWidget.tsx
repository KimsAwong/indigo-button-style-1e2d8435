import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FlaskConical, X, BellOff, MessageSquare, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrototypeReminder, type SilenceDuration } from "./usePrototypeReminder";
import FeedbackForm from "./FeedbackForm";

const SILENCE_OPTIONS: { label: string; value: SilenceDuration }[] = [
  { label: "30 minutes", value: "30min" },
  { label: "1 hour", value: "1hour" },
  { label: "Today", value: "today" },
  { label: "Always", value: "always" },
];

export default function PrototypeWidget() {
  const {
    isOpen,
    setIsOpen,
    showSilenceOptions,
    setShowSilenceOptions,
    dismiss,
    silence,
    silenced,
    setInteracting,
  } = usePrototypeReminder();
  const [showFeedback, setShowFeedback] = useState(false);

  const openFeedback = () => {
    setShowFeedback(true);
    setInteracting(true);
  };

  const closeFeedback = () => {
    setShowFeedback(false);
    setInteracting(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Expanded popup */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 22, stiffness: 300 }}
            className="w-[340px] rounded-xl border border-border bg-card p-5 shadow-lg"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            {/* Close */}
            <button
              onClick={dismiss}
              className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-2 mb-3">
              <span className="flex items-center justify-center h-8 w-8 rounded-lg bg-accent/15">
                <FlaskConical className="h-4 w-4 text-accent" />
              </span>
              <h3 className="text-sm font-semibold text-foreground tracking-tight">
                Prototype Notice
              </h3>
              <span className="ml-auto text-[10px] font-mono text-muted-foreground">
                v0.3
              </span>
            </div>

            {/* Content: Notice or Feedback Form */}
            <AnimatePresence mode="wait">
              {showFeedback ? (
                <motion.div
                  key="feedback"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <FeedbackForm onBack={closeFeedback} />
                </motion.div>
              ) : (
                <motion.div
                  key="notice"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  {/* Body */}
                  <p className="text-xs leading-relaxed text-muted-foreground mb-4">
                    <strong className="text-foreground">AI Circuit Designer</strong> is currently in an
                    early prototype stage and under active development. Some features
                    may be incomplete, experimental, or subject to change.
                  </p>
                  <p className="text-xs text-muted-foreground mb-5">
                    Your feedback helps us improve the platform.
                  </p>

                  {/* Silence options */}
                  <AnimatePresence>
                    {showSilenceOptions && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden mb-4"
                      >
                        <p className="text-[11px] font-medium text-muted-foreground mb-2">
                          Silence reminders for:
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {SILENCE_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => silence(opt.value)}
                              className="text-xs rounded-md border border-border bg-secondary px-3 py-1.5 text-secondary-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <Button size="sm" className="text-xs h-8 flex-1" onClick={dismiss}>
                      Got it
                    </Button>
                    {!showSilenceOptions && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-8 flex-1 gap-1.5"
                        onClick={() => setShowSilenceOptions(true)}
                      >
                        <BellOff className="h-3 w-3" />
                        Silence
                      </Button>
                    )}
                  </div>

                  {/* Footer links */}
                  <div className="mt-3 flex items-center justify-center gap-3">
                    <button
                      onClick={openFeedback}
                      className="flex items-center gap-1.5 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <MessageSquare className="h-3 w-3" />
                      Send Feedback
                    </button>
                    <span className="text-border">|</span>
                    <a
                      href="https://github.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ExternalLink className="h-3 w-3" />
                      View Progress
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating pill button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 shadow-lg hover:border-accent/50 transition-colors"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <FlaskConical className="h-4 w-4 text-accent" />
        <span className="text-xs font-medium text-foreground">Prototype</span>
        {!silenced && (
          <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
        )}
      </motion.button>
    </div>
  );
}
