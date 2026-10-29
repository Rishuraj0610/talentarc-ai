export type MistakeCategory = "keywords" | "metrics" | "action_verbs" | "structure" | "summary" | "experience";
export type MistakeSeverity = "critical" | "warning" | "suggestion";

export interface AtsMistake {
  id: string;
  category: MistakeCategory;
  severity: MistakeSeverity;
  title: string;
  location: string;
  originalSnippet: string;
  suggestedFix: string;
  explanation: string;
  scoreImpact: number; // e.g. 5 means +5 ATS score points
  applied?: boolean;
  diffHighlights?: {
    removed: string[];
    added: string[];
  };
}

export interface EditableExperience {
  id: string;
  role: string;
  company: string;
  location?: string;
  duration: string;
  bullets: string[];
}

export interface EditableProject {
  id: string;
  name: string;
  roleOrContext?: string;
  techStack?: string;
  duration?: string;
  bullets: string[];
}

export interface EditableEducation {
  id: string;
  degree: string;
  school: string;
  year: string;
  gpaOrHonors?: string;
}

export interface EditableResumeData {
  name: string;
  title?: string;
  contact?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  summary: string;
  experiences: EditableExperience[];
  projects: EditableProject[];
  education: EditableEducation[];
  skills: {
    category: string;
    items: string[];
  }[];
  certifications?: string[];
  achievements?: string[];
  sectionOrder?: ("summary" | "skills" | "experiences" | "projects" | "education" | "certifications")[];
}

export type ResumeTemplateId = "ats-standard" | "ats-classic" | "ats-modern" | "ats-tech" | "ats-executive";
