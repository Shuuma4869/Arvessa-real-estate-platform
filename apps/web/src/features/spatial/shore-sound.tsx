"use client";
import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useDemo } from "@/services/store";

function shoreline() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const bed = (hz: number, rate: number, depth: number) => {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      motion = ctx.createOscillator(),
      range = ctx.createGain(),
      level = ctx.createGain();
    level.gain.value = 0;
    src.buffer = noise;
    src.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 0.72;
    motion.frequency.value = rate;
    range.gain.value = depth;
    motion.connect(range).connect(filter.frequency);
    src.connect(filter).connect(level).connect(master);
    motion.start();
    src.start(0, rate * 10);
    return level.gain;
  };
  // A separate, slow swell for the terrace. Filter noise before mixing
  // rather than playing an outdoor recording on a fixed loop.
  const hold = (gain: AudioParam, time: number) => {
    if (typeof gain.cancelAndHoldAtTime === "function") gain.cancelAndHoldAtTime(time);
    else {
      const current = gain.value;
      gain.cancelScheduledValues(time);
      gain.setValueAtTime(current, time);
    }
  };
  const swell = bed(680, 0.081, 184);
  const air = bed(2120, 0.167, 360);
  const layers = [
    bed(324, 0.119, 90),
    bed(1230, 0.177, 530),
    bed(162, 0.064, 16),
  ];
  return {
    start: () => ctx.resume(),
    mix(inside: boolean, volume: number, balcony: boolean) {
      const t = ctx.currentTime;
      master.gain.setTargetAtTime(volume, t, 0.035);
      for (const [gain, value] of [[swell, balcony ? .105 : inside ? .006 : .066],
        [air, balcony ? .026 : inside ? .002 : .014]] as const) {
        hold(gain, t);
        gain.linearRampToValueAtTime(value, t + .78);
      }
      layers.forEach((gain, i) => {
        hold(gain, t);
        gain.linearRampToValueAtTime(
          (inside ? [0.025, 0.003, 0.24] : [0.25, 0.088, 0])[i],
          t + 0.6,
        );
      });
    },
    cue() {
      const osc = ctx.createOscillator(),
        env = ctx.createGain(),
        t = ctx.currentTime;
      osc.frequency.setValueAtTime(588, t);
      osc.frequency.exponentialRampToValueAtTime(440, t + 0.105);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.055, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(env).connect(master);
      osc.start();
      osc.stop(t + 0.25);
    },
    close() {
      master.disconnect();
      void ctx.close();
    },
  };
}
export function useShore(
  enabled: boolean,
  inside: boolean,
  destination: string,
) {
  const audio = useRef<ReturnType<typeof shoreline> | null>(null);
  const [active, setActive] = useState(false),
    [error, setError] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const session = useDemo((s) => s.session);
  function stop() {
    audio.current?.close();
    audio.current = null;
    setActive(false);
  }
  useEffect(() => {
    if (!enabled) return;
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, [enabled, session]);
  useEffect(() => {
    audio.current?.mix(inside, volume, destination === "balcony");
  }, [active, inside, volume, destination]);
  useEffect(() => {
    if (destination) audio.current?.cue();
  }, [destination]);
  async function toggle() {
    if (audio.current) return stop();
    setError(false);
    let instance;
    try {
      instance = audio.current = shoreline();
      await instance.start();
      if (instance !== audio.current) return;
      try {
        const value = Number(localStorage.getItem("arvessa.shore.volume"));
        if (value > 0 && value <= 1) setVolume(value);
      } catch {}
      setActive(true);
      instance.cue();
    } catch {
      if (audio.current === instance || !instance) {
        stop();
        setError(true);
      }
    }
  }
  if (!enabled) return null;
  const label = active ? "Tắt âm thanh" : "Bật âm thanh";
  return (
    <div className="shore">
      {active && (
        <input
          aria-label="Âm lượng môi trường"
          type="range"
          min=".01"
          max="1"
          step=".01"
          value={volume}
          onChange={(e) => {
            setVolume(+e.target.value);
            try {
              localStorage.setItem("arvessa.shore.volume", e.target.value);
            } catch {}
          }}
        />
      )}
      <button
        type="button"
        title={label}
        aria-label={label}
        aria-pressed={active}
        onClick={toggle}
      >
        {active ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
      {error && <span role="status">Không mở được âm thanh</span>}
    </div>
  );
}
