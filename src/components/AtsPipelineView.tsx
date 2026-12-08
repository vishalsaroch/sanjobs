import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { History, Plus, Search, Users, X } from "lucide-react";
import type {
  ApplicationStage,
  CandidateProfile,
  JobApplication,
  JobRequisition,
} from "../types/recruitment";

interface AtsPipelineViewProps {
  applications: JobApplication[];
  candidates: CandidateProfile[];
  jobs: JobRequisition[];
  canManageAts?: boolean;
  onUpdateStage: (applicationId: string, stage: ApplicationStage, note?: string) => void;
  onAddCandidate?: (candidate: Partial<CandidateProfile>) => Promise<void>;
  onNavigateComms?: () => void;
}

const PIPELINE_STAGES: ApplicationStage[] = [
  "Application Received",
  "Screening",
  "Shortlisted",
  "Submitted to Client",
  "Client Review",
  "Interview",
  "Feedback",
  "Selected",
  "Offer Released",
  "Offer Accepted",
  "Joined",
  "Rejected",
  "On Hold",
];

const KANBAN_COLUMNS: ApplicationStage[] = [
  "Screening",
  "Shortlisted",
  "Submitted to Client",
  "Interview",
  "Offer Released",
  "Joined",
];

export const AtsPipelineView: React.FC<AtsPipelineViewProps> = ({
  applications,
  candidates,
  jobs,
  canManageAts = true,
  onUpdateStage,
  onAddCandidate,
  onNavigateComms,
}) => {
  const [viewMode, setViewMode] = useState<"pipeline" | "directory">("pipeline");
  const [search, setSearch] = useState("");
  const [selectedAppId, setSelectedAppId] = useState<string | null>(applications[0]?.id || null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [cName, setCName] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cCity, setCCity] = useState("Bengaluru");
  const [cRole, setCRole] = useState("");
  const [cExp, setCExp] = useState("4");
  const [cSkills, setCSkills] = useState("");
  const [cNotice, setCNotice] = useState("30 days");

  const handleAddCandidateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddCandidate || !cName.trim() || !cEmail.trim()) return;
    setAddError(null);
    try {
      await onAddCandidate({
        fullName: cName.trim(),
        email: cEmail.trim(),
        phone: cPhone.trim(),
        location: cCity.trim(),
        currentRole: cRole.trim() || "Specialist",
        totalExperienceYears: Number(cExp) || 0,
        noticePeriod: cNotice.trim(),
        skills: cSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        source: "Recruiter",
      });
      setCName("");
      setCEmail("");
      setCPhone("");
      setCRole("");
      setCSkills("");
      setShowAddModal(false);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Failed to add candidate.");
    }
  };

  const selectedApp = applications.find((a) => a.id === selectedAppId) || null;
  const selectedCandidate = selectedApp
    ? candidates.find((c) => c.id === selectedApp.candidateId)
    : null;
  const selectedJob = selectedApp ? jobs.find((j) => j.id === selectedApp.jobId) : null;

  const filteredCandidates = candidates.filter((c) => {
    const q = search.toLowerCase();
    return (
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.currentRole.toLowerCase().includes(q) ||
      c.skills.some((s) => s.toLowerCase().includes(q)) ||
      c.location.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Candidate Database & ATS Pipeline
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track candidate movement from initial intake to client submission, offer release, and joining.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canManageAts && onAddCandidate && (
            <button
              onClick={() => {
                setAddError(null);
                setShowAddModal(true);
              }}
              className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Candidate
            </button>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              onClick={() => setViewMode("pipeline")}
              className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === "pipeline"
                  ? "text-slate-900"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {viewMode === "pipeline" && (
                <motion.span
                  layoutId="ats-view-mode-bg"
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 rounded-md bg-white shadow-xs"
                />
              )}
              <span className="relative z-10">ATS Pipeline Board</span>
            </button>
            <button
              onClick={() => setViewMode("directory")}
              className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === "directory"
                  ? "text-slate-900"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {viewMode === "directory" && (
                <motion.span
                  layoutId="ats-view-mode-bg"
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 rounded-md bg-white shadow-xs"
                />
              )}
              <span className="relative z-10">Candidate Directory ({candidates.length})</span>
            </button>
          </div>
        </div>
      </div>

      {viewMode === "pipeline" ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Kanban / Stage Columns */}
          <div className="clean-scrollbar overflow-x-auto pb-2 xl:col-span-8">
            <div className="grid min-w-[780px] grid-cols-3 gap-4">
              {KANBAN_COLUMNS.map((colStage) => {
                const items = applications.filter((a) => a.stage === colStage);
                return (
                  <div
                    key={colStage}
                    className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 shadow-2xs"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                      <span className="text-xs font-semibold text-slate-800">{colStage}</span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {items.length}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      {items.length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-400">No candidates</p>
                      ) : (
                        items.map((app) => {
                          const cand = candidates.find((c) => c.id === app.candidateId);
                          const job = jobs.find((j) => j.id === app.jobId);
                          const isSelected = app.id === selectedAppId;
                          return (
                            <div
                              key={app.id}
                              onClick={() => setSelectedAppId(app.id)}
                              className={`interactive-card cursor-pointer rounded-md border bg-white p-3 ${
                                isSelected
                                  ? "border-blue-600 ring-1 ring-blue-600"
                                  : "border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="text-sm font-medium text-slate-900">
                                  {cand?.fullName || "Candidate"}
                                </div>
                                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                                  {app.aiMatchScore}%
                                </span>
                              </div>
                              <div className="mt-0.5 truncate text-xs text-slate-500">
                                {job?.title || "Requisition"}
                              </div>
                              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                                <span>{cand?.noticePeriod || "30d"}</span>
                                <select
                                  value={app.stage}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) =>
                                    onUpdateStage(app.id, e.target.value as ApplicationStage)
                                  }
                                  aria-label={`Move stage for ${cand?.fullName}`}
                                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                                >
                                  {PIPELINE_STAGES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Application Audit & Evidence Inspector */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs xl:col-span-4">
            {!selectedApp || !selectedCandidate ? (
              <div className="flex h-64 flex-col items-center justify-center text-center">
                <History className="h-7 w-7 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Select an application card
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Inspect AI match evidence and full status transition history.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">
                      {selectedCandidate.fullName}
                    </h2>
                    <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                      {selectedApp.aiMatchScore}% Match
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedCandidate.currentRole} at {selectedCandidate.currentCompany} ·{" "}
                    {selectedCandidate.location}
                  </p>
                  <p className="mt-2 text-xs font-medium text-slate-800">
                    Requisition: {selectedJob?.code} — {selectedJob?.title}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-500">Verified Skills</h3>
                  <p className="mt-1 text-xs text-slate-800">
                    {selectedApp.matchingSkills.join(" · ") || selectedCandidate.skills.join(" · ")}
                  </p>
                </div>

                {selectedApp.evidenceQuotes.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-slate-500">Resume Evidence</h3>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600">
                      {selectedApp.evidenceQuotes.map((q, i) => (
                        <li key={i}>“{q}”</li>
                      ))}
                    </ul>
                  </div>
                )}

                {onNavigateComms && (
                  <div className="border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={onNavigateComms}
                      className="btn-press w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50"
                    >
                      Send Email / WhatsApp Update
                    </button>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-4">
                  <h3 className="text-xs font-semibold text-slate-500">Status History</h3>
                  <div className="mt-3 space-y-3">
                    {selectedApp.history.map((entry, idx) => (
                      <div key={idx} className="border-b border-slate-100 pb-2.5 last:border-b-0">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-900">{entry.stage}</span>
                          <span className="font-mono text-slate-400 tabular-nums">
                            {entry.timestamp}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">{entry.note}</p>
                        <p className="mt-0.5 text-xs text-slate-400">By {entry.actor}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Candidate Directory Table */
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate name, skills, city..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            {filteredCandidates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Users className="h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-800">No candidates found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Candidate</th>
                      <th className="px-5 py-3">Current Role</th>
                      <th className="px-5 py-3">Skills</th>
                      <th className="px-5 py-3 text-right">Exp</th>
                      <th className="px-5 py-3">CTC & Notice</th>
                      <th className="px-5 py-3">Source & Owner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCandidates.map((cand) => (
                      <tr key={cand.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="font-medium text-slate-900">{cand.fullName}</div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {cand.email} · {cand.location}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-sm text-slate-800">{cand.currentRole}</div>
                          <div className="mt-0.5 text-xs text-slate-500">{cand.currentCompany}</div>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-700">
                          {cand.skills.slice(0, 5).join(" · ")}
                        </td>
                        <td className="px-5 py-4 text-right font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                          {cand.totalExperienceYears} yrs
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-700 whitespace-nowrap">
                          <div className="font-mono tabular-nums">
                            {cand.currentCtc} → {cand.expectedCtc}
                          </div>
                          <div className="mt-0.5 text-slate-500">{cand.noticePeriod}</div>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-700 whitespace-nowrap">
                          <div>{cand.source}</div>
                          <div className="mt-0.5 text-slate-500">{cand.assignedRecruiter}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-lg font-semibold text-slate-900">Add Candidate Profile</h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {addError && (
                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {addError}
                </div>
              )}
              <form onSubmit={handleAddCandidateSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Full Name</label>
                    <input
                      required
                      value={cName}
                      onChange={(e) => setCName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Email</label>
                    <input
                      required
                      type="email"
                      value={cEmail}
                      onChange={(e) => setCEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Phone</label>
                    <input
                      value={cPhone}
                      onChange={(e) => setCPhone(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">City</label>
                    <input
                      value={cCity}
                      onChange={(e) => setCCity(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Current Role</label>
                    <input
                      value={cRole}
                      onChange={(e) => setCRole(e.target.value)}
                      placeholder="e.g. Senior React Developer"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Experience (Yrs)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={cExp}
                      onChange={(e) => setCExp(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Skills (comma separated)
                    </label>
                    <input
                      value={cSkills}
                      onChange={(e) => setCSkills(e.target.value)}
                      placeholder="React, TypeScript, Node.js"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Notice Period</label>
                    <input
                      value={cNotice}
                      onChange={(e) => setCNotice(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="btn-press rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-press rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-800"
                  >
                    Save Candidate
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
