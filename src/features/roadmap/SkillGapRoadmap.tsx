import React, { useState, useEffect } from "react";
import { 
  CheckCircle2, 
  ExternalLink, 
  Code, 
  Sparkles, 
  RefreshCw
} from "lucide-react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, auth } from "../../firebase";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { apiClient } from "../../services/apiClient";
import { SkillRoadmapItem } from "../../types";

export function SkillGapRoadmap() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [targetRole, setTargetRole] = useState("Machine Learning / Backend Systems");
  const [missingSkillsInput, setMissingSkillsInput] = useState("Redis Caching, Docker & Kubernetes, PyTorch Transformers, ASR Speech Pipelines");
  const [roadmap, setRoadmap] = useState<SkillRoadmapItem[]>([]);

  const isCloudUser = Boolean(user && !user.isLocalSandbox && auth.currentUser && auth.currentUser.uid === user.uid);

  // Load saved roadmap
  useEffect(() => {
    async function loadRoadmap() {
      if (!user) return;
      try {
        if (isCloudUser) {
          const snap = await getDoc(doc(db, "users", user.uid, "roadmaps", "current"));
          if (snap.exists()) {
            setRoadmap(snap.data().items || []);
            return;
          }
        } else {
          const localStr = localStorage.getItem(`talentarc_roadmap_${user.uid}`);
          if (localStr) {
            setRoadmap(JSON.parse(localStr));
            return;
          }
        }

        // Pre-populate high impact baseline
        const initialBaseline: SkillRoadmapItem[] = [
          {
            id: "skill-1",
            skill: "Distributed Caching with Redis",
            priority: "High",
            whyItMatters: "Large tech systems require sub-10ms response times and session state caching across distributed microservice instances.",
            estimatedHours: 12,
            completed: false,
            miniProject: {
              title: "High-Throughput LRU Cache Proxy",
              description: "Build an Express/Node.js or Python API gateway with Redis rate limiting and LRU cached query responses.",
              resumeBulletAfterCompletion: "Architected distributed Redis caching layer handling 10,000+ RPM with 65% latency reduction."
            },
            freeResources: [
              { title: "Redis University: RU101", url: "https://university.redis.com", type: "Official Free Course" },
              { title: "System Design: Cache Invalidation Strategies", url: "https://bytebytego.com", type: "Architectural Guide" }
            ]
          },
          {
            id: "skill-2",
            skill: "Containerization & Docker Pipelines",
            priority: "High",
            whyItMatters: "Standard engineering teams require containerized reproducible builds and CI/CD pipelines.",
            estimatedHours: 8,
            completed: false,
            miniProject: {
              title: "Multi-Stage Docker Microservice",
              description: "Create an alpine-based multi-stage Dockerfile minimizing image size to under 80MB.",
              resumeBulletAfterCompletion: "Containerized 4 core microservices via Docker, reducing deploy footprint by 70%."
            },
            freeResources: [
              { title: "Docker Curriculum", url: "https://docker-curriculum.com", type: "Interactive Guide" }
            ]
          }
        ];
        setRoadmap(initialBaseline);
      } catch (err) {
        console.warn("[Roadmap] Load error:", err);
      }
    }
    loadRoadmap();
  }, [user, isCloudUser]);

  const handleGenerateRoadmap = async () => {
    setLoading(true);
    try {
      const skillsArray = missingSkillsInput.split(",").map((s) => s.trim()).filter(Boolean);
      const res = await apiClient<{ success: boolean; roadmap: SkillRoadmapItem[] }>("/api/roadmap/generate", {
        method: "POST",
        body: JSON.stringify({
          missingSkills: skillsArray,
          targetRole,
        }),
      });

      if (res.success && res.roadmap) {
        const formatted = res.roadmap.map((item, idx) => ({
          ...item,
          id: item.id || `roadmap-${idx}-${Date.now()}`,
          completed: false,
        }));
        setRoadmap(formatted);

        if (user) {
          if (isCloudUser) {
            try {
              await setDoc(doc(db, "users", user.uid, "roadmaps", "current"), {
                items: formatted,
                updatedAt: new Date().toISOString(),
              });
            } catch (e) {
              console.warn("Could not save roadmap to cloud:", e);
            }
          } else {
            localStorage.setItem(`talentarc_roadmap_${user.uid}`, JSON.stringify(formatted));
          }
        }

        toast("Roadmap generated with mini-projects and study resources!", "success");
      }
    } catch (err: any) {
      toast("Failed to generate roadmap: " + err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const toggleComplete = async (id: string) => {
    const updated = roadmap.map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    setRoadmap(updated);

    if (user) {
      if (isCloudUser) {
        try {
          await setDoc(doc(db, "users", user.uid, "roadmaps", "current"), {
            items: updated,
            updatedAt: new Date().toISOString(),
          });
        } catch (e) {
          console.warn("Could not sync roadmap completion:", e);
        }
      } else {
        localStorage.setItem(`talentarc_roadmap_${user.uid}`, JSON.stringify(updated));
      }
    }
    toast("Progress saved successfully!", "info");
  };

  const completedCount = roadmap.filter((r) => r.completed).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-display text-slate-900 flex items-center gap-2">
            Skill-Gap Bridge Roadmap
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Turn ATS missing keywords into 1-2 week portfolio projects with ready resume bullets.
          </p>
        </div>

        {roadmap.length > 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{completedCount} / {roadmap.length} Completed</span>
          </div>
        )}
      </div>

      {/* Input Configuration Panel */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Target Engineering Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Missing Target Keywords (Comma separated)
            </label>
            <input
              type="text"
              value={missingSkillsInput}
              onChange={(e) => setMissingSkillsInput(e.target.value)}
              placeholder="e.g. Kubernetes, Transformers, GraphQL"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <button
          onClick={handleGenerateRoadmap}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Synthesizing Portfolio Roadmaps...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-amber-200" />
              Generate Roadmap & Portfolio Projects
            </>
          )}
        </button>
      </div>

      {/* Roadmap Items List */}
      <div className="space-y-4">
        {roadmap.map((item) => (
          <div
            key={item.id}
            className={`p-6 rounded-3xl border transition-all ${
              item.completed
                ? "bg-emerald-50/50 border-emerald-300"
                : "bg-white border-slate-200 shadow-2xs"
            }`}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleComplete(item.id)}
                  className={`w-6 h-6 rounded-lg flex items-center justify-center border cursor-pointer transition-colors ${
                    item.completed
                      ? "bg-emerald-500 border-emerald-600 text-white"
                      : "border-slate-300 hover:border-indigo-500 bg-white"
                  }`}
                  aria-label="Toggle completed"
                >
                  {item.completed && <CheckCircle2 className="w-4 h-4" />}
                </button>
                <div>
                  <h3 className={`text-base font-extrabold ${item.completed ? "line-through text-slate-400" : "text-slate-900"}`}>
                    {item.skill}
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Est. {item.estimatedHours} Hours • {item.priority} Priority
                  </span>
                </div>
              </div>

              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                  item.priority === "High"
                    ? "bg-rose-100 text-rose-800 border border-rose-200"
                    : "bg-amber-100 text-amber-800 border border-amber-200"
                }`}
              >
                {item.priority} ATS Impact
              </span>
            </div>

            <p className="text-xs text-slate-600 mt-3 leading-relaxed">
              {item.whyItMatters}
            </p>

            {/* Mini Project Spec */}
            {item.miniProject && (
              <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-700">
                  <Code className="w-4 h-4" />
                  <span>Recommended Mini-Project: {item.miniProject.title}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.miniProject.description}
                </p>
                <div className="pt-2 text-xs">
                  <span className="font-bold text-slate-800 block text-[11px]">
                    Drop-In Resume Bullet Point upon completion:
                  </span>
                  <p className="font-mono text-[11px] text-emerald-800 bg-emerald-50/90 p-2.5 rounded-lg mt-1 border border-emerald-200">
                    • {item.miniProject.resumeBulletAfterCompletion}
                  </p>
                </div>
              </div>
            )}

            {/* Free Resources */}
            {item.freeResources && item.freeResources.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-slate-400">
                  Free Tutorials:
                </span>
                {item.freeResources.map((res, rIdx) => (
                  <a
                    key={rIdx}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-700 hover:text-indigo-600 border border-slate-200"
                  >
                    <span>{res.title}</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                ))}
              </div>
            )}

          </div>
        ))}
      </div>

    </div>
  );
}
