import React from "react";
import { Sparkles, FileText, CheckCircle2, FileUp, Laptop, RefreshCw } from "lucide-react";

interface WelcomeHeroProps {
  // Props are now empty as sample demos have been fully removed
}

export default function WelcomeHero({}: WelcomeHeroProps) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 md:p-10 text-center relative overflow-hidden transition-all hover:shadow-md">
      {/* Decorative background element */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-2xl opacity-60"></div>
      <div className="absolute -bottom-8 -left-8 w-40 h-40 bg-blue-50 rounded-full blur-3xl opacity-50"></div>

      <div className="relative">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 mb-6 animate-pulse">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Next-Gen Placement matching
        </span>

        <h1 className="text-3xl md:text-4xl font-extrabold font-display text-slate-800 tracking-tight leading-tight max-w-2xl mx-auto">
          Multi-Agent Placement Assistant
        </h1>
        <p className="text-slate-600 mt-4 max-w-xl mx-auto text-base leading-relaxed">
          Upload your resume and the target job description to trigger an autonomous 
          cohort of specialized HR agents that audit, score, and optimize your application content.
        </p>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 max-w-4xl mx-auto">
          {/* Feature 1 */}
          <div className="bg-slate-50 hover:bg-indigo-50/50 p-5 rounded-xl border border-slate-100 hover:border-indigo-100 transition-all text-left">
            <span className="inline-flex p-2.5 rounded-lg bg-indigo-500 text-white font-medium shadow-sm mb-3.5 text-base">
              💼
            </span>
            <h4 className="font-semibold font-display text-slate-800 text-sm">Resume Parser</h4>
            <p className="text-xs text-slate-500 mt-1.5 leading-normal">
              Deconstructs and structures experience, titles, and competencies.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-slate-50 hover:bg-indigo-50/50 p-5 rounded-xl border border-slate-100 hover:border-indigo-100 transition-all text-left">
            <span className="inline-flex p-2.5 rounded-lg bg-emerald-500 text-white font-medium shadow-sm mb-3.5 text-base">
              🎯
            </span>
            <h4 className="font-semibold font-display text-slate-800 text-sm">ATS Scorer</h4>
            <p className="text-xs text-slate-500 mt-1.5 leading-normal">
              Appraises exact keyword alignment, semantic match, and compliance metrics.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-slate-50 hover:bg-indigo-50/50 p-5 rounded-xl border border-slate-100 hover:border-indigo-100 transition-all text-left">
            <span className="inline-flex p-2.5 rounded-lg bg-amber-500 text-white font-medium shadow-sm mb-3.5 text-base">
              ✉️
            </span>
            <h4 className="font-semibold font-display text-slate-800 text-sm">Cover Letters</h4>
            <p className="text-xs text-slate-500 mt-1.5 leading-normal">
              Composes high-conversion tailored intros targeting critical qualifications.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="bg-slate-50 hover:bg-indigo-50/50 p-5 rounded-xl border border-slate-100 hover:border-indigo-100 transition-all text-left">
            <span className="inline-flex p-2.5 rounded-lg bg-indigo-600 text-white font-medium shadow-sm mb-3.5 text-base">
              🎤
            </span>
            <h4 className="font-semibold font-display text-slate-800 text-sm">Interview Prep</h4>
            <p className="text-xs text-slate-500 mt-1.5 leading-normal">
              Curates mock technical and behavioral questions targeting resume gaps.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
