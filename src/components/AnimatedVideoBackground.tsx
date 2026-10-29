import React from "react";
import {
  Waves,
  Share2,
  Wind,
  Sparkles,
  Grid,
  Play,
  Pause,
  Video,
  X,
  Gauge,
  Sliders,
  Check,
} from "lucide-react";
import {
  useVideoBackground,
  VIDEO_BACKGROUND_PRESETS,
} from "../contexts/VideoBackgroundContext";

export function AnimatedVideoBackground() {
  const {
    videoType,
    setVideoType,
    isPlaying,
    togglePlay,
    speed,
    setSpeed,
    opacity,
    setOpacity,
    isControlPanelOpen,
    setIsControlPanelOpen,
  } = useVideoBackground();

  // Duration in seconds depending on chosen speed
  const baseDuration = speed === "relaxed" ? 22 : speed === "active" ? 8 : 14;
  const playState = isPlaying ? "running" : "paused";

  return (
    <>
      {/* Dynamic Animated Video Motion Layer (Hardware GPU-Accelerated, 0% CPU main-thread load) */}
      <div
        className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none transition-opacity duration-700 ease-out"
        style={{ opacity }}
        aria-hidden="true"
      >
        {/* PRESET 1: PRISM AURORA WAVES */}
        {videoType === "prism-waves" && (
          <div className="absolute inset-0 w-full h-full overflow-hidden">
            {/* Ambient base radial light */}
            <div className="absolute -top-32 -left-32 w-[650px] h-[650px] rounded-full bg-gradient-to-br from-indigo-200/40 via-sky-200/30 to-transparent blur-3xl pointer-events-none" />
            <div className="absolute top-1/4 -right-32 w-[600px] h-[600px] rounded-full bg-gradient-to-bl from-purple-200/35 via-pink-100/30 to-transparent blur-3xl pointer-events-none" />

            {/* Wave Layer 1 */}
            <div
              className="absolute -bottom-10 left-[-15%] w-[130%] h-80 opacity-70"
              style={{
                animationName: "bgWaveDrift",
                animationDuration: `${baseDuration}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationPlayState: playState,
              }}
            >
              <svg viewBox="0 0 1440 320" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="waveGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity="0.28" />
                    <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#c084fc" stopOpacity="0.12" />
                  </linearGradient>
                </defs>
                <path
                  fill="url(#waveGrad1)"
                  d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,165.3C960,149,1056,171,1152,192C1248,213,1344,235,1392,245.3L1440,256L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                />
              </svg>
            </div>

            {/* Wave Layer 2 */}
            <div
              className="absolute -bottom-6 left-[-10%] w-[125%] h-72 opacity-60"
              style={{
                animationName: "bgWaveDrift",
                animationDuration: `${baseDuration * 1.3}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationDirection: "reverse",
                animationPlayState: playState,
              }}
            >
              <svg viewBox="0 0 1440 320" className="w-full h-full" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="waveGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity="0.2" />
                    <stop offset="60%" stopColor="#a855f7" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.08" />
                  </linearGradient>
                </defs>
                <path
                  fill="url(#waveGrad2)"
                  d="M0,96L48,112C96,128,192,160,288,181.3C384,203,480,213,576,197.3C672,181,768,139,864,138.7C960,139,1056,181,1152,208C1248,235,1344,245,1392,250.7L1440,256L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                />
              </svg>
            </div>
          </div>
        )}

        {/* PRESET 2: NEURAL TALENT MESH */}
        {videoType === "neural-constellation" && (
          <div className="absolute inset-0 w-full h-full overflow-hidden">
            <div
              className="absolute -top-[10%] -left-[10%] w-[120%] h-[120%] opacity-45"
              style={{
                animationName: "bgMeshSpin",
                animationDuration: `${baseDuration * 4}s`,
                animationTimingFunction: "linear",
                animationIterationCount: "infinite",
                animationPlayState: playState,
              }}
            >
              <svg className="w-full h-full" viewBox="0 0 1000 1000" fill="none">
                <defs>
                  <radialGradient id="meshCenter" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
                    <stop offset="70%" stopColor="#a855f7" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="500" cy="500" r="420" fill="url(#meshCenter)" />
                {/* Node constellations */}
                <g stroke="#6366f1" strokeOpacity="0.25" strokeWidth="1.2">
                  <line x1="200" y1="250" x2="380" y2="340" />
                  <line x1="380" y1="340" x2="520" y2="280" />
                  <line x1="520" y1="280" x2="720" y2="350" />
                  <line x1="720" y1="350" x2="850" y2="260" />
                  <line x1="380" y1="340" x2="430" y2="520" />
                  <line x1="520" y1="280" x2="580" y2="480" />
                  <line x1="720" y1="350" x2="680" y2="550" />
                  <line x1="430" y1="520" x2="580" y2="480" />
                  <line x1="580" y1="480" x2="680" y2="550" />
                  <line x1="430" y1="520" x2="350" y2="700" />
                  <line x1="580" y1="480" x2="550" y2="720" />
                  <line x1="680" y1="550" x2="750" y2="680" />
                  <line x1="350" y1="700" x2="550" y2="720" />
                  <line x1="550" y1="720" x2="750" y2="680" />
                </g>
                <g fill="#4f46e5">
                  <circle cx="200" cy="250" r="4.5" fillOpacity="0.6" />
                  <circle cx="380" cy="340" r="6" fillOpacity="0.8" />
                  <circle cx="520" cy="280" r="5" fillOpacity="0.7" />
                  <circle cx="720" cy="350" r="5.5" fillOpacity="0.75" />
                  <circle cx="850" cy="260" r="4" fillOpacity="0.6" />
                  <circle cx="430" cy="520" r="6.5" fillOpacity="0.85" />
                  <circle cx="580" cy="480" r="7" fillOpacity="0.9" />
                  <circle cx="680" cy="550" r="6" fillOpacity="0.8" />
                  <circle cx="350" cy="700" r="5" fillOpacity="0.7" />
                  <circle cx="550" cy="720" r="6" fillOpacity="0.8" />
                  <circle cx="750" cy="680" r="4.5" fillOpacity="0.65" />
                </g>
              </svg>
            </div>
          </div>
        )}

        {/* PRESET 3: IRIDESCENT LIQUID SILK */}
        {videoType === "flowing-silk" && (
          <div className="absolute inset-0 w-full h-full overflow-hidden">
            <div
              className="absolute -top-20 -left-20 w-[140%] h-[120%] opacity-40 blur-2xl"
              style={{
                animationName: "bgSilkFlow",
                animationDuration: `${baseDuration * 1.2}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationDirection: "alternate",
                animationPlayState: playState,
              }}
            >
              <div className="w-full h-full bg-gradient-to-r from-indigo-300/40 via-purple-200/40 to-sky-300/40 transform -rotate-6 scale-110" />
            </div>
            <div
              className="absolute top-1/3 -right-20 w-[120%] h-[80%] opacity-35 blur-3xl"
              style={{
                animationName: "bgSilkFlow",
                animationDuration: `${baseDuration * 1.5}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationDirection: "alternate-reverse",
                animationPlayState: playState,
              }}
            >
              <div className="w-full h-full bg-gradient-to-l from-pink-200/40 via-indigo-200/35 to-teal-200/30 transform rotate-3" />
            </div>
          </div>
        )}

        {/* PRESET 4: QUANTUM BOKEH ORBS */}
        {videoType === "quantum-bokeh" && (
          <div className="absolute inset-0 w-full h-full overflow-hidden">
            {/* Orb 1: Indigo */}
            <div
              className="absolute top-12 left-1/4 w-96 h-96 rounded-full bg-indigo-300/30 blur-3xl"
              style={{
                animationName: "bgOrbPulse",
                animationDuration: `${baseDuration}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationDirection: "alternate",
                animationPlayState: playState,
              }}
            />
            {/* Orb 2: Sky Blue */}
            <div
              className="absolute bottom-20 right-1/4 w-[420px] h-[420px] rounded-full bg-sky-300/25 blur-3xl"
              style={{
                animationName: "bgOrbDrift",
                animationDuration: `${baseDuration * 1.3}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationDirection: "alternate",
                animationPlayState: playState,
              }}
            />
            {/* Orb 3: Purple */}
            <div
              className="absolute top-1/2 right-12 w-80 h-80 rounded-full bg-purple-300/25 blur-3xl"
              style={{
                animationName: "bgOrbPulse",
                animationDuration: `${baseDuration * 1.1}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationDirection: "alternate-reverse",
                animationPlayState: playState,
              }}
            />
            {/* Orb 4: Rose */}
            <div
              className="absolute bottom-10 left-12 w-72 h-72 rounded-full bg-rose-200/20 blur-3xl"
              style={{
                animationName: "bgOrbDrift",
                animationDuration: `${baseDuration * 1.4}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationDirection: "alternate-reverse",
                animationPlayState: playState,
              }}
            />
          </div>
        )}

        {/* PRESET 5: CYBER HORIZON GRID */}
        {videoType === "cyber-grid" && (
          <div className="absolute inset-0 w-full h-full overflow-hidden [perspective:600px]">
            {/* Horizon Glow */}
            <div className="absolute top-[40%] inset-x-0 h-32 bg-gradient-to-b from-indigo-300/20 via-sky-200/10 to-transparent blur-md" />

            {/* 3D Tilted Plane */}
            <div
              className="absolute inset-x-0 bottom-0 h-[65%] origin-top opacity-50"
              style={{
                transform: "rotateX(55deg)",
                backgroundImage: `
                  linear-gradient(to right, rgba(99, 102, 241, 0.18) 1px, transparent 1px),
                  linear-gradient(to bottom, rgba(99, 102, 241, 0.18) 1px, transparent 1px)
                `,
                backgroundSize: "50px 50px",
                animationName: "bgGridScroll",
                animationDuration: `${baseDuration * 0.4}s`,
                animationTimingFunction: "linear",
                animationIterationCount: "infinite",
                animationPlayState: playState,
              }}
            />
          </div>
        )}

        {/* Ambient subtle light gradient blend */}
        <div className="absolute inset-0 bg-radial-at-c from-transparent via-transparent to-slate-50/70 pointer-events-none" />
      </div>

      {/* Floating Animated Video Types Control Widget (Bottom-Right) */}
      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
        {/* Expanded Control Box */}
        {isControlPanelOpen && (
          <div className="mb-2 w-80 sm:w-88 bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl shadow-2xl p-4 text-slate-800 transition-all animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Video className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    Animated Video Background
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    5 dynamic generative video types
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsControlPanelOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close video settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Video Presets List */}
            <div className="mt-3 space-y-1.5 max-h-56 overflow-y-auto pr-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Select Video Type
              </span>
              {VIDEO_BACKGROUND_PRESETS.map((preset) => {
                const isSelected = videoType === preset.id;
                const IconComponent =
                  preset.id === "prism-waves"
                    ? Waves
                    : preset.id === "neural-constellation"
                    ? Share2
                    : preset.id === "flowing-silk"
                    ? Wind
                    : preset.id === "quantum-bokeh"
                    ? Sparkles
                    : Grid;

                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setVideoType(preset.id)}
                    className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-all cursor-pointer border ${
                      isSelected
                        ? "bg-indigo-50/90 border-indigo-300 text-indigo-950 shadow-xs"
                        : "bg-slate-50/70 border-slate-150 text-slate-700 hover:bg-slate-100/90"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`p-1.5 rounded-lg ${
                          isSelected
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "bg-white text-slate-500 border border-slate-200"
                        }`}
                      >
                        <IconComponent className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold">{preset.name}</div>
                        <div className="text-[10px] text-slate-500 line-clamp-1">
                          {preset.tagline}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-indigo-600 shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Controls Bar: Play/Pause, Speed, Opacity */}
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 flex items-center gap-1.5 font-medium">
                  <Play className="w-3 h-3 text-slate-400" />
                  Motion Status
                </span>
                <button
                  type="button"
                  onClick={togglePlay}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    isPlaying
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3 h-3" />
                      <span>Playing</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      <span>Paused</span>
                    </>
                  )}
                </button>
              </div>

              {/* Speed Switcher */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 flex items-center gap-1.5 font-medium">
                  <Gauge className="w-3 h-3 text-slate-400" />
                  Motion Speed
                </span>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200/60">
                  {(["relaxed", "normal", "active"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`text-[10px] px-2 py-0.5 rounded-md font-medium capitalize cursor-pointer transition-colors ${
                        speed === s
                          ? "bg-white text-indigo-600 shadow-2xs font-semibold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Opacity Slider */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500 flex items-center gap-1.5 font-medium">
                  <Sliders className="w-3 h-3 text-slate-400" />
                  Intensity ({Math.round(opacity * 100)}%)
                </span>
                <input
                  type="range"
                  min="0.15"
                  max="0.95"
                  step="0.05"
                  value={opacity}
                  onChange={(e) => setOpacity(parseFloat(e.target.value))}
                  className="w-24 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
            </div>
          </div>
        )}

        {/* Minimized Quick Button */}
        <button
          type="button"
          onClick={() => setIsControlPanelOpen(!isControlPanelOpen)}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border backdrop-blur-md shadow-md transition-all cursor-pointer ${
            isControlPanelOpen
              ? "bg-indigo-600 text-white border-indigo-700 shadow-indigo-500/25 ring-2 ring-indigo-300"
              : "bg-white/95 text-slate-700 border-slate-200 hover:bg-white hover:border-slate-300 shadow-slate-200/50"
          }`}
          title="Change animated video background type"
        >
          <div
            className={`w-2 h-2 rounded-full ${
              isPlaying ? "bg-emerald-500 animate-pulse" : "bg-amber-400"
            }`}
          />
          <Video className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-semibold hidden sm:inline">
            Animated Video BG
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-150 font-mono">
            {VIDEO_BACKGROUND_PRESETS.find((p) => p.id === videoType)?.name.split(" ")[0]}
          </span>
        </button>
      </div>
    </>
  );
}
