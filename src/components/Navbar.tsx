import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  Sparkles, 
  LayoutDashboard, 
  FileText, 
  Kanban, 
  MessageSquare, 
  Compass, 
  Send, 
  Linkedin, 
  LogOut, 
  User, 
  Trash2, 
  ChevronDown, 
  AlertTriangle, 
  RefreshCw,
  Search,
  Video,
  Menu,
  X
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useVideoBackground } from "../contexts/VideoBackgroundContext";

interface NavbarProps {
  onOpenCommandPalette?: () => void;
}

export function Navbar({ onOpenCommandPalette }: NavbarProps) {
  const { user, userProfile, logout, deleteAccount, resendVerification, verificationCooldown } = useAuth();
  const { isControlPanelOpen, setIsControlPanelOpen, isPlaying, videoType } = useVideoBackground();
  const location = useLocation();
  const navigate = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Auto-close mobile drawer on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "ATS Builder", href: "/builder", icon: FileText },
    { label: "Job Tracker", href: "/tracker", icon: Kanban },
    { label: "Mock Interview", href: "/interview", icon: MessageSquare },
    { label: "Skill Gap", href: "/skill-gap", icon: Compass },
    { label: "Cold Outreach", href: "/outreach", icon: Send },
    { label: "LinkedIn SEO", href: "/linkedin", icon: Linkedin },
  ];

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    navigate("/login");
  };

  const handleDeleteAccount = async () => {
    setShowDeleteConfirm(false);
    setDropdownOpen(false);
    await deleteAccount();
    navigate("/register");
  };

  const userInitials = userProfile?.displayName
    ? userProfile.displayName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : user?.email
    ? user.email.slice(0, 2).toUpperCase()
    : "TA";

  return (
    <>
      {/* Email Verification Banner if not verified and not anonymous */}
      {user && !user.isAnonymous && !user.emailVerified && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Please verify your email address to secure your account.</span>
          </div>
          <button
            type="button"
            onClick={resendVerification}
            disabled={verificationCooldown > 0}
            className="px-2.5 py-1 bg-slate-900 text-white rounded text-[11px] font-bold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {verificationCooldown > 0
              ? `Resend in ${verificationCooldown}s`
              : "Resend Verification Email"}
          </button>
        </div>
      )}

      {/* Main Navbar (Pure Light Theme) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 flex items-center justify-center font-display font-black text-lg text-white shadow-md group-hover:scale-105 transition-transform">
                TA
              </div>
              <div className="hidden sm:block">
                <span className="font-display font-black text-base tracking-tight text-slate-900 flex items-center gap-1.5">
                  TalentArc
                  <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                    AI
                  </span>
                </span>
              </div>
            </Link>

            {/* Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700 font-bold border border-indigo-150 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Controls: Command Palette, Video Background Toggle, User Profile */}
          <div className="flex items-center gap-2">
            
            {/* Command Palette Search Box */}
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs hover:border-slate-300 transition-all cursor-pointer shadow-2xs"
                title="Command Palette (Ctrl + K / Cmd + K)"
              >
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-medium text-slate-600">Search features...</span>
                <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200 font-mono shadow-2xs">
                  ⌘K
                </kbd>
              </button>
            )}

            {/* Animated Video Background Trigger */}
            <button
              type="button"
              onClick={() => setIsControlPanelOpen(!isControlPanelOpen)}
              className={`p-2 rounded-xl transition-colors cursor-pointer relative border ${
                isControlPanelOpen
                  ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                  : "bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200"
              }`}
              title="Animated Video Background Types & Controls"
              aria-label="Animated Video Background"
            >
              <Video className="w-4 h-4 text-indigo-600" />
              <span
                className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${
                  isPlaying ? "bg-emerald-500" : "bg-amber-400"
                }`}
              />
            </button>

            {/* Mobile Search Button (< md) */}
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                title="Search features (⌘K)"
                aria-label="Search features"
              >
                <Search className="w-4 h-4 text-slate-500" />
              </button>
            )}

            {/* Mobile Hamburger Toggle Button (< lg) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* User Profile Dropdown */}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-all cursor-pointer border border-transparent hover:border-slate-200"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={userProfile?.displayName || "User"}
                      className="w-8 h-8 rounded-full border border-indigo-300 object-cover shadow-2xs"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                      {userInitials}
                    </div>
                  )}
                  <div className="hidden md:block text-left text-xs leading-none">
                    <p className="font-bold text-slate-800">
                      {userProfile?.displayName || (user.isAnonymous ? "Guest Candidate" : "Candidate")}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {user.isAnonymous ? "Guest Mode" : "Candidate Pro"}
                    </p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {userProfile?.displayName || "Candidate"}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {user.email || "Candidate Session"}
                      </p>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/dashboard"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-indigo-50/70 hover:text-indigo-700 font-medium"
                      >
                        <LayoutDashboard className="w-4 h-4 text-indigo-500" /> Dashboard
                      </Link>
                      <Link
                        to="/builder"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-indigo-50/70 hover:text-indigo-700 font-medium"
                      >
                        <FileText className="w-4 h-4 text-emerald-500" /> ATS Resume Builder
                      </Link>
                      <Link
                        to="/tracker"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 hover:bg-indigo-50/70 hover:text-indigo-700 font-medium"
                      >
                        <Kanban className="w-4 h-4 text-purple-500" /> Job Tracker
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 text-slate-400" /> Sign Out
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" /> Delete Account
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 rounded-xl"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs"
                >
                  Get Started
                </Link>
              </div>
            )}

          </div>

        </div>

        {/* Mobile Navigation Drawer (< lg) */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white/98 backdrop-blur-xl border-t border-slate-200/90 shadow-xl px-4 py-4 space-y-3 transition-all animate-in fade-in slide-in-from-top-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all min-h-[44px] ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-700 hover:bg-slate-100/90 hover:text-slate-900 border border-slate-150"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-indigo-600"}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Mobile Actions Footer */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              {onOpenCommandPalette && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenCommandPalette();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-colors cursor-pointer min-h-[42px]"
                >
                  <Search className="w-3.5 h-3.5 text-slate-500" />
                  <span>Search features (⌘K)</span>
                </button>
              )}
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-600 font-bold hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer min-h-[42px]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Delete Account Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-200 shadow-2xl space-y-4">
            <h4 className="text-base font-bold text-rose-600">
              Delete Account Permanently?
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              This action is irreversible. All of your saved resumes, ATS score evaluations, job applications, and interview logs will be deleted immediately.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer shadow-xs"
              >
                Yes, Delete Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
