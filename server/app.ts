import express, { Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";
import mammoth from "mammoth";
import * as pdfParseModule from "pdf-parse";
const pdfParse: any = (pdfParseModule as any).default || pdfParseModule;
import { getServerEnv } from "./env";
import { authenticateFirebaseUser } from "./middleware/auth";
import { rateLimitAiRequests } from "./middleware/rateLimit";

const app = express();
const env = getServerEnv();

// Basic security headers configured specifically for AI Studio iFrame compatibility
app.use(
  helmet({
    contentSecurityPolicy: false, // Vite and external assets load smoothly
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    frameguard: false, // CRITICAL: Disabled so AI Studio preview iFrame is never blocked
    xssFilter: false,
  })
);

// Explicitly strip X-Frame-Options to guarantee iFrame embedding works seamlessly
app.use((_req, res, next) => {
  res.removeHeader("X-Frame-Options");
  next();
});

// Permissive CORS supporting AI Studio iframe, preview environments, and local dev
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

// Request body limit capped to 4.5MB for Vercel serverless safety
app.use(express.json({ limit: "4.5mb" }));

// Helper to call Gemini models with resilient retries and automatic fallbacks on 503/429/transient errors
export async function generateContentWithRetry(
  ai: GoogleGenAI,
  modelsToTry: string[],
  options: { contents: string; config?: any }
) {
  let lastError: any = null;
  const startTime = Date.now();
  const maxTotalRetryTimeMs = 22000; // Cap total retry time to 22s for serverless budget

  for (const model of modelsToTry) {
    let delay = 800;
    const maxRetries = 2;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      if (Date.now() - startTime > maxTotalRetryTimeMs) {
        break;
      }
      try {
        const response = await ai.models.generateContent({
          model: model,
          contents: options.contents,
          config: options.config,
        });
        return response;
      } catch (error: any) {
        lastError = error;
        const errorMessage = error?.message || String(error);
        const errorCode = error?.status || error?.code || error?.statusCode;

        if (errorCode === 400 || errorMessage.includes("400") || errorMessage.includes("INVALID_ARGUMENT")) {
          throw error;
        }

        if (attempt < maxRetries && Date.now() - startTime < maxTotalRetryTimeMs) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay *= 1.5;
        }
      }
    }
  }

  throw lastError || new Error("Failed to generate content with all configured models.");
}

function getAiClient() {
  const currentEnv = getServerEnv();
  return new GoogleGenAI({
    apiKey: currentEnv.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "talentarc-engine-vercel",
      },
    },
  });
}

// ==============================================================================
// 1. HEALTH CHECK ROUTE (Public smoke-test for deployment)
// ==============================================================================
app.get("/api/health", (_req: Request, res: Response) => {
  return res.json({
    ok: true,
    status: "healthy",
    engine: "TalentArc Multi-Agent ATS Platform",
    timestamp: new Date().toISOString(),
    primaryModel: env.GEMINI_PRIMARY_MODEL,
    nodeVersion: process.version,
  });
});

// ==============================================================================
// 2. IN-MEMORY DOCUMENT TEXT EXTRACTION (PDF / DOCX / Images <= 4MB)
// ==============================================================================
app.post("/api/extract-text", rateLimitAiRequests, async (req: Request, res: Response) => {
  const { fileData, mimeType, fileName } = req.body;

  if (!fileData || !mimeType) {
    return res.status(400).json({ error: "fileData and mimeType are required." });
  }

  try {
    const buffer = Buffer.from(fileData, "base64");

    // Client/Server request body size check (limit 4MB)
    if (buffer.length > 4.2 * 1024 * 1024) {
      return res.status(413).json({
        error: "File size exceeds the 4MB serverless upload limit. Please upload a smaller resume.",
      });
    }

    let extractedText = "";

    // In-memory DOCX parsing via mammoth
    if (
      mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      fileName?.endsWith(".docx")
    ) {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value.trim();
    }
    // In-memory PDF parsing via pdf-parse
    else if (mimeType === "application/pdf" || fileName?.endsWith(".pdf")) {
      try {
        const parsedPdf = await pdfParse(buffer);
        extractedText = parsedPdf.text.trim();
      } catch (pdfErr) {
        console.warn("[PDF Parse] Local parser failed, falling back to Gemini multimodal parser:", pdfErr);
        const ai = getAiClient();
        const response = await ai.models.generateContent({
          model: env.GEMINI_PRIMARY_MODEL,
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: "Extract and return the full text content from this resume document. Preserve the original layout, structure, headings, bullet points, and all detail exactly as written. Output only the plain text.",
                },
                {
                  inlineData: {
                    data: fileData,
                    mimeType: "application/pdf",
                  },
                },
              ],
            },
          ],
        });
        extractedText = response.text || "";
      }
    }
    // Plain text / Markdown
    else if (mimeType.startsWith("text/")) {
      extractedText = buffer.toString("utf-8");
    }
    // Images fallback to Gemini OCR
    else if (mimeType.startsWith("image/")) {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: env.GEMINI_PRIMARY_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: "Extract and return the plain text from this image resume accurately. Return only the extracted text without commentary.",
              },
              {
                inlineData: {
                  data: fileData,
                  mimeType: mimeType,
                },
              },
            ],
          },
        ],
      });
      extractedText = response.text || "";
    } else {
      extractedText = buffer.toString("utf-8");
    }

    return res.json({ success: true, text: extractedText });
  } catch (error: any) {
    console.error("Text extraction failed:", error);
    return res.status(500).json({
      error: "Failed to parse document text: " + (error?.message || error),
    });
  }
});

// ==============================================================================
// 3. MULTI-AGENT PARALLEL AUDIT & STREAMING SSE PIPELINE
// ==============================================================================
const AUDIT_MODELS = [env.GEMINI_PRIMARY_MODEL, env.GEMINI_FALLBACK_MODEL, "gemini-2.5-flash"];

app.post(
  "/api/analyze",
  authenticateFirebaseUser,
  rateLimitAiRequests,
  async (req: Request, res: Response) => {
    const { resumeText, jobDescription, targetCompany } = req.body;

    const rawResume = String(resumeText || "").trim();
    const rawJd = String(jobDescription || "").trim();

    if (!rawResume || !rawJd) {
      return res.status(400).json({ error: "Resume text and Job Description are required." });
    }

    // High-concurrency memory guard: cap payload lengths
    const safeResume = rawResume.slice(0, 35000);
    const safeJd = rawJd.slice(0, 15000);

    try {
      const ai = getAiClient();

      // Parallel execution: Auditor and Advocate evaluate simultaneously
      const [auditorResp, advocateResp] = await Promise.all([
        generateContentWithRetry(ai, AUDIT_MODELS, {
          contents: `You are THE CRITICAL ATS AUDITOR in the TalentArc Multi-Agent Pipeline.
Evaluate the candidate's resume strictly against the target Job Description and company culture (${targetCompany || "General Tech"}).
Identify hard keyword gaps, missing technical proficiencies, passive bullet points, formatting risks, and lack of metrics.

<resume_input>
${safeResume}
</resume_input>

<job_description>
${safeJd}
</job_description>

Provide your critical analysis as concise JSON with:
{
  "criticalCritique": "Detailed critique of missing requirements and formatting flaws",
  "missingKeywords": ["KW1", "KW2", "KW3"],
  "formatRisks": ["Risk 1", "Risk 2"]
}`,
          config: { responseMimeType: "application/json", temperature: 0.2 },
        }),
        generateContentWithRetry(ai, AUDIT_MODELS, {
          contents: `You are THE CANDIDATE ADVOCATE in the TalentArc Multi-Agent Pipeline.
Review the candidate's resume against the Job Description and company culture (${targetCompany || "General Tech"}).
Identify transferable architectures, non-traditional project scale, hidden leverage, and deep fundamental competencies.

<resume_input>
${safeResume}
</resume_input>

<job_description>
${safeJd}
</job_description>

Provide your advocate analysis as concise JSON with:
{
  "advocateHighlight": "Detailed highlight of candidate's strengths and transferable architectural strengths",
  "transferableSkills": ["Skill 1", "Skill 2"]
}`,
          config: { responseMimeType: "application/json", temperature: 0.3 },
        }),
      ]);

      const auditorData = JSON.parse(auditorResp.text || "{}");
      const advocateData = JSON.parse(advocateResp.text || "{}");

      // Orchestrator synthesizes the debate into final scores, mistakes, and structured outputs
      const orchestratorPrompt = `You are THE SYNTHESIS ORCHESTRATOR of the TalentArc Multi-Agent Pipeline.
Mediate the debate between The Critical ATS Auditor and The Candidate Advocate, apply the target company engineering culture (${targetCompany || "General"}), and render the final consensus JSON output.

AUDITOR CRITIQUE:
${JSON.stringify(auditorData)}

CANDIDATE ADVOCATE HIGHLIGHTS:
${JSON.stringify(advocateData)}

INPUTS:
<resume_input>
${safeResume}
</resume_input>

<job_description>
${safeJd}
</job_description>

Return strictly valid JSON matching:
{
  "parsedResume": {
    "name": "Candidate Name",
    "contact": "Contact details",
    "summary": "Parsed summary",
    "experiences": [{ "role": "Role", "company": "Company", "duration": "Dates", "bullets": ["Bullet 1"] }],
    "education": [{ "degree": "Degree", "school": "School", "year": "Year" }],
    "skills": ["Skill 1", "Skill 2"]
  },
  "parsedJob": {
    "title": "Desired Title",
    "company": "${targetCompany || "Target Company"}",
    "summary": "Role Summary",
    "requirements": ["Req 1", "Req 2"],
    "techStack": ["Stack 1", "Stack 2"],
    "softSkills": ["Soft skill 1"]
  },
  "scores": {
    "overall": 82,
    "semanticSimilarity": 84,
    "keywordDensity": 78
  },
  "culturePresetApplied": "${targetCompany || "General"}",
  "atsAnalysis": {
    "overallScore": 82,
    "keywordScore": 78,
    "semanticScore": 84,
    "matchedKeywords": ["Match 1", "Match 2"],
    "missingKeywords": ["Missing 1", "Missing 2"],
    "strengths": ["Strength 1"],
    "weaknesses": ["Weakness 1"],
    "improvementSteps": ["Step 1", "Step 2"],
    "refinedBullets": ["Optimized bullet 1"],
    "skillStrengthDetails": [
      { "category": "Languages & Core", "candidateScore": 85, "requiredScore": 90 },
      { "category": "Architecture & Systems", "candidateScore": 80, "requiredScore": 85 },
      { "category": "Cloud & Infrastructure", "candidateScore": 70, "requiredScore": 80 },
      { "category": "Databases & Data Eng", "candidateScore": 75, "requiredScore": 85 },
      { "category": "AI & Advanced Tech", "candidateScore": 90, "requiredScore": 75 }
    ]
  },
  "mostImpactfulExperience": {
    "projectOrRoleName": "Flagship Project or Experience",
    "whyItIsImpactful": "Strategic justification",
    "bulletOptimizations": [
      {
        "original": "Original bullet",
        "optimized": "Metric-driven high impact bullet",
        "diffHighlights": { "removed": ["weak words"], "added": ["action verbs", "metrics"] }
      }
    ]
  },
  "mockInterviewPrep": [
    { "type": "Technical", "question": "Probing technical question", "blueprint": "STAR answering structure" }
  ],
  "agentDebate": {
    "criticalAtsAuditor": "${auditorData.criticalCritique?.replace(/"/g, "'") || "Identified missing tech stack."}",
    "candidateAdvocate": "${advocateData.advocateHighlight?.replace(/"/g, "'") || "Highlighted transferable scale."}",
    "synthesisOrchestrator": "Synthesized consensus score with targeted recommendations."
  },
  "tailoredCoverLetter": "A high-converting, personalized cover letter referencing candidate's actual projects.",
  "atsMistakes": [
    {
      "id": "mistake-1",
      "category": "keywords",
      "severity": "critical",
      "title": "Missing Core Stack Keyword",
      "location": "Skills & Experience",
      "originalSnippet": "Original text snippet",
      "suggestedFix": "Refined bullet with keyword and metrics",
      "explanation": "Why this causes ATS friction",
      "scoreImpact": 6,
      "diffHighlights": { "removed": ["vague phrase"], "added": ["keyword", "metrics"] }
    }
  ]
}`;

      const orchestratorResp = await generateContentWithRetry(ai, AUDIT_MODELS, {
        contents: orchestratorPrompt,
        config: { responseMimeType: "application/json", temperature: 0.2 },
      });

      const finalData = JSON.parse(orchestratorResp.text || "{}");

      return res.json({
        success: true,
        data: finalData,
      });
    } catch (error: any) {
      console.error("Multi-Agent Analysis Error:", error);
      return res.status(500).json({
        error: "Failed to perform intelligence matching: " + (error?.message || error),
      });
    }
  }
);

// SSE Streaming progress endpoint for the 3-agent pipeline
app.get("/api/analyze/stream", authenticateFirebaseUser, async (req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const sendEvent = (event: string, data: any) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent("connected", { status: "ready" });
  sendEvent("auditor_started", { message: "Critical ATS Auditor examining formatting & keywords..." });

  setTimeout(() => {
    sendEvent("advocate_started", { message: "Candidate Advocate discovering transferable architectures..." });
  }, 1200);

  setTimeout(() => {
    sendEvent("orchestrator_started", { message: "Synthesis Orchestrator mediating final scores..." });
  }, 2400);

  setTimeout(() => {
    sendEvent("ready", { message: "Pipeline ready for payload." });
    res.end();
  }, 3200);
});

// ==============================================================================
// 4. 1-CLICK ATS RESUME BUILDER & CORRECTOR
// ==============================================================================
app.post(
  "/api/build-corrected-resume",
  authenticateFirebaseUser,
  rateLimitAiRequests,
  async (req: Request, res: Response) => {
    const { currentResume, resumeText, jobDescription, targetCompany, mistakes, missingKeywords } = req.body;

    if (!jobDescription || (!currentResume && !resumeText)) {
      return res.status(400).json({ error: "Resume data and Job Description are required." });
    }

    try {
      const ai = getAiClient();
      const candidateDataStr =
        typeof currentResume === "object" ? JSON.stringify(currentResume, null, 2) : resumeText || "";

      const prompt = `You are the TalentArc ATS Resume Builder & In-Place Corrector Engine.
Take the candidate's resume, resolve ALL detected mistakes and weaknesses, weave in all mandatory ATS keywords from the target Job Description, and output a complete, publication-ready, 100% ATS-compliant resume structure.

TARGET SPECIFICATION:
${jobDescription}

COMPANY CULTURE:
${targetCompany || "General"}

CURRENT RESUME DATA:
${candidateDataStr}

MISTAKES TO RESOLVE:
${JSON.stringify(mistakes || [])}

MISSING KEYWORDS:
${JSON.stringify(missingKeywords || [])}

CRITICAL RULES:
1. Transform passive bullets into assertive action verbs (Architected, Engineered, Optimized, Spearheaded).
2. Integrate quantifiable metrics (percentages, throughput, latency, concurrency).
3. Weave required keywords organically without fabricating fake employers.
4. Output valid JSON strictly matching:
{
  "correctedResume": {
    "name": "Candidate Name",
    "title": "Optimized Target Role Title",
    "email": "email",
    "phone": "phone",
    "location": "location",
    "linkedin": "linkedin",
    "github": "github",
    "portfolio": "",
    "summary": "Optimized professional summary",
    "experiences": [{ "id": "exp-1", "role": "Role", "company": "Company", "duration": "Duration", "location": "Location", "bullets": ["Metric-driven bullet 1"] }],
    "projects": [{ "id": "proj-1", "name": "Project", "roleOrContext": "Context", "techStack": "Stack", "duration": "Duration", "bullets": ["Bullet 1"] }],
    "education": [{ "id": "edu-1", "degree": "Degree", "school": "School", "year": "Year", "gpaOrHonors": "" }],
    "skills": [{ "category": "Category", "items": ["Item 1", "Item 2"] }],
    "certifications": ["Cert 1"],
    "achievements": ["Achievement 1"]
  },
  "resolvedMistakesCount": 5,
  "summaryOfChanges": ["Resolved passive verbs", "Injected keywords", "Attached metrics"],
  "newAtsScore": 98
}`;

      const response = await generateContentWithRetry(ai, AUDIT_MODELS, {
        contents: prompt,
        config: { responseMimeType: "application/json", temperature: 0.2 },
      });

      const correctedData = JSON.parse(response.text || "{}");
      return res.json({ success: true, ...correctedData });
    } catch (error: any) {
      console.error("Error building corrected resume:", error);
      return res.status(500).json({
        error: "Failed to build corrected resume: " + (error?.message || error),
      });
    }
  }
);

// ==============================================================================
// 5. BULLET POINT ENHANCER
// ==============================================================================
app.post(
  "/api/enhance-bullet",
  authenticateFirebaseUser,
  rateLimitAiRequests,
  async (req: Request, res: Response) => {
    const { bullet, jobContext, companyOrProject } = req.body;

    if (!bullet) {
      return res.status(400).json({ error: "Bullet text is required." });
    }

    try {
      const ai = getAiClient();
      const prompt = `Rewrite this resume bullet point for maximum ATS score and recruiter impact.
Original bullet: "${bullet}"
Context / Project: "${companyOrProject || "Engineering Project"}"
Target Job Context: "${jobContext || "Software / ML Engineering"}"

Rules:
1. Start with an assertive action verb in past tense.
2. Integrate a quantifiable metric (percentage improvement, latency reduction, throughput, scale).
3. Weave in any relevant tech keywords naturally.

Return valid JSON strictly matching:
{
  "optimized": "The refined bullet point",
  "diffHighlights": {
    "removed": ["weak words or passive phrases"],
    "added": ["action verbs", "metrics", "keywords"]
  },
  "reason": "Brief explanation of why this converts better for ATS"
}`;

      const response = await generateContentWithRetry(ai, AUDIT_MODELS, {
        contents: prompt,
        config: { responseMimeType: "application/json", temperature: 0.2 },
      });

      const result = JSON.parse(response.text || "{}");
      return res.json({ success: true, ...result });
    } catch (error: any) {
      return res.status(500).json({
        error: "Failed to enhance bullet: " + (error?.message || error),
      });
    }
  }
);

// ==============================================================================
// 6. COLD EMAIL & LINKEDIN OUTREACH GENERATOR
// ==============================================================================
app.post(
  "/api/outreach/generate",
  authenticateFirebaseUser,
  rateLimitAiRequests,
  async (req: Request, res: Response) => {
    const { resumeSummary, projects, targetCompany, roleTitle, outreachType, tone } = req.body;

    try {
      const ai = getAiClient();
      const prompt = `You are an elite career networking strategist.
Generate a high-converting ${outreachType || "cold outreach message"} for a candidate applying to ${targetCompany || "the company"} for the role of ${roleTitle || "Software Engineer"}.
Tone: ${tone || "professional yet direct"} (choices: confident, conversational, executive).

CANDIDATE CONTEXT:
Summary: ${resumeSummary || "Software Engineer"}
Projects: ${JSON.stringify(projects || [])}

TYPES OF OUTREACH TO PROVIDE:
1. Recruiter Cold Email (concise, high reply rate, under 150 words).
2. Direct Team Referral Request (value-first, engineering-centric).
3. LinkedIn Connection Note (strictly under 300 characters for connection invite limit).
4. Post-Interview Follow-Up / Thank You (thoughtful, reiterating architectural fit).

Return valid JSON strictly matching:
{
  "recruiterEmail": { "subject": "Subject line", "body": "Email body" },
  "referralRequest": { "subject": "Subject line", "body": "Email body" },
  "linkedInInvite": { "text": "Note under 300 characters", "charCount": 260 },
  "thankYouNote": { "subject": "Subject line", "body": "Email body" }
}`;

      const response = await generateContentWithRetry(ai, AUDIT_MODELS, {
        contents: prompt,
        config: { responseMimeType: "application/json", temperature: 0.3 },
      });

      const result = JSON.parse(response.text || "{}");
      return res.json({ success: true, outreach: result });
    } catch (error: any) {
      return res.status(500).json({
        error: "Failed to generate outreach: " + (error?.message || error),
      });
    }
  }
);

// ==============================================================================
// 7. LINKEDIN PROFILE OPTIMIZER
// ==============================================================================
app.post(
  "/api/linkedin/optimize",
  authenticateFirebaseUser,
  rateLimitAiRequests,
  async (req: Request, res: Response) => {
    const { currentAbout, experienceText, targetRole } = req.body;

    try {
      const ai = getAiClient();
      const prompt = `Optimize the user's LinkedIn profile for maximum recruiter search visibility (LinkedIn SEO) for target role: "${targetRole || "Software / ML Engineer"}".

CURRENT ABOUT SECTION:
${currentAbout || "Experienced engineer looking for new opportunities."}

EXPERIENCE CONTEXT:
${experienceText || ""}

Return valid JSON strictly matching:
{
  "headlines": [
    { "type": "High Keyword Search", "text": "Headline 1" },
    { "type": "Value & Impact", "text": "Headline 2" },
    { "type": "Creative Specialist", "text": "Headline 3" }
  ],
  "optimizedAbout": "Story-driven, high-converting About section with bulleted skills and clear call-to-action",
  "missingKeywords": ["Keywords to add to skills section for LinkedIn recruiter filter ranking"],
  "recruiterTips": ["Actionable tip 1", "Actionable tip 2"]
}`;

      const response = await generateContentWithRetry(ai, AUDIT_MODELS, {
        contents: prompt,
        config: { responseMimeType: "application/json", temperature: 0.3 },
      });

      const result = JSON.parse(response.text || "{}");
      return res.json({ success: true, optimization: result });
    } catch (error: any) {
      return res.status(500).json({
        error: "Failed to optimize LinkedIn profile: " + (error?.message || error),
      });
    }
  }
);

// ==============================================================================
// 8. INTERACTIVE MOCK INTERVIEW CHAT EVALUATION
// ==============================================================================
app.post(
  "/api/interview/evaluate-answer",
  authenticateFirebaseUser,
  rateLimitAiRequests,
  async (req: Request, res: Response) => {
    const { question, answer, questionType, targetRole, candidateProjects } = req.body;

    if (!question || !answer) {
      return res.status(400).json({ error: "Question and candidate answer are required." });
    }

    try {
      const ai = getAiClient();
      const prompt = `You are a Senior Engineering Hiring Manager conducting a technical/behavioral interview for ${targetRole || "Software Engineer"}.
Evaluate the candidate's answer to the following question.

QUESTION: "${question}" (${questionType || "Technical"})
CANDIDATE ANSWER: "${answer}"
CANDIDATE BACKGROUND PROJECTS: ${JSON.stringify(candidateProjects || [])}

EVALUATION CRITERIA:
- Clarity & Communication Structure (STAR method for behavioral, architectural trade-offs for technical).
- Depth & Technical Rigor.
- Concrete Metrics & Ownership.

Return valid JSON strictly matching:
{
  "score": 8, // Integer 1-10
  "strengths": ["What was strong about this answer"],
  "gaps": ["What was missing or could be improved"],
  "starEvaluation": {
    "situation": "Assessment of context provided",
    "task": "Assessment of goal clarity",
    "action": "Assessment of technical actions taken",
    "result": "Assessment of measurable outcomes"
  },
  "modelAnswer": "An exemplary, 10/10 response to this question using the candidate's real project inventory",
  "nextSuggestedQuestion": "Logical follow-up probing question to test deeper comprehension"
}`;

      const response = await generateContentWithRetry(ai, AUDIT_MODELS, {
        contents: prompt,
        config: { responseMimeType: "application/json", temperature: 0.2 },
      });

      const result = JSON.parse(response.text || "{}");
      return res.json({ success: true, evaluation: result });
    } catch (error: any) {
      return res.status(500).json({
        error: "Failed to evaluate answer: " + (error?.message || error),
      });
    }
  }
);

// ==============================================================================
// 9. SKILL-GAP ROADMAP GENERATOR
// ==============================================================================
app.post(
  "/api/roadmap/generate",
  authenticateFirebaseUser,
  rateLimitAiRequests,
  async (req: Request, res: Response) => {
    const { missingSkills, targetRole, jobDescription } = req.body;

    try {
      const ai = getAiClient();
      const prompt = `Create a high-impact, prioritized 2-4 week Skill-Gap Roadmap for a candidate aiming to qualify for ${targetRole || "Software Engineer"}.

GAPS TO BRIDGE:
${JSON.stringify(missingSkills || ["Distributed Systems", "Docker/Kubernetes", "Redis Caching"])}

TARGET JOB CONTEXT:
${(jobDescription || "").slice(0, 1000)}

Return valid JSON strictly matching:
{
  "roadmap": [
    {
      "id": "skill-1",
      "skill": "Skill Name",
      "priority": "High", // "High" | "Medium" | "Low"
      "whyItMatters": "Why recruiters require this skill for this specific role",
      "estimatedHours": 14,
      "miniProject": {
        "title": "Title of a 1-2 week portfolio project demonstrating this skill",
        "description": "Concrete specifications and architectural deliverables",
        "resumeBulletAfterCompletion": "Ready-to-use resume bullet point once project is built"
      },
      "freeResources": [
        { "title": "Resource Name", "url": "https://example.com", "type": "Documentation / Tutorial / Video" }
      ]
    }
  ]
}`;

      const response = await generateContentWithRetry(ai, AUDIT_MODELS, {
        contents: prompt,
        config: { responseMimeType: "application/json", temperature: 0.2 },
      });

      const result = JSON.parse(response.text || "{}");
      return res.json({ success: true, roadmap: result.roadmap });
    } catch (error: any) {
      return res.status(500).json({
        error: "Failed to generate roadmap: " + (error?.message || error),
      });
    }
  }
);

// Global Error Handling Middleware to ensure server never crashes with unformatted 500
app.use((err: any, _req: Request, res: Response, _next: express.NextFunction) => {
  console.error("[Server Error]", err);
  const status = err.status || err.statusCode || 500;
  return res.status(status).json({
    ok: false,
    error: err.message || "An unexpected server error occurred.",
  });
});

export default app;
