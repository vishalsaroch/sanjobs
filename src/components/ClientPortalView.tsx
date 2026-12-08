import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarCheck, CheckCircle2, IndianRupee, Plus, X } from "lucide-react";
import type {
  ApplicationStage,
  CandidateProfile,
  InvoiceRecord,
  JobApplication,
  JobRequisition,
} from "../types/recruitment";

interface ClientPortalViewProps {
  companyName: string;
  jobs: JobRequisition[];
  applications: JobApplication[];
  candidates: CandidateProfile[];
  invoices: InvoiceRecord[];
  onCreateJob: (payload: Partial<JobRequisition>) => Promise<void>;
  onUpdateApplicationStage: (
    applicationId: string,
    stage: ApplicationStage,
    note?: string
  ) => Promise<void>;
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const ClientPortalView: React.FC<ClientPortalViewProps> = ({
  companyName,
  jobs,
  applications,
  candidates,
  invoices,
  onCreateJob,
  onUpdateApplicationStage,
}) => {
  const [showReqModal, setShowReqModal] = useState(false);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("Bengaluru (Hybrid)");
  const [ctcRange, setCtcRange] = useState("₹25L - ₹35L");
  const [skillsText, setSkillsText] = useState("");
  const [feedbackNotes, setFeedbackNotes] = useState<Record<string, string>>({});

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onCreateJob({
      title: title.trim(),
      location,
      ctcRange,
      mandatorySkills: skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setTitle("");
    setSkillsText("");
    setShowReqModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">Client Collaboration Portal</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Submitted Candidates, Interviews & Billing
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review candidates submitted by {companyName}, schedule interviews, approve offers, and
            track placement invoices.
          </p>
        </div>
        <button
          onClick={() => setShowReqModal(true)}
          className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Raise Hiring Requirement
        </button>
      </div>

      {/* Candidate Review Queue */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Candidates Submitted for Your Review ({applications.length})
          </h2>
          <CalendarCheck className="h-4 w-4 text-slate-400" />
        </div>
        {applications.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No candidates have been submitted to the client review stage yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {applications.map((app) => {
              const cand = candidates.find((c) => c.id === app.candidateId);
              const job = jobs.find((j) => j.id === app.jobId);
              return (
                <div
                  key={app.id}
                  className="flex flex-col gap-4 p-6 transition-colors hover:bg-slate-50/60 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="text-base font-semibold text-slate-900">
                        {cand?.fullName || "Candidate"}
                      </span>
                      <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                        {app.aiMatchScore}% Fit
                      </span>
                      <span className="text-xs font-medium text-slate-600">· {app.stage}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {job?.code} — {job?.title} · {cand?.totalExperienceYears} yrs exp · Notice:{" "}
                      {cand?.noticePeriod}
                    </p>
                    <p className="text-xs text-slate-500">
                      Skills: {app.matchingSkills.join(" · ") || cand?.skills.join(" · ")}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={feedbackNotes[app.id] || ""}
                      onChange={(e) =>
                        setFeedbackNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                      placeholder="Interview feedback or slot note..."
                      className="rounded-md border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() =>
                          onUpdateApplicationStage(
                            app.id,
                            "Interview",
                            feedbackNotes[app.id] || "Client requested interview scheduling."
                          )
                        }
                        className="btn-press rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                      >
                        Schedule Interview
                      </button>
                      <button
                        onClick={() =>
                          onUpdateApplicationStage(
                            app.id,
                            "Feedback",
                            feedbackNotes[app.id] || "Client interview feedback logged."
                          )
                        }
                        className="btn-press rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                      >
                        Log Feedback
                      </button>
                      <button
                        onClick={() =>
                          onUpdateApplicationStage(
                            app.id,
                            "Selected",
                            feedbackNotes[app.id] || "Approved by Client hiring manager."
                          )
                        }
                        className="btn-press inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Select
                      </button>
                      <button
                        onClick={() =>
                          onUpdateApplicationStage(
                            app.id,
                            "Offer Released",
                            feedbackNotes[app.id] || "Client authorized offer release."
                          )
                        }
                        className="btn-press rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800 transition-colors hover:bg-blue-100 whitespace-nowrap"
                      >
                        Release Offer
                      </button>
                      <button
                        onClick={() =>
                          onUpdateApplicationStage(
                            app.id,
                            "Joined",
                            feedbackNotes[app.id] || "Client confirmed candidate joining."
                          )
                        }
                        className="btn-press rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap"
                      >
                        Confirm Joined
                      </button>
                      <button
                        onClick={() =>
                          onUpdateApplicationStage(
                            app.id,
                            "Rejected",
                            feedbackNotes[app.id] || "Not selected after client review."
                          )
                        }
                        className="btn-press rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Raised Requirements Status */}
      {jobs.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Active & Pending Hiring Requirements ({jobs.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {jobs.slice(0, 8).map((job) => (
              <div
                key={job.id}
                className="flex flex-col gap-2 px-6 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="font-mono text-slate-500">{job.code}</span> ·{" "}
                  <span className="font-semibold text-slate-900">{job.title}</span> ·{" "}
                  <span className="text-slate-500">{job.location}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-slate-700">{job.ctcRange}</span>
                  <span
                    className={
                      job.status === "Active"
                        ? "font-medium text-emerald-700"
                        : "font-medium text-amber-700"
                    }
                  >
                    {job.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Client Invoices */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Your Placement Invoices</h2>
          <IndianRupee className="h-4 w-4 text-slate-400" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-6 py-3">Invoice #</th>
                <th className="px-6 py-3">Role & Candidate</th>
                <th className="px-6 py-3 text-right">Total (Incl. GST)</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-700">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-800">
                    {inv.candidateName} · {inv.jobTitle}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {formatInr(inv.totalAmountInr)}
                  </td>
                  <td className="px-6 py-3.5 text-xs font-medium text-slate-700">{inv.status}</td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                    {inv.dueDate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showReqModal && (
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
              className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-lg font-semibold text-slate-900">Raise Hiring Requirement</h2>
                <button
                  onClick={() => setShowReqModal(false)}
                  className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleCreate} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Role Title</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Senior DevOps Engineer"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Location</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Budget / CTC</label>
                  <input
                    value={ctcRange}
                    onChange={(e) => setCtcRange(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Required Skills (comma separated)
                  </label>
                  <input
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="Kubernetes, Terraform, AWS"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowReqModal(false)}
                    className="btn-press rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-press rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-800"
                  >
                    Submit Requirement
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
