import React, { useState } from "react";
import { 
  Copy, 
  Check, 
  Sparkles, 
  RefreshCw, 
  Mail, 
  Linkedin, 
  UserCheck, 
  MessageSquare
} from "lucide-react";
import { useToast } from "../../contexts/ToastContext";
import { apiClient } from "../../services/apiClient";
import { ColdOutreachResult } from "../../types";

export function ColdOutreachGenerator() {
  const { toast } = useToast();

  const [company, setCompany] = useState("Netflix");
  const [role, setRole] = useState("Distributed Systems Engineer");
  const [summary, setSummary] = useState("Software Engineer specialized in high-concurrency microservices, Kafka streaming, and sub-10ms cache architectures.");
  const [tone, setTone] = useState<"confident" | "conversational" | "executive">("confident");
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [outreach, setOutreach] = useState<ColdOutreachResult | null>({
    recruiterEmail: {
      subject: "Distributed Systems & Streaming Architecture — Candidacy for Netflix",
      body: "Hi [Recruiter Name],\n\nI noticed Netflix is expanding its core platform engineering team. In my recent work, I architected high-throughput streaming systems handling 10,000+ RPM while reducing median pipeline latency by 35%.\n\nGiven Netflix's commitment to high availability and chaos engineering principles, I would love to connect for 10 minutes to discuss how my systems background can contribute to your infrastructure roadmap.\n\nBest regards,\nCandidate"
    },
    referralRequest: {
      subject: "Quick question from a fellow engineer on Netflix platform architecture",
      body: "Hi [Engineer Name],\n\nI’ve been following your team's technical posts on fault-tolerant stream processing. I’m currently applying for the Distributed Systems role and wanted to reach out engineer-to-engineer.\n\nHaving built event-driven services that cut error rates by 40%, I’d be grateful for 5 minutes of advice on how your team tackles state synchronization, and if you’d feel comfortable referring a candidate who cares deeply about system ergonomics.\n\nThanks for your time,\nCandidate"
    },
    linkedInInvite: {
      text: "Hi [Name], admire your work on Netflix infrastructure. As a systems engineer building high-concurrency microservices (10k+ RPM), I’d love to connect and follow your team's engineering updates!",
      charCount: 198
    },
    thankYouNote: {
      subject: "Thank you — Netflix Distributed Systems Interview",
      body: "Dear [Interviewer Name],\n\nThank you for the stimulating conversation today regarding Netflix's distributed consensus architectures and deployment canary pipelines.\n\nOur discussion reaffirmed my excitement for this team. I particularly enjoyed debating our approaches to network partitions and graceful degradation.\n\nPlease let me know if I can provide any additional architectural diagrams or code repositories.\n\nBest regards,\nCandidate"
    }
  });

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await apiClient<{ success: boolean; outreach: ColdOutreachResult }>("/api/outreach/generate", {
        method: "POST",
        body: JSON.stringify({
          targetCompany: company,
          roleTitle: role,
          resumeSummary: summary,
          tone,
        }),
      });

      if (res.success && res.outreach) {
        setOutreach(res.outreach);
        toast("High-converting outreach messages generated!", "success");
      }
    } catch (err: any) {
      toast("Error generating outreach: " + err.message, "error");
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
          Cold Outreach & Referral Suite
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Generate recruiter emails, LinkedIn connection notes, and referral inquiries tuned to target company culture.
        </p>
      </div>

      {/* Input Options */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Target Company
            </label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Role Title
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Communication Tone
            </label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="confident">Confident & Impact-Driven</option>
              <option value="conversational">Conversational & Peer-to-Peer</option>
              <option value="executive">Executive & Direct</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Candidate Core Value Proposition
          </label>
          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Crafting Personalized Outreach...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-amber-200" />
              Generate All Outreach Templates
            </>
          )}
        </button>
      </div>

      {/* Outreach Cards */}
      {outreach && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Recruiter Email */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-indigo-500" />
                  Recruiter Cold Email
                </span>
                <button
                  onClick={() => handleCopy(`${outreach.recruiterEmail.subject}\n\n${outreach.recruiterEmail.body}`, "recruiter")}
                  className="text-xs text-indigo-600 font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === "recruiter" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === "recruiter" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <p className="text-[11px] font-mono text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                Subject: {outreach.recruiterEmail.subject}
              </p>
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                {outreach.recruiterEmail.body}
              </p>
            </div>
          </div>

          {/* Peer Referral Request */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-purple-500" />
                  Engineer-to-Engineer Referral
                </span>
                <button
                  onClick={() => handleCopy(`${outreach.referralRequest.subject}\n\n${outreach.referralRequest.body}`, "referral")}
                  className="text-xs text-indigo-600 font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === "referral" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === "referral" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <p className="text-[11px] font-mono text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                Subject: {outreach.referralRequest.subject}
              </p>
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                {outreach.referralRequest.body}
              </p>
            </div>
          </div>

          {/* LinkedIn Connection Invite */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                  <Linkedin className="w-4 h-4 text-blue-500" />
                  LinkedIn 300-Char Invite Note
                </span>
                <button
                  onClick={() => handleCopy(outreach.linkedInInvite.text, "linkedin")}
                  className="text-xs text-indigo-600 font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === "linkedin" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === "linkedin" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                {outreach.linkedInInvite.text}
              </p>
              <span className="text-[10px] font-mono font-bold text-slate-500 block">
                {outreach.linkedInInvite.text.length} / 300 characters
              </span>
            </div>
          </div>

          {/* Thank You Note */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-emerald-500" />
                  Post-Interview Thank You
                </span>
                <button
                  onClick={() => handleCopy(`${outreach.thankYouNote.subject}\n\n${outreach.thankYouNote.body}`, "thankyou")}
                  className="text-xs text-indigo-600 font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === "thankyou" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === "thankyou" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <p className="text-[11px] font-mono text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                Subject: {outreach.thankYouNote.subject}
              </p>
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                {outreach.thankYouNote.body}
              </p>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
