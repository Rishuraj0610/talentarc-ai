import React, { useState, useEffect } from "react";
import { 
  Plus, 
  Download, 
  Trash2, 
  Edit3, 
  Clock, 
  ChevronRight, 
  ChevronLeft,
  X
} from "lucide-react";
import { collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import { db, auth } from "../../firebase";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { JobApplication, ApplicationStatus } from "../../types";

const COLUMNS: { id: ApplicationStatus; label: string; color: string }[] = [
  { id: "wishlist", label: "Wishlist", color: "bg-slate-100 text-slate-700 border border-slate-200" },
  { id: "applied", label: "Applied", color: "bg-blue-50 text-blue-700 border border-blue-200" },
  { id: "screening", label: "OA / Screen", color: "bg-amber-50 text-amber-800 border border-amber-200" },
  { id: "interview", label: "Interviewing", color: "bg-purple-50 text-purple-700 border border-purple-200" },
  { id: "offer", label: "Offer Received", color: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
  { id: "rejected", label: "Archived / Rejected", color: "bg-rose-50 text-rose-700 border border-rose-200" },
];

export function ApplicationTracker() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingApp, setEditingApp] = useState<JobApplication | null>(null);

  // Form State
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jdLink, setJdLink] = useState("");
  const [salaryRange, setSalaryRange] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("applied");
  const [followUpDate, setFollowUpDate] = useState("");
  const [notes, setNotes] = useState("");

  const isCloudUser = Boolean(user && !user.isLocalSandbox && auth.currentUser && auth.currentUser.uid === user.uid);

  // Load applications
  useEffect(() => {
    async function fetchApps() {
      if (!user) return;
      try {
        setLoading(true);
        if (isCloudUser) {
          const colRef = collection(db, "users", user.uid, "applications");
          const snap = await getDocs(colRef);
          const list: JobApplication[] = [];
          snap.forEach((d) => list.push(d.data() as JobApplication));

          if (list.length === 0) {
            const sample: JobApplication = {
              id: `sample-app-${Date.now()}`,
              company: "Stripe",
              role: "Backend Infrastructure Engineer",
              jdLink: "https://stripe.com/jobs",
              salaryRange: "$165k - $190k",
              status: "interview",
              appliedDate: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10),
              followUpDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
              notes: "Passed OA test; behavioral & system design screen scheduled for Thursday.",
              ownerId: user.uid,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              statusHistory: [{ status: "applied", timestamp: new Date().toISOString() }],
            };
            setApplications([sample]);
            await setDoc(doc(db, "users", user.uid, "applications", sample.id), sample);
          } else {
            setApplications(list);
          }
        } else {
          // Local sandbox storage fallback
          const localStr = localStorage.getItem(`talentarc_apps_${user.uid}`);
          if (localStr) {
            setApplications(JSON.parse(localStr));
          } else {
            const sample: JobApplication = {
              id: `local-app-${Date.now()}`,
              company: "Stripe",
              role: "Backend Infrastructure Engineer",
              jdLink: "https://stripe.com/jobs",
              salaryRange: "$165k - $190k",
              status: "interview",
              appliedDate: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10),
              followUpDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
              notes: "Passed OA test; behavioral & system design screen scheduled for Thursday.",
              ownerId: user.uid,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              statusHistory: [{ status: "applied", timestamp: new Date().toISOString() }],
            };
            setApplications([sample]);
            localStorage.setItem(`talentarc_apps_${user.uid}`, JSON.stringify([sample]));
          }
        }
      } catch (err) {
        console.warn("[Tracker] Fetch applications fallback to local storage:", err);
        try {
          const localStr = localStorage.getItem(`talentarc_apps_${user.uid}`);
          if (localStr) {
            setApplications(JSON.parse(localStr));
          }
        } catch {
          // Ignore parse errors
        }
      } finally {
        setLoading(false);
      }
    }
    fetchApps();
  }, [user, isCloudUser]);

  // Save / Update Application
  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !company || !role) {
      toast("Company and Role are required.", "error");
      return;
    }

    const now = new Date().toISOString();
    const appId = editingApp ? editingApp.id : `app-${Date.now()}`;

    const appData: JobApplication = {
      id: appId,
      company,
      role,
      jdLink: jdLink || undefined,
      salaryRange: salaryRange || undefined,
      status,
      appliedDate: editingApp?.appliedDate || now.slice(0, 10),
      followUpDate: followUpDate || undefined,
      notes: notes || undefined,
      ownerId: user.uid,
      createdAt: editingApp?.createdAt || now,
      updatedAt: now,
      statusHistory: editingApp
        ? editingApp.status !== status
          ? [...(editingApp.statusHistory || []), { status, timestamp: now }]
          : editingApp.statusHistory
        : [{ status, timestamp: now }],
    };

    try {
      const nextApps = editingApp
        ? applications.map((a) => (a.id === appId ? appData : a))
        : [...applications, appData];
      
      setApplications(nextApps);

      if (isCloudUser) {
        await setDoc(doc(db, "users", user.uid, "applications", appId), appData);
      } else {
        localStorage.setItem(`talentarc_apps_${user.uid}`, JSON.stringify(nextApps));
      }

      toast(editingApp ? "Application updated." : "Application tracked!", "success");
      setShowAddModal(false);
      resetForm();
    } catch (err: any) {
      toast("Error saving application: " + err.message, "error");
    }
  };

  const handleDeleteApp = async (appId: string) => {
    if (!user) return;
    try {
      const nextApps = applications.filter((a) => a.id !== appId);
      setApplications(nextApps);

      if (isCloudUser) {
        await deleteDoc(doc(db, "users", user.uid, "applications", appId));
      } else {
        localStorage.setItem(`talentarc_apps_${user.uid}`, JSON.stringify(nextApps));
      }

      toast("Application removed.", "info");
    } catch (err: any) {
      toast("Could not delete application: " + err.message, "error");
    }
  };

  const handleMoveStatus = async (app: JobApplication, newStatus: ApplicationStatus) => {
    if (!user) return;
    const now = new Date().toISOString();
    const updatedApp: JobApplication = {
      ...app,
      status: newStatus,
      updatedAt: now,
      statusHistory: [...(app.statusHistory || []), { status: newStatus, timestamp: now }],
    };

    const nextApps = applications.map((a) => (a.id === app.id ? updatedApp : a));
    setApplications(nextApps);

    try {
      if (isCloudUser) {
        await setDoc(doc(db, "users", user.uid, "applications", app.id), updatedApp);
      } else {
        localStorage.setItem(`talentarc_apps_${user.uid}`, JSON.stringify(nextApps));
      }
    } catch (err) {
      console.warn("Could not sync move status:", err);
    }
  };

  const openEditModal = (app: JobApplication) => {
    setEditingApp(app);
    setCompany(app.company);
    setRole(app.role);
    setJdLink(app.jdLink || "");
    setSalaryRange(app.salaryRange || "");
    setStatus(app.status);
    setFollowUpDate(app.followUpDate || "");
    setNotes(app.notes || "");
    setShowAddModal(true);
  };

  const resetForm = () => {
    setEditingApp(null);
    setCompany("");
    setRole("");
    setJdLink("");
    setSalaryRange("");
    setStatus("applied");
    setFollowUpDate("");
    setNotes("");
  };

  const handleExportCsv = () => {
    if (applications.length === 0) {
      toast("No applications to export.", "info");
      return;
    }
    const headers = ["Company", "Role", "Status", "Applied Date", "Follow Up Date", "Salary", "JD Link", "Notes"];
    const rows = applications.map((a) => [
      `"${a.company.replace(/"/g, '""')}"`,
      `"${a.role.replace(/"/g, '""')}"`,
      `"${a.status}"`,
      `"${a.appliedDate}"`,
      `"${a.followUpDate || ""}"`,
      `"${a.salaryRange || ""}"`,
      `"${a.jdLink || ""}"`,
      `"${(a.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `TalentArc_Applications_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast("Applications exported to CSV successfully.", "success");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-display text-slate-900 flex items-center gap-2">
            Job Application Pipeline
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track interview milestones, follow-up deadlines, and resume submissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-white text-slate-700 border border-slate-200 font-bold text-xs flex items-center gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={() => {
              setEditingApp(null);
              resetForm();
              setShowAddModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Application
          </button>
        </div>
      </div>

      {/* Kanban Board Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 overflow-x-auto pb-4">
        {COLUMNS.map((col, colIdx) => {
          const colApps = applications.filter((a) => a.status === col.id);

          return (
            <div
              key={col.id}
              className="bg-slate-100/80 p-3 rounded-2xl border border-slate-200/90 flex flex-col min-w-[240px] space-y-3"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between px-1">
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${col.color}`}>
                  {col.label}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {colApps.length}
                </span>
              </div>

              {/* Cards Container */}
              <div className="space-y-2.5 flex-1 min-h-[300px]">
                {colApps.map((app) => {
                  const isFollowUpDue =
                    app.followUpDate &&
                    new Date(app.followUpDate).getTime() - Date.now() <= 86400000 * 2;

                  return (
                    <div
                      key={app.id}
                      className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-2.5 transition-all hover:border-indigo-400 group"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-xs font-black text-slate-900 leading-tight">
                            {app.company}
                          </h4>
                          <p className="text-[11px] font-semibold text-slate-600">
                            {app.role}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEditModal(app)}
                            className="p-1 hover:text-indigo-600 text-slate-400 cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteApp(app.id)}
                            className="p-1 hover:text-rose-600 text-slate-400 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {app.salaryRange && (
                        <span className="text-[10px] font-mono font-bold text-emerald-600 block">
                          {app.salaryRange}
                        </span>
                      )}

                      {app.notes && (
                        <p className="text-[10px] text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2 rounded-lg border border-slate-100">
                          {app.notes}
                        </p>
                      )}

                      {/* Follow up alert */}
                      {app.followUpDate && (
                        <div
                          className={`flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded ${
                            isFollowUpDue
                              ? "bg-amber-100 text-amber-800"
                              : "text-slate-500 bg-slate-100"
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          <span>Follow up: {app.followUpDate}</span>
                        </div>
                      )}

                      {/* Move left / right controls */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px]">
                        {colIdx > 0 ? (
                          <button
                            onClick={() => handleMoveStatus(app, COLUMNS[colIdx - 1].id)}
                            className="text-slate-400 hover:text-indigo-600 flex items-center gap-0.5 cursor-pointer font-medium"
                          >
                            <ChevronLeft className="w-3 h-3" /> Prev
                          </button>
                        ) : <div />}

                        {colIdx < COLUMNS.length - 1 && (
                          <button
                            onClick={() => handleMoveStatus(app, COLUMNS[colIdx + 1].id)}
                            className="text-slate-400 hover:text-indigo-600 flex items-center gap-0.5 cursor-pointer font-medium"
                          >
                            Next <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                    </div>
                  );
                })}
              </div>

            </div>
          );
        })}
      </div>

      {/* Add / Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingApp ? "Edit Application" : "New Application"}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveApp} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Netflix, Stripe, Google"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Role Title *
                </label>
                <input
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Senior Backend Engineer"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Stage / Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Salary Range (Est.)
                  </label>
                  <input
                    type="text"
                    value={salaryRange}
                    onChange={(e) => setSalaryRange(e.target.value)}
                    placeholder="e.g. $140k - $160k"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Job Description URL
                  </label>
                  <input
                    type="url"
                    value={jdLink}
                    onChange={(e) => setJdLink(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Follow-Up Date
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Interview Notes & Prep Context
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Referral name, hiring manager questions, tech stack nuances..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md cursor-pointer"
                >
                  Save Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
