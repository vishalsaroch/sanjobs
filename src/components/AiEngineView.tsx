import React, { useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  Check,
  FileText,
  GitCompare,
  Loader2,
  MessageSquareText,
  UserCheck,
} from "lucide-react";
import { apiFetch } from "../lib/api";
import type {
  AiInterviewGuide,
  AiMatchResult,
  CandidateProfile,
  ClientLead,
  JobApplication,
  JobRequisition,
  ParsedJdResult,
  ParsedResumeResult,
} from "../types/recruitment";

interface AiEngineViewProps {
  companyId: string;
  jobs: JobRequisition[];
  clients: ClientLead[];
  candidates: CandidateProfile[];
  initialJobId?: string;
  defaultWeights?: {
    skills: number;
    experience: number;
    qualification: number;
    domain: number;
  };
  aiScreeningEnabled?: boolean;
  onPublishJob: (job: JobRequisition) => void;
  onSaveCandidate: (candidate: CandidateProfile) => void;
  onSaveMatchToAts: (application: JobApplication) => void;
}

const SAMPLE_JD = `Role: Principal Data Platform Engineer
Client / Department: Data & Analytics Platform
Location: Bengaluru (Hybrid - 3 days/week)
Experience: 7 - 11 years
Compensation: ₹42L - ₹58L CTC | Employment Type: FTE
Notice Period: 30 to 60 days

Mandatory Skills: Apache Spark, Python, Scala, Snowflake, Kafka, AWS, SQL, Airflow
Optional Skills: dbt, Iceberg, Kubernetes, Terraform
Education: B.Tech / M.Tech in Computer Science or equivalent

Responsibilities:
- Architect petabyte-scale batch and streaming lakehouse pipelines on AWS and Snowflake.
- Optimize Spark executors and Kafka consumer throughput for sub-minute analytical SLAs.
- Mentor a team of 8 data engineers and enforce schema governance and lineage standards.`;

const SAMPLE_RESUME = `Raghavendra Nair
Bengaluru, Karnataka | raghav.nair@dataeng.in | +91 98455 77120
linkedin.com/in/raghavendranair

Current Role: Staff Data Engineer at StreamPulse Fintech (2022 - Present)
Total Experience: 8.5 years | Current CTC: ₹39L | Expected CTC: ₹48L | Notice Period: 30 days

Experience Summary:
- Designed real-time Kafka and Apache Spark Structured Streaming ingestion processing 4TB/day into Snowflake and Apache Iceberg on AWS.
- Built Airflow orchestration DAGs and dbt transformation models with automated data quality checks.
- Reduced Snowflake warehouse compute cost by 34% via clustering and query tuning.

Previous: Senior Data Engineer at RetailGrid (2018 - 2022) - Built Python ETL pipelines, SQL marts, and Spark batch jobs.

Skills: Python, Apache Spark, Kafka, Snowflake, AWS, SQL, Airflow, dbt, Iceberg, Docker
Education: B.Tech Computer Science, IIIT Hyderabad (2018)
Certifications: AWS Certified Data Analytics - Specialty`;

export const AiEngineView: React.FC<AiEngineViewProps> = ({
  companyId,
  jobs,
  clients,
  candidates,
  initialJobId,
  defaultWeights,
  aiScreeningEnabled = true,
  onPublishJob,
  onSaveCandidate,
  onSaveMatchToAts,
}) => {
  const [subTab, setSubTab] = useState<"jd" | "resume" | "match" | "interview">(
    initialJobId ? "match" : "jd"
  );

  // JD Reader state
  const [jdText, setJdText] = useState(SAMPLE_JD);
  const [jdLoading, setJdLoading] = useState(false);
  const [jdError, setJdError] = useState<string | null>(null);
  const [parsedJd, setParsedJd] = useState<ParsedJdResult | null>(null);
  const [jdSavedNotice, setJdSavedNotice] = useState<string | null>(null);

  // Resume Parser state
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [parsedResume, setParsedResume] = useState<ParsedResumeResult | null>(null);
  const [resumeSavedNotice, setResumeSavedNotice] = useState<string | null>(null);

  // Matcher state
  const [selectedJobId, setSelectedJobId] = useState(initialJobId || jobs[0]?.id || "");
  const [selectedCandId, setSelectedCandId] = useState(candidates[0]?.id || "");
  const [weights, setWeights] = useState({
    skills: defaultWeights?.skills ?? 45,
    experience: defaultWeights?.experience ?? 30,
    qualification: defaultWeights?.qualification ?? 15,
    domain: defaultWeights?.domain ?? 10,
  });
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matchResult, setMatchResult] = useState<AiMatchResult | null>(null);
  const [matchSavedNotice, setMatchSavedNotice] = useState<string | null>(null);

  // Interview Assistant state
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [interviewError, setInterviewError] = useState<string | null>(null);
  const [interviewGuide, setInterviewGuide] = useState<AiInterviewGuide | null>(null);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setter(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const runParseJd = async () => {
    setJdLoading(true);
    setJdError(null);
    setJdSavedNotice(null);
    try {
      const payload = await apiFetch<{ data: ParsedJdResult }>("/api/ai/parse-jd", {
        method: "POST",
        body: JSON.stringify({ rawText: jdText }),
      });
      setParsedJd(payload.data);
    } catch (err) {
      setJdError(err instanceof Error ? err.message : "Unable to parse JD.");
    } finally {
      setJdLoading(false);
    }
  };

  const publishParsedJd = () => {
    if (!parsedJd) return;
    const defaultClient = clients[0];
    const newJob: JobRequisition = {
      id: `job_${Date.now()}`,
      companyId,
      code: `REQ-2026-${Math.floor(300 + Math.random() * 699)}`,
      clientId: defaultClient?.id || "cli_ai",
      clientName: defaultClient?.clientName || "Enterprise Client",
      title: parsedJd.jobTitle,
      department: parsedJd.department || "Engineering",
      category: parsedJd.category || "IT",
      employmentType: parsedJd.employmentType || "FTE",
      status: "Active",
      experienceRange: parsedJd.experienceRange,
      ctcRange: parsedJd.ctcRange,
      location: parsedJd.location,
      positions: 2,
      noticePeriod: parsedJd.noticePeriod,
      mandatorySkills: parsedJd.mandatorySkills,
      optionalSkills: parsedJd.optionalSkills,
      description: parsedJd.summary,
      assignedRecruiter: "Ananya Deshmukh",
      sharedWithVendors: true,
      deadline: "2027-01-20",
      visibility: "Public",
    };
    onPublishJob(newJob);
    setSelectedJobId(newJob.id);
    setJdSavedNotice(`Published "${newJob.title}" (${newJob.code}) to Jobs & Career Portal.`);
  };

  const runParseResume = async () => {
    setResumeLoading(true);
    setResumeError(null);
    setResumeSavedNotice(null);
    try {
      const payload = await apiFetch<{ data: ParsedResumeResult }>("/api/ai/parse-resume", {
        method: "POST",
        body: JSON.stringify({ rawText: resumeText }),
      });
      setParsedResume(payload.data);
    } catch (err) {
      setResumeError(err instanceof Error ? err.message : "Unable to parse resume.");
    } finally {
      setResumeLoading(false);
    }
  };

  const saveParsedResume = () => {
    if (!parsedResume) return;
    const newCandidate: CandidateProfile = {
      id: `cand_${Date.now()}`,
      companyId,
      fullName: parsedResume.fullName || "Unnamed Candidate",
      email: parsedResume.email || "not-provided@candidate.in",
      phone: parsedResume.phone || "Not specified",
      location: parsedResume.location || "India",
      currentRole: parsedResume.currentRole || "Specialist",
      currentCompany: parsedResume.currentCompany || "Not specified",
      totalExperienceYears: Number(parsedResume.totalExperienceYears) || 0,
      currentCtc: parsedResume.currentCtc || "Not specified",
      expectedCtc: parsedResume.expectedCtc || "Not specified",
      noticePeriod: parsedResume.noticePeriod || "Not specified",
      skills: [...parsedResume.technicalSkills, ...parsedResume.nonTechnicalSkills].slice(0, 12),
      education: parsedResume.education || "Not specified",
      source: "AI Import",
      assignedRecruiter: "Ananya Deshmukh",
      summary: parsedResume.summary,
      resumeText,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onSaveCandidate(newCandidate);
    setSelectedCandId(newCandidate.id);
    setResumeSavedNotice(`Saved "${newCandidate.fullName}" to Candidate ATS database.`);
  };

  const runMatch = async () => {
    const job = jobs.find((j) => j.id === selectedJobId);
    const candidate = candidates.find((c) => c.id === selectedCandId);
    if (!job || !candidate) {
      setMatchError("Select both a Job Requisition and a Candidate.");
      return;
    }

    setMatchLoading(true);
    setMatchError(null);
    setMatchSavedNotice(null);
    try {
      const payload = await apiFetch<{ data: AiMatchResult }>("/api/ai/match", {
        method: "POST",
        body: JSON.stringify({ job, candidate, weights }),
      });
      setMatchResult(payload.data);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : "Unable to complete AI match.");
    } finally {
      setMatchLoading(false);
    }
  };

  const saveMatchToAts = () => {
    if (!matchResult || !selectedJobId || !selectedCandId) return;
    const now = new Date().toISOString().slice(0, 16).replace("T", " ");
    const app: JobApplication = {
      id: `app_${Date.now()}`,
      companyId,
      jobId: selectedJobId,
      candidateId: selectedCandId,
      stage: matchResult.overallScore >= 80 ? "Shortlisted" : "Screening",
      aiMatchScore: Math.round(matchResult.overallScore),
      skillsScore: Math.round(matchResult.skillsScore),
      experienceScore: Math.round(matchResult.experienceScore),
      matchingSkills: matchResult.matchingSkills,
      missingSkills: matchResult.missingSkills,
      evidenceQuotes: matchResult.evidenceQuotes,
      submittedBy: "AI Screening Review",
      updatedAt: now,
      history: [
        {
          stage: matchResult.overallScore >= 80 ? "Shortlisted" : "Screening",
          timestamp: now,
          actor: "Recruiter + AI Engine",
          note: `AI match evaluated at ${Math.round(matchResult.overallScore)}% (${matchResult.recommendation}).`,
        },
      ],
    };
    onSaveMatchToAts(app);
    setMatchSavedNotice("Application logged into ATS Pipeline with evidence & score snapshot.");
  };

  const runInterviewGuide = async () => {
    const job = jobs.find((j) => j.id === selectedJobId);
    const candidate = candidates.find((c) => c.id === selectedCandId);
    if (!job) {
      setInterviewError("Select a Job Requisition first.");
      return;
    }
    setInterviewLoading(true);
    setInterviewError(null);
    try {
      const payload = await apiFetch<{ data: AiInterviewGuide }>(
        "/api/ai/interview-questions",
        {
          method: "POST",
          body: JSON.stringify({
            jobTitle: job.title,
            requiredSkills: job.mandatorySkills,
            candidateName: candidate?.fullName,
            candidateSummary: candidate?.summary,
          }),
        }
      );
      setInterviewGuide(payload.data);
    } catch (err) {
      setInterviewError(err instanceof Error ? err.message : "Failed to generate guide.");
    } finally {
      setInterviewLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            AI Recruitment Intelligence Engine
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Extract JDs, parse resumes, run evidence-backed matching, and prepare structured interviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
          {[
            { id: "jd", label: "JD Reader", icon: FileText },
            { id: "resume", label: "Resume Parser", icon: UserCheck },
            { id: "match", label: "JD vs Resume Match", icon: GitCompare },
            { id: "interview", label: "Interview Assistant", icon: MessageSquareText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id as "jd" | "resume" | "match" | "interview")}
                className={`relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? "text-slate-900" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="ai-subtab-bg"
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 rounded-md bg-white shadow-xs"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {!aiScreeningEnabled && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            AI screening is currently paused in Backend Settings for this tenant workspace. Enable AI Screening in Backend Settings to run new extractions or matches.
          </span>
        </div>
      )}

      {/* Sub-tab 1: AI JD Reader */}
      {subTab === "jd" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Raw Job Description Input</h2>
              <label className="cursor-pointer text-xs font-medium text-blue-700 hover:underline">
                Upload .txt / .md
                <input
                  type="file"
                  accept=".txt,.md"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, setJdText)}
                />
              </label>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Original JD text is preserved separately from extracted structured fields.
            </p>
            <textarea
              rows={14}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
            {jdError && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{jdError}</span>
              </div>
            )}
            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                onClick={runParseJd}
                disabled={jdLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {jdLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {jdLoading ? "Extracting..." : "Extract JD Structure"}
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-6">
            <h2 className="text-base font-semibold text-slate-900">Structured JD Extraction</h2>
            {!parsedJd ? (
              <div className="flex h-80 flex-col items-center justify-center text-center">
                <FileText className="h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-medium text-slate-700">
                  Run JD extraction to preview structured fields
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Recruiters can review extracted skills, CTC, and experience before publishing to the ATS.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4 text-sm">
                  <div className="col-span-2">
                    <span className="text-xs text-slate-500">Extracted Title</span>
                    <div className="font-semibold text-slate-900">{parsedJd.jobTitle}</div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Department · Category</span>
                    <div className="text-slate-800">
                      {parsedJd.department} · {parsedJd.category}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Experience · Type</span>
                    <div className="text-slate-800">
                      {parsedJd.experienceRange} · {parsedJd.employmentType}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">CTC Range</span>
                    <div className="font-mono text-slate-800 tabular-nums">{parsedJd.ctcRange}</div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Location · Notice</span>
                    <div className="text-slate-800">
                      {parsedJd.location} · {parsedJd.noticePeriod}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-xs font-medium text-slate-500">Mandatory Skills</span>
                  <p className="mt-1 text-sm text-slate-900">
                    {parsedJd.mandatorySkills.join(" · ")}
                  </p>
                </div>

                {parsedJd.optionalSkills.length > 0 && (
                  <div>
                    <span className="text-xs font-medium text-slate-500">Optional Skills</span>
                    <p className="mt-1 text-sm text-slate-600">
                      {parsedJd.optionalSkills.join(" · ")}
                    </p>
                  </div>
                )}

                <div>
                  <span className="text-xs font-medium text-slate-500">Summary</span>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">{parsedJd.summary}</p>
                </div>

                {jdSavedNotice && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{jdSavedNotice}</span>
                  </div>
                )}

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    onClick={publishParsedJd}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Publish as Active Requisition
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 2: AI Resume Parser */}
      {subTab === "resume" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Candidate Resume Input</h2>
              <label className="cursor-pointer text-xs font-medium text-blue-700 hover:underline">
                Upload .txt / .md
                <input
                  type="file"
                  accept=".txt,.md"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, setResumeText)}
                />
              </label>
            </div>
            <textarea
              rows={14}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
            {resumeError && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{resumeError}</span>
              </div>
            )}
            <div className="mt-4 flex justify-end">
              <button
                onClick={runParseResume}
                disabled={resumeLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {resumeLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {resumeLoading ? "Parsing..." : "Parse Candidate Profile"}
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-6">
            <h2 className="text-base font-semibold text-slate-900">Parsed ATS Profile</h2>
            {!parsedResume ? (
              <div className="flex h-80 flex-col items-center justify-center text-center">
                <UserCheck className="h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-medium text-slate-700">
                  Parse a resume to populate structured candidate fields
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4 text-sm">
                  <div>
                    <span className="text-xs text-slate-500">Full Name</span>
                    <div className="font-semibold text-slate-900">{parsedResume.fullName}</div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Current Role & Company</span>
                    <div className="text-slate-800">
                      {parsedResume.currentRole} · {parsedResume.currentCompany}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Email · Phone</span>
                    <div className="text-xs text-slate-700">
                      {parsedResume.email} · {parsedResume.phone}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Total Exp · Notice</span>
                    <div className="font-mono text-xs text-slate-800 tabular-nums">
                      {parsedResume.totalExperienceYears} yrs · {parsedResume.noticePeriod}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Current / Expected CTC</span>
                    <div className="font-mono text-xs text-slate-800 tabular-nums">
                      {parsedResume.currentCtc} / {parsedResume.expectedCtc}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Education</span>
                    <div className="text-xs text-slate-700">{parsedResume.education}</div>
                  </div>
                </div>

                <div>
                  <span className="text-xs font-medium text-slate-500">Technical Skills</span>
                  <p className="mt-1 text-sm text-slate-900">
                    {parsedResume.technicalSkills.join(" · ")}
                  </p>
                </div>

                <div>
                  <span className="text-xs font-medium text-slate-500">Profile Summary</span>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {parsedResume.summary}
                  </p>
                </div>

                {resumeSavedNotice && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{resumeSavedNotice}</span>
                  </div>
                )}

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    onClick={saveParsedResume}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Save to Candidate ATS
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 3: JD vs Resume Matching */}
      {subTab === "match" && (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Target Job Requisition
                </label>
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.code} — {j.title} ({j.clientName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Candidate Profile
                </label>
                <select
                  value={selectedCandId}
                  onChange={(e) => setSelectedCandId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} — {c.currentRole} ({c.totalExperienceYears} yrs)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
              {(["skills", "experience", "qualification", "domain"] as const).map((key) => (
                <div key={key}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="capitalize text-slate-600">{key} Weight</span>
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {weights[key]}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    step={5}
                    value={weights[key]}
                    onChange={(e) =>
                      setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                    }
                    className="mt-1.5 w-full accent-blue-700"
                  />
                </div>
              ))}
            </div>

            {matchError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{matchError}</span>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                Evidence-only evaluation. Human recruiters retain final screening decisions.
              </p>
              <button
                onClick={runMatch}
                disabled={matchLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {matchLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {matchLoading ? "Evaluating Match..." : "Run AI Match Analysis"}
              </button>
            </div>
          </div>

          {matchResult && (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-5 sm:grid-cols-4">
                <div>
                  <span className="text-xs text-slate-500">Overall Fit</span>
                  <div className="mt-1 font-mono text-2xl font-semibold text-blue-700 tabular-nums">
                    {Math.round(matchResult.overallScore)}%
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Skills Match</span>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {Math.round(matchResult.skillsScore)}%
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Experience Match</span>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {Math.round(matchResult.experienceScore)}%
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">AI Recommendation</span>
                  <div className="mt-1 text-base font-semibold text-slate-900">
                    {matchResult.recommendation}
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">Matching Skills</h3>
                  <p className="mt-1.5 text-sm text-slate-900">
                    {matchResult.matchingSkills.join(" · ") || "None verified"}
                  </p>
                  <h3 className="mt-4 text-xs font-semibold text-slate-500">Missing Skills</h3>
                  <p className="mt-1.5 text-sm text-amber-700">
                    {matchResult.missingSkills.join(" · ") || "No critical gaps identified"}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">Evidence from Resume</h3>
                  <ul className="mt-1.5 space-y-1.5 text-xs text-slate-700">
                    {matchResult.evidenceQuotes.map((q, idx) => (
                      <li key={idx} className="border-b border-slate-100 pb-1.5 last:border-b-0">
                        “{q}”
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold text-slate-500">Screening Summary</h3>
                <p className="mt-1 text-sm text-slate-700">{matchResult.aiSummary}</p>
              </div>

              {matchSavedNotice && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{matchSavedNotice}</span>
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <button
                  onClick={saveMatchToAts}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Save Decision to ATS Pipeline
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 4: AI Interview Assistant */}
      {subTab === "interview" && (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Requisition
                </label>
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.code} — {j.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Candidate
                </label>
                <select
                  value={selectedCandId}
                  onChange={(e) => setSelectedCandId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} — {c.currentRole}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {interviewError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{interviewError}</span>
              </div>
            )}

            <div className="mt-4 flex justify-end">
              <button
                onClick={runInterviewGuide}
                disabled={interviewLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {interviewLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {interviewLoading ? "Generating Guide..." : "Generate Interview Guide"}
              </button>
            </div>
          </div>

          {interviewGuide && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <h3 className="text-base font-semibold text-slate-900">
                  Technical Evaluation Questions
                </h3>
                <div className="mt-4 divide-y divide-slate-100">
                  {interviewGuide.technicalQuestions.map((item, i) => (
                    <div key={i} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-medium text-slate-900">
                        {i + 1}. {item.question}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Evaluation cue: {item.whatToLookFor}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <h3 className="text-base font-semibold text-slate-900">
                  Experience & HR Alignment
                </h3>
                <div className="mt-4 divide-y divide-slate-100">
                  {interviewGuide.experienceQuestions.map((item, i) => (
                    <div key={i} className="py-3 first:pt-0">
                      <p className="text-sm font-medium text-slate-900">{item.question}</p>
                      <p className="mt-1 text-xs text-slate-500">Follow-up: {item.followUp}</p>
                    </div>
                  ))}
                  <div className="pt-4">
                    <h4 className="text-xs font-semibold text-slate-500">HR & Notice Logistics</h4>
                    <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                      {interviewGuide.hrQuestions.map((q, idx) => (
                        <li key={idx}>• {q}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
