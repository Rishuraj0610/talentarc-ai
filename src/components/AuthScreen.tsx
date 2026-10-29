import React, { useState } from "react";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile,
  signInAnonymously
} from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { 
  Sparkles, 
  Lock, 
  Mail, 
  User, 
  ArrowRight, 
  CheckCircle2, 
  ShieldAlert, 
  Briefcase, 
  Globe, 
  ArrowUpRight, 
  Info,
  Layers,
  ChevronRight,
  ShieldCheck,
  Check
} from "lucide-react";
import { AppUser } from "../App";
import { motion, AnimatePresence } from "motion/react";

interface AuthScreenProps {
  onAuthSuccess: (user: AppUser) => void;
  addToast: (message: string, type: "success" | "error" | "info") => void;
}

export default function AuthScreen({ onAuthSuccess, addToast }: AuthScreenProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showSandboxFallback, setShowSandboxFallback] = useState(false);

  // Interactive Live Matching Simulation State
  const [simSkills, setSimSkills] = useState([
    { id: "react", name: "React 18", matched: true, type: "frontend" },
    { id: "ts", name: "TypeScript", matched: true, type: "language" },
    { id: "node", name: "NodeJS", matched: true, type: "backend" },
    { id: "docker", name: "Docker", matched: false, type: "devops" },
    { id: "sys", name: "System Design", matched: true, type: "architecture" },
    { id: "k8s", name: "Kubernetes", matched: false, type: "devops" }
  ]);
  const [laserPulse, setLaserPulse] = useState(false);

  const toggleSimSkill = (id: string) => {
    setSimSkills(prev => prev.map(s => s.id === id ? { ...s, matched: !s.matched } : s));
    setLaserPulse(true);
    setTimeout(() => setLaserPulse(false), 800);
  };

  const simScore = Math.round((simSkills.filter(s => s.matched).length / simSkills.length) * 100);

  const activateLocalSandbox = (customName?: string, customEmail?: string) => {
    const finalName = customName || displayName || "Demo Recruiter (Sandbox)";
    const finalEmail = customEmail || email || "demo@agenticrecruit.io";
    const localUser: AppUser = {
      uid: "local-recruiter-" + Date.now(),
      email: finalEmail,
      displayName: finalName,
      isLocalSandbox: true
    };
    localStorage.setItem("sandbox_recruiter_user", JSON.stringify(localUser));
    addToast(`Successfully activated high-fidelity Local Recruiter Sandbox as ${finalName}!`, "success");
    onAuthSuccess(localUser);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    if (!agreeTerms && isRegister) {
      setErrorMsg("Please agree to the Terms of Service to create an account.");
      setIsLoading(false);
      return;
    }

    if (!email || !password) {
      setErrorMsg("Please fill in all required fields.");
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      setIsLoading(false);
      return;
    }

    try {
      if (isRegister) {
        if (!displayName) {
          setErrorMsg("Please enter a display name.");
          setIsLoading(false);
          return;
        }

        // Create Firebase Authentication Account
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Update profile display name
        await updateProfile(user, { displayName });

        // Save metadata schema in Firestore "users" entity
        try {
          await setDoc(doc(db, "users", user.uid), {
            uid: user.uid,
            email: user.email,
            displayName: displayName,
            createdAt: new Date().toISOString(),
          });
        } catch (dbErr) {
          console.warn("Firestore user record save failed:", dbErr);
        }

        const appUser: AppUser = {
          uid: user.uid,
          email: user.email || "",
          displayName: displayName,
          isLocalSandbox: false
        };
        addToast(`Welcome aboard, ${displayName}! Your recruiter workspace is set up.`, "success");
        onAuthSuccess(appUser);
      } else {
        // Sign in Existing Account
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        const appUser: AppUser = {
          uid: user.uid,
          email: user.email || "",
          displayName: user.displayName || "Recruiter",
          isLocalSandbox: false
        };
        addToast(`Welcome back, ${user.displayName || user.email}!`, "success");
        onAuthSuccess(appUser);
      }
    } catch (err: any) {
      console.warn("Auth action error handled:", err);
      let message = err.message;
      if (err.code === "auth/email-already-in-use") {
        message = "This email address is already in use by another account.";
      } else if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        message = "Incorrect email address or password. Please try again.";
      } else if (err.code === "auth/invalid-email") {
        message = "Please enter a valid email address.";
      } else if (
        err.code === "auth/admin-restricted-operation" || 
        err.code === "auth/operation-not-allowed" || 
        err.message?.includes("admin-restricted-operation") || 
        err.message?.includes("operation-not-allowed")
      ) {
        setShowSandboxFallback(true);
        message = "Firebase Authentication is currently restricted. Automatically launching your secure Local Recruiter Sandbox session...";
        addToast(message, "info");
        activateLocalSandbox(displayName || "Recruiter", email);
        return;
      }
      setErrorMsg(message);
      addToast(message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const userCredential = await signInAnonymously(auth);
      const user = userCredential.user;
      
      await updateProfile(user, { displayName: "Demo Recruiter" });
      
      // Save metadata schema in Firestore "users" entity
      try {
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          email: "demo@agenticrecruit.io",
          displayName: "Demo Recruiter",
          createdAt: new Date().toISOString(),
        });
      } catch (dbErr) {
        console.warn("Firestore user record save failed:", dbErr);
      }

      const appUser: AppUser = {
        uid: user.uid,
        email: "demo@agenticrecruit.io",
        displayName: "Demo Recruiter",
        isLocalSandbox: false
      };
      addToast("Signed in as Demo Recruiter! Feel free to explore all features.", "success");
      onAuthSuccess(appUser);
    } catch (err: any) {
      console.warn("Demo sign-in failed, launching Local Sandbox fallback...", err);
      // Automatically fall back to Local Sandbox on auth-restricted or operation-not-allowed error
      activateLocalSandbox("Demo Recruiter", "demo@agenticrecruit.io");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden relative">
      
      {/* Immersive Background Grid Lines */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:5rem_5rem] opacity-35 pointer-events-none z-0"></div>
      
      {/* Ambient Neon Glowing Orbs */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none z-0 animate-pulse"></div>
      <div className="absolute top-[30%] right-[-10%] w-[500px] h-[500px] bg-indigo-500/15 rounded-full blur-3xl pointer-events-none z-0"></div>
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none z-0"></div>

      {/* Pulsing Laser Scan Bar (Full page scan) */}
      <motion.div 
        animate={{ y: ["0vh", "95vh", "0vh"] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent shadow-[0_0_15px_rgba(99,102,241,0.6)] z-1 pointer-events-none"
      />

      {/* 1. Sleek Top Navigation Bar with glass styling */}
      <header className="w-full bg-slate-950/60 backdrop-blur-md border-b border-slate-900 px-6 py-4 flex items-center justify-between z-20 sticky top-0 shadow-lg">
        <div className="flex items-center gap-3">
          {/* Platform Logo */}
          <div className="w-9 h-9 bg-linear-to-tr from-indigo-500 to-indigo-700 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight text-white font-display block">
              AgenticRecruit
            </span>
            <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block -mt-1">
              Platform500
            </span>
          </div>
        </div>

        {/* Central Hint Line */}
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 font-medium">
          <Globe className="w-3.5 h-3.5 text-indigo-400/80 animate-spin" style={{ animationDuration: "6s" }} />
          <span>Secure Cloud Ingress Access Gateway</span>
        </div>

        {/* Navigation Actions */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleDemoSignIn}
            className="text-xs font-bold text-slate-300 hover:text-indigo-400 transition-colors py-1 px-3 cursor-pointer"
          >
            Go to Main Demo
          </button>
          
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setErrorMsg("");
            }}
            className="px-4 py-2 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs font-bold text-slate-200 hover:text-indigo-400 bg-slate-900/60 backdrop-blur-md transition-all duration-200 cursor-pointer shadow-md"
          >
            {isRegister ? "Login to Account" : "Register"}
          </button>
        </div>
      </header>

      {/* 2. Content Section */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-8 lg:py-4 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10 min-h-[580px]">
        
        {/* LEFT COLUMN: Pristine White Auth Card */}
        <div className="lg:col-span-5 w-full relative">
          {/* Elegant colored border glow backdrop for high-contrast presentation */}
          <div className="absolute -inset-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-[32px] blur-2xl opacity-20 pointer-events-none"></div>

          <div className="w-full bg-white/95 backdrop-blur-xl border border-white rounded-[28px] p-7 md:p-8 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.35)] space-y-6 hover:shadow-[0_30px_70px_rgba(99,102,241,0.15)] transition-all duration-300">
            
            {/* Custom profile avatar & card header */}
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center shadow-md border border-indigo-100 relative overflow-hidden shrink-0">
                <div className="w-4 h-4 rounded-full bg-indigo-600 mt-[-3px]"></div>
                <div className="w-8 h-4 rounded-t-full bg-indigo-600 absolute bottom-1"></div>
              </div>

              <div>
                <span className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest block">
                  {isRegister ? "Step 1/3: Personal Profile" : "Secure Authentication Gateway"}
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight font-display mt-0.5">
                  {isRegister ? "Create Account" : "Access Platform500"}
                </h2>
              </div>
            </div>

            {/* Premium Sliding Segmented Tab Selector */}
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-2xl border border-slate-200/50 relative">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false);
                  setErrorMsg("");
                }}
                className={`py-2 text-xs font-extrabold rounded-xl transition-all relative z-10 cursor-pointer ${
                  !isRegister ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {!isRegister && (
                  <motion.div
                    layoutId="activeTabPill"
                    className="absolute inset-0 bg-white rounded-xl shadow-md border border-slate-200/60"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-20">Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true);
                  setErrorMsg("");
                }}
                className={`py-2 text-xs font-extrabold rounded-xl transition-all relative z-10 cursor-pointer ${
                  isRegister ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {isRegister && (
                  <motion.div
                    layoutId="activeTabPill"
                    className="absolute inset-0 bg-white rounded-xl shadow-md border border-slate-200/60"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-20">Create Account</span>
              </button>
            </div>

            {/* Error Message Alert */}
            <AnimatePresence mode="wait">
              {errorMsg && (
                <motion.div 
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="p-3.5 bg-rose-50 border border-rose-150 rounded-2xl flex items-start gap-3 text-xs text-rose-700 shadow-xs"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <p className="leading-relaxed font-medium">{errorMsg}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Local Sandbox Mode Recommendation */}
            {showSandboxFallback && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-3 text-amber-900">
                <div className="flex items-start gap-2.5 text-xs">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 animate-pulse" />
                  <div>
                    <h4 className="font-bold">Sandbox Bypasses Port Restrictions</h4>
                    <p className="leading-relaxed mt-0.5 text-amber-700 font-medium">
                      Your container operates in high security mode. Click below to continue via local client storage seamlessly.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => activateLocalSandbox()}
                  className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Launch Sandbox Environment
                </button>
              </div>
            )}

            {/* Form Inputs with beautiful borders and focus states */}
            <form onSubmit={handleAuth} className="space-y-4">
              <AnimatePresence mode="popLayout">
                {isRegister && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-1.5"
                  >
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block ml-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                        <User className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Alex Mercer"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 rounded-xl text-xs font-semibold text-slate-950 placeholder-slate-400 transition-all outline-hidden shadow-xs"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block ml-1">
                  Work Email Address
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email@mail.ru"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 rounded-xl text-xs font-semibold text-slate-950 placeholder-slate-400 transition-all outline-hidden shadow-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block ml-1">
                  Gateway Access Key
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 rounded-xl text-xs font-semibold text-slate-950 placeholder-slate-400 transition-all outline-hidden shadow-xs"
                  />
                </div>
              </div>

              {/* Terms Checkbox */}
              {isRegister && (
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setAgreeTerms(!agreeTerms)}
                    className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                      agreeTerms 
                        ? "bg-indigo-600 border-indigo-600 text-white" 
                        : "border-slate-300 bg-white text-transparent hover:border-slate-400"
                    }`}
                  >
                    {agreeTerms && <Check className="w-3 h-3 text-white" />}
                  </button>
                  <span className="text-[10px] font-bold text-slate-500">
                    I agree to the <span className="text-indigo-600 hover:underline cursor-pointer">Platform500 Terms of Use</span>
                  </span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-extrabold text-xs rounded-xl shadow-lg hover:shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Authenticating Recruiter...
                  </span>
                ) : (
                  <>
                    <span>{isRegister ? "Sign up" : "Sign in to Dashboard"}</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Separator / Presets */}
            <div className="relative py-0.5">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white border border-slate-200 rounded-full px-3 py-0.5 text-[9px] uppercase tracking-wider text-slate-500 font-extrabold">
                  Quick Fill Demo Profiles
                </span>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail("tech.lead@platform500.io");
                  setPassword("recruiter123");
                  setDisplayName("Alex Rivera (Tech Lead)");
                  addToast("Loaded Lead Technical Recruiter profile!", "info");
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-indigo-500 bg-white hover:bg-indigo-50/10 text-slate-700 hover:text-indigo-600 transition-all cursor-pointer text-[10px] font-extrabold shadow-xs"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                <span>Alex (Tech Lead)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail("director.hr@talentops.ai");
                  setPassword("recruiter123");
                  setDisplayName("Elena Rostova (HR Director)");
                  addToast("Loaded HR Talent Director profile!", "info");
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-emerald-500 bg-white hover:bg-emerald-50/10 text-slate-700 hover:text-emerald-600 transition-all cursor-pointer text-[10px] font-extrabold shadow-xs"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Elena (HR Director)</span>
              </button>
            </div>

            {/* Direct Playground Fallback Button */}
            <div className="pt-0.5">
              <button
                type="button"
                onClick={handleDemoSignIn}
                disabled={isLoading}
                className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-indigo-500 text-indigo-600 hover:text-indigo-700 font-extrabold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                <span>Instant Sandbox Demo (No signup required)</span>
              </button>
            </div>

          </div>
        </div>

        {/* RIGHT COLUMN: Highly Interactive & Animated Pictures Showcase / Dashboard Deck */}
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6 lg:pl-6 relative w-full h-full">
          
          {/* Picture Sections floating area */}
          <div className="relative h-[260px] w-full flex items-center justify-center overflow-visible">
            
            {/* Background neon orbit and glowing radial circle */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(99,102,241,0.15)_0%,_transparent_70%)] blur-2xl pointer-events-none"></div>

            {/* Floating Picture Card 1: Sarah Jenkins */}
            <motion.div 
              animate={{ 
                y: [0, -12, 0],
                rotate: [-1, 2, -1]
              }}
              transition={{ 
                repeat: Infinity, 
                duration: 6.5, 
                ease: "easeInOut" 
              }}
              whileHover={{ scale: 1.05, zIndex: 30 }}
              className="absolute left-[3%] top-[5%] bg-white border border-white rounded-2xl p-4 shadow-xl flex items-center gap-3.5 w-[240px] z-10 hover:shadow-2xl transition-shadow cursor-default"
            >
              <img 
                src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80" 
                alt="Sarah Jenkins" 
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500 shadow-md shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[8px] font-extrabold text-indigo-600 uppercase tracking-wider block truncate">UI Architect</span>
                  <span className="text-[8px] font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md shrink-0">
                    98% Fit
                  </span>
                </div>
                <h4 className="text-xs font-extrabold text-slate-800 truncate mt-0.5">Sarah Jenkins</h4>
                <p className="text-[9px] text-slate-500 font-bold truncate">Cohort Selection Node</p>
                <div className="flex gap-1 mt-1.5">
                  <span className="text-[8px] bg-slate-100 px-1.5 py-0.5 rounded-full text-slate-600 font-extrabold">React</span>
                  <span className="text-[8px] bg-slate-100 px-1.5 py-0.5 rounded-full text-slate-600 font-extrabold">TS</span>
                </div>
              </div>
            </motion.div>

            {/* Floating Picture Card 2: Marcus Chen */}
            <motion.div 
              animate={{ 
                y: [0, 12, 0],
                rotate: [3, -2, 3]
              }}
              transition={{ 
                repeat: Infinity, 
                duration: 5.5, 
                ease: "easeInOut",
                delay: 0.5
              }}
              whileHover={{ scale: 1.05, zIndex: 30 }}
              className="absolute right-[3%] bottom-[5%] bg-white border border-white rounded-2xl p-4 shadow-xl flex items-center gap-3.5 w-[250px] z-10 hover:shadow-2xl transition-shadow cursor-default"
            >
              <img 
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80" 
                alt="Marcus Chen" 
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border-2 border-orange-400 shadow-md shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[8px] font-extrabold text-orange-600 uppercase tracking-wider block truncate">AI Engineer</span>
                  <span className="text-[8px] font-extrabold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-md shrink-0">
                    Consensus
                  </span>
                </div>
                <h4 className="text-xs font-extrabold text-slate-800 truncate mt-0.5">Marcus Chen</h4>
                <p className="text-[9px] text-slate-500 font-bold truncate">Gemini Live Pipeline</p>
                <div className="flex gap-1 mt-1.5">
                  <span className="text-[8px] bg-slate-100 px-1.5 py-0.5 rounded-full text-slate-600 font-extrabold">AI</span>
                  <span className="text-[8px] bg-slate-100 px-1.5 py-0.5 rounded-full text-slate-600 font-extrabold">Python</span>
                </div>
              </div>
            </motion.div>

            {/* Floating Picture Card 3: Elena Petrova */}
            <motion.div 
              animate={{ 
                x: [0, 6, 0],
                y: [0, -10, 0]
              }}
              transition={{ 
                repeat: Infinity, 
                duration: 7, 
                ease: "easeInOut",
                delay: 1.2
              }}
              whileHover={{ scale: 1.05, zIndex: 30 }}
              className="absolute left-[34%] top-[38%] bg-white border border-white rounded-2xl p-4 shadow-2xl flex items-center gap-3.5 w-[240px] z-20 hover:shadow-2xl transition-shadow cursor-default"
            >
              <img 
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80" 
                alt="Elena Petrova" 
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 shadow-md shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[8px] font-extrabold text-emerald-600 uppercase tracking-wider block truncate">HR Analyst</span>
                  <span className="text-[8px] font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md shrink-0">
                    94% Fit
                  </span>
                </div>
                <h4 className="text-xs font-extrabold text-slate-800 truncate mt-0.5">Elena Petrova</h4>
                <p className="text-[9px] text-slate-500 font-bold truncate">Staff Recruiter Lead</p>
                <div className="flex gap-1 mt-1.5">
                  <span className="text-[8px] bg-slate-100 px-1.5 py-0.5 rounded-full text-slate-600 font-extrabold">Talent Ops</span>
                </div>
              </div>
            </motion.div>

          </div>

          {/* High Fidelity Active White-Themed Simulation Panel */}
          <div className="bg-white border border-white rounded-3xl p-6 shadow-2xl relative overflow-hidden">
            
            {/* Dynamic laser bar scan effect */}
            {laserPulse && (
              <motion.div 
                initial={{ y: "-100%" }}
                animate={{ y: "150%" }}
                transition={{ duration: 0.8, ease: "easeInOut" }}
                className="absolute inset-x-0 h-1.5 bg-gradient-to-r from-transparent via-indigo-500 to-transparent shadow-[0_0_15px_rgba(99,102,241,0.8)] pointer-events-none z-10"
              />
            )}

            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest block">Consensus Simulation Engine</span>
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">Interactive Match Matrix</h3>
              </div>
              
              {/* Dynamic Score display */}
              <div className="text-right">
                <span className="text-[9px] font-bold text-slate-400 block uppercase">Consensus Signal</span>
                <motion.span 
                  animate={{ scale: laserPulse ? [1, 1.15, 1] : 1 }}
                  className="text-2xl font-black text-indigo-600 tracking-tight block"
                >
                  {simScore}%
                </motion.span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed mb-4">
              Click to toggle candidate requirements. The recruiting engine will trigger live laser-scanning pulses to re-verify cohort consensus dynamically.
            </p>

            {/* Interactive requirements matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {simSkills.map((skill) => (
                <button
                  key={skill.id}
                  onClick={() => toggleSimSkill(skill.id)}
                  type="button"
                  className={`px-3 py-2.5 rounded-xl border transition-all duration-300 text-xs font-extrabold flex items-center justify-between group cursor-pointer ${
                    skill.matched 
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-200" 
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300"
                  }`}
                >
                  <span>{skill.name}</span>
                  {skill.matched ? (
                    <CheckCircle2 className="w-4 h-4 text-white shrink-0 ml-1 group-hover:scale-110 transition-transform" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0 ml-1" />
                  )}
                </button>
              ))}
            </div>

            {/* Footer metrics inside simulation panel */}
            <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-center">
              <div>
                <span className="text-base font-black text-slate-900 block">10x</span>
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Sourcing Speed</span>
              </div>
              <div className="border-x border-slate-100">
                <span className="text-base font-black text-indigo-600 block">Consensus</span>
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Multi-Agent</span>
              </div>
              <div>
                <span className="text-base font-black text-emerald-600 block">0%</span>
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Prompt Noise</span>
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* 3. Footer Credentials */}
      <footer className="w-full bg-slate-950/60 backdrop-blur-md border-t border-slate-900 py-4 px-6 text-center text-[10px] text-slate-500 font-medium z-20">
        <span>© {new Date().getFullYear()} AgenticRecruit (Platform500 LLC). Secured with Enterprise Grade Tokenization.</span>
      </footer>

    </div>
  );
}
