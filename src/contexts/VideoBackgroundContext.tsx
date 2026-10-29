import React, { createContext, useContext, useEffect, useState } from "react";

export type VideoBackgroundType =
  | "prism-waves"
  | "neural-constellation"
  | "quantum-bokeh"
  | "cyber-grid"
  | "flowing-silk";

export interface VideoBackgroundPreset {
  id: VideoBackgroundType;
  name: string;
  tagline: string;
  iconName: string;
  previewColors: string[];
}

export const VIDEO_BACKGROUND_PRESETS: VideoBackgroundPreset[] = [
  {
    id: "prism-waves",
    name: "Prism Aurora Waves",
    tagline: "Flowing chromatic ribbons & fluid light refraction",
    iconName: "Waves",
    previewColors: ["#818cf8", "#38bdf8", "#c084fc", "#f472b6"],
  },
  {
    id: "neural-constellation",
    name: "Neural Talent Mesh",
    tagline: "Synaptic particle nodes connecting skills & opportunities",
    iconName: "Share2",
    previewColors: ["#6366f1", "#06b6d4", "#a855f7", "#3b82f6"],
  },
  {
    id: "flowing-silk",
    name: "Iridescent Liquid Silk",
    tagline: "Silky undulating gradient ribbons with soft physics",
    iconName: "Wind",
    previewColors: ["#a78bfa", "#f43f5e", "#38bdf8", "#fbbf24"],
  },
  {
    id: "quantum-bokeh",
    name: "Quantum Bokeh Orbs",
    tagline: "Breathing ethereal light spheres & soft luminous drift",
    iconName: "Sparkles",
    previewColors: ["#f472b6", "#818cf8", "#34d399", "#fb923c"],
  },
  {
    id: "cyber-grid",
    name: "Dynamic Career Horizon",
    tagline: "Perspective warp grid with traversing AI data pulses",
    iconName: "Grid",
    previewColors: ["#6366f1", "#0284c7", "#4f46e5", "#0ea5e9"],
  },
];

interface VideoBackgroundContextType {
  videoType: VideoBackgroundType;
  setVideoType: (type: VideoBackgroundType) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  speed: "relaxed" | "normal" | "active";
  setSpeed: (speed: "relaxed" | "normal" | "active") => void;
  opacity: number;
  setOpacity: (opacity: number) => void;
  isControlPanelOpen: boolean;
  setIsControlPanelOpen: (open: boolean) => void;
}

const VideoBackgroundContext = createContext<VideoBackgroundContextType | undefined>(undefined);

export function VideoBackgroundProvider({ children }: { children: React.ReactNode }) {
  const [videoType, setVideoTypeState] = useState<VideoBackgroundType>(() => {
    try {
      const saved = localStorage.getItem("talentarc_video_bg_type") as VideoBackgroundType;
      if (
        saved === "prism-waves" ||
        saved === "neural-constellation" ||
        saved === "quantum-bokeh" ||
        saved === "cyber-grid" ||
        saved === "flowing-silk"
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return "prism-waves";
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("talentarc_video_bg_playing");
      if (saved !== null) {
        return saved === "true";
      }
    } catch {
      // ignore
    }
    return true;
  });

  const [speed, setSpeedState] = useState<"relaxed" | "normal" | "active">(() => {
    try {
      const saved = localStorage.getItem("talentarc_video_bg_speed") as "relaxed" | "normal" | "active";
      if (saved === "relaxed" || saved === "normal" || saved === "active") {
        return saved;
      }
    } catch {
      // ignore
    }
    return "normal";
  });

  const [opacity, setOpacityState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("talentarc_video_bg_opacity");
      if (saved) {
        const val = parseFloat(saved);
        if (!isNaN(val) && val >= 0.1 && val <= 1) return val;
      }
    } catch {
      // ignore
    }
    return 0.75;
  });

  const [isControlPanelOpen, setIsControlPanelOpen] = useState(false);

  const setVideoType = (type: VideoBackgroundType) => {
    setVideoTypeState(type);
    try {
      localStorage.setItem("talentarc_video_bg_type", type);
    } catch {
      // ignore
    }
  };

  const setSpeed = (newSpeed: "relaxed" | "normal" | "active") => {
    setSpeedState(newSpeed);
    try {
      localStorage.setItem("talentarc_video_bg_speed", newSpeed);
    } catch {
      // ignore
    }
  };

  const setOpacity = (newOpacity: number) => {
    setOpacityState(newOpacity);
    try {
      localStorage.setItem("talentarc_video_bg_opacity", newOpacity.toString());
    } catch {
      // ignore
    }
  };

  const togglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("talentarc_video_bg_playing", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <VideoBackgroundContext.Provider
      value={{
        videoType,
        setVideoType,
        isPlaying,
        setIsPlaying,
        togglePlay,
        speed,
        setSpeed,
        opacity,
        setOpacity,
        isControlPanelOpen,
        setIsControlPanelOpen,
      }}
    >
      {children}
    </VideoBackgroundContext.Provider>
  );
}

export function useVideoBackground() {
  const ctx = useContext(VideoBackgroundContext);
  if (!ctx) {
    throw new Error("useVideoBackground must be used within VideoBackgroundProvider");
  }
  return ctx;
}
