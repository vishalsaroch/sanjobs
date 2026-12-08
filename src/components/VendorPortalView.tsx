import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  Check,
  IndianRupee,
  Loader2,
  MessageSquare,
  Save,
  Search,
  Send,
  Settings,
  Share2,
  Users,
  X,
} from "lucide-react";
import type {
  CandidateProfile,
  InvoiceRecord,
  JobApplication,
  JobRequisition,
  UserRole,
  VendorPartner,
  VendorSettingsConfig,
} from "../types/recruitment";

interface VendorPortalViewProps {
  role: UserRole;
  sharedJobs: JobRequisition[];
  applications: JobApplication[];
  candidates: CandidateProfile[];
  invoices: InvoiceRecord[];
  vendors: VendorPartner[];
  vendorSettings?: VendorSettingsConfig;
  onSubmitCandidate: (payload: {
    jobId: string;
    fullName: string;
    email: string;
    phone: string;
    location: string;
    totalExperienceYears: number;
    skills: string[];
    summary: string;
  }) => Promise<void>;
  onSaveVendorSettings: (updated: VendorSettingsConfig) => Promise<void>;
}

type VendorTab = "overview" | "jobs" | "profiles" | "feedback" | "billing" | "settings";

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const VendorPortalView: React.FC<VendorPortalViewProps> = ({
  role,
  sharedJobs,
  applications,
  candidates,
  invoices,
  vendors,
  vendorSettings,
  onSubmitCandidate,
  onSaveVendorSettings,
}) => {
  const [activeTab, setActiveTab] = useState<VendorTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");

  // Submit Candidate Modal
  const [submittingJob, setSubmittingJob] = useState<JobRequisition | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("Bengaluru");
  const [expYears, setExpYears] = useState("5");
  const [skillsText, setSkillsText] = useState("");
  const [summary, setSummary] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Settings form
  const [settingsForm, setSettingsForm] = useState<VendorSettingsConfig | null>(
    vendorSettings || null
  );
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    if (vendorSettings) {
      setSettingsForm(vendorSettings);
    }
  }, [vendorSettings]);

  const matchingVendorProfile =
    vendors.find((v) => v.tier === role) || vendors[0] || null;
  const commissionRate =
    role === "Freelance Recruiter"
      ? 45
      : matchingVendorProfile?.commissionPercent || (role === "Sub-vendor" ? 50 : 60);

  const totalPayoutInr = invoices.reduce((s, i) => s + i.totalAmountInr, 0);
  const paidPayoutInr = invoices
    .filter((i) => i.status === "Paid")
    .reduce((s, i) => s + i.totalAmountInr, 0);
  const pendingPayoutInr = Math.max(0, totalPayoutInr - paidPayoutInr);

  const shortlistedCount = applications.filter((a) =>
    ["Shortlisted", "Submitted to Client", "Client Review", "Interview", "Selected", "Offer Released", "Offer Accepted", "Joined"].includes(
      a.stage
    )
  ).length;

  const filteredJobs = sharedJobs.filter((j) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      j.title.toLowerCase().includes(q) ||
      j.code.toLowerCase().includes(q) ||
      j.location.toLowerCase().includes(q) ||
      j.mandatorySkills.some((s) => s.toLowerCase().includes(q))
    );
  });

  const submittedProfiles = applications
    .map((app) => ({
      app,
      candidate: candidates.find((c) => c.id === app.candidateId),
      job: sharedJobs.find((j) => j.id === app.jobId),
    }))
    .filter(({ candidate, job, app }) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        (candidate?.fullName || "").toLowerCase().includes(q) ||
        (candidate?.email || "").toLowerCase().includes(q) ||
        (job?.title || "").toLowerCase().includes(q) ||
        app.stage.toLowerCase().includes(q)
      );
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingJob || !fullName.trim() || !email.trim()) return;
    setSubmitError(null);
    try {
      await onSubmitCandidate({
        jobId: submittingJob.id,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        location,
        totalExperienceYears: Number(expYears) || 4,
        skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        summary: summary.trim(),
      });
      setNotice(`Submitted ${fullName.trim()} to ${submittingJob.code} (${submittingJob.title}).`);
      setSubmittingJob(null);
      setFullName("");
      setEmail("");
      setPhone("");
      setSkillsText("");
      setSummary("");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to submit candidate.");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setSavingSettings(true);
    try {
      await onSaveVendorSettings(settingsForm);
      setNotice(`${role} billing & notification settings saved.`);
    } finally {
      setSavingSettings(false);
    }
  };

  const tabs: { id: VendorTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "jobs", label: `Jobs & Requirements (${sharedJobs.length})` },
    { id: "profiles", label: `Submitted Profiles (${applications.length})` },
    { id: "feedback", label: "Client & ATS Feedback" },
    { id: "billing", label: `Billing & Payouts (${invoices.length})` },
    { id: "settings", label: "Settings" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">
            {role} Portal · Commission Tier {commissionRate}%
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Requirements, Profiles, Feedback, Billing & Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Collaborate on shared client requisitions with automatic {role} ownership tracking,
            interview feedback visibility, and GST payout billing.
          </p>
        </div>
        {(activeTab === "jobs" || activeTab === "profiles") && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search jobs or profiles..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-blue-600 focus:outline-none"
            />
          </div>
        )}
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-700" />
            {notice}
          </span>
          <button onClick={() => setNotice(null)} className="text-emerald-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Portal Sub-Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id ? "text-blue-700" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <motion.span
                layoutId="vendor-subtab-underline"
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
              />
            )}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: VENDOR OVERVIEW ==================== */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Shared Open Jobs</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {sharedJobs.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {sharedJobs.reduce((s, j) => s + j.positions, 0)} open seats
              </div>
            </div>
            <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Submitted Profiles</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {applications.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {shortlistedCount} shortlisted / active
              </div>
            </div>
            <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Total Commission Billed</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatInr(totalPayoutInr)}
              </div>
              <div className="mt-1 text-xs text-emerald-700 tabular-nums">
                {formatInr(paidPayoutInr)} settled
              </div>
            </div>
            <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Pending Payout Due</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
                {formatInr(pendingPayoutInr)}
              </div>
              <div className="mt-1 text-xs text-slate-500">{commissionRate}% split rule</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-semibold text-slate-900">Priority Shared Requirements</h2>
                <button
                  onClick={() => setActiveTab("jobs")}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  View All Jobs
                </button>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {sharedJobs.slice(0, 3).map((job) => (
                  <div key={job.id} className="flex items-center justify-between py-3 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">{job.title}</div>
                      <div className="text-slate-500">
                        {job.code} · {job.location} · {job.ctcRange}
                      </div>
                    </div>
                    <button
                      onClick={() => setSubmittingJob(job)}
                      className="rounded-md bg-blue-700 px-3 py-1.5 font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                    >
                      Submit
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-semibold text-slate-900">Recent Feedback & Stage Logs</h2>
                <button
                  onClick={() => setActiveTab("feedback")}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Open Feedback Log
                </button>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {applications.slice(0, 3).map((app) => {
                  const cand = candidates.find((c) => c.id === app.candidateId);
                  const latest = app.history[app.history.length - 1];
                  return (
                    <div key={app.id} className="py-3 text-xs">
                      <div className="flex justify-between font-medium text-slate-900">
                        <span>
                          {cand?.fullName || "Candidate"} · {app.stage}
                        </span>
                        <span className="font-mono text-blue-700 tabular-nums">
                          {app.aiMatchScore}% Fit
                        </span>
                      </div>
                      {latest && (
                        <p className="mt-1 text-slate-600">
                          {latest.actor}: {latest.note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: JOBS & REQUIREMENTS ==================== */}
      {activeTab === "jobs" && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Authorized Shared Requisitions ({filteredJobs.length})
            </h2>
            <Share2 className="h-4 w-4 text-slate-400" />
          </div>
          {filteredJobs.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No active requirements match your search or external vendor share settings.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="font-mono text-xs text-slate-500">
                      {job.code} · {job.employmentType} · {job.positions} seats · Deadline:{" "}
                      {job.deadline}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">{job.title}</h3>
                    <p className="mt-1 text-xs text-slate-600">
                      Location: {job.location} · Exp: {job.experienceRange} · Budget:{" "}
                      <span className="font-mono tabular-nums">{job.ctcRange}</span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Mandatory Skills: {job.mandatorySkills.join(" · ")}
                    </p>
                  </div>
                  <button
                    onClick={() => setSubmittingJob(job)}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit Candidate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: SUBMITTED PROFILES ==================== */}
      {activeTab === "profiles" && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Submitted Candidate Profiles ({submittedProfiles.length})
            </h2>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          {submittedProfiles.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No submitted profiles recorded yet. Submit a candidate from Jobs & Requirements.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {submittedProfiles.map(({ app, candidate, job }) => (
                <div key={app.id} className="p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-base font-semibold text-slate-900">
                        {candidate?.fullName || "Candidate"}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {candidate?.email} · {candidate?.phone} · {candidate?.location} ·{" "}
                        {candidate?.totalExperienceYears} yrs exp
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                        {app.aiMatchScore}% AI Match
                      </div>
                      <div className="text-xs font-medium text-slate-700">
                        Stage: {app.stage}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-3">
                    <div>
                      <span className="text-slate-500">Requisition: </span>
                      <span className="font-medium text-slate-800">
                        {job ? `${job.code} · ${job.title}` : app.jobId}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Matching Skills: </span>
                      <span className="text-emerald-800">
                        {app.matchingSkills.join(" · ") || candidate?.skills.join(" · ")}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Missing Skills: </span>
                      <span className="text-amber-800">
                        {app.missingSkills.length > 0 ? app.missingSkills.join(" · ") : "None"}
                      </span>
                    </div>
                  </div>
                  {candidate?.summary && (
                    <p className="mt-2.5 text-xs text-slate-600">{candidate.summary}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: CLIENT & ATS FEEDBACK ==================== */}
      {activeTab === "feedback" && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Interview & Client Feedback Timeline
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Real-time stage transitions, client panel feedback notes, and rejection reasons
              </p>
            </div>
            <MessageSquare className="h-4 w-4 text-slate-400" />
          </div>
          {applications.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Feedback logs will appear once submitted candidates enter ATS screening and client
              review.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {applications.map((app) => {
                const cand = candidates.find((c) => c.id === app.candidateId);
                const job = sharedJobs.find((j) => j.id === app.jobId);
                return (
                  <div key={app.id} className="p-6">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <span className="text-sm font-semibold text-slate-900">
                          {cand?.fullName || "Candidate"}
                        </span>{" "}
                        <span className="text-xs text-slate-500">
                          · {job ? `${job.code} (${job.title})` : app.jobId}
                        </span>
                      </div>
                      <div className="font-mono text-xs font-medium text-blue-700">
                        Current Stage: {app.stage}
                      </div>
                    </div>

                    <div className="mt-4 space-y-2.5 border-l border-slate-200 pl-4">
                      {app.history.map((entry, idx) => (
                        <div key={idx} className="text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-slate-800">
                              {entry.stage} · {entry.actor}
                            </span>
                            <span className="font-mono text-slate-400 tabular-nums">
                              {entry.timestamp}
                            </span>
                          </div>
                          <p className="mt-0.5 text-slate-600">{entry.note}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 5: BILLING & PAYOUTS ==================== */}
      {activeTab === "billing" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Agreed Commission Split</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {commissionRate}%
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {settingsForm?.billingCyclePreference || "Per Placement (Net 30)"}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Paid Commissions (INR)</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                {formatInr(paidPayoutInr)}
              </div>
              <div className="mt-1 text-xs text-slate-500">Includes applicable GST</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Pending / Issued Payouts</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
                {formatInr(pendingPayoutInr)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {invoices.filter((i) => i.status !== "Paid").length} pending invoices
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {role} Commission & Payout Ledger
              </h2>
              <IndianRupee className="h-4 w-4 text-slate-400" />
            </div>
            {invoices.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No commission payout invoices recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Invoice #</th>
                      <th className="px-6 py-3">Party & Rule</th>
                      <th className="px-6 py-3">Candidate & Role</th>
                      <th className="px-6 py-3 text-right">Base (INR)</th>
                      <th className="px-6 py-3 text-right">GST</th>
                      <th className="px-6 py-3 text-right">Total Payout</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Due Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-700">
                          {inv.invoiceNumber}
                        </td>
                        <td className="px-6 py-3.5 text-xs">
                          <div className="font-medium text-slate-900">{inv.partyName}</div>
                          <div className="text-slate-500">{inv.commissionRule}</div>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-700">
                          {inv.candidateName} · {inv.jobTitle}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                          {formatInr(inv.baseAmountInr)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                          {formatInr(inv.gstAmountInr)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {formatInr(inv.totalAmountInr)}
                        </td>
                        <td className="px-6 py-3.5 text-xs font-medium">
                          <span
                            className={
                              inv.status === "Paid" ? "text-emerald-700" : "text-amber-700"
                            }
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-500 tabular-nums">
                          {inv.dueDate}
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

      {/* ==================== TAB 6: VENDOR SETTINGS ==================== */}
      {activeTab === "settings" && settingsForm && (
        <form
          onSubmit={handleSaveSettings}
          className="space-y-6 rounded-lg border border-slate-200 bg-white p-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {role} Payout, Tax & Notification Settings
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Configure tax identifiers, bank/UPI settlement account, and requirement alerts
              </p>
            </div>
            <Settings className="h-4 w-4 text-slate-400" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Organization / Desk Name
              </label>
              <input
                required
                value={settingsForm.organizationName}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, organizationName: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">GSTIN</label>
              <input
                value={settingsForm.gstin}
                onChange={(e) => setSettingsForm({ ...settingsForm, gstin: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">PAN / Tax ID</label>
              <input
                value={settingsForm.panOrTaxId}
                onChange={(e) => setSettingsForm({ ...settingsForm, panOrTaxId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Payout Method</label>
              <select
                value={settingsForm.payoutMethod}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    payoutMethod: e.target.value as VendorSettingsConfig["payoutMethod"],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="Bank Transfer (NEFT/IMPS)">Bank Transfer (NEFT/IMPS)</option>
                <option value="UPI Business">UPI Business</option>
                <option value="Wire / SWIFT">Wire / SWIFT</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Bank Account / UPI Handle
              </label>
              <input
                value={settingsForm.bankOrUpiDetails}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, bankOrUpiDetails: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Settlement Cadence Preference
              </label>
              <select
                value={settingsForm.billingCyclePreference}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    billingCyclePreference:
                      e.target.value as VendorSettingsConfig["billingCyclePreference"],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="Per Placement (Net 15)">Per Placement (Net 15)</option>
                <option value="Per Placement (Net 30)">Per Placement (Net 30)</option>
                <option value="Monthly">Monthly Consolidated</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settingsForm.notifyNewJobs}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, notifyNewJobs: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-700"
              />
              Email & portal alert when new client requisitions are shared with {role}
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settingsForm.notifyFeedback}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, notifyFeedback: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-700"
              />
              Notify immediately on client interview feedback & stage movements
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settingsForm.notifyPayouts}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, notifyPayouts: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-700"
              />
              Send automated commission payout advice & GST remittance notices
            </label>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {savingSettings ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save {role} Settings
            </button>
          </div>
        </form>
      )}

      {/* Submit Candidate Modal */}
      {submittingJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Submit Candidate to {submittingJob.code}
                </h2>
                <p className="text-xs text-slate-500">{submittingJob.title}</p>
              </div>
              <button
                onClick={() => {
                  setSubmitError(null);
                  setSubmittingJob(null);
                }}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {submitError && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Full Name</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Email</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Phone</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Exp (Years)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={expYears}
                    onChange={(e) => setExpYears(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">City</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Skills (comma separated)
                </label>
                <input
                  required
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  {role} Screening Notes
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setSubmittingJob(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Submit with {role} Ownership
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
