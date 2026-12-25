"use client";
import { useDemo } from "@/services/store";

export type SoundCue =
  | "click"
  | "selection"
  | "swipe"
  | "confirmation"
  | "warning"
  | "success"
  | "ui.tap"
  | "ui.toggle"
  | "ui.select"
  | "ui.open"
  | "ui.close"
  | "spatial.floor"
  | "spatial.cutaway"
  | "spatial.room"
  | "spatial.solar"
  | "action.success"
  | "action.error"
  | "action.warning"
  | "deposit.confirmed"
  | "clock.tick";

export interface SoundState {
  enabled: boolean;
  volume: number;
  ambient: boolean;
}

type CueGroup = "MICRO" | "SPATIAL" | "OUTCOME_POS" | "OUTCOME_NEG";

const CUE_META: Record<SoundCue, { group: CueGroup; priority: number }> = {
  click: { group: "MICRO", priority: 1 },
  "ui.tap": { group: "MICRO", priority: 1 },
  "ui.toggle": { group: "MICRO", priority: 1 },
  selection: { group: "MICRO", priority: 2 },
  "ui.select": { group: "MICRO", priority: 2 },
  swipe: { group: "MICRO", priority: 2 },
  "ui.open": { group: "MICRO", priority: 2 },
  "ui.close": { group: "MICRO", priority: 2 },
  "clock.tick": { group: "MICRO", priority: 2 },
  "spatial.floor": { group: "SPATIAL", priority: 3 },
  "spatial.solar": { group: "SPATIAL", priority: 2 },
  "spatial.cutaway": { group: "SPATIAL", priority: 4 },
  "spatial.room": { group: "SPATIAL", priority: 4 },
  confirmation: { group: "OUTCOME_POS", priority: 4 },
  success: { group: "OUTCOME_POS", priority: 5 },
  "action.success": { group: "OUTCOME_POS", priority: 4 },
  "deposit.confirmed": { group: "OUTCOME_POS", priority: 6 },
  warning: { group: "OUTCOME_NEG", priority: 4 },
  "action.warning": { group: "OUTCOME_NEG", priority: 4 },
  "action.error": { group: "OUTCOME_NEG", priority: 5 },
};

const MAX_CONCURRENT_TONES = 5;

class ArvessaSoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes = new Set<{ osc: OscillatorNode; gain: GainNode }>();
  private lastPlayedAt = new Map<SoundCue, number>();
  private lastOutcomePos = { time: 0, priority: 0 };
  private lastOutcomeNeg = { time: 0, priority: 0 };

  // Luxury architectural ambient lounge soundscape
  private ambientEnabled = false;
  private ambientGain: GainNode | null = null;
  private ambientCleanup: (() => void) | null = null;
  private listeners = new Set<(state: SoundState) => void>();

  constructor() {
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.stopAmbientNodes();
        } else if (this.ambientEnabled && this.getPrefs().sound) {
          this.startAmbientNodes();
        }
      });
    }
  }

  private getPrefs() {
    const p = useDemo.getState().data.preferences;
    return {
      sound: p.sound,
      volume: p.volume > 0 ? Math.min(1, p.volume) : 0.55,
    };
  }

  getState(): SoundState {
    const p = useDemo.getState().data.preferences;
    return {
      enabled: Boolean(p.sound),
      volume: p.volume > 0 ? Math.min(1, p.volume) : 0.55,
      ambient: this.ambientEnabled,
    };
  }

  subscribe(listener: (state: SoundState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    const snapshot = this.getState();
    for (const fn of this.listeners) fn(snapshot);
  }

  private ensureGraph(): { ctx: AudioContext; destination: AudioNode } | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-18, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(14, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
    } catch {
      return null;
    }
    return { ctx: this.ctx, destination: this.compressor ?? this.ctx.destination };
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = "triangle",
    delaySec = 0,
    gainScale = 1,
    endFreq?: number,
  ) {
    const { volume } = this.getPrefs();
    if (volume <= 0 || this.activeNodes.size >= MAX_CONCURRENT_TONES) return;
    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, destination } = graph;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const peak = Math.max(0.004, Math.min(0.42, volume * 0.38 * gainScale));
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.setValueAtTime(peak * 0.72, now + Math.max(0.02, durationSec * 0.45));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(destination);

    const ref = { osc, gain };
    this.activeNodes.add(ref);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {}
      this.activeNodes.delete(ref);
    };
    try {
      osc.start(now);
      osc.stop(now + durationSec + 0.03);
    } catch {
      this.activeNodes.delete(ref);
    }
  }

  stopPendingAudio() {
    for (const entry of Array.from(this.activeNodes)) {
      try {
        entry.osc.stop();
        entry.osc.disconnect();
        entry.gain.disconnect();
      } catch {}
      this.activeNodes.delete(entry);
    }
  }

  private startAmbientNodes() {
    if (this.ambientCleanup) return;
    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, destination } = graph;
    const { volume } = this.getPrefs();

    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    ambGain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume * 0.085), ctx.currentTime + 0.9);
    ambGain.connect(destination);
    this.ambientGain = ambGain;

    // Warm architectural lounge pad (C3, G3, D4) with gentle low-pass breathing
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.setValueAtTime(520, ctx.currentTime);
    padFilter.Q.setValueAtTime(0.8, ctx.currentTime);
    padFilter.connect(ambGain);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.075, ctx.currentTime);
    lfoGain.gain.setValueAtTime(160, ctx.currentTime);
    lfo.connect(lfoGain).connect(padFilter.frequency);
    lfo.start();

    const oscs = [
      { hz: 130.81, type: "sine" as OscillatorType, g: 0.42 },
      { hz: 196.0, type: "triangle" as OscillatorType, g: 0.24 },
      { hz: 293.66, type: "sine" as OscillatorType, g: 0.16 },
    ].map(({ hz, type, g }) => {
      const o = ctx.createOscillator();
      const gn = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(hz, ctx.currentTime);
      gn.gain.setValueAtTime(g, ctx.currentTime);
      o.connect(gn).connect(padFilter);
      o.start();
      return { o, gn };
    });

    // Subtle gentle waterfront breeze (bandpass filtered noise)
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(480, ctx.currentTime);
    noiseFilter.Q.setValueAtTime(0.6, ctx.currentTime);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.045, ctx.currentTime);
    noise.connect(noiseFilter).connect(noiseGain).connect(ambGain);
    noise.start();

    this.ambientCleanup = () => {
      const t = ctx.currentTime;
      try {
        ambGain.gain.cancelScheduledValues(t);
        ambGain.gain.setValueAtTime(Math.max(0.0001, ambGain.gain.value), t);
        ambGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      } catch {}
      setTimeout(() => {
        try {
          lfo.stop();
          noise.stop();
          oscs.forEach(({ o, gn }) => {
            o.stop();
            o.disconnect();
            gn.disconnect();
          });
          lfo.disconnect();
          lfoGain.disconnect();
          padFilter.disconnect();
          noise.disconnect();
          noiseFilter.disconnect();
          noiseGain.disconnect();
          ambGain.disconnect();
        } catch {}
      }, 380);
    };
  }

  private stopAmbientNodes() {
    if (this.ambientCleanup) {
      const clean = this.ambientCleanup;
      this.ambientCleanup = null;
      this.ambientGain = null;
      clean();
    }
  }

  setAmbient(enabled: boolean) {
    this.ambientEnabled = enabled;
    if (enabled && this.getPrefs().sound) {
      this.startAmbientNodes();
    } else {
      this.stopAmbientNodes();
    }
    this.emit();
  }

  syncVolume(volume: number) {
    if (this.ambientGain && this.ctx) {
      try {
        this.ambientGain.gain.setTargetAtTime(
          Math.max(0.008, volume * 0.085),
          this.ctx.currentTime,
          0.12,
        );
      } catch {}
    }
    this.emit();
  }

  syncEnabled(enabled: boolean) {
    if (!enabled) {
      this.stopPendingAudio();
      this.stopAmbientNodes();
    } else if (this.ambientEnabled) {
      this.startAmbientNodes();
    }
    this.emit();
  }

  playTestSequence() {
    this.play("deposit.confirmed", { force: true });
  }

  play(cue: SoundCue, options?: { force?: boolean }): boolean {
    const p = useDemo.getState().data.preferences;
    if (!options?.force && (!p.sound || p.volume <= 0)) return false;

    const nowMs = Date.now();
    const prev = this.lastPlayedAt.get(cue) ?? 0;
    if (!options?.force && nowMs - prev < 85) return false;

    const meta = CUE_META[cue];
    if (!options?.force) {
      if (
        meta.group === "OUTCOME_POS" &&
        nowMs - this.lastOutcomePos.time < 240 &&
        this.lastOutcomePos.priority >= meta.priority
      ) {
        return false;
      }
      if (
        meta.group === "OUTCOME_NEG" &&
        nowMs - this.lastOutcomeNeg.time < 240 &&
        this.lastOutcomeNeg.priority >= meta.priority
      ) {
        return false;
      }
    }

    this.lastPlayedAt.set(cue, nowMs);
    if (meta.group === "OUTCOME_POS") this.lastOutcomePos = { time: nowMs, priority: meta.priority };
    if (meta.group === "OUTCOME_NEG") this.lastOutcomeNeg = { time: nowMs, priority: meta.priority };

    switch (cue) {
      case "click":
      case "ui.tap":
        this.tone(720, 0.048, "triangle", 0, 0.42, 540);
        break;
      case "ui.toggle":
        this.tone(680, 0.055, "triangle", 0, 0.46, 860);
        break;
      case "selection":
      case "ui.select":
        this.tone(587.33, 0.055, "sine", 0, 0.48, 740);
        break;
      case "swipe":
        this.tone(360, 0.08, "sine", 0, 0.36, 520);
        break;
      case "ui.open":
        this.tone(440, 0.075, "triangle", 0, 0.48);
        this.tone(659.25, 0.11, "sine", 0.045, 0.52);
        break;
      case "ui.close":
        this.tone(587.33, 0.065, "triangle", 0, 0.42);
        this.tone(392.0, 0.085, "sine", 0.04, 0.36);
        break;
      case "clock.tick":
        this.tone(880, 0.042, "triangle", 0, 0.42);
        this.tone(1108.73, 0.065, "sine", 0.035, 0.45);
        break;
      case "spatial.floor":
        this.tone(392.0, 0.08, "triangle", 0, 0.55);
        this.tone(587.33, 0.13, "sine", 0.055, 0.58);
        break;
      case "spatial.solar":
        this.tone(523.25, 0.07, "sine", 0, 0.32, 659.25);
        break;
      case "spatial.cutaway":
        this.tone(329.63, 0.11, "triangle", 0, 0.62);
        this.tone(493.88, 0.13, "triangle", 0.06, 0.65);
        this.tone(659.25, 0.2, "sine", 0.12, 0.7);
        break;
      case "spatial.room":
        this.tone(523.25, 0.08, "triangle", 0, 0.56);
        this.tone(783.99, 0.16, "sine", 0.055, 0.64);
        break;
      case "confirmation":
      case "action.success":
        this.tone(523.25, 0.085, "triangle", 0, 0.65);
        this.tone(659.25, 0.1, "triangle", 0.065, 0.7);
        this.tone(783.99, 0.16, "sine", 0.13, 0.75);
        break;
      case "success":
      case "deposit.confirmed":
        this.tone(523.25, 0.09, "triangle", 0, 0.7);
        this.tone(659.25, 0.1, "triangle", 0.065, 0.75);
        this.tone(783.99, 0.12, "triangle", 0.13, 0.8);
        this.tone(1174.66, 0.26, "sine", 0.195, 0.85);
        break;
      case "warning":
      case "action.warning":
        this.tone(493.88, 0.1, "triangle", 0, 0.6);
        this.tone(440, 0.14, "sine", 0.09, 0.55);
        break;
      case "action.error":
        this.tone(250, 0.12, "triangle", 0, 0.62, 195);
        this.tone(185, 0.2, "sawtooth", 0.1, 0.42, 145);
        break;
    }
    return true;
  }
}

export const soundEngine = new ArvessaSoundEngine();

export function stopSound() {
  soundEngine.stopPendingAudio();
  soundEngine.syncEnabled(false);
}

export function sound(kind: SoundCue = "click") {
  soundEngine.play(kind);
}
