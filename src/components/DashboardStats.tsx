import React from "react";
import Tooltip from "./Tooltip";
import { Award, CheckSquare, BrainCircuit } from "lucide-react";

interface DashboardStatsProps {
  overallScore: number;
  keywordScore: number;
  semanticScore: number;
}

export default function DashboardStats({
  overallScore,
  keywordScore,
  semanticScore,
}: DashboardStatsProps) {
  // SVG circles calculations (Radius: 54, Circumference: ~339.3)
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const getScoreColor = (score: number) => {
    if (score < 50) {
      return {
        text: "text-rose-600",
        stroke: "stroke-rose-500",
        bg: "bg-rose-50 border-rose-150 text-rose-700",
        track: "stroke-rose-100/50",
        glow: "shadow-rose-100",
        fill: "fill-rose-50/10"
      };
    }
    if (score <= 75) {
      return {
        text: "text-amber-600",
        stroke: "stroke-amber-500",
        bg: "bg-amber-50 border-amber-150 text-amber-700",
        track: "stroke-amber-100/50",
        glow: "shadow-amber-100",
        fill: "fill-amber-50/10"
      };
    }
    return {
      text: "text-emerald-600",
      stroke: "stroke-emerald-500",
      bg: "bg-emerald-50 border-emerald-150 text-emerald-700",
      track: "stroke-emerald-100/50",
      glow: "shadow-emerald-100",
      fill: "fill-emerald-50/10"
    };
  };

  const overallColors = getScoreColor(overallScore);
  const keywordColors = getScoreColor(keywordScore);
  const semanticColors = getScoreColor(semanticScore);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
      {/* 1. Overall Gauge - Centered Circle */}
      <div className={`rounded-2xl p-6 flex flex-col items-center justify-center bg-white border border-slate-200/90 shadow-xs hover:shadow-sm transition-all duration-250 ${overallColors.glow}`}>
        <div className="text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 mb-5 text-slate-400">
          <Award className="w-4 h-4 text-indigo-500" /> Overall Application Match
          <Tooltip content="The weighted matching algorithm that models candidate compatibility against job constraints, core experience thresholds, and system competencies." />
        </div>

        <div className="relative w-36 h-36 flex items-center justify-center mb-4">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="72"
              cy="72"
              r={radius}
              className={`fill-none ${overallColors.track}`}
              strokeWidth="9"
            />
            <circle
              cx="72"
              cy="72"
              r={radius}
              className={overallColors.fill}
            />
            <circle
              cx="72"
              cy="72"
              r={radius}
              className={`fill-none transition-all duration-1000 ease-out ${overallColors.stroke}`}
              strokeWidth="9"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - (overallScore / 100) * circumference}
              strokeLinecap="round"
            />
          </svg>
          
          <div className="absolute text-center">
            <span className={`text-4xl font-extrabold font-display leading-none tracking-tight ${overallColors.text}`}>
              {overallScore}
            </span>
            <span className="text-[10px] font-bold block mt-1 text-slate-400 uppercase tracking-widest">Score</span>
          </div>
        </div>

        <span className={`inline-flex px-3.5 py-1 rounded-full text-xs font-bold border ${overallColors.bg}`}>
          {overallScore >= 75 ? "Excellent Match" : overallScore >= 50 ? "Moderate Match" : "Significant Gaps"}
        </span>
      </div>

      {/* 2. Secondary Breakdown Gauges */}
      <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Semantic Similarity Card */}
        <div className="rounded-2xl p-6 flex items-center gap-5 transition-all duration-200 bg-white border border-slate-200/90 shadow-xs hover:shadow-sm">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="36"
                className={`fill-none ${semanticColors.track}`}
                strokeWidth="7"
              />
              <circle
                cx="48"
                cy="48"
                r="36"
                className={semanticColors.fill}
              />
              <circle
                cx="48"
                cy="48"
                r="36"
                className={`fill-none transition-all duration-1000 ease-out ${semanticColors.stroke}`}
                strokeWidth="7"
                strokeDasharray={2 * Math.PI * 36}
                strokeDashoffset={(2 * Math.PI * 36) - (semanticScore / 100) * (2 * Math.PI * 36)}
                strokeLinecap="round"
              />
            </svg>
            <div className={`absolute text-base font-extrabold font-display ${semanticColors.text}`}>
              {semanticScore}%
            </div>
          </div>

          <div className="min-w-0">
            <div className="font-bold text-sm font-display flex items-center gap-1.5 text-slate-800">
              <BrainCircuit className="w-4 h-4 text-indigo-500 shrink-0" /> Semantic Match
              <Tooltip content="Semantic similarity checks deeper than plain text keywords. It gauges work experience scope, leadership context, and role-based responsibilities using neural embeddings." />
            </div>
            <p className="text-[11px] leading-relaxed mt-1.5 text-slate-500">
              Evaluates if your work impact, trajectory, and accomplishments align conceptually with what the job demands.
            </p>
          </div>
        </div>

        {/* Keyword Match Card */}
        <div className="rounded-2xl p-6 flex items-center gap-5 transition-all duration-200 bg-white border border-slate-200/90 shadow-xs hover:shadow-sm">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="36"
                className={`fill-none ${keywordColors.track}`}
                strokeWidth="7"
              />
              <circle
                cx="48"
                cy="48"
                r="36"
                className={keywordColors.fill}
              />
              <circle
                cx="48"
                cy="48"
                r="36"
                className={`fill-none transition-all duration-1000 ease-out ${keywordColors.stroke}`}
                strokeWidth="7"
                strokeDasharray={2 * Math.PI * 36}
                strokeDashoffset={(2 * Math.PI * 36) - (keywordScore / 100) * (2 * Math.PI * 36)}
                strokeLinecap="round"
              />
            </svg>
            <div className={`absolute text-base font-extrabold font-display ${keywordColors.text}`}>
              {keywordScore}%
            </div>
          </div>

          <div className="min-w-0">
            <div className="font-bold text-sm font-display flex items-center gap-1.5 text-slate-800">
              <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" /> Keyword Score
              <Tooltip content="Calculates the physical presence and density ratio of essential technical stacks, methodologies, and framework terminologies outlined in the job description." />
            </div>
            <p className="text-[11px] leading-relaxed mt-1.5 text-slate-500">
              Measures literal presence density of mandatory core programming stacks, libraries, tools, and processes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
