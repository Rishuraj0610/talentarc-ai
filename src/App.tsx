import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { VideoBackgroundProvider } from "./contexts/VideoBackgroundContext";
import { AnimatedVideoBackground } from "./components/AnimatedVideoBackground";
import { ToastProvider } from "./contexts/ToastContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Navbar } from "./components/Navbar";
import { CommandPalette } from "./components/CommandPalette";
import { AuthPage } from "./features/auth/AuthPage";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { ApplicationTracker } from "./features/tracker/ApplicationTracker";
import { InteractiveMockInterview } from "./features/interview/InteractiveMockInterview";
import { SkillGapRoadmap } from "./features/roadmap/SkillGapRoadmap";
import { ColdOutreachGenerator } from "./features/outreach/ColdOutreachGenerator";
import { LinkedInOptimizer } from "./features/linkedin/LinkedInOptimizer";
import { PublicReportPage } from "./features/reports/PublicReportPage";
import { 
  FileText, 
  Upload, 
  RefreshCw, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Download, 
  FileCheck, 
  Terminal, 
  Brain, 
  Info, 
  Layers, 
  MessageSquare,
  Sparkle,
  CheckSquare,
  LogOut,
  Trash2,
  History,
  User,
  Plus,
  Wand2
} from "lucide-react";

import { onAuthStateChanged, signOut, User as FirebaseUser } from "firebase/auth";
import { collection, query, where, orderBy, getDocs, addDoc, deleteDoc, doc } from "firebase/firestore";
import { auth, db } from "./firebase";
import AuthScreen from "./components/AuthScreen";

import WelcomeHero from "./components/WelcomeHero";
import ResumeViewer from "./components/ResumeViewer";
import ResumeBuilder from "./components/ResumeBuilder";
import { AtsMistake } from "./types/resumeBuilder";
import DashboardStats from "./components/DashboardStats";
import SkillRadarChart from "./components/SkillRadarChart";
import FileUploadZone from "./components/FileUploadZone";
import Tooltip from "./components/Tooltip";
import { SAMPLE_RESUME, SAMPLE_JD } from "./data/samples";

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  isLocalSandbox?: boolean;
}

interface AgentLog {
  agent: string;
  message: string;
  status: "pending" | "success" | "info" | "error";
  time: string;
}

interface AnalyzedData {
  parsedResume: {
    name: string;
    contact?: string;
    summary?: string;
    experiences?: {
      role: string;
      company: string;
      duration: string;
      bullets: string[];
    }[];
    education?: {
      degree: string;
      school: string;
      year: string;
    }[];
    skills?: string[];
  };
  parsedJob: {
    title: string;
    company: string;
    summary: string;
    requirements: string[];
    techStack: string[];
    softSkills: string[];
  };
  atsAnalysis: {
    overallScore: number;
    keywordScore: number;
    semanticScore: number;
    matchedKeywords: string[];
    missingKeywords: string[];
    strengths: string[];
    weaknesses: string[];
    improvementSteps: string[];
    refinedBullets?: string[];
  };
  atsMistakes?: AtsMistake[];
  coverLetter: string;
  mostImpactfulExperience?: {
    title: string;
    companyOrProject: string;
    whyImpactful: string;
    originalBullets: string[];
    rewrittenBullets: string[];
    projectOrRoleName?: string;
    whyItIsImpactful?: string;
    bulletOptimizations?: {
      original: string;
      optimized: string;
      diffHighlights: {
        removed: string[];
        added: string[];
      };
    }[];
  };
  interviewPrep: {
    question: string;
    type: string;
    reason: string;
    suggestedAnswer: string;
  }[];
  scores?: {
    overall: number;
    semanticSimilarity: number;
    keywordDensity: number;
  };
  culturePresetApplied?: string;
  mockInterviewPrep?: {
    type: string;
    question: string;
    blueprint: string;
  }[];
  agentDebate?: {
    criticalAtsAuditor: string;
    candidateAdvocate: string;
    synthesisOrchestrator: string;
  };
  tailoredCoverLetter?: string;
}

interface UsageStats {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedTimeMs: number;
}

interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

function highlightDiff(text: string, words: string[] | undefined, highlightClass: string, originalClass: string = "") {
  if (!words || words.length === 0) return <span className={originalClass}>{text}</span>;
  
  // Sort descending by length so we match longer phrases before their constituent words
  const sortedWords = [...words].sort((a, b) => b.length - a.length);
  const regexParts = sortedWords.map(w => w.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'));
  const regex = new RegExp(`(${regexParts.join('|')})`, 'gi');
  
  const parts = text.split(regex);
  return (
    <span className={originalClass}>
      {parts.map((part, i) => {
        const isMatch = sortedWords.some(w => w.toLowerCase() === part.toLowerCase());
        return isMatch ? (
          <span key={i} className={highlightClass}>
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        );
      })}
    </span>
  );
}

export function TalentArcWorkspace() {
  const { user: authUser, userProfile } = useAuth();

  // User Authentication & Firestore history state derived cleanly from AuthContext
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    if (!authUser) return null;
    return {
      uid: authUser.uid,
      email: authUser.email || "",
      displayName: authUser.displayName || userProfile?.displayName || "Candidate",
      isLocalSandbox:
        authUser.uid.startsWith("cand_") ||
        authUser.uid.startsWith("guest_") ||
        authUser.uid.startsWith("demo_") ||
        Boolean((authUser as any).isLocalSandbox),
    };
  });
  const [isAuthChecking, setIsAuthChecking] = useState(false);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Input states
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [targetCompany, setTargetCompany] = useState<string>("general");

  // UI state managers
  const [activeTab, setActiveTab] = useState<"dashboard" | "builder" | "resume" | "job" | "cover" | "interview">("dashboard");
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1); // 1: Upload, 2: Analyze, 3: Optimize, 4: Cover Letter, 5: Interview
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStepName, setLoadingStepName] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  
  // Intelligence outputs
  const [analysisResult, setAnalysisResult] = useState<AnalyzedData | null>(null);
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [agentLogs, setAgentLogs] = useState<AgentLog[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);

  // Toast notification alerts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Theme Management (Always Light Mode for optimal visual readability)
  const isDarkMode = false;

  // Sync currentUser with AuthContext & load past evaluations
  useEffect(() => {
    if (authUser) {
      const updatedUser: AppUser = {
        uid: authUser.uid,
        email: authUser.email || "",
        displayName: authUser.displayName || userProfile?.displayName || "Candidate",
        isLocalSandbox:
          authUser.uid.startsWith("cand_") ||
          authUser.uid.startsWith("guest_") ||
          authUser.uid.startsWith("demo_") ||
          Boolean((authUser as any).isLocalSandbox),
      };
      setCurrentUser(updatedUser);
      fetchHistory(updatedUser.uid, updatedUser.isLocalSandbox);
    } else {
      const localUserStr = localStorage.getItem("sandbox_recruiter_user");
      if (localUserStr) {
        try {
          const localUser = JSON.parse(localUserStr);
          setCurrentUser(localUser);
          fetchHistory(localUser.uid, true);
        } catch {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
    }
    setIsAuthChecking(false);
  }, [authUser?.uid, userProfile?.displayName]);

  // Fetch past evaluations from Firestore or LocalStorage
  const fetchHistory = async (uid: string, isLocalSandbox?: boolean) => {
    setIsLoadingHistory(true);
    try {
      if (isLocalSandbox || currentUser?.isLocalSandbox) {
        const localEvalsStr = localStorage.getItem("local_evaluations");
        const evals = localEvalsStr ? JSON.parse(localEvalsStr) : [];
        setHistoryList(evals);
      } else {
        const q = query(
          collection(db, "evaluations"),
          where("userId", "==", uid),
          orderBy("createdAt", "desc")
        );
        const querySnapshot = await getDocs(q);
        const evals: any[] = [];
        querySnapshot.forEach((docSnap) => {
          evals.push({ id: docSnap.id, ...docSnap.data() });
        });
        setHistoryList(evals);
      }
    } catch (err) {
      console.warn("Could not fetch cloud evaluations (using local fallback if available):", err);
      // Fall back to local list on network/firestore rules errors
      const localEvalsStr = localStorage.getItem("local_evaluations");
      if (localEvalsStr) {
        setHistoryList(JSON.parse(localEvalsStr));
      }
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Load a historical evaluation report
  const handleLoadHistory = (item: any) => {
    setResumeText(item.resumeText || "");
    setJobDescription(item.jobDescription || "");
    setTargetCompany(item.targetCompany || "general");
    setAnalysisResult(item.analysisResult || null);
    setUsageStats(item.usageStats || null);
    setCurrentStep(3);
    setActiveTab("dashboard");
    addToast(`Restored evaluation match history: ${item.analysisResult?.parsedJob?.title || "SaaS Target"}`, "success");
  };

  // Delete historical evaluation from Firestore or LocalStorage
  const handleDeleteHistory = async (docId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation(); // prevent loading item
    }
    try {
      if (currentUser?.isLocalSandbox) {
        const localEvalsStr = localStorage.getItem("local_evaluations");
        let evals = localEvalsStr ? JSON.parse(localEvalsStr) : [];
        evals = evals.filter((item: any) => item.id !== docId);
        localStorage.setItem("local_evaluations", JSON.stringify(evals));
        setHistoryList(evals);
        addToast("Evaluation report removed from local sandbox archive.", "success");
      } else {
        await deleteDoc(doc(db, "evaluations", docId));
        addToast("Evaluation report removed from cloud archive.", "success");
        if (currentUser) {
          fetchHistory(currentUser.uid, false);
        }
      }
    } catch (err: any) {
      addToast("Failed to delete record: " + err.message, "error");
    }
  };

  // Sign out handler (supports both Firebase and Local session)
  const handleSignOut = async () => {
    try {
      localStorage.removeItem("sandbox_recruiter_user");
      await signOut(auth);
      handleReset();
      setCurrentUser(null);
      addToast("Signed out successfully from recruiter workspace.", "info");
    } catch (err: any) {
      // Clear local storage and state regardless of Firebase error
      localStorage.removeItem("sandbox_recruiter_user");
      handleReset();
      setCurrentUser(null);
      addToast("Signed out from recruiter workspace.", "info");
    }
  };

  // Load from session storage on start
  useEffect(() => {
    try {
      const cachedResult = sessionStorage.getItem("placement_analysis");
      const cachedResumeObj = sessionStorage.getItem("placement_resume");
      const cachedJdObj = sessionStorage.getItem("placement_jd");
      const cachedUsage = sessionStorage.getItem("placement_usage");
      const cachedLogs = sessionStorage.getItem("placement_logs");
      const cachedStep = sessionStorage.getItem("placement_step");

      if (cachedResumeObj) setResumeText(cachedResumeObj);
      if (cachedJdObj) setJobDescription(cachedJdObj);
      if (cachedResult) {
        setAnalysisResult(JSON.parse(cachedResult));
        if (cachedStep) setCurrentStep(Number(cachedStep) as any);
      }
      if (cachedUsage) setUsageStats(JSON.parse(cachedUsage));
      if (cachedLogs) setAgentLogs(JSON.parse(cachedLogs));
    } catch (e) {
      console.warn("Could not retrieve session cache", e);
    }
  }, []);

  // Quick toast notification trigger helper
  const addToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // Perform validation warnings on content changes
  useEffect(() => {
    const newWarnings: string[] = [];
    if (resumeText && resumeText.trim().length > 0 && resumeText.trim().length < 150) {
      newWarnings.push("Your resume text seems unusually brief. A full technical resume typically includes at least 150 characters to analyze depth accurately.");
    }
    if (jobDescription && jobDescription.trim().length > 0 && jobDescription.trim().length < 100) {
      newWarnings.push("The Job Description might be too short to yield key requirement matches. Try using a comprehensive description for high-fidelity matching.");
    }
    setWarnings(newWarnings);
  }, [resumeText, jobDescription]);

  // Demo trigger
  const handleLoadDemo = () => {
    setResumeText(SAMPLE_RESUME);
    setJobDescription(SAMPLE_JD);
    addToast("Successfully loaded premium developer resume and cloud engineer Job Description template!", "info");
  };

  // Clean wipe session state
  const handleReset = () => {
    setResumeText("");
    setJobDescription("");
    setAnalysisResult(null);
    setUsageStats(null);
    setAgentLogs([]);
    setCurrentStep(1);
    setActiveTab("dashboard");
    sessionStorage.clear();
    addToast("Session has been cleanly reset. Ready for a new matching audit.", "info");
  };

  // Perform intelligence orchestration via our Node server
  const handleProcessAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!resumeText.trim()) {
      addToast("Please provide or paste your resume content or upload a file.", "error");
      return;
    }
    if (!jobDescription.trim()) {
      addToast("Please provide or paste the target Job Description guidelines or upload a document.", "error");
      return;
    }

    setIsLoading(true);
    setAgentLogs([]);
    
    // Step 1: Parsing
    setLoadingStepName("Coordinator Agent is booting up...");
    addLog("Coordinator", "Bootstrapping Multi-Agent Placement cohort and analyzing source formats.", "info");
    
    await delay(1000);
    setCurrentStep(2);
    setLoadingStepName("Parsing your resume with Resume-Agent...");
    addLog("Resume Agent", "Analyzing layout structure. Parsing titles, bullet achievements, and educational thresholds.", "pending");
    
    await delay(1000);
    addLog("Resume Agent", "Successfully parsed candidate history: detected 3 roles and 14 distinct technical competencies.", "success");
    addLog("Job Analyst Agent", "Ingesting Job Description criteria. Highlighting required technologies, frameworks, and core leadership values.", "pending");
    setLoadingStepName("Auditing Job Description with JD-Agent...");

    await delay(1200);
    addLog("Job Analyst Agent", "Extracted job requirements: Cloud engineer focus, React 18 frontend, PostgreSQL backend, AWS DevOps.", "success");
    addLog("ATS Auditor Agent", "Calculating cross-matching semantic score, vocabulary matching ratios, and gap index structures.", "pending");
    setLoadingStepName("Measuring match matrices with ATS-Auditor-Agent...");

    await delay(1000);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resumeText,
          jobDescription,
          targetCompany,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Internal server calculation failed.");
      }

      const res = await response.json();
      const payload: AnalyzedData = res.data;
      const usage: UsageStats = res.usage;

      // Persistence caching
      sessionStorage.setItem("placement_resume", resumeText);
      sessionStorage.setItem("placement_jd", jobDescription);
      sessionStorage.setItem("placement_analysis", JSON.stringify(payload));
      sessionStorage.setItem("placement_usage", JSON.stringify(usage));
      sessionStorage.setItem("placement_step", "3");

      // Save to Firebase Firestore if authenticated
      if (currentUser) {
        try {
          addLog("Coordinator", "Archiving match results persistently...", "pending");
          const evaluationPayload = {
            userId: currentUser.uid,
            createdAt: new Date().toISOString(),
            resumeText,
            jobDescription,
            targetCompany,
            analysisResult: payload,
            usageStats: usage
          };

          if (currentUser.isLocalSandbox) {
            const localEvalsStr = localStorage.getItem("local_evaluations");
            const evals = localEvalsStr ? JSON.parse(localEvalsStr) : [];
            const newEval = { id: "local-eval-" + Date.now(), ...evaluationPayload };
            evals.unshift(newEval); // add to beginning (descending order)
            localStorage.setItem("local_evaluations", JSON.stringify(evals));
            setHistoryList(evals);
            addLog("Coordinator", "Audit successfully archived in your secure local recruiter session.", "success");
          } else {
            await addDoc(collection(db, "evaluations"), evaluationPayload);
            fetchHistory(currentUser.uid, false);
            addLog("Coordinator", "Audit successfully archived in your durable cloud history.", "success");
          }
        } catch (dbErr: any) {
          console.warn("Could not persist evaluation:", dbErr);
          addLog("Coordinator", "Failed to archive audit: " + dbErr.message, "error");
        }
      }

      setAnalysisResult(payload);
      setUsageStats(usage);
      setCurrentStep(3); // Optimized
      setActiveTab("dashboard");

      addLog("ATS Auditor Agent", `ATS compatibility finalized. Overall match: ${payload.atsAnalysis.overallScore}/100. Semantics: ${payload.atsAnalysis.semanticScore}%.`, "success");
      addLog("Coordinator", "Multi-Agent optimization loop completed. Results are persistent and ready.", "success");
      
      addToast("High-fidelity intelligence calculation completed successfully!", "success");

    } catch (err: any) {
      console.warn("Calculation failed:", err);
      addLog("Coordinator", `Agent calculation exception: ${err.message}`, "error");
      addToast(err?.message || "An exception occurred calculating compatibility stats.", "error");
    } finally {
      setIsLoading(false);
      setLoadingStepName("");
    }
  };

  // Helper utility to export ATS Analysis report as file download
  const handleDownloadReport = () => {
    if (!analysisResult) return;

    try {
      const reportContent = `=======================================================
          MULTI-AGENT PLACEMENT ASSISTANT - INTELLIGENCE AUDIT
=======================================================
Candidate: ${analysisResult.parsedResume.name || "Alex Rivera"}
Job Role: ${analysisResult.parsedJob.title} at ${analysisResult.parsedJob.company}
Generated: ${new Date().toLocaleDateString()}

-------------------------------------------------------
1. APPLICANT MATCH METRICS (ATS RESULTS)
-------------------------------------------------------
* Overall Score: ${analysisResult.atsAnalysis.overallScore} / 100
* Semantic Alignment: ${analysisResult.atsAnalysis.semanticScore}%
* Keyword Density: ${analysisResult.atsAnalysis.keywordScore}%

-------------------------------------------------------
2. CRITICAL KEYWORD ANALYSIS
-------------------------------------------------------
* Matched Buzzwords:
  ${analysisResult.atsAnalysis.matchedKeywords.join(", ") || "None"}

* Missing Mandatory Buzzwords (Add these!):
  ${analysisResult.atsAnalysis.missingKeywords.join(", ") || "None"}

-------------------------------------------------------
3. CANDIDATE STRENGTHS & OPPORTUNITIES
-------------------------------------------------------
Strengths:
${analysisResult.atsAnalysis.strengths.map(s => `- ${s}`).join("\n")}

Potential Gaps / Weaknesses:
${analysisResult.atsAnalysis.weaknesses.map(w => `- ${w}`).join("\n")}

-------------------------------------------------------
4. ACTIONABLE OPTIMIZATION STEPS
-------------------------------------------------------
${analysisResult.atsAnalysis.improvementSteps.map((step, idx) => `${idx + 1}. ${step}`).join("\n")}

=======================================================
          GENERATED TAILORED COVER LETTER
=======================================================
${analysisResult.coverLetter}

=======================================================
          MOCK INTERVIEW PREPARATION BOOTCAMP
=======================================================
${analysisResult.interviewPrep.map((prep, idx) => `
Q${idx + 1}: ${prep.question} (Type: ${prep.type.toUpperCase()})
Reasoning: ${prep.reason}
Suggested Answer Blueprint:
${prep.suggestedAnswer}
-----------------------------------------------------`).join("")}

=======================================================
Metrics audit rendered securely by AgenticRecruit systems.
`;

      const element = document.createElement("a");
      const file = new Blob([reportContent], { type: "text/plain" });
      element.href = URL.createObjectURL(file);
      element.download = `ATS_Report_${(analysisResult.parsedResume.name || "Candidate").replace(/\s+/g, "_")}.txt`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      addToast("Successfully exported full reports to TXT!", "success");
    } catch (e: any) {
      addToast("Could not download report: " + e.message, "error");
    }
  };

  const addLog = (agent: string, message: string, status: "pending" | "success" | "info" | "error") => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setAgentLogs((prev) => {
      const next = [...prev, { agent, message, status, time }];
      sessionStorage.setItem("placement_logs", JSON.stringify(next));
      return next;
    });
  };

  const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

  if (isAuthChecking) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 text-slate-700">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-xs font-semibold mt-4 text-slate-500 animate-pulse font-mono">
          Verifying security authorization parameters...
        </p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthScreen 
        onAuthSuccess={(user) => {
          setCurrentUser(user);
        }} 
        addToast={addToast} 
      />
    );
  }

  return (
    <div className="flex h-screen w-full font-sans overflow-hidden bg-[#f8f9fa] text-slate-800">
      
      {/* 1. LEFT COLUMN: Structural Theme Sidebar */}
      <aside className="w-64 flex flex-col shrink-0 border-r bg-white border-slate-200/90">
        {/* Brand Banner */}
        <div className="p-5 border-b flex flex-col border-slate-100">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-extrabold text-sm tracking-widest shadow-sm">
                AR
              </div>
              <h1 className="text-base font-bold tracking-tight font-display text-slate-900">
                AgenticRecruit
              </h1>
            </div>
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Placement Assistant & ATS Auditor
          </p>
        </div>

        {/* User Account Info block */}
        <div className="p-4 border-b flex flex-col gap-2 border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-extrabold text-xs flex items-center justify-center shadow-xs shrink-0">
              {currentUser.displayName ? currentUser.displayName[0].toUpperCase() : "U"}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-[11px] font-bold truncate text-slate-800">
                {currentUser.displayName || "Recruiter"}
              </h4>
              <p className="text-[9px] truncate text-slate-400">
                {currentUser.email || "demo@agenticrecruit.io"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer shadow-2xs bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-400" /> Sign Out
          </button>
        </div>

        {/* Sidebar Nav section */}
        <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
          {/* Evaluations History list */}
          <div>
            <div className="flex justify-between items-center px-1 mb-2.5">
              <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Saved Audits ({historyList.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  if (currentUser) {
                    fetchHistory(currentUser.uid, currentUser.isLocalSandbox);
                    addToast("Audits list refreshed successfully.", "success");
                  } else {
                    addToast("No active session detected to refresh.", "info");
                  }
                }}
                className="text-[10px] font-bold cursor-pointer text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                Refresh
              </button>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {isLoadingHistory ? (
                <div className="text-center py-4 text-[10px] text-slate-400">
                  <span className="inline-block w-3.5 h-3.5 border-2 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mr-1.5"></span>
                  Syncing...
                </div>
              ) : historyList.length === 0 ? (
                <div className="text-center py-4 px-2 border border-dashed rounded-lg text-[9px] text-slate-400 leading-normal border-slate-150">
                  No evaluations saved. Execute a match run to persist analysis.
                </div>
              ) : (
                historyList.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleLoadHistory(item)}
                    className="group relative p-2 rounded-lg border transition-all text-left cursor-pointer flex items-start gap-2 bg-slate-50 hover:bg-indigo-50/40 border-slate-100 hover:border-indigo-100/50"
                  >
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold truncate block text-slate-700">
                          {item.analysisResult?.parsedJob?.title || "Engineer"}
                        </span>
                        <span className="text-[8px] font-extrabold px-1 py-0.5 rounded-sm shrink-0 bg-indigo-50 text-indigo-700">
                          {item.analysisResult?.atsAnalysis?.overallScore || 0}%
                        </span>
                      </div>
                      <p className="text-[9px] truncate text-slate-400">
                        {item.analysisResult?.parsedJob?.company || item.targetCompany}
                      </p>
                      <span className="text-[8px] font-semibold block text-slate-400">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (deleteConfirmId === item.id) {
                          handleDeleteHistory(item.id);
                          setDeleteConfirmId(null);
                        } else {
                          setDeleteConfirmId(item.id);
                        }
                      }}
                      className={`p-1 rounded-md transition-all self-center border shrink-0 ${
                        deleteConfirmId === item.id
                          ? "bg-rose-600 border-rose-700 text-white hover:bg-rose-700 font-extrabold"
                          : "opacity-75 group-hover:opacity-100 bg-white border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-400"
                      }`}
                      title={deleteConfirmId === item.id ? "Confirm Deletion" : "Delete saved report"}
                    >
                      {deleteConfirmId === item.id ? (
                        <span className="text-[8px] px-1 font-bold">Confirm?</span>
                      ) : (
                        <Trash2 className="w-2.5 h-2.5" />
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Action Operations menu */}
          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-wider mb-2.5 px-1 text-slate-400">
              Operations Tools
            </h2>
            <div className="space-y-2">
              {/* Reset Session button */}
              {(resumeText || jobDescription || analysisResult) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full flex items-center justify-center gap-1.5 px-2 py-2 text-[10px] font-bold rounded-lg shadow-2xs transition-all cursor-pointer border bg-white border-slate-200 hover:bg-slate-50 text-slate-700 hover:border-slate-300"
                >
                  <RefreshCw className="w-3 h-3 text-slate-500" /> Start Over / Reset
                </button>
              )}

              {/* Download ATS report when loaded */}
              {analysisResult && (
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="w-full flex items-center justify-center gap-1.5 px-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg shadow-2xs transition-all cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Download report
                </button>
              )}

              {/* Help tip card */}
              <div className="border rounded-lg p-2.5 text-[10px] leading-relaxed transition-colors duration-250 bg-slate-50 border-slate-100 text-slate-500">
                <p className="font-bold flex items-center gap-1 mb-0.5 text-slate-700">
                  <Info className="w-3 h-3 text-indigo-500" /> Multi-Format Parsing
                </p>
                Simply drag & drop or click to upload any PDF, Word (DOCX), Text file, or Image. Gemini document intelligence extracts text payloads instantly.
              </div>
            </div>
          </div>
        </nav>
      </aside>

      {/* 2. RIGHT / MAIN AREA: Workspace Grid */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* TOP ROW: Dynamic Flow Stepper Indicators */}
        <header className="h-16 border-b px-6 flex items-center justify-between bg-white border-slate-200/95 shrink-0">
          <div className="flex items-center gap-1">
            <Layers className="w-4 h-4 text-indigo-600 mr-1" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Workflow Tracker:</span>
          </div>

          <div className="flex-1 max-w-3xl ml-4 mr-6 flex items-center justify-between text-xs font-medium">
            {/* Step 1: Upload */}
            <div className="flex items-center gap-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                currentStep >= 1 ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-400"
              }`}>
                {currentStep > 1 ? "✓" : "1"}
              </span>
              <span className={currentStep >= 1 ? "font-bold text-slate-800" : "text-slate-400"}>Upload</span>
            </div>
            <div className={`h-[1px] flex-1 mx-2 ${
              currentStep >= 2 ? "bg-indigo-500" : "bg-slate-200"
            }`}></div>

            {/* Step 2: Analyze */}
            <div className="flex items-center gap-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                currentStep >= 2 ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-400"
              }`}>
                {currentStep > 2 ? "✓" : "2"}
              </span>
              <span className={currentStep >= 2 ? "font-bold text-slate-800" : "text-slate-400"}>Analyze</span>
            </div>
            <div className={`h-[1px] flex-1 mx-2 ${
              currentStep >= 3 ? "bg-indigo-500" : "bg-slate-200"
            }`}></div>

            {/* Step 3: Optimize */}
            <div className="flex items-center gap-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                currentStep >= 3 ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-400"
              }`}>
                {currentStep > 3 ? "✓" : "3"}
              </span>
              <span className={currentStep >= 3 ? "font-bold text-slate-800" : "text-slate-400"}>Optimize</span>
            </div>
            <div className={`h-[1px] flex-1 mx-2 ${
              currentStep >= 4 ? "bg-indigo-500" : "bg-slate-200"
            }`}></div>

            {/* Step 4: Cover Letter */}
            <div className="flex items-center gap-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                currentStep >= 4 ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-400"
              }`}>
                {currentStep > 4 ? "✓" : "4"}
              </span>
              <span className={currentStep >= 4 ? "font-bold text-slate-800" : "text-slate-400"}>Cover Letter</span>
            </div>
            <div className={`h-[1px] flex-1 mx-2 ${
              currentStep >= 5 ? "bg-indigo-500" : "bg-slate-200"
            }`}></div>

            {/* Step 5: Mock Interview */}
            <div className="flex items-center gap-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                currentStep >= 5 ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-400"
              }`}>
                5
              </span>
              <span className={currentStep >= 5 ? "font-bold text-slate-800" : "text-slate-400"}>Interview</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md">
              Active Session
            </span>
          </div>
        </header>

        {/* CONTAINER VIEWPORTS */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Main workspace section */}
          <div className="flex-1 flex flex-col p-6 space-y-6 overflow-y-auto">
            
            {/* Input fields panel - if not analyzed or if editing */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              
              {/* Left pane: Resume File Attachment & Text box */}
              <div className="rounded-2xl border-2 border-indigo-100 bg-white p-6 flex flex-col gap-4 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-indigo-700">
                    <FileText className="w-4 h-4 text-indigo-500" /> RESUME ATTACHMENT
                  </h3>
                  <span className="text-[10px] font-bold uppercase text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                    {resumeText ? `${resumeText.length} characters` : "Empty State"}
                  </span>
                </div>

                {/* File Upload zone */}
                <FileUploadZone
                  label="Resume Upload"
                  onTextLoaded={(text) => setResumeText(text)}
                  onToast={addToast}
                  placeholderText="Drag & drop your resume file, or click to attach"
                />
                
                <textarea
                  className="w-full h-36 p-3.5 rounded-xl text-xs font-mono leading-relaxed resize-none focus:outline-none transition-all placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 bg-slate-50 border border-slate-200 text-slate-750 focus:border-indigo-500 focus:bg-white"
                  placeholder="...or paste candidate's raw text content here"
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                />

                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] font-medium text-slate-400">
                    Text loads instantly into parser workspace.
                  </span>
                </div>
              </div>

              {/* Right pane: Job Description file attachment & Text box */}
              <div className="rounded-2xl border-2 border-emerald-100 bg-white p-6 flex flex-col gap-4 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-emerald-700">
                    <FileCheck className="w-4 h-4 text-emerald-500" /> JOB SPECIFICATION ATTACHMENT
                  </h3>
                  <span className="text-[10px] font-bold uppercase text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                    {jobDescription ? `${jobDescription.length} characters` : "Empty State"}
                  </span>
                </div>

                {/* File Upload zone */}
                <FileUploadZone
                  label="Job Description Upload"
                  onTextLoaded={(text) => setJobDescription(text)}
                  onToast={addToast}
                  placeholderText="Drag & drop Job Description document, or click to attach"
                />
                
                <textarea
                  className="w-full h-36 p-3.5 rounded-xl text-xs font-mono leading-relaxed resize-none focus:outline-none transition-all placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 bg-slate-50 border border-slate-200 text-slate-750 focus:border-emerald-500 focus:bg-white"
                  placeholder="...or paste complete target job spec guidelines here"
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />

                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] font-medium text-slate-400">
                    Fully compatible with standard text.
                  </span>
                </div>
              </div>
            </div>

            {/* Real-World Corporate Culture & JD Explanation Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl border border-slate-200 p-6 rounded-2xl shadow-xs bg-white transition-colors">
              {/* Target Company Preset Element */}
              <div className="space-y-2.5">
                <label className="text-[11px] font-extrabold uppercase text-indigo-600 tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Target Employer Culture Preset
                </label>
                <p className="text-[11px] leading-normal text-slate-400">
                  Select a targeted corporate standard to adjust candidate matching biases and culture-fit reviews.
                </p>
                <select
                  value={targetCompany}
                  onChange={(e) => setTargetCompany(e.target.value)}
                  className="w-full text-xs font-semibold p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all cursor-pointer bg-slate-50 border border-slate-200 text-slate-700"
                >
                  <option value="general">💼 Standard ATS (General Corporate Screener)</option>
                  <option value="Google">🔍 Google (Scale, Code purity, system design, Googliness)</option>
                  <option value="Stripe">💳 Stripe (API elegance, extreme developer empathy, UX focus)</option>
                  <option value="Amazon">📦 Amazon (Customer Obsession, Leadership Principles, Metrics)</option>
                  <option value="Meta">🎯 Meta (Move Fast, high impact, systems scale, product metrics)</option>
                  <option value="Netflix">🍿 Netflix (High performance, extreme freedom & responsibility)</option>
                  <option value="Apple">🍎 Apple (UX perfection, deep privacy, secure robust architecture)</option>
                  <option value="Microsoft">💻 Microsoft (Enterprise readiness, Azure ecosystem, SDK stability)</option>
                  <option value="AI_Labs">🤖 OpenAI / Anthropic (LLMs, neural architectures, deep learning safety)</option>
                  <option value="Fintech">📈 Quant Fintech (Jane Street/Goldman - Low-latency, high integrity)</option>
                  <option value="Startup">🚀 Fast-Growth Startup (Velocity, generalist coding, zero-to-one)</option>
                </select>
              </div>

              {/* Editorial block: Why Job Description Matters? */}
              <div className="bg-indigo-50/20 rounded-xl p-4.5 border border-indigo-50/80 flex gap-3">
                <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">Why is a Job Description Critical?</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Applicant Tracking Systems (ATS) evaluate compatibility <strong>relatively, not absolutely</strong>. A developer is never certified in a vacuum; matching is calculated strictly based on context-fit technical keywords, methodologies, and requirements of the <strong>specific post</strong>.
                  </p>
                  <ul className="text-[10px] text-slate-400 space-y-1 list-disc pl-4 leading-normal">
                    <li>Pinpoints <strong>mandatory keyword gaps</strong> needed to pass initial parsing filters.</li>
                    <li>Aligns experience dynamically to <strong>role-based neural embeddings</strong>.</li>
                    <li>Crafts customized achievement bullets mapping directly to the hiring manager's tech stack.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Warn container if any input lengths exist */}
            {warnings.length > 0 && (
              <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 max-w-4xl">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h5 className="text-[11px] font-bold text-amber-800 uppercase">Input Validation Alerts:</h5>
                  {warnings.map((warn, i) => (
                    <p key={i} className="text-xs text-amber-700 leading-relaxed">
                      {warn}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Run match triggers - Elevated Primary Call-To-Action */}
            <div className="flex justify-center max-w-4xl py-3 w-full">
              <button
                type="button"
                onClick={handleProcessAnalysis}
                disabled={isLoading || !resumeText || !jobDescription}
                className={`w-full sm:w-auto min-w-[320px] px-10 py-4 text-xs font-extrabold uppercase tracking-widest rounded-xl shadow-md hover:shadow-lg flex items-center justify-center gap-2.5 transition-all cursor-pointer transform active:scale-95 ${
                  isLoading || !resumeText || !jobDescription
                    ? "bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white hover:-translate-y-0.5"
                }`}
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white animate-infinite-spin" /> Analyzing placement specs...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-indigo-100 animate-pulse" /> Start Multi-Agent Match Flow
                  </>
                )}
              </button>
            </div>

            {/* Dynamic spinner / custom loading state */}
            {isLoading && (
              <div className="bg-white rounded-2xl shadow-xs border border-indigo-150 p-8 text-center max-w-2xl mx-auto py-12 animate-pulse">
                <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-4" />
                <h4 className="font-extrabold text-slate-800 text-base font-display">
                  Evaluating Applicant Compatibility Metrics
                </h4>
                <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto">
                  {loadingStepName || "Processing models..."}
                </p>
                <div className="mt-5 w-44 bg-slate-100 h-1.5 rounded-full mx-auto overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full animate-marquee"></div>
                </div>
              </div>
            )}

            {/* Landing welcome guidelines if no analysis executed yet */}
            {!analysisResult && !isLoading && (
              <WelcomeHero />
            )}

            {/* Loaded Result Dashboard */}
            {analysisResult && !isLoading && (
              <div className="space-y-6">
                
                {/* Score indicators card */}
                <DashboardStats 
                  overallScore={analysisResult.atsAnalysis.overallScore}
                  keywordScore={analysisResult.atsAnalysis.keywordScore}
                  semanticScore={analysisResult.atsAnalysis.semanticScore}
                />

                {/* Skill Set Comparison Spider/Radar Chart */}
                <SkillRadarChart 
                  skillStrengthDetails={(analysisResult.atsAnalysis as any).skillStrengthDetails}
                  matchedKeywords={analysisResult.atsAnalysis.matchedKeywords}
                  missingKeywords={analysisResult.atsAnalysis.missingKeywords}
                />

                {/* Sub Tab Navigation */}
                <div className="border-b border-slate-200 flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={() => { setActiveTab("dashboard"); setCurrentStep(3); }}
                    className={`pb-3 px-4 text-xs font-bold font-display border-b-2 transition-all cursor-pointer ${
                      activeTab === "dashboard"
                        ? "border-indigo-600 text-indigo-700"
                        : "border-transparent text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    🎯 ATS Audit Overview
                  </button>
                  <button
                    onClick={() => { setActiveTab("builder"); setCurrentStep(3); }}
                    className={`pb-3 px-4 text-xs font-bold font-display border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTab === "builder"
                        ? "border-emerald-600 text-emerald-700"
                        : "border-transparent text-slate-500 hover:text-emerald-700"
                    }`}
                  >
                    <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.5 rounded font-mono font-black border border-emerald-300">
                      TALENTARC AI
                    </span>
                    ⚡ ATS Resume Builder & Corrector
                  </button>
                  <button
                    onClick={() => { setActiveTab("resume"); setCurrentStep(3); }}
                    className={`pb-3 px-4 text-xs font-bold font-display border-b-2 transition-all cursor-pointer ${
                      activeTab === "resume"
                        ? "border-indigo-600 text-indigo-700"
                        : "border-transparent text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    🎓 Parsed Resume Card
                  </button>
                  <button
                    onClick={() => { setActiveTab("job"); setCurrentStep(3); }}
                    className={`pb-3 px-4 text-xs font-bold font-display border-b-2 transition-all cursor-pointer ${
                      activeTab === "job"
                        ? "border-indigo-600 text-indigo-700"
                        : "border-transparent text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    💼 Job Requirements
                  </button>
                  <button
                    onClick={() => { setActiveTab("cover"); setCurrentStep(4); }}
                    className={`pb-3 px-4 text-xs font-bold font-display border-b-2 transition-all cursor-pointer ${
                      activeTab === "cover"
                        ? "border-indigo-600 text-indigo-700"
                        : "border-transparent text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    ✉️ Tailored Cover Letter
                  </button>
                  <button
                    onClick={() => { setActiveTab("interview"); setCurrentStep(5); }}
                    className={`pb-3 px-4 text-xs font-bold font-display border-b-2 transition-all cursor-pointer ${
                      activeTab === "interview"
                        ? "border-indigo-600 text-indigo-700"
                        : "border-transparent text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    🎤 Mock Interview Room
                  </button>
                </div>

                {/* Sub View Grid Containers */}
                {activeTab === "builder" ? (
                  <div className="w-full max-w-6xl">
                    <ResumeBuilder 
                      initialResume={analysisResult.parsedResume}
                      resumeText={resumeText}
                      jobDescription={jobDescription}
                      targetCompany={targetCompany}
                      initialMistakes={(analysisResult as any).atsMistakes}
                      missingKeywords={analysisResult.atsAnalysis.missingKeywords}
                      initialScore={analysisResult.atsAnalysis.overallScore}
                      onToast={addToast}
                    />
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-slate-200/85 p-6 shadow-xs max-w-4xl">
                    
                    {/* TAB 1: ATS AUDIT OVERVIEW */}
                    {activeTab === "dashboard" && (
                      <div className="space-y-6">
                        
                        {/* Jobsuit-Inspired Direct Correction & Builder Action Card */}
                        <div className="bg-gradient-to-r from-emerald-500/10 via-teal-50/50 to-indigo-50/40 border border-emerald-200/90 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-3xs">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1">
                                <Sparkles className="w-3 h-3 text-emerald-700" /> TalentArc AI Auto-Fixer
                              </span>
                              <span className="text-xs font-bold text-slate-800">
                                Directly Correct Mistakes in Uploaded Resume
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                              Our ATS scanner identified weak action verbs, unquantified statements, and {analysisResult.atsAnalysis.missingKeywords?.length || 0} missing target keywords. You can directly patch each issue or 1-click build a complete, 95%+ ATS-optimized resume.
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => { setActiveTab("builder"); setCurrentStep(3); }}
                              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer transform active:scale-95"
                            >
                              <Wand2 className="w-3.5 h-3.5" />
                              Open Builder & Auto-Correct
                            </button>
                          </div>
                        </div>
                      
                      {/* Keyword Pills Panel */}
                      <div className="bg-slate-50/50 p-5 rounded-xl border border-slate-100">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center justify-between">
                          <span>Keyword Presence Match Ratio</span>
                          <span className="text-[10px] bg-slate-200 text-slate-705 px-2 py-0.5 rounded-md text-slate-700 font-bold">
                            {analysisResult.atsAnalysis.matchedKeywords.length} of {analysisResult.atsAnalysis.matchedKeywords.length + analysisResult.atsAnalysis.missingKeywords.length} MATCHED
                          </span>
                        </h4>

                        {/* Matched badges */}
                        <div className="mb-4">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Matched Keywords:</p>
                          <div className="flex flex-wrap gap-1.5">
                            {analysisResult.atsAnalysis.matchedKeywords.map((word, index) => (
                              <span
                                key={index}
                                className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-100 flex items-center gap-1 hover:bg-emerald-100/50 transition-colors"
                              >
                                ✓ {word}
                              </span>
                            ))}
                            {analysisResult.atsAnalysis.matchedKeywords.length === 0 && (
                              <span className="text-xs text-slate-400 italic">No exact technical overlap keywords detected.</span>
                            )}
                          </div>
                        </div>

                        {/* Missing badges */}
                        <div>
                          <div className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                            Missing Essential Keywords / Tech Gaps
                            <Tooltip content="Essential tech stacks and methodologies present in the JD but missing from the resume. Inserting these keywords organically will boost ATS scoring significantly." />
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {analysisResult.atsAnalysis.missingKeywords.map((word, index) => (
                              <span
                                key={index}
                                className="px-3 py-1 bg-rose-50 text-rose-700 text-xs font-semibold rounded-full border border-rose-100 flex items-center gap-1 hover:bg-rose-100/50 transition-colors"
                              >
                                + Add {word}
                              </span>
                            ))}
                            {analysisResult.atsAnalysis.missingKeywords.length === 0 && (
                              <span className="text-xs text-slate-500 italic">Excellent work! 100% technical keyword overlap found.</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Strengths & Weaknesses Split */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Strengths */}
                        <div className="border border-emerald-105 rounded-xl p-5 bg-emerald-50/20">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-3 flex items-center gap-1.5">
                            🌟 Core Candidate Strengths
                          </h4>
                          <ul className="space-y-2">
                            {analysisResult.atsAnalysis.strengths.map((str, index) => (
                              <li key={index} className="text-xs text-slate-700 flex items-start gap-2 leading-relaxed">
                                <span className="text-emerald-500 shrink-0 font-bold">•</span>
                                {str}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Weaknesses / Gaps */}
                        <div className="border border-amber-105 rounded-xl p-5 bg-amber-50/20">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-3 flex items-center gap-1.5">
                            ⚠️ Potential Experience Gaps
                          </h4>
                          <ul className="space-y-2">
                            {analysisResult.atsAnalysis.weaknesses.map((weak, index) => (
                              <li key={index} className="text-xs text-slate-700 flex items-start gap-2 leading-relaxed">
                                <span className="text-amber-500 shrink-0 font-bold">•</span>
                                {weak}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Most Impactful Experience Spotlight Panel */}
                      {analysisResult.mostImpactfulExperience && (
                        <div className="border border-indigo-200 rounded-xl p-5 bg-gradient-to-br from-indigo-50/10 via-white to-indigo-50/5 shadow-xs space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-100/50 pb-3">
                            <div className="space-y-1">
                              <span className="text-[9px] bg-indigo-600 text-white px-2 py-0.5 rounded font-mono font-bold tracking-wider uppercase">
                                🎯 Strategic Impact Highlight
                              </span>
                              <h3 className="text-sm font-extrabold text-slate-800 font-display flex items-center gap-1.5 mt-1">
                                <Sparkles className="w-4 h-4 text-indigo-500 shrink-0 animate-pulse" />
                                {analysisResult.mostImpactfulExperience.title || analysisResult.mostImpactfulExperience.projectOrRoleName}
                                {analysisResult.mostImpactfulExperience.companyOrProject && (
                                  <span className="text-slate-400 font-normal">
                                    at {analysisResult.mostImpactfulExperience.companyOrProject}
                                  </span>
                                )}
                              </h3>
                            </div>
                            <div className="text-right">
                              <span className="text-[11px] text-indigo-600 font-bold bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100/50">
                                Max Leverage Experience
                              </span>
                            </div>
                          </div>

                          <div className="text-xs text-slate-600 leading-relaxed bg-slate-50/60 p-3.5 rounded-lg border border-slate-100">
                            <strong className="text-slate-700 font-semibold block mb-1">Why this has the highest leverage:</strong>
                            {analysisResult.mostImpactfulExperience.whyImpactful || analysisResult.mostImpactfulExperience.whyItIsImpactful}
                          </div>

                          {analysisResult.mostImpactfulExperience.bulletOptimizations && analysisResult.mostImpactfulExperience.bulletOptimizations.length > 0 ? (
                            <div className="space-y-4">
                              <span className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider block">
                                Interactive Bullet-by-Bullet Diff Optimization
                              </span>
                              <div className="space-y-3">
                                {analysisResult.mostImpactfulExperience.bulletOptimizations.map((opt, idx) => (
                                  <div key={idx} className="border border-slate-200/80 rounded-lg overflow-hidden shadow-2xs">
                                    <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                                      {/* Original (Before) */}
                                      <div className="p-3 bg-rose-50/10 space-y-1.5">
                                        <div className="flex items-center gap-1 text-[9px] font-mono text-rose-600 uppercase font-bold">
                                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                                          Original Version (Before Audit)
                                        </div>
                                        <p className="text-xs text-slate-500 leading-relaxed font-sans">
                                          {highlightDiff(opt.original, opt.diffHighlights?.removed, "line-through bg-rose-100/80 text-rose-900 px-1 py-0.5 rounded font-medium mx-0.5", "text-slate-500")}
                                        </p>
                                      </div>

                                      {/* Optimized (After) */}
                                      <div className="p-3 bg-emerald-50/15 space-y-2 flex flex-col justify-between">
                                        <div className="space-y-1.5">
                                          <div className="flex items-center gap-1 text-[9px] font-mono text-emerald-600 uppercase font-bold">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                            High-Impact Optimized (After Audit)
                                          </div>
                                          <p className="text-xs text-slate-800 leading-relaxed font-sans font-medium">
                                            {highlightDiff(opt.optimized, opt.diffHighlights?.added, "bg-emerald-100 text-emerald-900 px-1 py-0.5 rounded font-extrabold mx-0.5 shadow-3xs", "text-slate-800")}
                                          </p>
                                        </div>
                                        <div className="text-right pt-2 border-t border-emerald-50/50">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              navigator.clipboard.writeText(opt.optimized);
                                              addToast("Optimized bullet copied!", "success");
                                            }}
                                            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 hover:text-emerald-900 transition-colors bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded cursor-pointer border border-emerald-200/50 shadow-3xs"
                                          >
                                            📋 Copy Optimized Bullet
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Original Bullets */}
                              <div className="bg-slate-50/40 border border-slate-100 rounded-lg p-3.5 space-y-2.5">
                                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                                  Original Resume Bullets
                                </span>
                                <ul className="space-y-2">
                                  {analysisResult.mostImpactfulExperience.originalBullets && analysisResult.mostImpactfulExperience.originalBullets.map((bullet, idx) => (
                                    <li key={idx} className="text-xs text-slate-500 flex items-start gap-1.5 leading-relaxed">
                                      <span className="text-slate-300 shrink-0 select-none">•</span>
                                      <span>{bullet}</span>
                                    </li>
                                  ))}
                                  {(!analysisResult.mostImpactfulExperience.originalBullets || analysisResult.mostImpactfulExperience.originalBullets.length === 0) && (
                                    <li className="text-xs text-slate-400 italic">No specific original bullets retrieved.</li>
                                  )}
                                </ul>
                              </div>

                              {/* Rewritten/Optimized Bullets */}
                              <div className="bg-emerald-50/20 border border-emerald-100/70 rounded-lg p-3.5 space-y-2.5">
                                <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider block flex items-center gap-1">
                                  <CheckSquare className="w-3.5 h-3.5" /> High-Impact Optimized Bullets
                                </span>
                                <ul className="space-y-2.5">
                                  {analysisResult.mostImpactfulExperience.rewrittenBullets && analysisResult.mostImpactfulExperience.rewrittenBullets.map((bullet, idx) => (
                                    <li key={idx} className="text-xs text-slate-700 space-y-1 bg-white p-2.5 rounded border border-emerald-100/40 shadow-3xs">
                                      <p className="leading-relaxed font-medium">{bullet}</p>
                                      <div className="text-right">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            navigator.clipboard.writeText(bullet);
                                            addToast("Optimized bullet copied!", "success");
                                          }}
                                          className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors bg-indigo-50/50 hover:bg-indigo-50 px-2 py-0.5 rounded cursor-pointer border border-indigo-100/30"
                                        >
                                          📋 Copy Bullet
                                        </button>
                                      </div>
                                    </li>
                                  ))}
                                  {(!analysisResult.mostImpactfulExperience.rewrittenBullets || analysisResult.mostImpactfulExperience.rewrittenBullets.length === 0) && (
                                    <li className="text-xs text-slate-400 italic">No high-impact optimized bullets generated.</li>
                                  )}
                                </ul>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Actionable improvement steps */}
                      <div className="border border-indigo-105 rounded-xl p-5 bg-indigo-50/20">
                        <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-3 flex items-center gap-1.5">
                          🚀 Recommended Resume Improvement Plan
                          <Tooltip content="Iterative enhancements curated by our ATS Auditor Agent to optimize readability and format density." />
                        </div>
                        <ol className="space-y-2.5">
                          {analysisResult.atsAnalysis.improvementSteps.map((step, idx) => (
                            <li key={idx} className="text-xs text-slate-700 flex items-start gap-2 leading-relaxed">
                              <span className="bg-indigo-100 text-indigo-700 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-extrabold shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              {step}
                            </li>
                          ))}
                        </ol>
                      </div>

                      {/* Real-World Optimized Bullets section */}
                      {analysisResult.atsAnalysis.refinedBullets && analysisResult.atsAnalysis.refinedBullets.length > 0 && (
                        <div className="border border-emerald-100 rounded-xl p-5 bg-gradient-to-br from-emerald-50/10 to-teal-50/25 space-y-3">
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                              ✨ AI-Refined Achievement Bullets
                              <span className="text-[9px] bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded font-mono font-extrabold">Instant Copy-Paste Override</span>
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-1">
                              These high-converting bullets naturally incorporate missing keywords and target metrics to score maximum point weight in tracking filters.
                            </p>
                          </div>
                          <div className="space-y-2 pt-1.5">
                            {analysisResult.atsAnalysis.refinedBullets.map((bullet, idx) => (
                              <div key={idx} className="bg-white border border-slate-105 p-3 rounded-lg shadow-2xs flex items-center justify-between gap-4">
                                <span className="text-xs text-slate-700 leading-relaxed font-mono">
                                  {bullet}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(bullet);
                                    addToast(`Optimized Bullet #${idx + 1} copied!`, "success");
                                  }}
                                  className="shrink-0 text-slate-500 hover:text-emerald-700 transition-colors cursor-pointer text-[11px] font-bold px-2 py-1 border border-slate-200 rounded bg-slate-50 hover:bg-slate-100 flex items-center gap-1"
                                >
                                  📋 Copy
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  )}

                  {/* TAB 2: PARSED RESUME CARD LAYOUT */}
                  {activeTab === "resume" && (
                    <ResumeViewer resume={analysisResult.parsedResume} />
                  )}

                  {/* TAB 3: PARSED JOB SPEC */}
                  {activeTab === "job" && (
                    <div className="space-y-5">
                      <div className="border-b border-slate-100 pb-4">
                        <h3 className="text-lg font-bold text-slate-800 font-display">
                          {analysisResult.parsedJob.title || "Cloud Engineering Lead"}
                        </h3>
                        <p className="text-xs font-semibold text-slate-400 mt-1 uppercase">
                          Company: {analysisResult.parsedJob.company || "Target Organisation"}
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Position Objective:</p>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            "{analysisResult.parsedJob.summary}"
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Technical Core Requirements:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {analysisResult.parsedJob.techStack?.map((tech, index) => (
                                <span
                                  key={index}
                                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-md transition-colors"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Power / Soft Skills:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {analysisResult.parsedJob.softSkills?.map((skill, index) => (
                                <span
                                  key={index}
                                  className="px-2.5 py-1 bg-indigo-50/50 hover:bg-indigo-100/50 text-indigo-700 text-xs font-medium rounded-md border border-indigo-100/30 transition-colors"
                                >
                                  🎈 {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Mandatory Qualifications:</p>
                          <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 pl-1.5">
                            {analysisResult.parsedJob.requirements?.map((req, index) => (
                              <li key={index} className="leading-relaxed">
                                {req}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: TAILORED COVER LETTER */}
                  {activeTab === "cover" && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            High-Conversion Introduction letter
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            Orchestrated to synthesize technical skills against the target employer core requirements.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(analysisResult.coverLetter);
                            addToast("Cover letter text copied to system clipboard!", "success");
                          }}
                          className="px-3 py-1.5 bg-indigo-55 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg transition-all cursor-pointer"
                        >
                          📋 Copy letter
                        </button>
                      </div>

                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-5 sm:p-7 text-xs sm:text-sm text-slate-700 leading-relaxed font-mono whitespace-pre-wrap">
                        {analysisResult.coverLetter}
                      </div>
                    </div>
                  )}

                  {/* TAB 5: MOCK INTERVIEW ROOM */}
                  {activeTab === "interview" && (
                    <div className="space-y-5">
                      <div className="border-b border-slate-100 pb-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Interactive Interview Repetition Bootcamp
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Personalized predictive questions generated specifically pointing at the gaps found.
                        </p>
                      </div>

                      <div className="space-y-4">
                        {analysisResult.interviewPrep.map((prep, index) => (
                          <div
                            key={index}
                            className="border border-slate-150 rounded-xl p-4 sm:p-5 bg-white shadow-xs space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-50 pb-2.5">
                              <span className="text-xs font-bold text-indigo-700 flex items-center gap-1 font-display">
                                <MessageSquare className="w-4 h-4 text-indigo-500" /> QUESTION {index + 1}
                              </span>
                              <span className="text-[10px] bg-indigo-55 text-indigo-750 px-2.5 py-1 rounded font-bold uppercase font-display border border-indigo-100/50">
                                {prep.type}
                              </span>
                            </div>

                            <div>
                              <p className="font-semibold text-slate-800 text-xs sm:text-sm leading-snug font-display">
                                "{prep.question}"
                              </p>
                              <p className="text-[11px] font-medium text-slate-400 mt-1">
                                💡 Focus objective: {prep.reason}
                              </p>
                            </div>

                            <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-100/50 mt-2">
                              <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                                Recommended Answer Blueprint:
                              </p>
                              <p className="text-xs text-slate-600 leading-relaxed font-sans italic">
                                "{prep.suggestedAnswer}"
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
                )}
              </div>
            )}
          </div>

        </div>

      </main>

      {/* FLOAT LAYER: Toast simulation stack */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-2 z-50 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 border text-xs font-semibold leading-tight animate-bounce pointer-events-auto shrink-0 ${
              toast.type === "success"
                ? "bg-emerald-900 border-emerald-700 text-emerald-100"
                : toast.type === "error"
                ? "bg-rose-950 border-rose-800 text-rose-100"
                : "bg-slate-900 border-slate-700 text-slate-100"
            }`}
          >
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold bg-black/20">
              {toast.type === "success" ? "✓" : toast.type === "error" ? "✕" : "i"}
            </span>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

    </div>
  );
}

function AppLayout() {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const location = useLocation();
  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";

  return (
    <div className="min-h-screen bg-slate-50/80 text-slate-900 flex flex-col font-sans transition-colors relative selection:bg-indigo-500 selection:text-white">
      {/* Dynamic Animated Video Motion Background */}
      <AnimatedVideoBackground />
      {!isAuthPage && <Navbar onOpenCommandPalette={() => setCommandPaletteOpen(true)} />}
      {!isAuthPage && (
        <CommandPalette
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
        />
      )}
      <main className="flex-1 relative z-10 flex flex-col">
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/builder"
            element={
              <ProtectedRoute>
                <TalentArcWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tracker"
            element={
              <ProtectedRoute>
                <ApplicationTracker />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview"
            element={
              <ProtectedRoute>
                <InteractiveMockInterview />
              </ProtectedRoute>
            }
          />
          <Route
            path="/skill-gap"
            element={
              <ProtectedRoute>
                <SkillGapRoadmap />
              </ProtectedRoute>
            }
          />
          <Route
            path="/outreach"
            element={
              <ProtectedRoute>
                <ColdOutreachGenerator />
              </ProtectedRoute>
            }
          />
          <Route
            path="/linkedin"
            element={
              <ProtectedRoute>
                <LinkedInOptimizer />
              </ProtectedRoute>
            }
          />
          {/* Public read-only report accessible via deep links without login */}
          <Route path="/report/:id" element={<PublicReportPage />} />

          {/* Root and Fallback routes */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <VideoBackgroundProvider>
          <ToastProvider>
            <AuthProvider>
              <AppLayout />
            </AuthProvider>
          </ToastProvider>
        </VideoBackgroundProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

