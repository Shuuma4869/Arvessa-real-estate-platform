"use client";
import { useEffect, useState } from "react";
import { Volume2, VolumeX, Waves } from "lucide-react";
import { useDemo } from "@/services/store";
import { soundEngine } from "@/lib/sound";

export function SoundBar({
  compact = false,
  tone = "light",
}: {
  compact?: boolean;
  tone?: "light" | "dark";
}) {
  const { data, run } = useDemo();
  const [ambient, setAmbient] = useState(false);
  const enabled = Boolean(data.preferences.sound);
  const volume = data.preferences.volume > 0 ? Math.min(1, data.preferences.volume) : 0.55;

  useEffect(() => {
    return soundEngine.subscribe((s) => setAmbient(s.ambient));
  }, []);

  const toggleSound = () => {
    const next = !enabled;
    const nextVol = next && data.preferences.volume <= 0 ? 0.55 : data.preferences.volume;
    if (!next) {
      soundEngine.setAmbient(false);
      soundEngine.syncEnabled(false);
    } else {
      soundEngine.syncEnabled(true);
    }
    void run({
      type: "preferences",
      values: { sound: next, volume: nextVol },
    }).then(() => {
      if (next) soundEngine.playTestSequence();
    });
  };

  const toggleAmbient = () => {
    if (!enabled) {
      soundEngine.syncEnabled(true);
      soundEngine.setAmbient(true);
      void run({
        type: "preferences",
        values: { sound: true, volume: volume || 0.55 },
      });
      return;
    }
    soundEngine.setAmbient(!ambient);
  };

  return (
    <div className={`sound-bar ${tone === "dark" ? "is-dark" : ""}`}>
      <button
        type="button"
        className={`sound-toggle-btn ${enabled ? "is-on" : ""}`}
        aria-pressed={enabled}
        aria-label={
          compact
            ? enabled
              ? "Tắt âm thanh nhanh"
              : "Bật âm thanh nhanh"
            : enabled
              ? "Tắt âm thanh"
              : "Bật âm thanh"
        }
        title={
          enabled
            ? `Âm thanh đang bật (${Math.round(volume * 100)}%) — nhấn để tắt`
            : "Bật âm thanh phản hồi & không gian kiến trúc"
        }
        onClick={toggleSound}
      >
        {enabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        {!compact && (
          <span className="sound-label">{enabled ? "Âm thanh" : "Bật âm"}</span>
        )}
      </button>

      {enabled && (
        <div className="sound-controls-inline">
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={volume}
            aria-label="Âm lượng giao diện"
            onChange={(e) => {
              const v = Number(e.target.value);
              soundEngine.syncVolume(v);
              void run({ type: "preferences", values: { volume: v } });
            }}
            onMouseUp={() => soundEngine.play("ui.toggle")}
          />
          {!compact && (
            <>
              <button
                type="button"
                className="sound-mini-btn"
                onClick={() => soundEngine.playTestSequence()}
                title="Nghe thử hợp âm ARVESSA"
              >
                {Math.round(volume * 100)}%
              </button>
              <button
                type="button"
                className={`sound-mini-btn ${ambient ? "is-on" : ""}`}
                aria-pressed={ambient}
                onClick={toggleAmbient}
                title="Bật/tắt âm thanh nền sảnh kiến trúc"
              >
                <Waves size={13} />
                <span>Nền</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
