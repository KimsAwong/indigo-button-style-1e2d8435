import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "prototype_notice_silenced_until";
const REMINDER_INTERVAL = 10 * 60 * 1000; // 10 minutes
const INITIAL_DELAY = 10 * 1000; // 10 seconds
const AUTO_DISMISS_DELAY = 10 * 1000; // 10 seconds

export type SilenceDuration = "30min" | "1hour" | "today" | "always";

function getSilencedUntil(): number | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (!value) return null;
    if (value === "always") return Infinity;
    const timestamp = parseInt(value, 10);
    if (isNaN(timestamp)) return null;
    return timestamp;
  } catch {
    return null;
  }
}

function isSilenced(): boolean {
  const until = getSilencedUntil();
  if (until === null) return false;
  if (until === Infinity) return true;
  return Date.now() < until;
}

function setSilence(duration: SilenceDuration) {
  const now = Date.now();
  let value: string;
  switch (duration) {
    case "30min":
      value = String(now + 30 * 60 * 1000);
      break;
    case "1hour":
      value = String(now + 60 * 60 * 1000);
      break;
    case "today": {
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      value = String(endOfDay.getTime());
      break;
    }
    case "always":
      value = "always";
      break;
  }
  localStorage.setItem(STORAGE_KEY, value);
}

export function usePrototypeReminder() {
  const [isOpen, setIsOpen] = useState(false);
  const [showSilenceOptions, setShowSilenceOptions] = useState(false);
  const [silenced, setSilenced] = useState(() => isSilenced());

  const dismiss = useCallback(() => {
    setIsOpen(false);
    setShowSilenceOptions(false);
  }, []);

  const silence = useCallback((duration: SilenceDuration) => {
    setSilence(duration);
    setSilenced(true);
    setIsOpen(false);
    setShowSilenceOptions(false);
  }, []);

  // Initial popup after 10 seconds
  useEffect(() => {
    if (isSilenced()) return;
    const timeout = setTimeout(() => setIsOpen(true), INITIAL_DELAY);
    return () => clearTimeout(timeout);
  }, []);

  // Recurring reminder every 10 minutes
  useEffect(() => {
    if (silenced) return;
    const interval = setInterval(() => {
      if (!isSilenced()) {
        setIsOpen(true);
      }
    }, REMINDER_INTERVAL);
    return () => clearInterval(interval);
  }, [silenced]);

  // Auto-dismiss after 10 seconds
  useEffect(() => {
    if (!isOpen) return;
    const timeout = setTimeout(() => setIsOpen(false), AUTO_DISMISS_DELAY);
    return () => clearTimeout(timeout);
  }, [isOpen]);

  return {
    isOpen,
    setIsOpen,
    showSilenceOptions,
    setShowSilenceOptions,
    dismiss,
    silence,
    silenced,
  };
}
