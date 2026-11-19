"use client";

import { useEffect, useRef, useState } from "react";

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type Constructor = new () => Recognition;
export type TranscriptionStatus =
  | "idle"
  | "starting"
  | "listening"
  | "paused"
  | "ended"
  | "unsupported"
  | "error"
  | "stopping";

export function useLiveTranscription(language: string) {
  const [status, setStatus] = useState<TranscriptionStatus>("idle");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState("");
  const [interim, setInterim] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const committed = useRef("");
  const desired = useRef<"listening" | "paused" | "ended">("ended");
  const pending = useRef<Promise<void> | null>(null);
  const finishPending = useRef<(() => void) | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      desired.current = "ended";
      const instance = recognition.current;
      recognition.current = null;
      if (instance) {
        instance.onresult =
          instance.onstart =
          instance.onerror =
          instance.onend =
            null;
        instance.abort();
      }
      finishPending.current?.();
    };
  }, []);

  const halt = (next: "paused" | "ended") => {
    desired.current = next;
    if (pending.current) return pending.current;
    const instance = recognition.current;
    if (!instance) return Promise.resolve();
    pending.current = new Promise<void>((resolve) => {
      const timeout = window.setTimeout(() => {
        instance.onresult =
          instance.onstart =
          instance.onerror =
          instance.onend =
            null;
        instance.abort();
        recognition.current = null;
        if (mounted.current) {
          setInterim("");
          setStatus(next);
        }
        finishPending.current?.();
      }, 1600);
      finishPending.current = () => {
        window.clearTimeout(timeout);
        pending.current = null;
        finishPending.current = null;
        resolve();
      };
    });
    const result = pending.current;
    try {
      instance.stop();
    } catch {
      recognition.current = null;
      instance.onresult =
        instance.onstart =
        instance.onerror =
        instance.onend =
          null;
      try {
        instance.abort();
      } catch {
        /* The service may already be closed. */
      }
      if (mounted.current) {
        setInterim("");
        setStatus(desired.current);
      }
      finishPending.current?.();
    }
    return result;
  };

  const begin = () => {
    if (!mounted.current || recognition.current) return;
    const scope = window as typeof window & {
      SpeechRecognition?: Constructor;
      webkitSpeechRecognition?: Constructor;
    };
    const API = scope.SpeechRecognition || scope.webkitSpeechRecognition;
    if (!API) {
      setStatus("unsupported");
      return;
    }
    desired.current = "listening";
    setError("");
    setInterim("");
    setStatus("starting");
    const instance = new API();
    recognition.current = instance;
    instance.lang = language === "es" ? "es-MX" : "en-US";
    instance.continuous = true;
    instance.interimResults = true;
    const base = committed.current;
    let hadError = false;
    instance.onstart = () => {
      if (mounted.current) setStatus("listening");
    };
    instance.onresult = (event) => {
      if (!mounted.current) return;
      const finalParts: string[] = [];
      const partialParts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        (result.isFinal ? finalParts : partialParts).push(
          result[0].transcript.trim(),
        );
      }
      committed.current = [base, ...finalParts].filter(Boolean).join(" ");
      setConfirmed(committed.current);
      setInterim(partialParts.filter(Boolean).join(" "));
    };
    instance.onerror = (event) => {
      hadError = true;
      if (mounted.current) {
        setError(event.error);
        setStatus("error");
      }
    };
    instance.onend = () => {
      if (recognition.current === instance) recognition.current = null;
      if (mounted.current) {
        setInterim("");
        if (!hadError)
          setStatus(
            desired.current === "listening" ? "ended" : desired.current,
          );
      }
      finishPending.current?.();
    };
    try {
      instance.start();
    } catch {
      recognition.current = null;
      setError("start-failed");
      setStatus("error");
    }
  };
  const start = () => {
    if (recognition.current || pending.current) return;
    committed.current = "";
    setConfirmed("");
    setInterim("");
    begin();
  };
  const pause = () => halt("paused");
  const resume = async () => {
    await (pending.current ?? Promise.resolve());
    begin();
  };
  const stop = async () => {
    setStatus("stopping");
    await halt("ended");
    return committed.current;
  };
  return { status, error, confirmed, interim, start, pause, resume, stop };
}
