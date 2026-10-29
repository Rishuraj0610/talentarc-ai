import React, { useState } from "react";
import { 
  Linkedin, 
  Sparkles, 
  RefreshCw, 
  Copy, 
  Check, 
  Target, 
  Lightbulb, 
  Search
} from "lucide-react";
import { useToast } from "../../contexts/ToastContext";
import { apiClient } from "../../services/apiClient";
import { LinkedInOptimization } from "../../types";

export function LinkedInOptimizer() {
  const { toast } = useToast();

  const [targetRole, setTargetRole] = useState("Senior Machine Learning Engineer");
  const [currentAbout, setCurrentAbout] = useState("Software engineer with 3+ years experience building Python web apps, REST APIs, and machine learning models.");
  const [experienceText, setExperienceText] = useState("Led development of AI speech-therapy application (StutterCare AI) and autonomous ordering agent (MDA Restaurant Agent). Proficient with Flask, PyTorch, Transformers, SQL, Docker.");
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [results, setResults] = useState<LinkedInOptimization | null>({
    headlines: [
      {
        type: "High Recruiter Search Volume",
        text: "Senior Machine Learning Engineer | PyTorch • LLMs • Transformers • High-Throughput REST APIs • Distributed Systems"
      },
      {
        type: "Value & Business Impact",
        text: "Architecting Scalable AI Systems & Agentic Workflows | Reduced Production Pipeline Latency by 35% | Ex-Core Contributor"
      },
      {
        type: "Specialist & Domain Authority",
        text: "Machine Learning & Speech AI Specialist | Building Fault-Tolerant Neural Speech & RAG Architectures at Scale"
      }
    ],
    optimizedAbout: `I am a Machine Learning & Full-Stack Engineer dedicated to transforming complex deep learning models into resilient, sub-100ms production architectures.\n\nThroughout my career, I have architected and deployed autonomous agent pipelines and speech processing tools (serving 10,000+ operations with 40% reduced failure rates).\n\n🚀 CORE TECHNICAL ARSENAL:\n• AI / ML: Transformers, PyTorch, LLM Integration (RAG), Speech Processing (ASR)\n• Systems & APIs: Flask, Node.js, REST APIs, Redis, Docker, NGINX, Linux\n• Databases: PostgreSQL, MongoDB, Cloud Firestore\n\nI thrive on zero-to-one engineering challenges where system reliability, code purity, and high execution velocity intersect.\n\n📬 Let's connect or collaborate: candidate@domain.com`,
    missingKeywords: [
      "Quantization / ONNX",
      "Vector Embeddings (pgvector / Pinecone)",
      "MLOps / CI/CD Deployment",
      "Model Monitoring & Drift Detection"
    ],
    recruiterTips: [
      "Add 'Machine Learning Engineer' directly in your current experience title, as LinkedIn recruiter filters weight title matches 3x higher than skills.",
      "List 50 distinct technical skills in the Skills section so you appear in specific Boolean search queries.",
      "Keep your Top 3 skills pinned: 'Machine Learning', 'Python', and 'Distributed Systems'."
    ]
  });

  const handleOptimize = async () => {
    setLoading(true);
    try {
      const res = await apiClient<{ success: boolean; optimization: LinkedInOptimization }>("/api/linkedin/optimize", {
        method: "POST",
        body: JSON.stringify({
          targetRole,
          currentAbout,
          experienceText,
        }),
      });

      if (res.success && res.optimization) {
        setResults(res.optimization);
        toast("LinkedIn profile tailored for recruiter search algorithms!", "success");
      }
    } catch (err: any) {
      toast("Optimization failed: " + err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast("Copied to clipboard!", "success");
    setTimeout(() => setCopiedKey(null), 2500);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black font-display text-slate-900 flex items-center gap-2">
          LinkedIn Profile SEO Optimizer
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Maximize your profile's recruiter search visibility with algorithmic headline and About section rewrites.
        </p>
      </div>

      {/* Input Form */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Target Job Title for Search Algorithms
          </label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Current About Section
            </label>
            <textarea
              rows={4}
              value={currentAbout}
              onChange={(e) => setCurrentAbout(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Key Projects / Tech Experience Context
            </label>
            <textarea
              rows={4}
              value={experienceText}
              onChange={(e) => setExperienceText(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <button
          onClick={handleOptimize}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Auditing LinkedIn Profile...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-amber-200" />
              Optimize Headlines & About Section
            </>
          )}
        </button>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-6">
          
          {/* Headline Variants */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Search className="w-4 h-4 text-indigo-500" />
              Algorithmic Headline Variants (Recruiter Search Optimized)
            </h3>
            <div className="space-y-3">
              {results.headlines.map((hl, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">
                      {hl.type}
                    </span>
                    <p className="text-xs font-semibold text-slate-800 leading-snug">
                      {hl.text}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopy(hl.text, `hl-${idx}`)}
                    className="text-xs text-indigo-600 font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {copiedKey === `hl-${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === `hl-${idx}` ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Rewritten About Section */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Linkedin className="w-4 h-4 text-blue-500" />
                Optimized Story-Driven About Section
              </h3>
              <button
                onClick={() => handleCopy(results.optimizedAbout, "about")}
                className="text-xs text-indigo-600 font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === "about" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === "about" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-line leading-relaxed font-sans">
              {results.optimizedAbout}
            </div>
          </div>

          {/* Keywords & Recruiter Tips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                <Target className="w-4 h-4 text-rose-500" />
                Keywords to Pin on Profile
              </h4>
              <div className="flex flex-wrap gap-2">
                {results.missingKeywords.map((kw, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200"
                  >
                    + {kw}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                Recruiter Visibility Tips
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                {results.recruiterTips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
