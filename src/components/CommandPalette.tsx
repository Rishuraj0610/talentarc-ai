import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Search, 
  LayoutDashboard, 
  FileText, 
  Kanban, 
  MessageSquare, 
  Compass, 
  Send, 
  Linkedin, 
  X
} from "lucide-react";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  // Listen for Ctrl+K / Cmd+K shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (isOpen) onClose();
      } else if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  interface CommandAction {
    label: string;
    icon: any;
    path?: string;
    action?: () => void;
    category: string;
  }

  const actions: CommandAction[] = [
    { label: "Dashboard & Analytics", icon: LayoutDashboard, path: "/dashboard", category: "Navigation" },
    { label: "ATS Resume Builder & Corrector", icon: FileText, path: "/builder", category: "Navigation" },
    { label: "Job Application Tracker (Kanban)", icon: Kanban, path: "/tracker", category: "Navigation" },
    { label: "Interactive Mock Interview AI", icon: MessageSquare, path: "/interview", category: "Navigation" },
    { label: "Skill-Gap Roadmap & Projects", icon: Compass, path: "/skill-gap", category: "Navigation" },
    { label: "Cold Email & Networking Outreach", icon: Send, path: "/outreach", category: "Navigation" },
    { label: "LinkedIn Profile SEO Optimizer", icon: Linkedin, path: "/linkedin", category: "Navigation" },
  ];

  const filtered = actions.filter((a) =>
    a.label.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (item: CommandAction) => {
    if (item.path) {
      navigate(item.path);
    } else if (item.action) {
      item.action();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-start justify-center pt-20 px-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100 bg-white">
          <Search className="w-5 h-5 text-indigo-600" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands, features, tools... (Esc to close)"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action List */}
        <div className="max-h-72 overflow-y-auto p-2 space-y-1 bg-white">
          {filtered.length > 0 ? (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={idx}
                  onClick={() => handleSelect(item)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs text-slate-700 hover:bg-indigo-50/80 hover:text-indigo-700 transition-colors text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                    <span className="font-semibold">{item.label}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 uppercase font-mono px-1.5 py-0.5 rounded bg-slate-100">
                    {item.category}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="p-8 text-center text-xs text-slate-400">
              No matching actions found for "{query}".
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500 font-medium">
          <span>Navigate with mouse or click</span>
          <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">ESC to dismiss</span>
        </div>

      </div>
    </div>
  );
}
