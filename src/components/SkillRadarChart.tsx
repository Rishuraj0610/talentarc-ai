import React, { useState } from "react";
import { motion } from "motion/react";
import { ShieldCheck, Flame, Compass, Database, Cpu, Sparkles } from "lucide-react";
import Tooltip from "./Tooltip";

interface SkillDetail {
  category: string;
  candidateScore: number;
  requiredScore: number;
}

interface SkillRadarChartProps {
  skillStrengthDetails?: SkillDetail[];
  matchedKeywords?: string[];
  missingKeywords?: string[];
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  "Languages & Frameworks": <Flame className="w-4 h-4 text-orange-500" />,
  "Architecture & Systems": <Compass className="w-4 h-4 text-blue-500" />,
  "Cloud & Infrastructure": <ShieldCheck className="w-4 h-4 text-indigo-500" />,
  "Databases & Data Eng": <Database className="w-4 h-4 text-teal-500" />,
  "AI & Advanced Tech": <Cpu className="w-4 h-4 text-purple-500" />,
};

export default function SkillRadarChart({
  skillStrengthDetails,
  matchedKeywords = [],
  missingKeywords = [],
}: SkillRadarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Fallback / Backwards Compatibility parsing in case older entries do not have data
  const finalDetails: SkillDetail[] = React.useMemo(() => {
    if (skillStrengthDetails && skillStrengthDetails.length >= 3) {
      return skillStrengthDetails;
    }

    // Heuristic inference based on matched keywords density
    const totalKeywords = matchedKeywords.length + missingKeywords.length;
    const ratio = totalKeywords > 0 ? matchedKeywords.length / totalKeywords : 0.6;
    const baseCandidate = Math.round(ratio * 100);

    // Filter keywords to gauge dynamic categories
    const mlKeywords = ["pytorch", "keras", "tensorflow", "llm", "rag", "transformers", "nlp", "asr", "speech", "audio", "ai", "model"];
    const dbKeywords = ["sql", "nosql", "postgres", "mongodb", "database", "query", "redis", "caching", "spanner", "vector", "pinecone"];
    const cloudKeywords = ["aws", "gcp", "docker", "kubernetes", "cloud", "ci/cd", "pipeline", "github actions", "deploy"];
    
    const hasCloudMatch = matchedKeywords.some(k => cloudKeywords.some(ck => k.toLowerCase().includes(ck)));
    const hasDBMatch = matchedKeywords.some(k => dbKeywords.some(dk => k.toLowerCase().includes(dk)));
    const hasMLMatch = matchedKeywords.some(k => mlKeywords.some(mk => k.toLowerCase().includes(mk)));

    return [
      {
        category: "Languages & Frameworks",
        candidateScore: Math.min(95, baseCandidate + 5),
        requiredScore: 85
      },
      {
        category: "Architecture & Systems",
        candidateScore: Math.min(90, Math.max(50, baseCandidate - 5)),
        requiredScore: 80
      },
      {
        category: "Cloud & Infrastructure",
        candidateScore: hasCloudMatch ? Math.min(95, baseCandidate + 15) : Math.max(45, baseCandidate - 15),
        requiredScore: 75
      },
      {
        category: "Databases & Data Eng",
        candidateScore: hasDBMatch ? Math.min(95, baseCandidate + 10) : Math.max(50, baseCandidate - 10),
        requiredScore: 80
      },
      {
        category: "AI & Advanced Tech",
        candidateScore: hasMLMatch ? Math.min(98, baseCandidate + 20) : Math.max(40, baseCandidate - 20),
        requiredScore: 75
      }
    ];
  }, [skillStrengthDetails, matchedKeywords, missingKeywords]);

  const numSides = finalDetails.length;
  const cx = 200;
  const cy = 200;
  const maxVal = 100;
  const radius = 130;
  const scale = radius / maxVal;

  const getCoordinates = (index: number, score: number) => {
    const angle = (index * 2 * Math.PI) / numSides - Math.PI / 2;
    const r = score * scale;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    return { x, y, angle };
  };

  const levels = [20, 40, 60, 80, 100];
  const gridLines = levels.map((level) => {
    const points = Array.from({ length: numSides }).map((_, i) => {
      const coords = getCoordinates(i, level);
      return `${coords.x},${coords.y}`;
    }).join(" ");
    return { points, level };
  });

  const requiredPoints = finalDetails.map((item, i) => {
    const coords = getCoordinates(i, item.requiredScore);
    return `${coords.x},${coords.y}`;
  }).join(" ");

  const candidatePoints = finalDetails.map((item, i) => {
    const coords = getCoordinates(i, item.candidateScore);
    return `${coords.x},${coords.y}`;
  }).join(" ");

  return (
    <div className="border border-slate-200/90 rounded-2xl p-6 bg-white text-slate-800 shadow-xs hover:shadow-sm transition-all">
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-150 pb-4 mb-6 cursor-default">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-indigo-600">
            <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" /> Skill Overlap Analysis
          </h3>
          <p className="text-[10px] font-medium mt-0.5 text-slate-500">
            Spider chart mapping candidate competence vectors against Job Description technical weights.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
            <span className="w-3 h-3 bg-indigo-500/10 border border-indigo-400/40 border-dashed rounded-xs inline-block"></span>
            <span>Required Stack</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
            <span className="w-3 h-3 bg-emerald-500/15 border border-emerald-500 rounded-xs inline-block"></span>
            <span>Candidate Skill</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Radar/Spider Chart Visual Panel */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
          <svg
            viewBox="0 0 400 400"
            className="w-full max-w-[320px] aspect-square overflow-visible"
          >
            {/* Concentric grids */}
            {gridLines.map((grid, idx) => (
              <polygon
                key={idx}
                points={grid.points}
                className="fill-none stroke-slate-100"
                strokeWidth="1"
              />
            ))}

            {/* Grid labels along top-vertical axis */}
            {levels.map((level, idx) => {
              const coords = getCoordinates(0, level);
              return (
                <text
                  key={idx}
                  x={coords.x - 6}
                  y={coords.y + 3}
                  className="text-[8px] font-mono font-bold fill-slate-400"
                  textAnchor="end"
                >
                  {level}%
                </text>
              );
            })}

            {/* Axis lines */}
            {Array.from({ length: numSides }).map((_, i) => {
              const outerCoords = getCoordinates(i, 100);
              return (
                <line
                  key={i}
                  x1={cx}
                  y1={cy}
                  x2={outerCoords.x}
                  y2={outerCoords.y}
                  className="stroke-slate-100"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                />
              );
            })}

            {/* Required Area Polygon */}
            <motion.polygon
              points={requiredPoints}
              className="stroke-indigo-400/40 fill-indigo-400/5"
              strokeWidth="1.5"
              strokeDasharray="4,4"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />

            {/* Candidate Area Polygon */}
            <motion.polygon
              points={candidatePoints}
              className="stroke-emerald-500 fill-emerald-500/15 transition-all duration-300"
              strokeWidth="2.5"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.1, ease: "easeOut", delay: 0.2 }}
            />

            {/* Label texts */}
            {finalDetails.map((item, i) => {
              const outerCoords = getCoordinates(i, 100);
              const { angle } = outerCoords;
              
              const textPad = 26;
              const lx = cx + (radius + textPad) * Math.cos(angle);
              const ly = cy + (radius + textPad) * Math.sin(angle);

              let textAnchor = "middle";
              if (Math.cos(angle) > 0.15) textAnchor = "start";
              else if (Math.cos(angle) < -0.15) textAnchor = "end";

              let dominantBaseline = "middle";
              if (Math.sin(angle) > 0.8) dominantBaseline = "hanging";
              else if (Math.sin(angle) < -0.8) dominantBaseline = "baseline";

              const isHighlighted = hoveredIndex === i;

              return (
                <g 
                  key={i} 
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <text
                    x={lx}
                    y={ly}
                    textAnchor={textAnchor}
                    dominantBaseline={dominantBaseline}
                    className={`text-[9px] font-bold font-display transition-all duration-200 ${
                      isHighlighted 
                        ? "fill-emerald-600 text-[10px]"
                        : "fill-slate-600"
                    }`}
                  >
                    {item.category.split(" & ")[0]}
                  </text>
                  <text
                    x={lx}
                    y={ly + 10}
                    textAnchor={textAnchor}
                    dominantBaseline={dominantBaseline}
                    className={`text-[8px] font-medium font-sans transition-all duration-200 ${
                      isHighlighted 
                        ? "fill-emerald-500/80"
                        : "fill-slate-400"
                    }`}
                  >
                    {item.category.split(" & ")[1] ? `& ${item.category.split(" & ")[1]}` : ""}
                  </text>
                </g>
              );
            })}

            {/* Dots */}
            {finalDetails.map((item, i) => {
              const coords = getCoordinates(i, item.candidateScore);
              const reqCoords = getCoordinates(i, item.requiredScore);
              const isHighlighted = hoveredIndex === i;

              return (
                <g
                  key={i}
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="cursor-pointer"
                >
                  {isHighlighted && (
                    <circle
                      cx={coords.x}
                      cy={coords.y}
                      r="12"
                      className="fill-emerald-500/20 animate-ping"
                    />
                  )}
                  <circle
                    cx={coords.x}
                    cy={coords.y}
                    r={isHighlighted ? "6" : "4.5"}
                    className="fill-white stroke-emerald-500 transition-all duration-250"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx={reqCoords.x}
                    cy={reqCoords.y}
                    r="3.5"
                    className="fill-white stroke-indigo-400 transition-all duration-250"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legend & Metric Comparison Table */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Dimensional Competency Mapping
            </h4>
            <Tooltip content="The model evaluates 5 distinct core vectors to measure precise overlap metrics. Candidate scores higher than requirements denote expertise leverage." />
          </div>

          <div className="space-y-2.5">
            {finalDetails.map((item, idx) => {
              const delta = item.candidateScore - item.requiredScore;
              const hasMetRequirement = delta >= 0;
              const isHighlighted = hoveredIndex === idx;

              return (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className={`p-3 rounded-xl border transition-all duration-200 ${
                    isHighlighted
                      ? "bg-emerald-50/45 border-emerald-200 shadow-xs"
                      : "bg-slate-50/45 border-slate-100"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="p-1.5 rounded-lg shrink-0 bg-white border border-slate-100">
                        {CATEGORY_ICONS[item.category] || <Cpu className="w-4 h-4 text-slate-500" />}
                      </div>
                      <span className="text-[11px] font-bold truncate text-slate-705 font-display">
                        {item.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold font-mono text-slate-800">
                        {item.candidateScore}%
                      </span>
                      <span className="text-[9px] font-medium text-slate-400">
                        / {item.requiredScore}% req
                      </span>

                      {/* Overlap delta badge */}
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold font-mono tracking-tight ${
                        hasMetRequirement
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                          : "bg-rose-50 text-rose-700 border border-rose-100"
                      }`}>
                        {delta === 0 ? "Equal" : delta > 0 ? `+${delta}% Exceeded` : `${delta}% Gap`}
                      </span>
                    </div>
                  </div>

                  {/* Dual comparison bar chart */}
                  <div className="space-y-1.5">
                    <div className="relative h-2 w-full bg-slate-200/50 rounded-full overflow-hidden">
                      <div 
                        className="absolute top-0 bottom-0 w-0.5 z-10 bg-indigo-600"
                        style={{ left: `${item.requiredScore}%` }}
                      ></div>
                      <motion.div
                        className={`h-full rounded-full ${
                          hasMetRequirement
                            ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                            : "bg-gradient-to-r from-rose-500 to-amber-500"
                        }`}
                        initial={{ width: 0 }}
                        animate={{ width: `${item.candidateScore}%` }}
                        transition={{ duration: 1.2, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
