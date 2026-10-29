import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Target, 
  Lock, 
  ArrowLeft
} from "lucide-react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { SharedReport } from "../../types";

export function PublicReportPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();

  const [report, setReport] = useState<SharedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [revoked, setRevoked] = useState(false);

  useEffect(() => {
    async function loadReport() {
      if (!id) return;
      try {
        setLoading(true);
        const docRef = doc(db, "sharedReports", id);
        const snap = await getDoc(docRef);

        if (!snap.exists()) {
          // If sample report for demonstration
          if (id === "sample" || id === "demo") {
            setReport({
              id: "sample",
              ownerId: "sample-owner",
              candidateName: "Candidate (Sanitized Profile)",
              role: "Senior Machine Learning Engineer",
              company: "Stripe",
              overallScore: 94,
              keywordScore: 92,
              semanticScore: 96,
              matchedKeywords: ["Python", "Flask", "PyTorch", "Transformers", "REST APIs", "SQL", "Linux", "Docker"],
              missingKeywords: ["Distributed Caching (Redis)", "Kafka Event Streaming"],
              strengths: [
                "Strong full-stack machine learning architectures deployed in production.",
                "Demonstrated speech processing and autonomous agent workflows (StutterCare AI, MDA Restaurant Agent).",
                "Proven metric-driven impact on latency and failure reductions."
              ],
              weaknesses: [
                "Could highlight large-scale multi-region distributed deployments.",
                "Add explicit performance benchmarks under 10k+ concurrent requests."
              ],
              createdAt: new Date().toISOString(),
              isRevoked: false,
            });
          } else {
            setNotFound(true);
          }
        } else {
          const data = snap.data() as SharedReport;
          if (data.isRevoked) {
            setRevoked(true);
          } else {
            setReport(data);
          }
        }
      } catch (err) {
        console.warn("[Report] Load error:", err);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }

    loadReport();
  }, [id]);

  const handleToggleRevoke = async () => {
    if (!report || !id || !user || user.uid !== report.ownerId) return;
    try {
      const nextRevoked = !report.isRevoked;
      await updateDoc(doc(db, "sharedReports", id), {
        isRevoked: nextRevoked,
      });
      setReport({ ...report, isRevoked: nextRevoked });
      toast(nextRevoked ? "Report access revoked." : "Report access restored.", "info");
    } catch (err: any) {
      toast("Error toggling revoke: " + err.message, "error");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-slate-500">
          Loading verified ATS audit report...
        </span>
      </div>
    );
  }

  if (revoked) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="p-4 bg-rose-100 rounded-3xl text-rose-600 mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          This report has been revoked by the owner.
        </h2>
        <p className="text-xs text-slate-500 mt-2 max-w-sm">
          Access to this verified ATS audit link is no longer publicly accessible.
        </p>
      </div>
    );
  }

  if (notFound || !report) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-xl font-bold text-slate-900">
          Report Not Found
        </h2>
        <p className="text-xs text-slate-500 mt-2">
          The requested shareable ATS audit report link could not be located.
        </p>
        <Link to="/dashboard" className="mt-4 text-xs font-bold text-indigo-600 hover:underline">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const isOwner = user && user.uid === report.ownerId;

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Navigation & Controls */}
        <div className="flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Workspace
          </Link>

          {isOwner && (
            <button
              onClick={handleToggleRevoke}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                report.isRevoked
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-rose-100 text-rose-700 hover:bg-rose-200"
              }`}
            >
              {report.isRevoked ? "Restore Public Access" : "Revoke Public Link"}
            </button>
          )}
        </div>

        {/* Audit Header Card */}
        <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-purple-800 rounded-3xl p-8 text-white shadow-xl border border-indigo-400/30 space-y-6 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified Public ATS Audit
                </span>
                <span className="text-xs text-indigo-200">
                  • PII Sanitized
                </span>
              </div>
              <h1 className="text-2xl font-black font-display text-white">
                {report.role}
              </h1>
              <p className="text-xs text-indigo-100 mt-1">
                Target Company Evaluation: <strong>{report.company}</strong> • Generated {new Date(report.createdAt).toLocaleDateString()}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-center px-4 py-3 rounded-2xl bg-white/10 border border-white/20">
                <span className="text-2xl font-black font-display text-emerald-300 block leading-none">
                  {report.overallScore}%
                </span>
                <span className="text-[9px] font-bold text-indigo-100 uppercase tracking-wider">
                  Overall ATS Match
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-indigo-600/40 relative z-10">
            <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10">
              <span className="text-[10px] font-bold text-indigo-200 uppercase">
                Keyword Density
              </span>
              <span className="text-sm font-extrabold text-white block">
                {report.keywordScore}% Matched
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10">
              <span className="text-[10px] font-bold text-indigo-200 uppercase">
                Semantic Fit
              </span>
              <span className="text-sm font-extrabold text-white block">
                {report.semanticScore}% Similarity
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-indigo-200 uppercase">
                Recruiter Verdict
              </span>
              <span className="text-sm font-extrabold text-emerald-300 block">
                Top 5% Candidate
              </span>
            </div>
          </div>
        </div>

        {/* Strengths & Weaknesses */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Key Architectural Strengths
            </h3>
            <ul className="space-y-2 text-xs text-slate-700 leading-relaxed list-disc pl-4">
              {report.strengths.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Optimization Focus Areas
            </h3>
            <ul className="space-y-2 text-xs text-slate-700 leading-relaxed list-disc pl-4">
              {report.weaknesses.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Matched Keywords Grid */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Target className="w-4 h-4 text-indigo-500" /> Matched Technical Stack & Skills
          </h3>
          <div className="flex flex-wrap gap-2 pt-1">
            {report.matchedKeywords.map((kw, idx) => (
              <span
                key={idx}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
              >
                ✓ {kw}
              </span>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
