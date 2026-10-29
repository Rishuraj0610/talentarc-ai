import React from "react";
import { Mail, Phone, MapPin, Briefcase, GraduationCap, Code } from "lucide-react";

interface Experience {
  role: string;
  company: string;
  duration: string;
  bullets: string[];
}

interface Education {
  degree: string;
  school: string;
  year: string;
}

interface ParsedResumeData {
  name: string;
  contact?: string;
  summary?: string;
  experiences?: Experience[];
  education?: Education[];
  skills?: string[];
}

interface ResumeViewerProps {
  resume: ParsedResumeData;
}

export default function ResumeViewer({ resume }: ResumeViewerProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-md p-6 sm:p-8 max-w-3xl mx-auto relative overflow-hidden font-sans">
      {/* Visual Accent top strip */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-indigo-600"></div>

      {/* Header Profile Section */}
      <div className="border-b border-slate-100 pb-5 mb-6 text-center">
        <h2 className="text-2xl font-bold text-slate-800 tracking-tight font-display">
          {resume.name || "Candidate Name"}
        </h2>
        {resume.contact && (
          <p className="text-xs text-slate-500 mt-2 flex flex-wrap items-center justify-center gap-3">
            <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md flex items-center gap-1">
              <Mail className="w-3 h-3 text-slate-400" /> {resume.contact}
            </span>
          </p>
        )}
      </div>

      {/* Professional Summary */}
      {resume.summary && (
        <div className="mb-6">
          <p className="text-sm text-slate-600 leading-relaxed italic text-center max-w-2xl mx-auto">
            "{resume.summary}"
          </p>
        </div>
      )}

      {/* Main Grid: Info columns */}
      <div className="space-y-6">
        {/* Work Experiences */}
        {resume.experiences && resume.experiences.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-4">
              <Briefcase className="w-3.5 h-3.5" /> Professional Experience
            </h3>
            <div className="space-y-5">
              {resume.experiences.map((exp, index) => (
                <div key={index} className="relative pl-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <h4 className="font-semibold text-slate-800 text-sm">{exp.role}</h4>
                    <span className="text-xs text-slate-400 font-medium sm:text-right">
                      {exp.duration}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500">{exp.company}</p>
                  
                  {exp.bullets && exp.bullets.length > 0 && (
                    <ul className="list-disc list-outside ml-4 mt-2 text-xs text-slate-600 space-y-1">
                      {exp.bullets.map((bullet, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education & Skills Split */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Education list */}
          {resume.education && resume.education.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-3">
                <GraduationCap className="w-3.5 h-3.5" /> Academic History
              </h3>
              <div className="space-y-3">
                {resume.education.map((edu, index) => (
                  <div key={index} className="text-xs">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="font-semibold text-slate-800">{edu.degree}</h4>
                      <span className="text-slate-400 font-medium shrink-0">{edu.year}</span>
                    </div>
                    <p className="text-slate-500 font-medium">{edu.school}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Technical Competencies / Skills */}
          {resume.skills && resume.skills.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-3">
                <Code className="w-3.5 h-3.5" /> Core Competencies
              </h3>
              <div className="flex flex-wrap gap-1.5 align-top">
                {resume.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="bg-indigo-50/70 text-indigo-700 text-[11px] font-medium px-2.5 py-1 rounded-md border border-indigo-100/50"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
