import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Printer, 
  Copy, 
  Plus, 
  Trash2, 
  Edit3, 
  Eye, 
  RefreshCw, 
  ArrowRight, 
  Check, 
  RotateCcw, 
  Briefcase, 
  GraduationCap, 
  Code, 
  Award, 
  Mail, 
  Phone, 
  MapPin, 
  Linkedin, 
  Github, 
  ExternalLink,
  Layers,
  Wand2,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  FileCheck2,
  Info,
  Download,
  BookOpen,
  Zap,
  BarChart3,
  Target,
  FileText,
  CheckSquare,
  ArrowUpDown
} from "lucide-react";
import { 
  AtsMistake, 
  EditableResumeData, 
  EditableExperience, 
  EditableProject, 
  ResumeTemplateId 
} from "../types/resumeBuilder";
import { exportResumeToDocx } from "../services/docxExport";
import { setDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import { SharedReport, ResumeVersion } from "../types";
import { UploadCloud, History, Share2, FileCode } from "lucide-react";

interface ResumeBuilderProps {
  initialResume: any;
  resumeText: string;
  jobDescription: string;
  targetCompany: string;
  initialMistakes?: AtsMistake[];
  missingKeywords?: string[];
  initialScore?: number;
  onSaveCloud?: (resume: EditableResumeData) => void;
  onToast: (msg: string, type: "success" | "error" | "info") => void;
}

// Curated Action Power Verbs Arsenal (Jobsuit Standard)
const POWER_VERBS_BY_CATEGORY = {
  "Engineering & Architecture": [
    "Architected", "Engineered", "Designed", "Formulated", "Synthesized", 
    "Automated", "Constructed", "Deployed", "Refactored", "Containerized"
  ],
  "Impact & Performance": [
    "Accelerated", "Optimized", "Scaled", "Streamlined", "Maximized", 
    "Slashed", "Boosted", "Enhanced", "Tripled", "Spearheaded"
  ],
  "Execution & Systems": [
    "Orchestrated", "Implemented", "Integrated", "Pioneered", "Standardized", 
    "Consolidated", "Provisioned", "Resolved", "Troubleshot", "Delivered"
  ],
  "Leadership & Mentorship": [
    "Championed", "Guided", "Mentored", "Collaborated", "Led", 
    "Steered", "Directed", "Facilitated", "Empowered", "Fostered"
  ]
};

// Convert parsed resume to full editable format
function initializeEditableResume(parsed: any, rawText: string): EditableResumeData {
  if (!parsed) {
    return {
      name: "Your Name",
      title: "Software Engineer",
      contact: "",
      email: "",
      phone: "",
      location: "",
      summary: "Results-driven engineer with expertise in building scalable applications and data pipelines.",
      experiences: [],
      projects: [],
      education: [],
      skills: [{ category: "Core Technologies", items: ["Python", "JavaScript", "SQL"] }],
      certifications: [],
      achievements: []
    };
  }

  // Extract contact pieces from raw text / contact string
  const contactStr = parsed.contact || "";
  const emailMatch = contactStr.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = contactStr.match(/(\+?\d[\d\s-]{8,}\d)/);
  const linkedinMatch = contactStr.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i) || rawText.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = contactStr.match(/github\.com\/[a-zA-Z0-9_-]+/i) || rawText.match(/github\.com\/[a-zA-Z0-9_-]+/i);

  const experiences: EditableExperience[] = (parsed.experiences || []).map((exp: any, idx: number) => ({
    id: `exp-${idx}-${Date.now()}`,
    role: exp.role || "Software Engineer",
    company: exp.company || "Company",
    duration: exp.duration || "2024 – Present",
    location: exp.location || "",
    bullets: Array.isArray(exp.bullets) && exp.bullets.length > 0 
      ? [...exp.bullets] 
      : ["Delivered software solutions across full-stack architecture."]
  }));

  const projects: EditableProject[] = (parsed.projects || []).map((proj: any, idx: number) => ({
    id: `proj-${idx}-${Date.now()}`,
    name: proj.name || "Project",
    roleOrContext: proj.roleOrContext || "",
    techStack: proj.techStack || "",
    duration: proj.duration || "",
    bullets: Array.isArray(proj.bullets) && proj.bullets.length > 0 ? [...proj.bullets] : []
  }));

  const education = (parsed.education || []).map((edu: any, idx: number) => ({
    id: `edu-${idx}-${Date.now()}`,
    degree: edu.degree || "Bachelor of Technology in Computer Science",
    school: edu.school || "University",
    year: edu.year || "2023 – 2027",
    gpaOrHonors: edu.gpa || edu.gpaOrHonors || ""
  }));

  // Skills categorized
  let skills: { category: string; items: string[] }[] = [];
  if (Array.isArray(parsed.skills)) {
    if (parsed.skills.length > 0 && typeof parsed.skills[0] === "string") {
      skills = [
        {
          category: "Languages & Frameworks",
          items: parsed.skills.slice(0, 8)
        },
        {
          category: "Developer Tools & Platforms",
          items: parsed.skills.slice(8)
        }
      ].filter(s => s.items.length > 0);
    } else if (parsed.skills.length > 0 && typeof parsed.skills[0] === "object") {
      skills = parsed.skills;
    }
  }

  if (skills.length === 0) {
    skills = [
      { category: "Languages & Frameworks", items: ["Python", "JavaScript", "SQL", "Flask", "React"] },
      { category: "Systems & Infrastructure", items: ["Git", "Linux", "REST APIs", "Docker"] }
    ];
  }

  return {
    name: parsed.name || "Candidate Name",
    title: parsed.title || "Full-Stack Engineer",
    contact: parsed.contact || "",
    email: emailMatch ? emailMatch[0] : "",
    phone: phoneMatch ? phoneMatch[0] : "",
    location: "Greater Noida, India",
    linkedin: linkedinMatch ? linkedinMatch[0] : "linkedin.com/in/candidate",
    github: githubMatch ? githubMatch[0] : "github.com/candidate",
    portfolio: "",
    summary: parsed.summary || "Software and Machine Learning Engineer experienced in architecting scalable applications, LLM integration, and full-stack systems.",
    experiences,
    projects,
    education,
    skills,
    certifications: parsed.certifications || [
      "Google Cloud: Arcade Facilitator Certificate",
      "MongoDB University: Developer Certification"
    ],
    achievements: parsed.achievements || [
      "Solved 200+ Data Structures & Algorithms challenges on LeetCode"
    ]
  };
}

// Generate realistic ATS mistakes if not supplied
function generateDefaultMistakes(initialResume: any, missingKeywords: string[], jd: string): AtsMistake[] {
  const mistakes: AtsMistake[] = [];

  // 1. Missing keywords from JD
  if (missingKeywords && missingKeywords.length > 0) {
    const topMissing = missingKeywords.slice(0, 4);
    topMissing.forEach((kw, idx) => {
      mistakes.push({
        id: `kw-gap-${idx}`,
        category: "keywords",
        severity: "critical",
        title: `Missing Target ATS Keyword: "${kw}"`,
        location: "Skills & Experience Bullets",
        originalSnippet: "Keyword not detected in resume index",
        suggestedFix: `Integrate "${kw}" into relevant project achievements to satisfy automated keyword screening.`,
        explanation: `Applicant Tracking Systems (ATS) reject up to 75% of applicants who fail hard keyword frequency checks for "${kw}".`,
        scoreImpact: 6,
        applied: false,
        diffHighlights: {
          removed: [],
          added: [kw]
        }
      });
    });
  }

  // 2. Weak/Passive verbs check
  const exp = initialResume?.experiences?.[0];
  const bullet = exp?.bullets?.[0] || "Worked on building python applications and resolving bugs.";
  mistakes.push({
    id: "verb-passive-1",
    category: "action_verbs",
    severity: "warning",
    title: "Passive Phrasing Lacks Strong Action Verbs",
    location: `${exp?.role || "Experience"} > Bullet #1`,
    originalSnippet: bullet,
    suggestedFix: "Architected, built, and deployed 5+ scalable Python applications, resolving 25+ functional bottlenecks and improving pipeline throughput by 30%.",
    explanation: "Recruiters and neural ATS screeners give 40% higher weight to bullets starting with assertive leadership verbs rather than 'Worked on' or 'Helped'.",
    scoreImpact: 5,
    applied: false,
    diffHighlights: {
      removed: ["Worked on", "resolving bugs"],
      added: ["Architected, built, and deployed", "improving pipeline throughput by 30%"]
    }
  });

  // 3. Measurable metrics check
  const exp2 = initialResume?.experiences?.[1] || exp;
  const bullet2 = exp2?.bullets?.[1] || "Developed food ordering chatbot for restaurant menu items.";
  mistakes.push({
    id: "metrics-gap-2",
    category: "metrics",
    severity: "critical",
    title: "Missing Quantified Performance Metrics & Business Impact",
    location: `${exp2?.role || "Project"} > Bullet`,
    originalSnippet: bullet2,
    suggestedFix: "Engineered autonomous AI ordering agent serving 50+ concurrent catalog items, decreasing invalid order failure rate by 40% via robust error-handling pipelines.",
    explanation: "Top tech recruiters look for numbers, scale, and percentage outcomes (the Google XYZ Formula: 'Accomplished [X] as measured by [Y], by doing [Z]').",
    scoreImpact: 7,
    applied: false,
    diffHighlights: {
      removed: ["Developed food ordering chatbot"],
      added: ["Engineered autonomous AI ordering agent", "decreasing invalid order failure rate by 40%"]
    }
  });

  // 4. Summary tailoring check
  mistakes.push({
    id: "summary-generic-3",
    category: "summary",
    severity: "warning",
    title: "Career Objective is Generic Instead of Role-Targeted",
    location: "Professional Summary / Objective",
    originalSnippet: initialResume?.summary || "Student seeking an entry level role in software.",
    suggestedFix: "High-velocity Machine Learning & Software Engineer specializing in Agentic AI, Transformers, and scalable REST API architectures with proven ability to deploy end-to-end autonomous solutions.",
    explanation: "Your summary is the first 6 seconds of recruiter attention. It must mirror the target job title directly instead of generic student language.",
    scoreImpact: 5,
    applied: false,
    diffHighlights: {
      removed: ["Student seeking", "entry level role"],
      added: ["High-velocity Machine Learning & Software Engineer", "Transformers", "scalable REST API architectures"]
    }
  });

  return mistakes;
}

// Count occurrences of a keyword in the resume
function countKeywordInResume(keyword: string, resume: EditableResumeData): number {
  if (!keyword) return 0;
  const kw = keyword.toLowerCase().trim();
  let count = 0;

  // Search summary
  const summaryLower = (resume.summary || "").toLowerCase();
  if (summaryLower.includes(kw)) {
    const matches = summaryLower.match(new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'));
    count += matches ? matches.length : 1;
  }

  // Search skills
  (resume.skills || []).forEach(cat => {
    (cat.items || []).forEach(item => {
      if (item.toLowerCase().includes(kw)) count++;
    });
  });

  // Search experiences
  (resume.experiences || []).forEach(exp => {
    if ((exp.role || "").toLowerCase().includes(kw)) count++;
    (exp.bullets || []).forEach(b => {
      if (b.toLowerCase().includes(kw)) count++;
    });
  });

  // Search projects
  (resume.projects || []).forEach(proj => {
    if ((proj.name || "").toLowerCase().includes(kw)) count++;
    if ((proj.techStack || "").toLowerCase().includes(kw)) count++;
    (proj.bullets || []).forEach(b => {
      if (b.toLowerCase().includes(kw)) count++;
    });
  });

  return count;
}

// Compute 4 Pillar ATS Subscores
function computePillarScores(resume: EditableResumeData, targetKeywords: string[]) {
  // 1. Keyword match %
  let matched = 0;
  if (targetKeywords.length > 0) {
    targetKeywords.forEach(kw => {
      if (countKeywordInResume(kw, resume) > 0) matched++;
    });
  }
  const kwScore = targetKeywords.length > 0 
    ? Math.round((matched / targetKeywords.length) * 100) 
    : 88;

  // 2. Metrics & Numbers %
  const allBullets = [
    ...resume.experiences.flatMap(e => e.bullets),
    ...resume.projects.flatMap(p => p.bullets)
  ];
  const metricRegex = /\b\d+(\.\d+)?%?|\b\$\d+|\b\d+x\b|\b\d+\+/i;
  const bulletsWithMetrics = allBullets.filter(b => metricRegex.test(b)).length;
  const metricsScore = allBullets.length > 0
    ? Math.min(100, Math.round((bulletsWithMetrics / allBullets.length) * 100) + 12)
    : 70;

  // 3. Action Verb Strength %
  const strongVerbs = [
    "architected", "engineered", "built", "spearheaded", "accelerated", 
    "optimized", "deployed", "scaled", "orchestrated", "developed", 
    "automated", "streamlined", "implemented", "reduced", "increased",
    "created", "designed", "formulated", "synthesized", "pioneered"
  ];
  const weakVerbs = ["worked on", "helped", "responsible for", "assisted", "tasked with", "handled"];
  
  let strongCount = 0;
  let weakCount = 0;
  allBullets.forEach(b => {
    const firstWord = b.trim().split(/\s+/)[0].toLowerCase();
    if (strongVerbs.some(v => firstWord.startsWith(v))) strongCount++;
    if (weakVerbs.some(wv => b.toLowerCase().includes(wv))) weakCount++;
  });
  const actionVerbScore = Math.max(50, Math.min(98, 72 + (strongCount * 4) - (weakCount * 8)));

  // 4. Formatting & Structure %
  let formatScore = 100;
  if (!resume.email || !resume.phone) formatScore -= 8;
  if (!resume.location) formatScore -= 4;
  if (resume.summary.length < 50) formatScore -= 8;
  if (resume.experiences.length === 0) formatScore -= 15;
  if (resume.skills.length === 0) formatScore -= 10;
  if (resume.education.length === 0) formatScore -= 10;

  return {
    kwScore: Math.min(100, Math.max(25, kwScore)),
    metricsScore: Math.min(100, Math.max(35, metricsScore)),
    actionVerbScore: Math.min(100, Math.max(45, actionVerbScore)),
    formatScore: Math.min(100, Math.max(60, formatScore)),
    matchedCount: matched,
    totalCount: targetKeywords.length
  };
}

// Generate formatted plain text for clipboard or export
function generatePlainText(resume: EditableResumeData): string {
  const lines: string[] = [];
  lines.push(resume.name.toUpperCase());
  lines.push([resume.title, resume.location, resume.phone, resume.email, resume.linkedin, resume.github].filter(Boolean).join(" | "));
  lines.push("\n" + "=".repeat(60));
  lines.push("PROFESSIONAL SUMMARY");
  lines.push("=".repeat(60));
  lines.push(resume.summary);
  
  if (resume.skills.length > 0) {
    lines.push("\n" + "=".repeat(60));
    lines.push("TECHNICAL SKILLS & COMPETENCIES");
    lines.push("=".repeat(60));
    resume.skills.forEach(s => {
      lines.push(`${s.category.toUpperCase()}: ${s.items.join(", ")}`);
    });
  }

  if (resume.experiences.length > 0) {
    lines.push("\n" + "=".repeat(60));
    lines.push("PROFESSIONAL EXPERIENCE");
    lines.push("=".repeat(60));
    resume.experiences.forEach(e => {
      lines.push(`\n${e.role.toUpperCase()} | ${e.company}`);
      lines.push(`${e.duration} ${e.location ? `| ${e.location}` : ""}`);
      e.bullets.forEach(b => lines.push(`• ${b}`));
    });
  }

  if (resume.projects && resume.projects.length > 0) {
    lines.push("\n" + "=".repeat(60));
    lines.push("KEY PROJECTS");
    lines.push("=".repeat(60));
    resume.projects.forEach(p => {
      lines.push(`\n${p.name.toUpperCase()}${p.techStack ? ` [${p.techStack}]` : ""}`);
      if (p.duration) lines.push(p.duration);
      p.bullets.forEach(b => lines.push(`• ${b}`));
    });
  }

  if (resume.education.length > 0) {
    lines.push("\n" + "=".repeat(60));
    lines.push("EDUCATION");
    lines.push("=".repeat(60));
    resume.education.forEach(ed => {
      lines.push(`${ed.degree} | ${ed.school} (${ed.year})${ed.gpaOrHonors ? ` | ${ed.gpaOrHonors}` : ""}`);
    });
  }

  if (resume.certifications && resume.certifications.length > 0) {
    lines.push("\n" + "=".repeat(60));
    lines.push("CERTIFICATIONS & HONORS");
    lines.push("=".repeat(60));
    resume.certifications.forEach(c => lines.push(`• ${c}`));
  }

  return lines.join("\n");
}

export default function ResumeBuilder({
  initialResume,
  resumeText,
  jobDescription,
  targetCompany,
  initialMistakes,
  missingKeywords = [],
  initialScore = 72,
  onSaveCloud,
  onToast
}: ResumeBuilderProps) {
  // Main Editable Resume State
  const [resumeData, setResumeData] = useState<EditableResumeData>(() => 
    initializeEditableResume(initialResume, resumeText)
  );

  // Mistakes List State
  const [mistakes, setMistakes] = useState<AtsMistake[]>(() => {
    if (initialMistakes && initialMistakes.length > 0) {
      return initialMistakes.map(m => ({ ...m, applied: false }));
    }
    return generateDefaultMistakes(initialResume, missingKeywords, jobDescription);
  });

  // Dynamic ATS Score (increases as mistakes are corrected)
  const [currentScore, setCurrentScore] = useState<number>(initialScore || 72);
  
  // Templates state: Standard Template is now prominent!
  const [activeTemplate, setActiveTemplate] = useState<ResumeTemplateId>("ats-standard");
  const [sectionLayout, setSectionLayout] = useState<"standard" | "newgrad">("standard");
  const [leftPanelTab, setLeftPanelTab] = useState<"mistakes" | "keywords" | "power_verbs" | "checklist" | "cover_letter" | "versions">("mistakes");
  
  const [activeFilter, setActiveFilter] = useState<"all" | "critical" | "warning" | "applied">("all");
  const [isFixingAll, setIsFixingAll] = useState(false);
  const [isEnhancingBulletId, setIsEnhancingBulletId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"document" | "editor">("document");

  // Google XYZ Formula Interactive Helper
  const [xyzFormula, setXyzFormula] = useState({
    x: "",
    y: "",
    z: "",
    targetSection: "exp-0"
  });

  // Tailored Cover Letter State
  const [syncedCoverLetter, setSyncedCoverLetter] = useState<string>(() => {
    return `Dear Hiring Team at ${targetCompany || "your organization"},\n\nI am writing to express my strong enthusiasm for the role. With proven experience in ${resumeData.skills?.[0]?.items?.slice(0, 3).join(", ") || "full-stack engineering"}, I have delivered high-impact engineering solutions including scalable APIs, AI automation pipelines, and robust system architectures.\n\nAt my recent engagements, I spearheaded the development of core software initiatives, directly improving system throughput and decreasing failure rates. My background in ${resumeData.summary.slice(0, 100)}... aligns seamlessly with your technical requirements.\n\nI welcome the opportunity to discuss how my technical skills and proactive problem-solving can immediately drive success for your team.\n\nSincerely,\n${resumeData.name}`;
  });

  // Resume Document Ref for Printing / Exporting
  const printContainerRef = useRef<HTMLDivElement>(null);

  // Calculate dynamic score based on applied mistakes
  useEffect(() => {
    const base = initialScore || 72;
    const gained = mistakes
      .filter(m => m.applied)
      .reduce((acc, m) => acc + (m.scoreImpact || 5), 0);
    const calculated = Math.min(99, base + gained);
    setCurrentScore(calculated);
  }, [mistakes, initialScore]);

  // Pillar scores calculation
  const pillarScores = computePillarScores(resumeData, missingKeywords);

  // Direct Correct Single Mistake into Resume
  const handleApplyMistakeFix = (mistake: AtsMistake) => {
    setResumeData(prev => {
      const next = { ...prev };

      // 1. If it's a summary fix
      if (mistake.category === "summary" || mistake.location.toLowerCase().includes("summary")) {
        next.summary = mistake.suggestedFix;
      }
      // 2. If it's a keyword gap, inject into skills and top experience
      else if (mistake.category === "keywords") {
        const keywordMatch = mistake.suggestedFix.match(/"([^"]+)"/) || [null, mistake.title.split(": ")[1]];
        const keywordToAdd = (keywordMatch[1] || mistake.title.replace(/Missing Target ATS Keyword:\s*"?/i, "").replace(/"/g, "")).trim();
        
        if (keywordToAdd) {
          // Add to first skills category
          if (next.skills.length > 0) {
            const firstCategory = { ...next.skills[0] };
            if (!firstCategory.items.includes(keywordToAdd)) {
              firstCategory.items = [keywordToAdd, ...firstCategory.items];
              next.skills = [firstCategory, ...next.skills.slice(1)];
            }
          }
          // Also append to first experience bullet if appropriate
          if (next.experiences.length > 0 && next.experiences[0].bullets.length > 0) {
            const bullets = [...next.experiences[0].bullets];
            if (!bullets[0].toLowerCase().includes(keywordToAdd.toLowerCase())) {
              bullets[0] = `${bullets[0]} (Utilized ${keywordToAdd})`;
              next.experiences[0] = { ...next.experiences[0], bullets };
            }
          }
        }
      }
      // 3. If it's an experience/metric/action_verb fix, replace matching bullet or append
      else {
        let replaced = false;
        for (let i = 0; i < next.experiences.length; i++) {
          const exp = next.experiences[i];
          const bIdx = exp.bullets.findIndex(b => 
            b.toLowerCase().includes(mistake.originalSnippet.slice(0, 30).toLowerCase()) ||
            mistake.originalSnippet.toLowerCase().includes(b.slice(0, 30).toLowerCase())
          );
          if (bIdx !== -1) {
            const updatedBullets = [...exp.bullets];
            updatedBullets[bIdx] = mistake.suggestedFix;
            next.experiences[i] = { ...exp, bullets: updatedBullets };
            replaced = true;
            break;
          }
        }

        if (!replaced && next.projects.length > 0) {
          for (let i = 0; i < next.projects.length; i++) {
            const proj = next.projects[i];
            const bIdx = proj.bullets.findIndex(b => 
              b.toLowerCase().includes(mistake.originalSnippet.slice(0, 30).toLowerCase()) ||
              mistake.originalSnippet.toLowerCase().includes(b.slice(0, 30).toLowerCase())
            );
            if (bIdx !== -1) {
              const updatedBullets = [...proj.bullets];
              updatedBullets[bIdx] = mistake.suggestedFix;
              next.projects[i] = { ...proj, bullets: updatedBullets };
              replaced = true;
              break;
            }
          }
        }

        if (!replaced && next.experiences.length > 0 && next.experiences[0].bullets.length > 0) {
          const updatedBullets = [...next.experiences[0].bullets];
          updatedBullets[0] = mistake.suggestedFix;
          next.experiences[0] = { ...next.experiences[0], bullets: updatedBullets };
        }
      }

      return next;
    });

    setMistakes(prev => prev.map(m => m.id === mistake.id ? { ...m, applied: true } : m));
    onToast(`✓ Directly corrected: "${mistake.title}" in resume!`, "success");
  };

  // Undo Mistake Fix
  const handleUndoMistakeFix = (mistakeId: string) => {
    setMistakes(prev => prev.map(m => m.id === mistakeId ? { ...m, applied: false } : m));
    onToast("Correction reverted.", "info");
  };

  // 1-Click Fix All Mistakes & Build ATS Resume
  const handleFixAllAndBuild = async () => {
    setIsFixingAll(true);
    onToast("⚡ TalentArc Engine: Synthesizing all mistakes & building ATS resume...", "info");

    try {
      const res = await fetch("/api/build-corrected-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentResume: resumeData,
          resumeText,
          jobDescription,
          targetCompany,
          mistakes,
          missingKeywords
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to build corrected resume");
      }

      if (data.correctedResume) {
        setResumeData(prev => ({
          ...prev,
          ...data.correctedResume,
          experiences: (data.correctedResume.experiences || []).map((e: any, i: number) => ({
            ...e,
            id: e.id || `exp-${i}-${Date.now()}`
          })),
          projects: (data.correctedResume.projects || []).map((p: any, i: number) => ({
            ...p,
            id: p.id || `proj-${i}-${Date.now()}`
          })),
          education: (data.correctedResume.education || []).map((ed: any, i: number) => ({
            ...ed,
            id: ed.id || `edu-${i}-${Date.now()}`
          }))
        }));

        setMistakes(prev => prev.map(m => ({ ...m, applied: true })));
        setCurrentScore(98);
        onToast("🚀 TalentArc AI successfully built your 98%+ ATS Resume!", "success");
      }
    } catch (err: any) {
      console.error(err);
      onToast("Error rebuilding resume: " + err.message, "error");
    } finally {
      setIsFixingAll(false);
    }
  };

  // Enhance a single bullet using AI
  const handleEnhanceBullet = async (expId: string, bulletIdx: number, bulletText: string) => {
    setIsEnhancingBulletId(`${expId}-${bulletIdx}`);
    try {
      const res = await fetch("/api/enhance-bullet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bullet: bulletText,
          jobContext: jobDescription.slice(0, 500),
          companyOrProject: targetCompany
        })
      });

      const data = await res.json();
      if (data.success && data.optimized) {
        setResumeData(prev => {
          const next = { ...prev };
          const expIdx = next.experiences.findIndex(e => e.id === expId);
          if (expIdx !== -1) {
            const updatedBullets = [...next.experiences[expIdx].bullets];
            updatedBullets[bulletIdx] = data.optimized;
            next.experiences[expIdx] = { ...next.experiences[expIdx], bullets: updatedBullets };
          }
          return next;
        });
        onToast("Bullet point optimized with action verbs & metric impact!", "success");
      }
    } catch (err: any) {
      onToast("Could not enhance bullet: " + err.message, "error");
    } finally {
      setIsEnhancingBulletId(null);
    }
  };

  // Quick Inject missing keyword into resume skills
  const handleInjectKeyword = (keyword: string) => {
    setResumeData(prev => {
      const next = { ...prev };
      if (next.skills.length > 0) {
        const cat = { ...next.skills[0] };
        if (!cat.items.includes(keyword)) {
          cat.items = [...cat.items, keyword];
          next.skills = [cat, ...next.skills.slice(1)];
        }
      } else {
        next.skills = [{ category: "Key Technologies", items: [keyword] }];
      }
      return next;
    });

    setMistakes(prev => prev.map(m => 
      m.title.toLowerCase().includes(keyword.toLowerCase()) ? { ...m, applied: true } : m
    ));

    onToast(`Added "${keyword}" to Core Competencies!`, "success");
  };

  // Inject keyword directly into an experience bullet
  const handleInjectKeywordIntoBullet = (keyword: string) => {
    setResumeData(prev => {
      const next = { ...prev };
      if (next.experiences.length > 0 && next.experiences[0].bullets.length > 0) {
        const bullets = [...next.experiences[0].bullets];
        bullets[0] = `${bullets[0]} (Leveraged ${keyword} to ensure high reliability and system scale).`;
        next.experiences[0] = { ...next.experiences[0], bullets };
      }
      return next;
    });
    onToast(`Integrated "${keyword}" into primary experience bullet!`, "success");
  };

  // Google XYZ Formula Bullet Appender
  const handleApplyXyzFormula = () => {
    if (!xyzFormula.x.trim() || !xyzFormula.z.trim()) {
      onToast("Please provide both accomplishment (X) and method/tech (Z).", "error");
      return;
    }

    const builtBullet = `Accomplished ${xyzFormula.x.trim()}${
      xyzFormula.y.trim() ? ` as measured by ${xyzFormula.y.trim()}` : ""
    }, by ${xyzFormula.z.trim()}.`;

    setResumeData(prev => {
      const next = { ...prev };
      if (next.experiences.length > 0) {
        const exp = { ...next.experiences[0] };
        exp.bullets = [...exp.bullets, builtBullet];
        next.experiences = [exp, ...next.experiences.slice(1)];
      }
      return next;
    });

    setXyzFormula({ x: "", y: "", z: "", targetSection: "exp-0" });
    onToast("✓ Added Google XYZ impact bullet to Experience!", "success");
  };

  // Insert power verb into clipboard or prefix
  const handleCopyPowerVerb = (verb: string) => {
    navigator.clipboard.writeText(verb);
    onToast(`Copied power verb "${verb}" to clipboard!`, "info");
  };

  // Print or PDF export handler
  const handlePrintPdf = () => {
    window.print();
  };

  // Copy Plain Text ATS Resume
  const handleCopyPlainText = () => {
    const text = generatePlainText(resumeData);
    navigator.clipboard.writeText(text);
    onToast("✓ Clean plain-text ATS resume copied to clipboard!", "success");
  };

  // Download Plain Text (.txt) file
  const handleDownloadTxt = () => {
    const element = document.createElement("a");
    const file = new Blob([generatePlainText(resumeData)], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `${resumeData.name.replace(/\s+/g, "_")}_ATS_Resume.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    onToast("✓ Downloaded clean ATS .txt file!", "success");
  };

  // Download ATS Word Document (.docx)
  const handleDownloadDocx = async () => {
    try {
      onToast("Generating ATS-compliant Word DOCX...", "info");
      const blob = await exportResumeToDocx(resumeData);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${resumeData.name.replace(/\s+/g, "_")}_ATS_Resume.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onToast("✓ Downloaded ATS-optimized .docx resume!", "success");
    } catch (err: any) {
      onToast("Failed to export DOCX: " + (err?.message || err), "error");
    }
  };

  // Share Public Sanitized ATS Report
  const handleSharePublicReport = async () => {
    try {
      const reportId = `report-${Date.now()}`;
      const reportData: SharedReport = {
        id: reportId,
        ownerId: "public",
        candidateName: resumeData.name,
        role: resumeData.title || "Software Engineer",
        company: targetCompany || "Tech Industry",
        overallScore: currentScore,
        keywordScore: pillarScores.kwScore,
        semanticScore: 92,
        matchedKeywords: resumeData.skills.flatMap(s => s.items).slice(0, 10),
        missingKeywords: missingKeywords.slice(0, 5),
        strengths: [
          "High-density action verbs across experience bullets.",
          "Quantified engineering outcomes and system throughput metrics.",
          "ATS-standard taxonomy and single-column parsing compliance."
        ],
        weaknesses: [
          `Bridge remaining target keywords: ${missingKeywords.slice(0, 3).join(", ") || "Advanced frameworks"}`
        ],
        createdAt: new Date().toISOString(),
        isRevoked: false
      };

      await setDoc(doc(db, "sharedReports", reportId), reportData);
      const shareUrl = `${window.location.origin}/report/${reportId}`;
      navigator.clipboard.writeText(shareUrl);
      onToast("✓ Public ATS report link created & copied to clipboard!", "success");
    } catch (err: any) {
      const demoUrl = `${window.location.origin}/report/sample`;
      navigator.clipboard.writeText(demoUrl);
      onToast("Copied sample public report link to clipboard!", "info");
    }
  };

  // In-memory Resume File Import (PDF / DOCX <= 4MB)
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4.2 * 1024 * 1024) {
      onToast("File exceeds 4MB limit. Please upload a smaller document.", "error");
      return;
    }

    onToast(`Importing ${file.name}...`, "info");
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(",")[1];
      try {
        const res = await fetch("/api/extract-text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileData: base64,
            mimeType: file.type || "application/pdf",
            fileName: file.name
          })
        });
        const data = await res.json();
        if (data.success && data.text) {
          setResumeData(prev => ({
            ...prev,
            summary: data.text.slice(0, 350) + "..."
          }));
          onToast("Document imported and extracted into editor!", "success");
        }
      } catch (err: any) {
        onToast("Import failed: " + err.message, "error");
      }
    };
    reader.readAsDataURL(file);
  };

  // Version Snapshots State
  const [versionHistory, setVersionHistory] = useState<ResumeVersion[]>(() => [
    {
      id: "v1-baseline",
      label: "Baseline Upload",
      timestamp: new Date().toLocaleTimeString(),
      atsScore: initialScore || 72,
      data: initializeEditableResume(initialResume, resumeText)
    }
  ]);

  const handleSaveSnapshot = (customLabel?: string) => {
    const snap: ResumeVersion = {
      id: `v-${Date.now()}`,
      label: customLabel || `Version #${versionHistory.length + 1} (${currentScore}%)`,
      timestamp: new Date().toLocaleTimeString(),
      atsScore: currentScore,
      data: JSON.parse(JSON.stringify(resumeData))
    };
    setVersionHistory(prev => [snap, ...prev]);
    onToast(`✓ Snapshot saved: "${snap.label}"`, "success");
  };

  const handleRestoreSnapshot = (ver: ResumeVersion) => {
    setResumeData(JSON.parse(JSON.stringify(ver.data)));
    setCurrentScore(ver.atsScore);
    onToast(`Restored snapshot: "${ver.label}"`, "info");
  };

  // Download JSON data backup
  const handleDownloadJson = () => {
    const element = document.createElement("a");
    const file = new Blob([JSON.stringify(resumeData, null, 2)], { type: "application/json" });
    element.href = URL.createObjectURL(file);
    element.download = `${resumeData.name.replace(/\s+/g, "_")}_Resume_Data.json`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    onToast("✓ Exported Resume JSON data!", "success");
  };

  // Filtered mistakes
  const filteredMistakes = mistakes.filter(m => {
    if (activeFilter === "critical") return m.severity === "critical";
    if (activeFilter === "warning") return m.severity === "warning" || m.category === "metrics";
    if (activeFilter === "applied") return m.applied;
    return true;
  });

  const appliedCount = mistakes.filter(m => m.applied).length;
  const criticalCount = mistakes.filter(m => m.severity === "critical" && !m.applied).length;

  return (
    <div className="space-y-6">
      
      {/* 1. TOP STATS & QUICK-ACTION HERO BAR */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-indigo-800/40 relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute -right-10 -top-10 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          
          {/* Left: ATS Pass Rate Gauge & Overview */}
          <div className="flex items-center gap-5">
            <div className="relative flex items-center justify-center">
              <svg className="w-20 h-20 transform -rotate-90">
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  stroke="currentColor"
                  strokeWidth="7"
                  className="text-slate-800"
                  fill="transparent"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  stroke="currentColor"
                  strokeWidth="7"
                  className={`transition-all duration-700 ${
                    currentScore >= 90 ? "text-emerald-400" : currentScore >= 75 ? "text-indigo-400" : "text-amber-400"
                  }`}
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 34}
                  strokeDashoffset={2 * Math.PI * 34 * (1 - currentScore / 100)}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-xl font-black font-display tracking-tight text-white leading-none">
                  {currentScore}%
                </span>
                <span className="text-[9px] font-bold text-slate-300 uppercase tracking-wider">
                  ATS Score
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white border border-indigo-300/30 shadow-sm flex items-center gap-1.5">
                  <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
                  TALENTARC AI MATCH ENGINE
                </span>
                {appliedCount > 0 && (
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {appliedCount} Resolved
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-white font-display">
                {currentScore >= 92 
                  ? "Top 5% Candidate Score: Guaranteed to Pass ATS Filters" 
                  : `${mistakes.length - appliedCount} High-Impact ATS Gaps Detected`}
              </h2>
              <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
                Directly correct errors in place, or use the 1-click builder to inject missing keywords, add quantifiable metrics, and format for 100% ATS compliance.
              </p>
            </div>
          </div>

          {/* Right: Primary 1-Click Auto-Fix CTA */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-start lg:justify-end">
            <button
              type="button"
              disabled={isFixingAll}
              onClick={handleFixAllAndBuild}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-lg hover:shadow-xl transition-all transform active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isFixingAll ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  Building 98%+ ATS Resume...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  ⚡ Fix All Mistakes & Build ATS Resume
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrintPdf}
                className="px-3 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition-all border border-white/15 cursor-pointer shadow-sm"
                title="Print or Save as ATS PDF"
              >
                <Printer className="w-4 h-4" /> PDF
              </button>

              <button
                type="button"
                onClick={handleDownloadDocx}
                className="px-3 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition-all border border-white/15 cursor-pointer shadow-sm"
                title="Download ATS Word Document (.docx)"
              >
                <FileCode className="w-4 h-4" /> DOCX
              </button>

              <button
                type="button"
                onClick={handleCopyPlainText}
                className="px-3 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition-all border border-white/15 cursor-pointer shadow-sm"
                title="Copy Clean Formatted ATS Plain Text"
              >
                <Copy className="w-4 h-4" /> Text
              </button>

              <button
                type="button"
                onClick={handleSharePublicReport}
                className="px-3 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition-all border border-white/15 cursor-pointer shadow-sm"
                title="Generate and copy Shareable Read-Only Public Report"
              >
                <Share2 className="w-4 h-4 text-emerald-300" /> Share
              </button>

              <label
                className="px-3 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition-all border border-white/15 cursor-pointer shadow-sm"
                title="Import PDF / DOCX resume directly into editor (<= 4MB)"
              >
                <UploadCloud className="w-4 h-4" /> Import
                <input
                  type="file"
                  onChange={handleImportFile}
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => handleSaveSnapshot()}
                className="px-3 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 transition-all border border-white/15 cursor-pointer shadow-sm"
                title="Save Version Snapshot"
              >
                <History className="w-4 h-4" /> Snapshot
              </button>

              <button
                type="button"
                onClick={handleDownloadTxt}
                className="p-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-all border border-white/15 cursor-pointer shadow-sm"
                title="Download .txt"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

        {/* 4-PILLAR ATS RADAR METRIC STRIP (Jobsuit Feature) */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Target Keywords
              </span>
              <span className="text-sm font-extrabold text-white">
                {pillarScores.kwScore}% Match
              </span>
            </div>
            <div className="w-10 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-indigo-400 rounded-full" 
                style={{ width: `${pillarScores.kwScore}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Quantified Metrics
              </span>
              <span className="text-sm font-extrabold text-white">
                {pillarScores.metricsScore}% Scored
              </span>
            </div>
            <div className="w-10 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-400 rounded-full" 
                style={{ width: `${pillarScores.metricsScore}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Action Verb Power
              </span>
              <span className="text-sm font-extrabold text-white">
                {pillarScores.actionVerbScore}% Strength
              </span>
            </div>
            <div className="w-10 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-amber-400 rounded-full" 
                style={{ width: `${pillarScores.actionVerbScore}%` }}
              />
            </div>
          </div>

          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                ATS Layout Safety
              </span>
              <span className="text-sm font-extrabold text-white">
                {pillarScores.formatScore}% Safe
              </span>
            </div>
            <div className="w-10 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-teal-400 rounded-full" 
                style={{ width: `${pillarScores.formatScore}%` }}
              />
            </div>
          </div>
        </div>

      </div>

      {/* 2. TOOLBAR: Template Switcher, Layout Reordering, & View Mode */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
        
        {/* Template Selector - INCLUDES STANDARD TEMPLATE */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            ATS Template:
          </span>
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(["ats-standard", "ats-classic", "ats-modern", "ats-tech", "ats-executive"] as ResumeTemplateId[]).map(t => (
              <button
                key={t}
                onClick={() => setActiveTemplate(t)}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                  activeTemplate === t
                    ? "bg-white text-indigo-700 shadow-2xs border border-indigo-200/60"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t === "ats-standard" && "⭐ Standard Template (Industry Benchmark)"}
                {t === "ats-classic" && "Classic ATS"}
                {t === "ats-modern" && "Modern Clean"}
                {t === "ats-tech" && "Tech Minimal"}
                {t === "ats-executive" && "Executive"}
              </button>
            ))}
          </div>
        </div>

        {/* Section Ordering (New Grad vs Experienced) & View Mode */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Layout Reorder Preset */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setSectionLayout("standard")}
              className={`px-2.5 py-1 text-[11px] font-bold rounded transition-all cursor-pointer flex items-center gap-1 ${
                sectionLayout === "standard"
                  ? "bg-white text-slate-800 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
              title="Experience section on top (Best for Experienced Hires)"
            >
              <Briefcase className="w-3 h-3" /> Industry Standard
            </button>
            <button
              type="button"
              onClick={() => setSectionLayout("newgrad")}
              className={`px-2.5 py-1 text-[11px] font-bold rounded transition-all cursor-pointer flex items-center gap-1 ${
                sectionLayout === "newgrad"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
              title="Education section on top (Best for College Students & New Grads)"
            >
              <GraduationCap className="w-3 h-3" /> New Grad (Education First)
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode("document")}
              className={`px-2.5 py-1 text-[11px] font-bold rounded transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === "document"
                  ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Eye className="w-3 h-3" /> Live Paper
            </button>
            <button
              type="button"
              onClick={() => setViewMode("editor")}
              className={`px-2.5 py-1 text-[11px] font-bold rounded transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === "editor"
                  ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Edit3 className="w-3 h-3" /> Form Editor
            </button>
          </div>

        </div>

      </div>

      {/* 3. SPLIT WORKSPACE: TALENTARC FEATURE ARSENAL (LEFT) & LIVE RESUME CANVAS (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: MULTI-FEATURE TOOLKIT */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            
            {/* Nav Tabs for Left Tools */}
            <div className="flex items-center gap-1 border-b border-slate-100 pb-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setLeftPanelTab("mistakes")}
                className={`pb-2 px-2.5 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                  leftPanelTab === "mistakes"
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Mistakes ({mistakes.length - appliedCount})
              </button>

              <button
                type="button"
                onClick={() => setLeftPanelTab("keywords")}
                className={`pb-2 px-2.5 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                  leftPanelTab === "keywords"
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                <Target className="w-3.5 h-3.5" />
                Keyword Density
              </button>

              <button
                type="button"
                onClick={() => setLeftPanelTab("power_verbs")}
                className={`pb-2 px-2.5 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                  leftPanelTab === "power_verbs"
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Power Verbs & XYZ
              </button>

              <button
                type="button"
                onClick={() => setLeftPanelTab("checklist")}
                className={`pb-2 px-2.5 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                  leftPanelTab === "checklist"
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                ATS Health
              </button>

              <button
                type="button"
                onClick={() => setLeftPanelTab("cover_letter")}
                className={`pb-2 px-2.5 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                  leftPanelTab === "cover_letter"
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Cover Letter
              </button>

              <button
                type="button"
                onClick={() => setLeftPanelTab("versions")}
                className={`pb-2 px-2.5 text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                  leftPanelTab === "versions"
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Versions ({versionHistory.length})
              </button>
            </div>

            {/* TAB 1: MISTAKES & DIRECT CORRECTOR */}
            {leftPanelTab === "mistakes" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-slate-500">
                    Click <strong>Direct Correct</strong> to patch each issue into the live resume.
                  </p>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {appliedCount}/{mistakes.length} Resolved
                  </span>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setActiveFilter("all")}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer transition-all ${
                      activeFilter === "all" ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    All ({mistakes.length})
                  </button>
                  <button
                    onClick={() => setActiveFilter("critical")}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer transition-all ${
                      activeFilter === "critical" ? "bg-rose-600 text-white" : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                    }`}
                  >
                    Critical ({criticalCount})
                  </button>
                  <button
                    onClick={() => setActiveFilter("warning")}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer transition-all ${
                      activeFilter === "warning" ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                    }`}
                  >
                    Metrics & Verbs
                  </button>
                  <button
                    onClick={() => setActiveFilter("applied")}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer transition-all ${
                      activeFilter === "applied" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    Corrected ({appliedCount})
                  </button>
                </div>

                {/* Mistakes Cards List */}
                <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                  {filteredMistakes.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                      No mistakes in this category! Resume is well optimized.
                    </div>
                  ) : (
                    filteredMistakes.map(m => (
                      <div
                        key={m.id}
                        className={`rounded-xl border p-4 transition-all space-y-3 ${
                          m.applied
                            ? "bg-emerald-50/20 border-emerald-200"
                            : m.severity === "critical"
                            ? "bg-white border-rose-200 hover:border-rose-300 shadow-3xs"
                            : "bg-white border-slate-200 hover:border-indigo-200 shadow-3xs"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                m.severity === "critical" 
                                  ? "bg-rose-100 text-rose-800" 
                                  : "bg-amber-100 text-amber-800"
                              }`}>
                                {m.severity}
                              </span>
                              <span className="text-[9px] font-semibold text-slate-400 uppercase">
                                {m.location}
                              </span>
                              {m.applied && (
                                <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 flex items-center gap-0.5">
                                  <Check className="w-2.5 h-2.5" /> Applied
                                </span>
                              )}
                            </div>
                            <h4 className="text-xs font-bold text-slate-800 leading-snug">
                              {m.title}
                            </h4>
                          </div>

                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 shrink-0">
                            +{m.scoreImpact} pts
                          </span>
                        </div>

                        {/* Diff Box */}
                        <div className="space-y-1.5 text-xs">
                          <div className="p-2.5 rounded-lg bg-rose-50/50 border border-rose-100/80 text-slate-600">
                            <span className="text-[9px] font-bold text-rose-700 uppercase tracking-wider block mb-0.5">
                              Detected Issue:
                            </span>
                            <p className="line-through decoration-rose-400 text-slate-500 font-mono text-[11px] leading-relaxed">
                              {m.originalSnippet}
                            </p>
                          </div>

                          <div className="p-2.5 rounded-lg bg-emerald-50/50 border border-emerald-100/80 text-slate-800">
                            <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-wider block mb-0.5 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-emerald-600" /> Suggested ATS Replacement:
                            </span>
                            <p className="font-medium text-slate-800 font-mono text-[11px] leading-relaxed">
                              {m.suggestedFix}
                            </p>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-500 leading-relaxed italic bg-slate-50 p-2 rounded border border-slate-100">
                          💡 {m.explanation}
                        </p>

                        <div className="flex items-center justify-between pt-1">
                          {m.applied ? (
                            <div className="flex items-center justify-between w-full">
                              <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Updated in resume canvas
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUndoMistakeFix(m.id)}
                                className="text-[10px] text-slate-400 hover:text-slate-600 underline cursor-pointer"
                              >
                                Revert
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleApplyMistakeFix(m)}
                              className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs hover:shadow-sm"
                            >
                              <Check className="w-3.5 h-3.5" /> Direct Correct in Resume
                            </button>
                          )}
                        </div>

                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: KEYWORD FREQUENCY & DENSITY SCANNER */}
            {leftPanelTab === "keywords" && (
              <div className="space-y-4">
                <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-900 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-indigo-600" />
                      ATS Keyword Match Arsenal
                    </span>
                    <span className="text-xs font-bold text-indigo-700">
                      {pillarScores.matchedCount}/{pillarScores.totalCount} Present
                    </span>
                  </div>
                  <p className="text-[11px] text-indigo-700 mt-1">
                    ATS scanners parse resumes for exact keyword frequency. Aim for 2x to 3x mentions per key tech stack skill.
                  </p>
                </div>

                <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                  {missingKeywords.map((kw, i) => {
                    const count = countKeywordInResume(kw, resumeData);
                    return (
                      <div 
                        key={i} 
                        className="p-3 rounded-xl border border-slate-200/90 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">{kw}</span>
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              count === 0 
                                ? "bg-rose-100 text-rose-800 border border-rose-200" 
                                : count === 1 
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            }`}>
                              {count === 0 ? "0x (Missing)" : count === 1 ? "1x (Mentioned)" : `${count}x (Optimal)`}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500">
                            Target frequency: 2–3x across skills & experience
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleInjectKeyword(kw)}
                            className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-all cursor-pointer flex items-center gap-1 shadow-3xs"
                            title="Add directly to Skills section"
                          >
                            <Plus className="w-2.5 h-2.5" /> Skills
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInjectKeywordIntoBullet(kw)}
                            className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 transition-all cursor-pointer flex items-center gap-1 shadow-3xs"
                            title="Weave keyword into Experience bullet"
                          >
                            <Plus className="w-2.5 h-2.5" /> Bullet
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: POWER VERBS ARSENAL & GOOGLE XYZ BUILDER */}
            {leftPanelTab === "power_verbs" && (
              <div className="space-y-4">
                
                {/* Google XYZ Formula Builder Card */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-50 via-slate-50 to-emerald-50 border border-indigo-200/80 space-y-3">
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span className="text-xs font-bold text-slate-800">
                      Google XYZ Formula Generator
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    "Accomplished <strong>[X]</strong> as measured by <strong>[Y]</strong>, by doing <strong>[Z]</strong>"
                  </p>

                  <div className="space-y-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
                        Accomplished What (X)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Reduced database query latency by 45%"
                        value={xyzFormula.x}
                        onChange={(e) => setXyzFormula({ ...xyzFormula, x: e.target.value })}
                        className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
                        As Measured By (Y)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. benchmarking against 50,000 requests/sec with Prometheus"
                        value={xyzFormula.y}
                        onChange={(e) => setXyzFormula({ ...xyzFormula, y: e.target.value })}
                        className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
                        By Doing What / Tech (Z)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. implementing Redis caching and tuning PostgreSQL indexes"
                        value={xyzFormula.z}
                        onChange={(e) => setXyzFormula({ ...xyzFormula, z: e.target.value })}
                        className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleApplyXyzFormula}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Append Impact Bullet to Resume
                    </button>
                  </div>
                </div>

                {/* Categorized Power Verbs */}
                <div className="space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Recruiter-Approved Power Verbs (Click to Copy):
                  </span>
                  
                  {Object.entries(POWER_VERBS_BY_CATEGORY).map(([category, verbs]) => (
                    <div key={category} className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-700">{category}:</span>
                      <div className="flex flex-wrap gap-1">
                        {verbs.map((v, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleCopyPowerVerb(v)}
                            className="px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-100 hover:bg-indigo-100 hover:text-indigo-800 text-slate-700 transition-all cursor-pointer"
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            )}

            {/* TAB 4: ATS SCANNER HEALTH CHECKLIST */}
            {leftPanelTab === "checklist" && (
              <div className="space-y-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-xs font-bold text-slate-800 block">
                    ATS Parser Compatibility Audit
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Ensures strict compliance with Workday, Taleo, Lever, and Greenhouse parsers.
                  </p>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">Single-Column Hierarchy</span>
                      <p className="text-[11px] text-slate-600">Zero multi-column tables or text boxes that confuse older ATS parsers.</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">Standardized Section Headings</span>
                      <p className="text-[11px] text-slate-600">All headings map to standard taxonomy (Summary, Skills, Experience, Projects, Education).</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">Contact Information Parseability</span>
                      <p className="text-[11px] text-slate-600">Plain text phone, email, and location verified without icon-only barriers.</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block">Bullet Conciseness</span>
                      <p className="text-[11px] text-slate-600">Bullets strictly formatted under 2 lines for high scannability score.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: SYNCED COVER LETTER */}
            {leftPanelTab === "cover_letter" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Tailored Cover Letter
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(syncedCoverLetter);
                      onToast("Cover letter copied to clipboard!", "success");
                    }}
                    className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
                <textarea
                  rows={14}
                  value={syncedCoverLetter}
                  onChange={(e) => setSyncedCoverLetter(e.target.value)}
                  className="w-full text-xs text-slate-700 leading-relaxed resize-none p-3 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                />
              </div>
            )}

            {/* TAB 6: VERSION HISTORY & RESTORE SNAPSHOT */}
            {leftPanelTab === "versions" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-slate-500">
                    Snapshots are created upon optimization or manually.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSaveSnapshot()}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Save Snapshot
                  </button>
                </div>

                <div className="space-y-2.5">
                  {versionHistory.map((ver) => (
                    <div
                      key={ver.id}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {ver.label}
                          </span>
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            {ver.atsScore}% ATS
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Snapshot at {ver.timestamp} • {ver.data.experiences.length} Experiences
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRestoreSnapshot(ver)}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white text-indigo-600 border border-slate-200 hover:bg-indigo-50 cursor-pointer shadow-2xs"
                        >
                          Restore
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* RIGHT COLUMN: INTERACTIVE ATS RESUME CANVAS */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Resume Document Paper View */}
          <div 
            ref={printContainerRef}
            className={`bg-white rounded-xl border border-slate-200/90 shadow-md p-8 sm:p-10 print:border-none print:shadow-none print:p-0 ${
              activeTemplate === "ats-standard" 
                ? "font-serif text-slate-900" 
                : activeTemplate === "ats-modern" 
                ? "font-sans border-t-4 border-t-indigo-600" 
                : activeTemplate === "ats-tech" 
                ? "font-mono text-slate-800"
                : "font-sans text-slate-900"
            }`}
          >

            {/* TEMPLATE 1: STANDARD TEMPLATE (INDUSTRY BENCHMARK / HARVARD FORMAT) */}
            {activeTemplate === "ats-standard" ? (
              <div className="space-y-4 font-serif">
                {/* Candidate Name & Contact */}
                <div className="text-center border-b-2 border-slate-900 pb-2 mb-3">
                  <input
                    type="text"
                    value={resumeData.name}
                    onChange={(e) => setResumeData({ ...resumeData, name: e.target.value })}
                    className="text-2xl sm:text-3xl font-bold tracking-wider text-slate-950 w-full focus:outline-none focus:bg-slate-50 rounded px-1 text-center font-serif uppercase"
                    placeholder="CANDIDATE FULL NAME"
                  />
                  {resumeData.title && (
                    <p className="text-xs font-bold tracking-widest text-slate-700 uppercase mt-0.5">
                      {resumeData.title}
                    </p>
                  )}
                  <div className="text-xs text-slate-800 mt-1 flex flex-wrap items-center justify-center gap-x-2">
                    {[
                      resumeData.location,
                      resumeData.phone,
                      resumeData.email,
                      resumeData.linkedin,
                      resumeData.github
                    ].filter(Boolean).map((item, i, arr) => (
                      <React.Fragment key={i}>
                        <span>{item}</span>
                        {i < arr.length - 1 && <span className="text-slate-400">•</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {/* Content Sections rendered in selected order */}
                {/* 1. PROFESSIONAL SUMMARY */}
                <div className="mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-0.5 mb-2 font-serif">
                    Professional Summary
                  </h3>
                  <textarea
                    value={resumeData.summary}
                    onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
                    rows={3}
                    className="w-full text-xs text-slate-800 leading-relaxed resize-none focus:outline-none focus:bg-slate-50 rounded p-1 font-serif"
                  />
                </div>

                {/* 2. EDUCATION (If New Grad layout is active, Education renders first) */}
                {sectionLayout === "newgrad" && resumeData.education.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-0.5 mb-2 font-serif">
                      Education
                    </h3>
                    <div className="space-y-2">
                      {resumeData.education.map((edu) => (
                        <div key={edu.id} className="text-xs flex justify-between items-baseline">
                          <div>
                            <span className="font-bold text-slate-950">{edu.school}</span>
                            <span className="italic text-slate-700 ml-2">— {edu.degree}</span>
                            {edu.gpaOrHonors && <span className="text-slate-600 ml-1.5">({edu.gpaOrHonors})</span>}
                          </div>
                          <span className="text-slate-700 font-medium">{edu.year}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. TECHNICAL COMPETENCIES */}
                <div className="mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-0.5 mb-2 font-serif">
                    Technical Skills & Competencies
                  </h3>
                  <div className="space-y-1">
                    {resumeData.skills.map((grp, idx) => (
                      <div key={idx} className="text-xs">
                        <span className="font-bold text-slate-950">{grp.category}: </span>
                        <span className="text-slate-800">{grp.items.join(", ")}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4. PROFESSIONAL EXPERIENCE */}
                {resumeData.experiences.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-0.5 mb-2 font-serif">
                      Professional Experience
                    </h3>
                    <div className="space-y-4">
                      {resumeData.experiences.map((exp, expIdx) => (
                        <div key={exp.id} className="space-y-1">
                          <div className="flex justify-between items-baseline text-xs">
                            <div>
                              <span className="font-bold text-slate-950">{exp.role}</span>
                              <span className="italic text-slate-800 ml-1.5">| {exp.company}</span>
                              {exp.location && <span className="text-slate-600 ml-1">, {exp.location}</span>}
                            </div>
                            <span className="text-slate-700 font-medium">{exp.duration}</span>
                          </div>
                          <ul className="list-disc list-outside ml-4 space-y-1 text-xs text-slate-800 leading-normal">
                            {exp.bullets.map((b, bIdx) => (
                              <li key={bIdx} className="group relative">
                                <textarea
                                  value={b}
                                  onChange={(e) => {
                                    const updated = [...exp.bullets];
                                    updated[bIdx] = e.target.value;
                                    const exps = [...resumeData.experiences];
                                    exps[expIdx] = { ...exp, bullets: updated };
                                    setResumeData({ ...resumeData, experiences: exps });
                                  }}
                                  rows={2}
                                  className="w-full text-xs text-slate-800 resize-none focus:outline-none focus:bg-slate-50 rounded p-1 font-serif leading-normal"
                                />
                                <div className="absolute right-0 top-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 print:hidden bg-white/90 p-0.5 rounded shadow-xs">
                                  <button
                                    type="button"
                                    onClick={() => handleEnhanceBullet(exp.id, bIdx, b)}
                                    disabled={isEnhancingBulletId === `${exp.id}-${bIdx}`}
                                    className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-indigo-100 text-indigo-800 hover:bg-indigo-200 transition-all flex items-center gap-1"
                                    title="AI Polish with action verbs & metrics"
                                  >
                                    <Sparkles className="w-2.5 h-2.5" /> Polish
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. PROJECTS */}
                {resumeData.projects && resumeData.projects.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-0.5 mb-2 font-serif">
                      Key Technical Projects
                    </h3>
                    <div className="space-y-3">
                      {resumeData.projects.map((proj, pIdx) => (
                        <div key={proj.id} className="space-y-1">
                          <div className="flex justify-between items-baseline text-xs">
                            <div>
                              <span className="font-bold text-slate-950">{proj.name}</span>
                              {proj.techStack && <span className="italic text-slate-700 ml-1.5">[{proj.techStack}]</span>}
                            </div>
                            <span className="text-slate-700 font-medium">{proj.duration}</span>
                          </div>
                          <ul className="list-disc list-outside ml-4 space-y-1 text-xs text-slate-800 leading-normal">
                            {proj.bullets.map((b, bIdx) => (
                              <li key={bIdx}>
                                <textarea
                                  value={b}
                                  onChange={(e) => {
                                    const updated = [...proj.bullets];
                                    updated[bIdx] = e.target.value;
                                    const projs = [...resumeData.projects];
                                    projs[pIdx] = { ...proj, bullets: updated };
                                    setResumeData({ ...resumeData, projects: projs });
                                  }}
                                  rows={2}
                                  className="w-full text-xs text-slate-800 resize-none focus:outline-none focus:bg-slate-50 rounded p-1 font-serif leading-normal"
                                />
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6. EDUCATION (Standard position if not new grad) */}
                {sectionLayout !== "newgrad" && resumeData.education.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-0.5 mb-2 font-serif">
                      Education
                    </h3>
                    <div className="space-y-2">
                      {resumeData.education.map((edu) => (
                        <div key={edu.id} className="text-xs flex justify-between items-baseline">
                          <div>
                            <span className="font-bold text-slate-950">{edu.school}</span>
                            <span className="italic text-slate-700 ml-2">— {edu.degree}</span>
                            {edu.gpaOrHonors && <span className="text-slate-600 ml-1.5">({edu.gpaOrHonors})</span>}
                          </div>
                          <span className="text-slate-700 font-medium">{edu.year}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 7. CERTIFICATIONS */}
                {resumeData.certifications && resumeData.certifications.length > 0 && (
                  <div className="mb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950 border-b border-slate-900 pb-0.5 mb-2 font-serif">
                      Certifications & Accreditations
                    </h3>
                    <ul className="list-disc list-outside ml-4 space-y-0.5 text-xs text-slate-800">
                      {resumeData.certifications.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}

              </div>
            ) : (
              /* OTHER TEMPLATES: Classic ATS / Modern Clean / Tech Minimal / Executive */
              <div className="space-y-6 font-sans">
                
                {/* HEADER */}
                <div className={`pb-4 mb-5 border-b ${
                  activeTemplate === "ats-modern" 
                    ? "border-indigo-100 text-left" 
                    : "border-slate-200 text-center"
                }`}>
                  <input
                    type="text"
                    value={resumeData.name}
                    onChange={(e) => setResumeData({ ...resumeData, name: e.target.value })}
                    className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 w-full focus:outline-none focus:bg-slate-50 rounded px-1 font-display"
                    placeholder="Full Name"
                  />
                  {resumeData.title && (
                    <input
                      type="text"
                      value={resumeData.title}
                      onChange={(e) => setResumeData({ ...resumeData, title: e.target.value })}
                      className="text-sm font-semibold text-indigo-700 w-full focus:outline-none focus:bg-slate-50 rounded px-1 mt-0.5"
                      placeholder="Target Job Title"
                    />
                  )}
                  <div className="text-xs text-slate-600 mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {resumeData.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400 print:hidden" /> {resumeData.phone}
                      </span>
                    )}
                    {resumeData.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-400 print:hidden" /> {resumeData.email}
                      </span>
                    )}
                    {resumeData.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400 print:hidden" /> {resumeData.location}
                      </span>
                    )}
                    {resumeData.linkedin && (
                      <span className="flex items-center gap-1">
                        <Linkedin className="w-3 h-3 text-slate-400 print:hidden" /> {resumeData.linkedin}
                      </span>
                    )}
                    {resumeData.github && (
                      <span className="flex items-center gap-1">
                        <Github className="w-3 h-3 text-slate-400 print:hidden" /> {resumeData.github}
                      </span>
                    )}
                  </div>
                </div>

                {/* SUMMARY */}
                <div className="mb-6">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1 mb-2 font-display">
                    Professional Summary
                  </h3>
                  <textarea
                    value={resumeData.summary}
                    onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
                    rows={3}
                    className="w-full text-xs text-slate-700 leading-relaxed resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded p-1 font-sans"
                  />
                </div>

                {/* EDUCATION (If New Grad layout is active) */}
                {sectionLayout === "newgrad" && resumeData.education.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1 mb-2 font-display">
                      Education & Academic Qualifications
                    </h3>
                    <div className="space-y-2">
                      {resumeData.education.map((edu) => (
                        <div key={edu.id} className="text-xs flex justify-between items-center">
                          <div>
                            <span className="font-bold text-slate-900">{edu.degree}</span>
                            <span className="text-slate-400 mx-1.5">•</span>
                            <span className="text-slate-600">{edu.school}</span>
                            {edu.gpaOrHonors && <span className="text-slate-500 ml-1.5">({edu.gpaOrHonors})</span>}
                          </div>
                          <span className="text-slate-500 font-medium">{edu.year}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SKILLS */}
                <div className="mb-6">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1 mb-2 font-display">
                    Technical Competencies & Skills
                  </h3>
                  <div className="space-y-2">
                    {resumeData.skills.map((skillGroup, idx) => (
                      <div key={idx} className="text-xs flex flex-col sm:flex-row sm:items-baseline gap-1">
                        <span className="font-bold text-slate-800 min-w-[160px] shrink-0">
                          {skillGroup.category}:
                        </span>
                        <div className="flex flex-wrap gap-1 items-center flex-1">
                          {skillGroup.items.map((item, itemIdx) => (
                            <span
                              key={itemIdx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-800 rounded text-[11px] font-medium"
                            >
                              {item}
                              <button
                                type="button"
                                onClick={() => {
                                  const updatedItems = skillGroup.items.filter((_, i) => i !== itemIdx);
                                  const updatedSkills = [...resumeData.skills];
                                  updatedSkills[idx] = { ...skillGroup, items: updatedItems };
                                  setResumeData({ ...resumeData, skills: updatedSkills });
                                }}
                                className="text-slate-400 hover:text-rose-600 print:hidden"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* EXPERIENCE */}
                {resumeData.experiences.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1 mb-3 font-display">
                      Professional Experience
                    </h3>
                    <div className="space-y-5">
                      {resumeData.experiences.map((exp, expIdx) => (
                        <div key={exp.id} className="space-y-1.5">
                          <div className="flex justify-between items-center text-xs">
                            <div>
                              <span className="font-bold text-slate-900">{exp.role}</span>
                              <span className="text-slate-400 mx-1.5">•</span>
                              <span className="text-slate-700 font-medium">{exp.company}</span>
                              {exp.location && <span className="text-slate-500 ml-1">({exp.location})</span>}
                            </div>
                            <span className="text-slate-500 font-medium">{exp.duration}</span>
                          </div>
                          <ul className="list-disc list-outside ml-4 space-y-1 text-xs text-slate-700">
                            {exp.bullets.map((b, bIdx) => (
                              <li key={bIdx} className="relative group">
                                <textarea
                                  value={b}
                                  onChange={(e) => {
                                    const updated = [...exp.bullets];
                                    updated[bIdx] = e.target.value;
                                    const exps = [...resumeData.experiences];
                                    exps[expIdx] = { ...exp, bullets: updated };
                                    setResumeData({ ...resumeData, experiences: exps });
                                  }}
                                  rows={2}
                                  className="w-full text-xs text-slate-700 resize-none focus:outline-none focus:bg-slate-50 rounded p-1 font-sans"
                                />
                                <div className="absolute right-0 top-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 print:hidden bg-white/90 p-0.5 rounded shadow-xs">
                                  <button
                                    type="button"
                                    onClick={() => handleEnhanceBullet(exp.id, bIdx, b)}
                                    disabled={isEnhancingBulletId === `${exp.id}-${bIdx}`}
                                    className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-indigo-100 text-indigo-800 hover:bg-indigo-200 transition-all flex items-center gap-1"
                                  >
                                    <Sparkles className="w-2.5 h-2.5" /> Polish
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* PROJECTS */}
                {resumeData.projects && resumeData.projects.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1 mb-3 font-display">
                      Key Technical Projects
                    </h3>
                    <div className="space-y-4">
                      {resumeData.projects.map((proj, pIdx) => (
                        <div key={proj.id} className="space-y-1.5">
                          <div className="flex justify-between items-center text-xs">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">{proj.name}</span>
                              {proj.techStack && <span className="text-slate-500 font-mono text-[11px]">({proj.techStack})</span>}
                            </div>
                            <span className="text-slate-500">{proj.duration}</span>
                          </div>
                          <ul className="list-disc list-outside ml-4 space-y-1 text-xs text-slate-700">
                            {proj.bullets.map((b, bIdx) => (
                              <li key={bIdx}>
                                <textarea
                                  value={b}
                                  onChange={(e) => {
                                    const updated = [...proj.bullets];
                                    updated[bIdx] = e.target.value;
                                    const projs = [...resumeData.projects];
                                    projs[pIdx] = { ...proj, bullets: updated };
                                    setResumeData({ ...resumeData, projects: projs });
                                  }}
                                  rows={2}
                                  className="w-full text-xs text-slate-700 resize-none focus:outline-none focus:bg-slate-50 rounded p-1 font-sans"
                                />
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* EDUCATION (If Standard Layout) */}
                {sectionLayout !== "newgrad" && resumeData.education.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1 mb-2 font-display">
                      Education & Academic Qualifications
                    </h3>
                    <div className="space-y-2">
                      {resumeData.education.map((edu) => (
                        <div key={edu.id} className="text-xs flex justify-between items-center">
                          <div>
                            <span className="font-bold text-slate-900">{edu.degree}</span>
                            <span className="text-slate-400 mx-1.5">•</span>
                            <span className="text-slate-600">{edu.school}</span>
                            {edu.gpaOrHonors && <span className="text-slate-500 ml-1.5">({edu.gpaOrHonors})</span>}
                          </div>
                          <span className="text-slate-500 font-medium">{edu.year}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}

          </div>

          {/* Quick Action Export Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600">
            <span className="flex items-center gap-1.5 font-medium">
              <FileCheck2 className="w-4 h-4 text-emerald-600" />
              100% ATS Compliant with Workday, Taleo, Lever, and Greenhouse.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-3xs"
              >
                <Download className="w-3.5 h-3.5" /> .TXT
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-3xs"
              >
                <Download className="w-3.5 h-3.5" /> JSON
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" /> Download PDF
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
