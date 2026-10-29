import { EditableResumeData, AtsMistake, ResumeTemplateId } from "./resumeBuilder";

export * from "./resumeBuilder";

export interface UserPreferences {
  theme: "light" | "dark" | "system";
  defaultCompanyCulture: string;
  defaultTemplate: ResumeTemplateId;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  provider: string;
  createdAt: string;
  lastLoginAt: string;
  plan: "free" | "pro";
  preferences: UserPreferences;
}

export interface ResumeVersion {
  id: string;
  label: string;
  timestamp: string;
  atsScore: number;
  data: EditableResumeData;
}

export type ApplicationStatus =
  | "wishlist"
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "rejected";

export interface ApplicationStatusHistory {
  status: ApplicationStatus;
  timestamp: string;
  notes?: string;
}

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  jdLink?: string;
  salaryRange?: string;
  status: ApplicationStatus;
  appliedDate: string;
  followUpDate?: string;
  notes: string;
  linkedResumeId?: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: ApplicationStatusHistory[];
}

export interface SkillRoadmapItem {
  id: string;
  skill: string;
  priority: "High" | "Medium" | "Low";
  whyItMatters: string;
  estimatedHours: number;
  completed: boolean;
  miniProject: {
    title: string;
    description: string;
    resumeBulletAfterCompletion: string;
  };
  freeResources: {
    title: string;
    url: string;
    type: string;
  }[];
}

export interface ColdOutreachResult {
  recruiterEmail: { subject: string; body: string };
  referralRequest: { subject: string; body: string };
  linkedInInvite: { text: string; charCount: number };
  thankYouNote: { subject: string; body: string };
}

export interface LinkedInOptimization {
  headlines: { type: string; text: string }[];
  optimizedAbout: string;
  missingKeywords: string[];
  recruiterTips: string[];
}

export interface MockQuestionScore {
  score: number;
  strengths: string[];
  gaps: string[];
  starEvaluation: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
  modelAnswer: string;
  nextSuggestedQuestion?: string;
}

export interface MockInterviewMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  questionType?: "Technical" | "Behavioral" | "System Design";
  evaluation?: MockQuestionScore;
  timestamp: string;
}

export interface MockInterviewSession {
  id: string;
  targetRole: string;
  targetCompany: string;
  messages: MockInterviewMessage[];
  createdAt: string;
  overallScore?: number;
}

export interface SharedReport {
  id: string;
  ownerId: string;
  candidateName: string;
  role: string;
  company: string;
  overallScore: number;
  keywordScore: number;
  semanticScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  strengths: string[];
  weaknesses: string[];
  createdAt: string;
  isRevoked: boolean;
}

export interface AuditRecord {
  id: string;
  ownerId: string;
  createdAt: string;
  company: string;
  role: string;
  overallScore: number;
  keywordScore: number;
  semanticScore: number;
  atsMistakesCount: number;
  resolvedMistakesCount: number;
}
