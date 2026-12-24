"use client";
import { useEffect, useState } from "react";
import { useDemo } from "@/services/store";
import { effectiveNow } from "@/domain/clock";

export function useNow() {
  const demoClock = useDemo((s) => s.data.demoClock);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(effectiveNow(demoClock));
    const timer = setInterval(() => setNow(effectiveNow(demoClock)), 30000);
    return () => clearInterval(timer);
  }, [demoClock]);
  return now;
}
