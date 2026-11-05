import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  Target, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  Mail, 
  Lock, 
  User as UserIcon,
  RefreshCw,
  Compass,
  FileCheck,
  TrendingUp,
  Cpu,
  Award,
  ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";

interface AuthPageProps {
  mode: "login" | "register";
}

export function AuthPage({ mode }: AuthPageProps) {
  const [currentMode, setCurrentMode] = useState<"login" | "register">(mode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");

  const { login, register, loginWithGoogle, loginAsGuest, loginWithDemoCandidate, resetPassword, user, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Keep internal mode in sync with route prop
  useEffect(() => {
    setCurrentMode(mode);
  }, [mode]);

  // Redirect target safely sanitized to avoid redirect loops
  const rawFrom = (location.state as any)?.from?.pathname;
  const targetDestination = rawFrom && rawFrom !== "/login" && rawFrom !== "/register" ? rawFrom : "/dashboard";

  // Auto-redirect only when user is verified and loading has settled
  useEffect(() => {
    if (!loading && user) {
      navigate(targetDestination, { replace: true });
    }
  }, [user, loading, targetDestination, navigate]);

  // Password Strength Calculation (min 8 chars, uppercase, lowercase, number)
  const hasLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const strengthScore = [hasLength, hasUpper, hasLower, hasNumber].filter(Boolean).length;

  const handleTabSwitch = (newMode: "login" | "register") => {
    setCurrentMode(newMode);
    navigate(newMode === "login" ? "/login" : "/register", {
      replace: true,
      state: location.state,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast("Please provide both email and password.", "error");
      return;
    }

    if (currentMode === "register") {
      if (password !== confirmPassword) {
        toast("Passwords do not match.", "error");
        return;
      }
      if (strengthScore < 2) {
        toast("Please provide a password with at least 8 characters.", "error");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (currentMode === "login") {
        await login(email, password, rememberMe);
      } else {
        await register(email, password, fullName || "Candidate");
      }
      navigate(targetDestination, { replace: true });
    } catch {
      // Error handled inside AuthContext with toast
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(targetDestination, { replace: true });
    } catch {
      // Handled in AuthContext
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuestSignIn = async () => {
    setIsSubmitting(true);
    try {
      await loginAsGuest();
      navigate(targetDestination, { replace: true });
    } catch {
      // Handled in AuthContext
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoSignIn = async () => {
    setIsSubmitting(true);
    try {
      await loginWithDemoCandidate();
      navigate(targetDestination, { replace: true });
    } catch {
      // Handled in AuthContext
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      toast("Please enter your registered email address.", "error");
      return;
    }
    await resetPassword(forgotEmail);
    setShowForgotModal(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-indigo-50/25 to-slate-100 flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      
      {/* Ambient background glowing orbs */}
      <div className="absolute top-0 -left-20 w-96 h-96 bg-indigo-300/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -right-20 w-96 h-96 bg-purple-300/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-sky-200/15 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container Card */}
      <motion.div 
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-5xl w-full mx-auto bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative z-10"
      >
        
        {/* LEFT PANEL: HERO SHOWCASE & MULTI-AGENT SIMULATION */}
        <div className="lg:col-span-5 bg-gradient-to-br from-indigo-700 via-indigo-800 to-indigo-950 p-6 sm:p-8 lg:p-10 text-white flex flex-col justify-between relative overflow-hidden shadow-inner">
          
          {/* Subtle gradient light flare */}
          <div className="absolute -top-32 -left-32 w-72 h-72 bg-indigo-400/25 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -right-32 w-72 h-72 bg-purple-400/25 rounded-full blur-3xl pointer-events-none" />

          {/* Top Brand & Live Badge */}
          <div className="space-y-6 relative z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white text-indigo-700 flex items-center justify-center font-display font-black text-xl shadow-md">
                  TA
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-black font-display tracking-tight text-white">
                      TalentArc
                    </h1>
                    <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-white/20 text-indigo-100 border border-white/20">
                      AI
                    </span>
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                    ATS Optimizer & Placement Platform
                  </p>
                </div>
              </div>

              {/* Live Status Pill */}
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-[11px] font-medium backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Multi-Agent Online</span>
              </div>
            </div>

            {/* Headline */}
            <div className="space-y-2 pt-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight font-display text-white">
                {currentMode === "login" 
                  ? "Elevate Your Career with 98%+ ATS Resumes." 
                  : "Turn Rejections into Offers with Automated Fixes."}
              </h2>
              <p className="text-xs text-indigo-100/90 leading-relaxed">
                Parallel AI pipeline evaluating your resume against target tech stacks, Google XYZ metric formulas, and direct in-place mistake correction.
              </p>
            </div>

            {/* Interactive Live ATS Simulation Card */}
            <motion.div 
              whileHover={{ scale: 1.02 }}
              transition={{ duration: 0.2 }}
              className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-3 shadow-lg"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-indigo-100 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-300" />
                  Target ATS Placement Score
                </span>
                <span className="font-mono font-black text-emerald-300 text-sm">
                  98.4%
                </span>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full bg-black/25 rounded-full h-2 overflow-hidden p-0.5 border border-white/10">
                <motion.div 
                  initial={{ width: "30%" }}
                  animate={{ width: "98.4%" }}
                  transition={{ duration: 1.2, ease: "easeOut" }}
                  className="bg-gradient-to-r from-emerald-400 to-teal-300 h-full rounded-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="bg-white/10 rounded-lg p-2 border border-white/10">
                  <p className="text-indigo-200 text-[10px] uppercase font-bold">Auditor Verdict</p>
                  <p className="font-semibold text-white truncate">100% Keyword Parity</p>
                </div>
                <div className="bg-white/10 rounded-lg p-2 border border-white/10">
                  <p className="text-indigo-200 text-[10px] uppercase font-bold">Advocate Impact</p>
                  <p className="font-semibold text-white truncate">Google XYZ Formula</p>
                </div>
              </div>
            </motion.div>

            {/* Feature Checkpoints */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center gap-2.5 text-xs text-indigo-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>3-Agent Parallel Deliberation (Auditor & Advocate)</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-indigo-100">
                <Target className="w-4 h-4 text-sky-300 shrink-0" />
                <span>Standard Ivy-League & Big Tech ATS Layouts</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-indigo-100">
                <Zap className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Interactive Mock Interview with STAR scoring</span>
              </div>
            </div>
          </div>

          {/* Left Footer */}
          <div className="pt-6 text-[11px] text-indigo-200/80 border-t border-indigo-600/40 mt-6 relative z-10 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Firebase Encrypted Authentication</span>
            </span>
            <span className="font-mono text-[10px] text-indigo-300">v3.8 Flash</span>
          </div>
        </div>

        {/* RIGHT PANEL: AUTHENTICATION FORM WITH ANIMATED TABS */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center bg-white">
          
          {/* Header Segmented Pill Switcher */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-2xl font-black text-slate-900 font-display">
                  {currentMode === "login" ? "Welcome back" : "Create candidate account"}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {currentMode === "login"
                    ? "Sign in to access your resumes, score trends, and job pipeline."
                    : "Join thousands of candidates passing Big Tech resume filters."}
                </p>
              </div>
            </div>

            {/* Interactive Segmented Pill Switcher */}
            <div className="p-1 rounded-2xl bg-slate-100 border border-slate-200/80 flex items-center relative">
              <button
                type="button"
                onClick={() => handleTabSwitch("login")}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all duration-200 relative z-10 cursor-pointer ${
                  currentMode === "login"
                    ? "text-indigo-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {currentMode === "login" && (
                  <motion.div
                    layoutId="activeTabIndicator"
                    className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-200/60 -z-10"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  />
                )}
                <span>Sign In</span>
              </button>

              <button
                type="button"
                onClick={() => handleTabSwitch("register")}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all duration-200 relative z-10 cursor-pointer ${
                  currentMode === "register"
                    ? "text-indigo-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {currentMode === "register" && (
                  <motion.div
                    layoutId="activeTabIndicator"
                    className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-200/60 -z-10"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  />
                )}
                <span>Create Account</span>
              </button>
            </div>
          </div>

          {/* Quick 1-Click Action Buttons */}
          <div className="space-y-2.5 mb-6">
            
            {/* 1-Click Demo Candidate Profile (Alex Morgan) */}
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              type="button"
              onClick={handleDemoSignIn}
              disabled={isSubmitting}
              className="w-full flex items-center justify-between p-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50/80 via-amber-100/40 to-amber-50/80 hover:from-amber-100/90 hover:to-amber-100 text-amber-950 font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="block font-black text-amber-950 leading-tight">
                    1-Click Demo Candidate Access
                  </span>
                  <span className="block text-[10px] text-amber-700 font-medium">
                    Alex Morgan (Senior Full-Stack Engineer, 98% ATS profile)
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-600 shrink-0" />
            </motion.button>

            {/* Social Logins Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              
              {/* Google Sign-In */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-3 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              {/* Instant Guest */}
              <button
                type="button"
                onClick={handleGuestSignIn}
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                <span>Continue as Guest</span>
              </button>
            </div>
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center mb-6">
            <div className="border-t border-slate-200 w-full" />
            <span className="bg-white px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 absolute">
              Or with credentials
            </span>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Full Name in Register Mode */}
            <AnimatePresence initial={false}>
              {currentMode === "register" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Alex Mercer"
                      className="w-full pl-10 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@domain.com"
                  className="w-full pl-10 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Password
                </label>
                {currentMode === "login" && (
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password strength meter for registration */}
              {currentMode === "register" && password && (
                <motion.div 
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 space-y-1"
                >
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          strengthScore >= step
                            ? strengthScore <= 2
                              ? "bg-amber-400"
                              : "bg-emerald-500"
                            : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-500 block font-medium">
                    {strengthScore <= 2
                      ? "Weak (requires 8+ characters, uppercase, and numbers)"
                      : strengthScore === 3
                      ? "Good password"
                      : "Strong password ✓"}
                  </span>
                </motion.div>
              )}
            </div>

            {/* Confirm Password in Register Mode */}
            <AnimatePresence initial={false}>
              {currentMode === "register" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Remember Me */}
            {currentMode === "login" && (
              <div className="flex items-center">
                <input
                  id="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 block text-xs font-medium text-slate-600 cursor-pointer">
                  Remember me on this browser
                </label>
              </div>
            )}

            {/* Submit Button */}
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[44px]"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : currentMode === "login" ? (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <Sparkles className="w-4 h-4" />
                </>
              )}
            </motion.button>
          </form>

        </div>

      </motion.div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-200 shadow-2xl space-y-4 text-slate-900"
          >
            <h4 className="text-base font-bold text-slate-900">
              Reset Your Password
            </h4>
            <p className="text-xs text-slate-500">
              Enter your registered email address to receive password reset instructions.
            </p>
            <form onSubmit={handleSendReset} className="space-y-3">
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="alex@domain.com"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Send Reset Link
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
}
