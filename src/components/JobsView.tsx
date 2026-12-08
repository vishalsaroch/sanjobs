import React, { useState } from "react";
import { Briefcase, Plus, Search, Share2, X } from "lucide-react";
import type {
  ClientLead,
  EmploymentType,
  JobApplication,
  JobRequisition,
  JobStatus,
  TeamMember,
} from "../types/recruitment";

interface JobsViewProps {
  companyId: string;
  jobs: JobRequisition[];
  clients: ClientLead[];
  applications: JobApplication[];
  team?: TeamMember[];
  canManageJobs?: boolean;
  onAddJob: (job: JobRequisition) => void;
  onUpdateJobStatus: (jobId: string, status: JobStatus) => void;
  onUpdateJobDetails: (
    jobId: string,
    updates: Partial<Pick<JobRequisition, "assignedRecruiter" | "visibility" | "status">>
  ) => void;
  onToggleVendorShare: (jobId: string) => void;
  onNavigateAiMatch: (jobId: string) => void;
}

export const JobsView: React.FC<JobsViewProps> = ({
  companyId,
  jobs,
  clients,
  applications,
  team = [],
  canManageJobs = true,
  onAddJob,
  onUpdateJobStatus,
  onUpdateJobDetails,
  onToggleVendorShare,
  onNavigateAiMatch,
}) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [showModal, setShowModal] = useState(false);

  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [category, setCategory] = useState<"IT" | "Non-IT" | "BPO" | "Healthcare">("IT");
  const [employmentType, setEmploymentType] = useState<EmploymentType>("FTE");
  const [experienceRange, setExperienceRange] = useState("4 - 7 years");
  const [ctcRange, setCtcRange] = useState("₹22L - ₹32L");
  const [location, setLocation] = useState("Bengaluru (Hybrid)");
  const [positions, setPositions] = useState("2");
  const [skillsText, setSkillsText] = useState("TypeScript, React, Node.js, PostgreSQL");
  const [description, setDescription] = useState("");

  const filtered = jobs.filter((j) => {
    const matchesStatus = statusFilter === "All" || j.status === statusFilter;
    const q = search.toLowerCase();
    const matchesQuery =
      !q ||
      j.title.toLowerCase().includes(q) ||
      j.code.toLowerCase().includes(q) ||
      j.clientName.toLowerCase().includes(q) ||
      j.mandatorySkills.some((s) => s.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const matchedClient = clients.find((c) => c.id === clientId) || clients[0];
    const newJob: JobRequisition = {
      id: `job_${Date.now()}`,
      companyId,
      code: `REQ-2026-${Math.floor(200 + Math.random() * 799)}`,
      clientId: matchedClient?.id || "cli_custom",
      clientName: matchedClient?.clientName || "Direct Enterprise Account",
      title: title.trim(),
      department: "Engineering",
      category,
      employmentType,
      status: "Active",
      experienceRange,
      ctcRange,
      location,
      positions: Number(positions) || 1,
      noticePeriod: "30 days",
      mandatorySkills: skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      optionalSkills: [],
      description:
        description.trim() ||
        "Enterprise requirement released for immediate sourcing and AI screening.",
      assignedRecruiter: "Ananya Deshmukh",
      sharedWithVendors: true,
      deadline: "2027-01-15",
      visibility: "Public",
    };
    onAddJob(newJob);
    setTitle("");
    setDescription("");
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Job & Requirement Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage client requisitions, vendor distribution, public career visibility, and AI screening.
          </p>
        </div>
        {canManageJobs && (
          <button
            onClick={() => setShowModal(true)}
            className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            New Requisition
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search job ID, title, skills, or client..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1">
          {["All", "Active", "Pending Approval", "On Hold", "Closed"].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Jobs Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Briefcase className="h-8 w-8 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No requisitions found</h3>
            <p className="mt-1 text-xs text-slate-500">
              Create a new requisition or extract one automatically in the AI JD Reader.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Requisition</th>
                  <th className="px-5 py-3">Skills & Recruiter</th>
                  <th className="px-5 py-3">Terms & Visibility</th>
                  <th className="px-5 py-3 text-right">Candidates</th>
                  <th className="px-5 py-3">Vendor Share</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((job) => {
                  const candidateCount = applications.filter((a) => a.jobId === job.id).length;
                  const recruiters = team.filter((m) =>
                    ["Recruiter", "Recruitment Manager", "Account Manager", "HR Manager"].includes(
                      m.role
                    )
                  );
                  return (
                    <tr key={job.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="font-mono text-xs text-slate-500">{job.code}</div>
                        <div className="mt-0.5 font-medium text-slate-900">{job.title}</div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {job.clientName} · {job.location}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-xs text-slate-800">
                          {job.mandatorySkills.slice(0, 4).join(" · ")}
                        </div>
                        <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                          <span>Lead:</span>
                          {canManageJobs ? (
                            <select
                              value={job.assignedRecruiter}
                              onChange={(e) =>
                                onUpdateJobDetails(job.id, { assignedRecruiter: e.target.value })
                              }
                              aria-label={`Assign recruiter for ${job.title}`}
                              className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700"
                            >
                              {!recruiters.some((r) => r.name === job.assignedRecruiter) && (
                                <option value={job.assignedRecruiter}>
                                  {job.assignedRecruiter}
                                </option>
                              )}
                              {recruiters.map((r) => (
                                <option key={r.id} value={r.name}>
                                  {r.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="font-medium text-slate-700">
                              {job.assignedRecruiter}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="font-mono text-xs text-slate-800 tabular-nums">
                          {job.ctcRange}
                        </div>
                        <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                          <span>{job.employmentType}</span>
                          {canManageJobs ? (
                            <select
                              value={job.visibility}
                              onChange={(e) =>
                                onUpdateJobDetails(job.id, {
                                  visibility: e.target.value as JobRequisition["visibility"],
                                })
                              }
                              aria-label={`Visibility for ${job.title}`}
                              className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700"
                            >
                              <option value="Public">Public</option>
                              <option value="Vendors">Vendors</option>
                              <option value="Internal">Internal</option>
                            </select>
                          ) : (
                            <span>· {job.visibility}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                        {candidateCount}
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          disabled={!canManageJobs}
                          onClick={() => canManageJobs && onToggleVendorShare(job.id)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-70 ${
                            job.sharedWithVendors
                              ? "border-blue-200 bg-blue-50 text-blue-700"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          {job.sharedWithVendors ? "Shared" : "Internal Only"}
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        {canManageJobs ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={job.status}
                              onChange={(e) =>
                                onUpdateJobStatus(job.id, e.target.value as JobStatus)
                              }
                              aria-label={`Status for ${job.title}`}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                            >
                              {["Draft", "Pending Approval", "Active", "On Hold", "Closed"].map(
                                (st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                )
                              )}
                            </select>
                            {job.status === "Pending Approval" && (
                              <button
                                type="button"
                                onClick={() => onUpdateJobStatus(job.id, "Active")}
                                className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
                              >
                                Approve
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-slate-700">{job.status}</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => onNavigateAiMatch(job.id)}
                          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                        >
                          AI Match
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Requisition Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Create Job Requisition</h2>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">Job Title</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Principal Cloud Architect"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Client Account</label>
                  <select
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.clientName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Category</label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as "IT" | "Non-IT" | "BPO" | "Healthcare")
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="IT">IT</option>
                    <option value="Non-IT">Non-IT</option>
                    <option value="BPO">BPO</option>
                    <option value="Healthcare">Healthcare</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Employment Type
                  </label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {["FTE", "Contract", "C2C", "C2H", "Permanent", "Temporary"].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Positions</label>
                  <input
                    type="number"
                    min={1}
                    value={positions}
                    onChange={(e) => setPositions(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Experience</label>
                  <input
                    value={experienceRange}
                    onChange={(e) => setExperienceRange(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">CTC Range</label>
                  <input
                    value={ctcRange}
                    onChange={(e) => setCtcRange(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Location
                  </label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Mandatory Skills (comma separated)
                  </label>
                  <input
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Job Description Summary
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Key responsibilities and delivery expectations..."
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Publish Requisition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
