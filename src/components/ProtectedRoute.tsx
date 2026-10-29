import React, { useState, useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, loginAsGuest } = useAuth();
  const location = useLocation();
  const [tookTooLong, setTookTooLong] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTookTooLong(true);
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 animate-pulse flex items-center justify-center text-white font-black text-xl shadow-lg">
          TA
        </div>
        <div className="space-y-2 text-center max-w-xs w-full">
          <div className="h-4 bg-slate-200 rounded animate-pulse w-3/4 mx-auto" />
          <div className="h-3 bg-slate-200 rounded animate-pulse w-1/2 mx-auto" />
        </div>
        {tookTooLong && (
          <div className="pt-3 text-center">
            <button
              type="button"
              onClick={() => loginAsGuest()}
              className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl shadow-md hover:bg-indigo-700 transition-all cursor-pointer"
            >
              Instant Candidate Access →
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!user) {
    // Preserve attempted destination in state for post-login redirect
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
