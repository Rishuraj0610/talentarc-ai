import React, { useState, useEffect, useRef } from "react";
import { 
  Send, 
  Mic, 
  MicOff, 
  Award, 
  RefreshCw, 
  Sparkles
} from "lucide-react";
import { doc, setDoc } from "firebase/firestore";
import { db, auth } from "../../firebase";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { apiClient } from "../../services/apiClient";
import { MockInterviewMessage, MockInterviewSession } from "../../types";

export function InteractiveMockInterview() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [role, setRole] = useState("Machine Learning / Full-Stack Engineer");
  const [company, setCompany] = useState("General Tech");
  const [messages, setMessages] = useState<MockInterviewMessage[]>([]);
  const [userInput, setUserInput] = useState("");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const isCloudUser = Boolean(user && !user.isLocalSandbox && auth.currentUser && auth.currentUser.uid === user.uid);

  // Initialize Speech Recognition if supported in browser
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event: any) => {
          let currentTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          setUserInput((prev) => prev + " " + currentTranscript.trim());
        };

        recognition.onerror = () => {
          setIsRecording(false);
        };

        recognitionRef.current = recognition;
      }
    }
  }, []);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      toast("Voice recognition is not supported in this browser. Please type your response.", "info");
      return;
    }
    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      recognitionRef.current.start();
      setIsRecording(true);
      toast("Microphone listening... Speak clearly.", "info");
    }
  };

  const startInterview = () => {
    setSessionActive(true);
    setMessages([
      {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: `Hello! I will be your Senior Hiring Manager conducting your technical and behavioral assessment for ${role} at ${company}.\n\nLet's begin with your flagship project: Can you describe a challenging architectural bottleneck or system scaling issue you faced, and walk me through the trade-offs you evaluated to resolve it?`,
        questionType: "Technical",
        timestamp: new Date().toISOString(),
      },
    ]);
    setCurrentQuestionIndex(1);
  };

  const handleSendAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isEvaluating) return;

    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }

    const userText = userInput.trim();
    setUserInput("");

    const userMsg: MockInterviewMessage = {
      id: `msg-user-${Date.now()}`,
      role: "user",
      content: userText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsEvaluating(true);

    try {
      const activeQuestion = messages[messages.length - 1]?.content || "Flagship engineering project discussion";
      
      const res = await apiClient<{ success: boolean; evaluation: any }>("/api/interview/evaluate-answer", {
        method: "POST",
        body: JSON.stringify({
          question: activeQuestion,
          answer: userText,
          targetRole: role,
        }),
      });

      const evaluation = res.evaluation;

      // Add feedback and next question
      const aiResponseMsg: MockInterviewMessage = {
        id: `msg-ai-${Date.now()}`,
        role: "assistant",
        content: evaluation.nextSuggestedQuestion || "Thank you for sharing that experience. Can you tell me about a time when you had to push back on a product requirement due to technical constraints?",
        questionType: currentQuestionIndex % 2 === 0 ? "Behavioral" : "Technical",
        evaluation: evaluation,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiResponseMsg]);
      setCurrentQuestionIndex((prev) => prev + 1);

      // Save session safely
      if (user) {
        const sessionId = `session-${Date.now()}`;
        const sessionRecord: MockInterviewSession = {
          id: sessionId,
          targetRole: role,
          targetCompany: company,
          messages: [...messages, userMsg, aiResponseMsg],
          createdAt: new Date().toISOString(),
          overallScore: evaluation.score,
        };

        if (isCloudUser) {
          try {
            await setDoc(doc(db, "users", user.uid, "interviewPreps", sessionId), sessionRecord);
          } catch (e) {
            console.warn("Could not save interview to cloud Firestore:", e);
          }
        } else {
          try {
            const local = JSON.parse(localStorage.getItem(`talentarc_interviews_${user.uid}`) || "[]");
            local.push(sessionRecord);
            localStorage.setItem(`talentarc_interviews_${user.uid}`, JSON.stringify(local));
          } catch {}
        }
      }
    } catch (err: any) {
      toast("Error evaluating answer: " + err.message, "error");
    } finally {
      setIsEvaluating(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isEvaluating]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-display text-slate-900 flex items-center gap-2">
            Interactive AI Mock Interview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Voice-enabled simulator scoring your responses 1-10 with the STAR framework.
          </p>
        </div>

        {!sessionActive && (
          <div className="flex items-center gap-3">
            <select
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-white text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="General Tech">General Tech</option>
              <option value="Google">Google Standard</option>
              <option value="Stripe">Stripe API Engineering</option>
              <option value="Netflix">Netflix High Concurrency</option>
              <option value="Meta">Meta High Velocity</option>
              <option value="Amazon">Amazon Leadership</option>
            </select>
            <button
              onClick={startInterview}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-amber-200" /> Start Session
            </button>
          </div>
        )}
      </div>

      {/* Main Chat Interface */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col h-[650px]">
        
        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!sessionActive ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">
                Ready for your targeted mock interview?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                The AI will simulate real senior hiring manager questions targeting the gaps found in your resume audit. You can answer via text or microphone.
              </p>
              <button
                onClick={startInterview}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md cursor-pointer"
              >
                Launch Mock Interview
              </button>
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  } space-y-2`}
                >
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    <span>{msg.role === "user" ? "You" : "Senior Interviewer"}</span>
                    <span>•</span>
                    <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>

                  <div
                    className={`max-w-2xl p-4 rounded-2xl text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-indigo-600 text-white rounded-tr-none shadow-sm"
                        : "bg-slate-100 text-slate-900 rounded-tl-none border border-slate-200"
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>
                  </div>

                  {/* If message contains AI Evaluation Card */}
                  {msg.evaluation && (
                    <div className="max-w-2xl w-full bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 mt-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-amber-500" />
                          Answer Scorecard:
                        </span>
                        <span className="text-sm font-black px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {msg.evaluation.score} / 10
                        </span>
                      </div>

                      {/* Strengths & Gaps */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 text-emerald-900">
                          <strong className="block mb-1 text-emerald-800">✓ Strengths</strong>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {msg.evaluation.strengths?.map((s: string, idx: number) => (
                              <li key={idx}>{s}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-amber-900">
                          <strong className="block mb-1 text-amber-800">▲ Gaps to Refine</strong>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {msg.evaluation.gaps?.map((g: string, idx: number) => (
                              <li key={idx}>{g}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Model Answer Toggle */}
                      {msg.evaluation.modelAnswer && (
                        <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                          <span className="text-[10px] font-bold uppercase text-indigo-600 block">
                            Exemplary 10/10 Model Response
                          </span>
                          <p className="text-[11px] text-slate-700 leading-relaxed italic">
                            "{msg.evaluation.modelAnswer}"
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {isEvaluating && (
                <div className="flex items-center gap-2 text-xs text-indigo-600 font-semibold animate-pulse">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Evaluating clarity, STAR structure, and technical depth...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Bottom Input Form */}
        {sessionActive && (
          <form
            onSubmit={handleSendAnswer}
            className="p-4 bg-slate-50 border-t border-slate-200 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleRecording}
              className={`p-2.5 rounded-xl transition-colors cursor-pointer ${
                isRecording
                  ? "bg-rose-500 text-white animate-pulse"
                  : "bg-white text-slate-600 hover:text-indigo-600 border border-slate-200"
              }`}
              title={isRecording ? "Stop voice input" : "Speak your answer with microphone"}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder={isRecording ? "Listening to your voice..." : "Type your interview response..."}
              disabled={isEvaluating}
              className="flex-1 px-4 py-2.5 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <button
              type="submit"
              disabled={!userInput.trim() || isEvaluating}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Submit</span>
            </button>
          </form>
        )}

      </div>

    </div>
  );
}
