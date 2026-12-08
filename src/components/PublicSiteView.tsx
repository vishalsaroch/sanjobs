import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Clock,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Menu,
  Phone,
  Search,
  Share2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { apiFetch, setAuthToken } from "../lib/api";
import type {
  AuthUser,
  CompanyTenant,
  EmailReceipt,
  FrontendCmsConfig,
  JobApplication,
  JobRequisition,
  PublicEvaluationReport,
} from "../types/recruitment";

export type PublicPage =
  | "home"
  | "about"
  | "ats"
  | "jobs"
  | "job-detail"
  | "clients"
  | "contact"
  | "login"
  | "signup";

interface PublicClientSummary {
  id: string;
  clientName: string;
  industry: string;
  location: string;
  companySize: string;
}

interface PublicSiteViewProps {
  page: PublicPage;
  jobCode?: string;
  claimed: boolean;
  currentUser: AuthUser | null;
  activeCompanySlug?: string;
  onNavigate: (path: string) => void;
  onAuthenticated: (user: AuthUser, permissions: string[]) => void;
  onEnterWorkspace: () => void;
}

export const PublicSiteView: React.FC<PublicSiteViewProps> = ({
  page,
  jobCode,
  claimed,
  currentUser,
  activeCompanySlug,
  onNavigate,
  onAuthenticated,
  onEnterWorkspace,
}) => {
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState<CompanyTenant | null>(null);
  const [cms, setCms] = useState<FrontendCmsConfig | null>(null);
  const [jobs, setJobs] = useState<JobRequisition[]>([]);
  const [clients, setClients] = useState<PublicClientSummary[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobRequisition | null>(null);
  const [relatedJobs, setRelatedJobs] = useState<JobRequisition[]>([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [atsShowcaseTab, setAtsShowcaseTab] = useState<0 | 1 | 2 | 3>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [aboutImgFailed, setAboutImgFailed] = useState(false);
  const [atsImgFailed, setAtsImgFailed] = useState(false);
  const [clientsImgFailed, setClientsImgFailed] = useState(false);

  const [publicSettings, setPublicSettings] = useState<{
    aiScreeningEnabled: boolean;
    candidateConsentNotice: string;
  }>({
    aiScreeningEnabled: true,
    candidateConsentNotice:
      "By submitting your profile, you consent to automated AI skill screening and recruiter review.",
  });

  // Naukri / Indeed-style multi-facet Jobs filter state
  const [jobSearch, setJobSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [expFilter, setExpFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  // Job Detail Apply 3-state workflow
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyStep, setApplyStep] = useState<"form" | "report" | "confirmed">("form");
  const [evaluateLoading, setEvaluateLoading] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [appName, setAppName] = useState("");
  const [appEmail, setAppEmail] = useState("");
  const [appPhone, setAppPhone] = useState("");
  const [appLocation, setAppLocation] = useState("Bengaluru");
  const [appExp, setAppExp] = useState("4");
  const [appCurrentCtc, setAppCurrentCtc] = useState("");
  const [appExpectedCtc, setAppExpectedCtc] = useState("");
  const [appNoticePeriod, setAppNoticePeriod] = useState("30 days");
  const [appSkills, setAppSkills] = useState("");
  const [appSummary, setAppSummary] = useState("");
  const [appConsent, setAppConsent] = useState(true);
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  const [resumeFileBase64, setResumeFileBase64] = useState<string | null>(null);
  const [resumeFileMimeType, setResumeFileMimeType] = useState<string | null>(null);
  const [evaluationReport, setEvaluationReport] = useState<PublicEvaluationReport | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    application: JobApplication;
    emailReceipt: EmailReceipt;
  } | null>(null);

  // Contact form state
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSuccess, setContactSuccess] = useState<string | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);
  const [cName, setCName] = useState("");
  const [cCompany, setCCompany] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cType, setCType] = useState<"Client Hiring" | "Vendor Partnership" | "General Support">(
    "Client Hiring"
  );
  const [cMessage, setCMessage] = useState("");

  // Auth forms state
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [signupType, setSignupType] = useState<"candidate" | "company" | "admin">(
    !claimed ? "admin" : "candidate"
  );
  const [sName, setSName] = useState("");
  const [sEmail, setSEmail] = useState("");
  const [sPassword, setSPassword] = useState("");
  const [sCompanyName, setSCompanyName] = useState("");
  const [sLocation, setSLocation] = useState("Bengaluru, India");
  const [sSkills, setSSkills] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadPublic() {
      setLoading(true);
      try {
        const slugQuery = activeCompanySlug
          ? `?slug=${encodeURIComponent(activeCompanySlug)}`
          : "";
        const data = await apiFetch<{
          company: CompanyTenant;
          cms: FrontendCmsConfig;
          jobs: JobRequisition[];
          clients: PublicClientSummary[];
          publicSettings?: {
            aiScreeningEnabled: boolean;
            candidateConsentNotice: string;
          };
        }>(`/api/public/site${slugQuery}`);
        if (cancelled) return;
        setCompany(data.company);
        setCms(data.cms);
        setJobs(data.jobs);
        setClients(data.clients);
        if (data.publicSettings) {
          setPublicSettings(data.publicSettings);
        }

        if (page === "job-detail" && jobCode) {
          const computeRelated = (target: JobRequisition, pool: JobRequisition[]) => {
            const targetSkills = new Set(
              [...target.mandatorySkills, ...target.optionalSkills].map((s) => s.toLowerCase())
            );
            return pool
              .filter((item) => item.id !== target.id)
              .map((item) => {
                const overlap = [...item.mandatorySkills, ...item.optionalSkills].filter((s) =>
                  targetSkills.has(s.toLowerCase())
                ).length;
                const score =
                  overlap * 3 +
                  (item.category === target.category ? 2 : 0) +
                  (item.location.split(" ")[0].toLowerCase() ===
                  target.location.split(" ")[0].toLowerCase()
                    ? 1
                    : 0);
                return { item, score };
              })
              .sort((a, b) => b.score - a.score)
              .slice(0, 4)
              .map((x) => x.item);
          };

          const found =
            data.jobs.find(
              (j) =>
                j.code.toLowerCase() === jobCode.toLowerCase() || j.id === jobCode
            ) || null;
          if (found) {
            setSelectedJob(found);
            setRelatedJobs(computeRelated(found, data.jobs));
          } else {
            try {
              const detail = await apiFetch<{
                company: CompanyTenant;
                cms: FrontendCmsConfig;
                job: JobRequisition;
                relatedJobs?: JobRequisition[];
                publicSettings?: {
                  aiScreeningEnabled: boolean;
                  candidateConsentNotice: string;
                };
              }>(`/api/public/jobs/${encodeURIComponent(jobCode)}`);
              if (!cancelled) {
                setSelectedJob(detail.job);
                setRelatedJobs(
                  detail.relatedJobs && detail.relatedJobs.length > 0
                    ? detail.relatedJobs
                    : computeRelated(detail.job, data.jobs)
                );
                if (detail.publicSettings) {
                  setPublicSettings(detail.publicSettings);
                }
              }
            } catch {
              if (!cancelled) {
                setSelectedJob(null);
                setRelatedJobs([]);
              }
            }
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadPublic();
    return () => {
      cancelled = true;
    };
  }, [activeCompanySlug, page, jobCode]);

  const filteredJobs = jobs.filter((j) => {
    const matchCat = categoryFilter === "All" || j.category === categoryFilter;
    const matchType = typeFilter === "All" || j.employmentType === typeFilter;
    const q = jobSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      j.title.toLowerCase().includes(q) ||
      j.clientName.toLowerCase().includes(q) ||
      j.location.toLowerCase().includes(q) ||
      j.mandatorySkills.some((s) => s.toLowerCase().includes(q));
    const locQ = locationFilter.trim().toLowerCase();
    const matchLocation = !locQ || j.location.toLowerCase().includes(locQ);
    let matchExp = true;
    if (expFilter !== "All") {
      const nums = j.experienceRange.match(/\d+/g)?.map(Number) || [0];
      const minYrs = nums[0] ?? 0;
      if (expFilter === "0-3") matchExp = minYrs <= 3;
      else if (expFilter === "3-6") matchExp = minYrs >= 2 && minYrs <= 6;
      else if (expFilter === "6+") matchExp = minYrs >= 5;
    }
    return matchCat && matchType && matchSearch && matchLocation && matchExp;
  });

  const openApplyModal = () => {
    setApplyError(null);
    setApplyStep("form");
    setEvaluationReport(null);
    setSubmittedReceipt(null);
    if (currentUser && !appName && !appEmail) {
      setAppName(currentUser.name);
      setAppEmail(currentUser.email);
    }
    setApplyOpen(true);
  };

  const handleResumeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setApplyError("Resume file must be under 3 MB.");
      return;
    }
    setApplyError(null);
    setResumeFileName(file.name);
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const reader = new FileReader();
    if (isPdf) {
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        const base64 = result.includes(",") ? result.split(",")[1] : result;
        setResumeFileBase64(base64);
        setResumeFileMimeType("application/pdf");
      };
      reader.readAsDataURL(file);
    } else {
      reader.onload = () => {
        const text = typeof reader.result === "string" ? reader.result : "";
        setAppSummary((prev) => (prev.trim() ? `${prev}\n\n${text}` : text));
        setResumeFileBase64(null);
        setResumeFileMimeType("text/plain");
      };
      reader.readAsText(file);
    }
  };

  const handleEvaluateResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob || !company) return;
    if (!appConsent) {
      setApplyError("Please confirm the candidate screening consent notice before continuing.");
      return;
    }
    if (!appSummary.trim() && !resumeFileBase64) {
      setApplyError("Please upload your resume (.pdf/.txt/.md) or enter resume highlights.");
      return;
    }
    setEvaluateLoading(true);
    setApplyError(null);
    try {
      const res = await apiFetch<{ data: PublicEvaluationReport }>(
        `/api/public/careers/${company.slug}/evaluate`,
        {
          method: "POST",
          body: JSON.stringify({
            jobId: selectedJob.id,
            fullName: appName,
            email: appEmail,
            phone: appPhone,
            location: appLocation,
            totalExperienceYears: Number(appExp) || 0,
            currentCtc: appCurrentCtc,
            expectedCtc: appExpectedCtc,
            noticePeriod: appNoticePeriod,
            skills: appSkills
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            resumeText: appSummary,
            resumeFileBase64,
            resumeFileMimeType,
            resumeFileName,
          }),
        }
      );
      setEvaluationReport(res.data);
      setApplyStep("report");
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : "AI resume check failed.");
    } finally {
      setEvaluateLoading(false);
    }
  };

  const handleApplySubmit = async () => {
    if (!selectedJob || !company || !evaluationReport?.eligible) return;
    setApplyLoading(true);
    setApplyError(null);
    try {
      const res = await apiFetch<{
        application: JobApplication;
        report: PublicEvaluationReport;
        emailReceipt: EmailReceipt;
      }>(`/api/public/careers/${company.slug}/apply`, {
        method: "POST",
        body: JSON.stringify({
          jobId: selectedJob.id,
          fullName: appName,
          email: appEmail,
          phone: appPhone,
          location: appLocation,
          totalExperienceYears: Number(appExp) || 3,
          currentCtc: appCurrentCtc,
          expectedCtc: appExpectedCtc,
          noticePeriod: appNoticePeriod,
          skills: appSkills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          summary: appSummary || `Uploaded resume: ${resumeFileName || "Profile verified"}`,
          evaluationToken: evaluationReport.evaluationToken,
        }),
      });
      setSubmittedReceipt({
        application: res.application,
        emailReceipt: res.emailReceipt,
      });
      setApplySuccess(
        `Profile submitted for ${selectedJob.title} (${res.application.aiMatchScore}% AI Match). Confirmation email sent to ${res.emailReceipt.to}.`
      );
      setApplyStep("confirmed");
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : "Unable to submit application.");
    } finally {
      setApplyLoading(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactLoading(true);
    setContactError(null);
    setContactSuccess(null);
    try {
      await apiFetch("/api/public/contact", {
        method: "POST",
        body: JSON.stringify({
          companyId: company?.id,
          fullName: cName,
          companyName: cCompany,
          email: cEmail,
          phone: cPhone,
          inquiryType: cType,
          message: cMessage,
        }),
      });
      setContactSuccess("Your inquiry has been routed to our Business Development team.");
      setCName("");
      setCCompany("");
      setCEmail("");
      setCPhone("");
      setCMessage("");
    } catch (err) {
      setContactError(err instanceof Error ? err.message : "Failed to submit inquiry.");
    } finally {
      setContactLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const data = await apiFetch<{
        token: string;
        user: AuthUser;
        permissions: string[];
      }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      setAuthToken(data.token);
      onAuthenticated(data.user, data.permissions);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      if (signupType === "admin") {
        const data = await apiFetch<{
          token: string;
          user: AuthUser;
          permissions: string[];
        }>("/api/auth/claim-admin", {
          method: "POST",
          body: JSON.stringify({
            name: sName,
            email: sEmail,
            password: sPassword,
            companyId: company?.id,
          }),
        });
        setAuthToken(data.token);
        onAuthenticated(data.user, data.permissions);
      } else if (signupType === "company") {
        const data = await apiFetch<{
          token: string;
          user: AuthUser;
          permissions: string[];
        }>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            companyName: sCompanyName,
            location: sLocation,
            ownerName: sName,
            email: sEmail,
            password: sPassword,
          }),
        });
        setAuthToken(data.token);
        onAuthenticated(data.user, data.permissions);
      } else {
        const data = await apiFetch<{
          token: string;
          user: AuthUser;
          permissions: string[];
        }>("/api/auth/signup-candidate", {
          method: "POST",
          body: JSON.stringify({
            name: sName,
            email: sEmail,
            password: sPassword,
            location: sLocation,
            skills: sSkills
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            companyId: company?.id,
          }),
        });
        setAuthToken(data.token);
        onAuthenticated(data.user, data.permissions);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign up failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  const navLinks: { label: string; path: string; active: boolean; show?: boolean }[] = [
    { label: "Home", path: "/", active: page === "home", show: true },
    { label: "About", path: "/about", active: page === "about", show: true },
    {
      label: "Jobs",
      path: "/jobs",
      active: page === "jobs" || page === "job-detail",
      show: true,
    },
    {
      label: "Clients",
      path: "/clients",
      active: page === "clients",
      show: cms?.showClientsPage ?? true,
    },
    { label: "Contact", path: "/contact", active: page === "contact", show: true },
  ];

  const brandName = cms?.brandTitle || "Recruitment OS";

  const ATS_PILLARS = [
    {
      index: "01",
      tab: "AI Match Gate",
      title: "Instant Resume-to-JD Eligibility Report Before Submission",
      body: "Candidates upload a PDF or text resume and immediately receive a Skills, Experience, and Qualification breakdown. Qualified profiles enter the ATS with instant email receipts, while non-matching applicants see tailored Related Jobs.",
      metric: "Sub-3s resume parsing",
      route: "/jobs",
      cta: "Try AI Match on Live Jobs",
    },
    {
      index: "02",
      tab: "13-Stage ATS Pipeline",
      title: "Unified Kanban & Actor Audit Trail from Screening to Joining",
      body: "Recruiters, hiring managers, and corporate clients move shortlisted talent across Screening, Client Review, Interview, Offer Released, Offer Accepted, and Joined with full timestamped visibility.",
      metric: "13 configurable workflow stages",
      route: "/ats",
      cta: "Inspect ATS Stages",
    },
    {
      index: "03",
      tab: "Vendor & Sub-Vendor Network",
      title: "Multi-Tier Requirement Sharing & Duplicate Protection",
      body: "Primary Vendors, Sub-vendors, and Freelance Recruiters inspect shared job briefs, submit verified candidates, receive client interview feedback, and manage commission settings in one portal.",
      metric: "3 external partner tiers",
      route: "/clients",
      cta: "Explore Partner Model",
    },
    {
      index: "04",
      tab: "GST Billing & Plans",
      title: "Automated Placement Invoices & Time-Based Tenant Billing",
      body: "Marking a placement Joined automatically drafts GST-compliant invoices, while platform administrators manage Monthly, Quarterly, and Annual SaaS subscriptions with seat and AI token limits.",
      metric: "18% GST automated ledger",
      route: "/signup",
      cta: "Launch Company Workspace",
    },
  ] as const;

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      {/* Top Bar Contract: Brand wordmark — 4-5 single-line nav links — 1 primary action */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <button
            onClick={() => onNavigate("/")}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {brandName}
          </button>

          <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
            {navLinks
              .filter((l) => l.show !== false)
              .map((link) => (
                <button
                  key={link.path}
                  onClick={() => onNavigate(link.path)}
                  className={`relative py-1 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    link.active
                      ? "text-blue-700"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {link.label}
                  {link.active && (
                    <motion.span
                      layoutId="public-nav-underline"
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-blue-700"
                    />
                  )}
                </button>
              ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {currentUser ? (
              <button
                onClick={onEnterWorkspace}
                className="btn-press rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                Open Workspace
              </button>
            ) : (
              <button
                onClick={() => onNavigate(page === "login" ? "/signup" : "/login")}
                className="btn-press rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {page === "login" ? "Sign Up" : "Login"}
              </button>
            )}
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              aria-label="Toggle site menu"
              className="rounded-md border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-50 md:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col space-y-1">
              {navLinks
                .filter((l) => l.show !== false)
                .map((link) => (
                  <button
                    key={link.path}
                    onClick={() => {
                      onNavigate(link.path);
                      setMobileNavOpen(false);
                    }}
                    className={`rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                      link.active ? "bg-blue-50 text-blue-700" : "text-slate-700"
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
              {!currentUser && (
                <div className="flex gap-2 border-t border-slate-100 pt-3">
                  <button
                    onClick={() => {
                      onNavigate("/login");
                      setMobileNavOpen(false);
                    }}
                    className="flex-1 rounded-md border border-slate-200 py-2 text-xs font-medium text-slate-800"
                  >
                    Login
                  </button>
                  <button
                    onClick={() => {
                      onNavigate("/signup");
                      setMobileNavOpen(false);
                    }}
                    className="flex-1 rounded-md bg-blue-700 py-2 text-xs font-medium text-white"
                  >
                    Sign Up
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6">
            <div className="h-8 w-48 animate-pulse rounded-md bg-slate-200/80" />
            <div className="h-14 w-full max-w-2xl animate-pulse rounded-lg bg-slate-200/70" />
            <div className="grid grid-cols-1 gap-4 pt-4 md:grid-cols-2">
              <div className="h-44 animate-pulse rounded-lg border border-slate-200 bg-slate-100/70" />
              <div className="h-44 animate-pulse rounded-lg border border-slate-200 bg-slate-100/70" />
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${page}-${jobCode || ""}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.17, ease: [0.16, 1, 0.3, 1] }}
            >
            {/* ==================== PAGE: HOME (NAUKRI / FOUNDIT / INDEED PORTAL) ==================== */}
            {page === "home" && cms && (
              <div>
                <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
                  <div className="bg-architectural-grid bg-cobalt-radial pointer-events-none absolute inset-0 opacity-80" />
                  <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
                    <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
                      <div className="flex flex-col justify-center lg:col-span-7">
                        <p className="text-xs font-semibold tracking-wide text-blue-700">
                          {cms.heroEyebrow}
                        </p>
                        <h1 className="mt-2.5 text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.08]">
                          {cms.heroHeadline}
                        </h1>
                        <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                          {cms.heroSubheadline}
                        </p>

                        {/* Naukri / Indeed-Style Multi-Field Hero Job Search Bar */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            onNavigate("/jobs");
                          }}
                          className="mt-7 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-[0_12px_32px_-14px_rgba(15,23,42,0.12)] transition-all duration-150 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/15 sm:grid-cols-12"
                        >
                          <div className="relative sm:col-span-5">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                              value={jobSearch}
                              onChange={(e) => setJobSearch(e.target.value)}
                              placeholder="Skills, job title, or company..."
                              className="w-full rounded-lg py-2.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                            />
                          </div>
                          <div className="relative border-t border-slate-100 sm:col-span-3 sm:border-l sm:border-t-0">
                            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                              value={locationFilter}
                              onChange={(e) => setLocationFilter(e.target.value)}
                              placeholder="City or Remote"
                              className="w-full rounded-lg py-2.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                            />
                          </div>
                          <div className="border-t border-slate-100 sm:col-span-2 sm:border-l sm:border-t-0">
                            <select
                              value={expFilter}
                              onChange={(e) => setExpFilter(e.target.value)}
                              aria-label="Experience range"
                              className="w-full rounded-lg bg-white px-2.5 py-2.5 text-xs text-slate-700 focus:outline-none"
                            >
                              <option value="All">Any Exp</option>
                              <option value="0-3">0–3 yrs</option>
                              <option value="3-6">3–6 yrs</option>
                              <option value="6+">6+ yrs</option>
                            </select>
                          </div>
                          <button
                            type="submit"
                            className="btn-press rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 sm:col-span-2"
                          >
                            Find Jobs
                          </button>
                        </form>

                        {/* Quick Trending Skill Searches */}
                        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">Trending searches:</span>
                          {["Go", "React", "TypeScript", "PostgreSQL", "Kubernetes", "Critical Care"].map(
                            (skill) => (
                              <button
                                key={skill}
                                type="button"
                                onClick={() => {
                                  setJobSearch(skill);
                                  onNavigate("/jobs");
                                }}
                                className="text-blue-700 transition-colors hover:text-blue-900 hover:underline"
                              >
                                {skill}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <div className="relative min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5">
                        {!heroImgFailed ? (
                          <img
                            src="/src/assets/images/career_hero_workspace_1796735303566.jpg"
                            alt="Modern collaborative recruitment workspace"
                            referrerPolicy="no-referrer"
                            onError={() => setHeroImgFailed(true)}
                            className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50 p-6 text-center">
                            <Building2 className="h-8 w-8 text-blue-700" />
                            <div className="mt-3 text-sm font-semibold text-slate-900">
                              {brandName} Talent Network
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 4-Column Proof Strip */}
                    <div className="mt-10 grid grid-cols-2 gap-6 border-y border-slate-200/90 bg-white/80 py-7 backdrop-blur-xs lg:grid-cols-4">
                      {cms.aboutMetrics.map((m) => (
                        <div key={m.label}>
                          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums sm:text-3xl">
                            {m.value}
                          </div>
                          <div className="mt-1 text-xs text-slate-500">{m.label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Browse by Hiring Domain (Naukri / Foundit Category Strip) */}
                    <div className="mt-10">
                      <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-slate-900">
                          Browse Jobs by Hiring Domain
                        </h2>
                        <button
                          onClick={() => onNavigate("/ats")}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 transition-colors hover:text-blue-900 hover:underline"
                        >
                          How AI ATS Matching Works
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
                        {[
                          { cat: "IT", desc: "Backend, Frontend, Cloud & DevOps" },
                          { cat: "BPO", desc: "Support Command & SLA Operations" },
                          { cat: "Healthcare", desc: "ICU, Clinical & Hospital Systems" },
                          { cat: "Non-IT", desc: "Finance, HR, Sales & Supply Chain" },
                        ].map((domain) => {
                          const count = jobs.filter((j) => j.category === domain.cat).length;
                          return (
                            <button
                              key={domain.cat}
                              onClick={() => {
                                setCategoryFilter(domain.cat);
                                onNavigate("/jobs");
                              }}
                              className="interactive-card group rounded-xl border border-slate-200 bg-white p-4 text-left"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                                  {domain.cat}
                                </span>
                                <span className="font-mono text-xs text-blue-700 tabular-nums">
                                  {count} jobs
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs text-slate-500">{domain.desc}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Featured Open Positions */}
                <section className="bg-slate-50/80 py-14">
                  <div className="mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                          Recommended Active Jobs
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                          Instant AI resume eligibility check before submission with verified hiring
                          feedback.
                        </p>
                      </div>
                      <button
                        onClick={() => onNavigate("/jobs")}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 transition-colors hover:text-blue-900 hover:underline whitespace-nowrap"
                      >
                        View all {jobs.length} roles
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                      {jobs.slice(0, 4).map((job) => (
                        <div
                          key={job.id}
                          className="interactive-card flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs text-slate-500">
                              <span className="font-mono">
                                {job.code} · {job.employmentType}
                              </span>
                              <span className="tabular-nums">{job.positions} seats open</span>
                            </div>
                            <button
                              onClick={() => onNavigate(`/jobs/${job.code}`)}
                              className="mt-2 text-left text-base font-semibold text-slate-900 transition-colors hover:text-blue-700"
                            >
                              {job.title}
                            </button>
                            <div className="mt-1 text-xs font-medium text-slate-700">
                              {job.clientName}
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                              <span>{job.location}</span>
                              <span aria-hidden="true">·</span>
                              <span>{job.experienceRange}</span>
                              {cms.showSalaryOnJobs && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                                    {job.ctcRange}
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="mt-3 text-xs text-slate-500">
                              Skills: {job.mandatorySkills.join(" · ")}
                            </p>
                          </div>
                          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                              Apply by {job.deadline}
                            </span>
                            <button
                              onClick={() => onNavigate(`/jobs/${job.code}`)}
                              className="btn-press rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                            >
                              Check Fit & Apply
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Interactive Enterprise ATS Workflow Showcase */}
                <section className="border-t border-slate-200 bg-white py-14">
                  <div className="mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                      <div className="max-w-2xl">
                        <p className="text-xs font-semibold text-blue-700">
                          Recruitment OS ATS Architecture
                        </p>
                        <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">
                          Built for Recruiters, Corporate Clients, Vendors & Candidates
                        </h2>
                        <p className="mt-2 text-sm text-slate-600">
                          Connect every stakeholder in one tenant-isolated ATS with AI resume-to-JD
                          eligibility gating, multi-tier vendor splits, and GST billing automation.
                        </p>
                      </div>
                      <button
                        onClick={() => onNavigate("/ats")}
                        className="btn-press inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        Explore ATS Platform
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Interactive Module Switcher */}
                    <div className="mt-8 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-100/80 p-1.5 md:grid-cols-4">
                      {ATS_PILLARS.map((item, idx) => {
                        const active = atsShowcaseTab === idx;
                        return (
                          <button
                            key={item.index}
                            type="button"
                            onClick={() => setAtsShowcaseTab(idx as 0 | 1 | 2 | 3)}
                            className={`relative rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                              active ? "text-slate-900" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="home-ats-tab-bg"
                                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                                className="absolute inset-0 rounded-lg bg-white shadow-xs"
                              />
                            )}
                            <span className="relative z-10 flex items-center gap-2">
                              <span className="font-mono text-[11px] text-blue-700">
                                {item.index}
                              </span>
                              <span className="truncate">{item.tab}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                      <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8 lg:col-span-7">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={atsShowcaseTab}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                          >
                            <div className="font-mono text-xs text-blue-700">
                              {ATS_PILLARS[atsShowcaseTab].index} ·{" "}
                              {ATS_PILLARS[atsShowcaseTab].metric}
                            </div>
                            <h3 className="mt-2 text-xl font-semibold text-slate-900">
                              {ATS_PILLARS[atsShowcaseTab].title}
                            </h3>
                            <p className="mt-3 text-sm leading-relaxed text-slate-600">
                              {ATS_PILLARS[atsShowcaseTab].body}
                            </p>
                          </motion.div>
                        </AnimatePresence>

                        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-5">
                          <span className="text-xs text-slate-500">
                            14 role-scoped workspaces synced in real time
                          </span>
                          <button
                            onClick={() => onNavigate(ATS_PILLARS[atsShowcaseTab].route)}
                            className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                          >
                            {ATS_PILLARS[atsShowcaseTab].cta}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5">
                        {!atsImgFailed ? (
                          <img
                            src="/src/assets/images/ats_workflow_studio_1796739682228.jpg"
                            alt="Recruitment OS ATS workflow analytics workstation"
                            referrerPolicy="no-referrer"
                            onError={() => setAtsImgFailed(true)}
                            className="h-full min-h-[240px] w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.02]"
                          />
                        ) : (
                          <div className="flex h-full min-h-[240px] flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50 p-6 text-center">
                            <Sparkles className="h-7 w-7 text-blue-700" />
                            <div className="mt-2 text-sm font-semibold text-slate-900">
                              AI Matching & 13-Stage ATS
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ==================== PAGE: ABOUT ==================== */}
            {page === "about" && cms && (
              <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
                <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
                  <div className="flex flex-col justify-center lg:col-span-7">
                    <p className="text-xs font-semibold text-blue-700">About {cms.brandTitle}</p>
                    <h1 className="mt-2 text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                      {cms.aboutHeadline}
                    </h1>
                    <p className="mt-5 text-base leading-relaxed text-slate-600">
                      {cms.aboutStory}
                    </p>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5">
                    {!aboutImgFailed ? (
                      <img
                        src="/src/assets/images/about_executive_briefing_1796739681564.jpg"
                        alt="Recruitment leadership strategy meeting"
                        referrerPolicy="no-referrer"
                        onError={() => setAboutImgFailed(true)}
                        className="h-full min-h-[260px] w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full min-h-[260px] items-center justify-center bg-slate-100 p-6 text-sm font-medium text-slate-600">
                        {cms.brandTitle} Leadership
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-10 grid grid-cols-2 gap-6 border-y border-slate-200 py-8 lg:grid-cols-4">
                  {cms.aboutMetrics.map((m) => (
                    <div key={m.label}>
                      <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                        {m.value}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">{m.label}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
                  <div className="interactive-card rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="text-base font-semibold text-slate-900">
                      01. Evidence-Backed Screening
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Every candidate evaluation pairs structured skills parsing with verbatim
                      resume evidence, keeping final screening decisions strictly human-led.
                    </p>
                  </div>
                  <div className="interactive-card rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="text-base font-semibold text-slate-900">
                      02. Unified Vendor Ecosystem
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Primary vendors, sub-vendors, and freelance recruiters collaborate on shared
                      requisitions with transparent candidate ownership and automated GST ledgers.
                    </p>
                  </div>
                  <div className="interactive-card rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="text-base font-semibold text-slate-900">
                      03. Real-Time Client Visibility
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Corporate hiring teams log into their dedicated portal to review shortlists,
                      schedule technical panels, and approve offers without email bottlenecks.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* ==================== PAGE: ATS PLATFORM FEATURES ==================== */}
            {page === "ats" && cms && (
              <div>
                <section className="relative overflow-hidden border-b border-slate-200 bg-white py-12 lg:py-16">
                  <div className="bg-architectural-grid bg-cobalt-radial pointer-events-none absolute inset-0 opacity-70" />
                  <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
                      <div className="flex flex-col justify-center lg:col-span-7">
                        <p className="text-xs font-semibold text-blue-700">
                          Recruitment OS ATS & Workforce Ecosystem
                        </p>
                        <h1 className="mt-2 text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                          End-to-End ATS from AI Screening to Offer Acceptance & Billing
                        </h1>
                        <p className="mt-3 max-w-2xl text-base text-slate-600">
                          Designed for agencies, enterprise hiring teams, vendor networks, and job
                          seekers seeking transparent hiring outcomes.
                        </p>
                        <div className="mt-6 flex flex-wrap gap-3">
                          <button
                            onClick={() => onNavigate("/jobs")}
                            className="btn-press rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                          >
                            Try AI Match on Live Jobs
                          </button>
                          <button
                            onClick={() => onNavigate("/signup")}
                            className="btn-press rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                          >
                            Create Workspace
                          </button>
                        </div>
                      </div>
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5">
                        {!atsImgFailed ? (
                          <img
                            src="/src/assets/images/ats_workflow_studio_1796739682228.jpg"
                            alt="Recruitment OS ATS workstation"
                            referrerPolicy="no-referrer"
                            onError={() => setAtsImgFailed(true)}
                            className="h-full min-h-[240px] w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full min-h-[240px] items-center justify-center bg-slate-100 text-sm text-slate-500">
                            ATS Analytics Studio
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="interactive-card rounded-xl border border-slate-200 bg-white p-6">
                      <div className="font-mono text-xs text-blue-700">01. CANDIDATE AI GATE</div>
                      <h2 className="mt-2 text-lg font-semibold text-slate-900">
                        Resume Parsing, JD Match Score & Eligibility Threshold
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Upload PDF or text resumes on any Job Detail page. Our engine evaluates
                        mandatory skills, years of experience, and qualifications before allowing
                        submission, issuing instant email confirmation receipts.
                      </p>
                    </div>
                    <div className="interactive-card rounded-xl border border-slate-200 bg-white p-6">
                      <div className="font-mono text-xs text-blue-700">
                        02. 13-STAGE ATS PIPELINE
                      </div>
                      <h2 className="mt-2 text-lg font-semibold text-slate-900">
                        Kanban Tracking, Interview Scheduling & Client Approvals
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Move candidates seamlessly across Screening, Shortlisted, Client Review,
                        Interview, Offer Released, Offer Accepted, and Joined with full actor audit
                        history.
                      </p>
                    </div>
                    <div className="interactive-card rounded-xl border border-slate-200 bg-white p-6">
                      <div className="font-mono text-xs text-blue-700">
                        03. VENDOR, SUB-VENDOR & FREELANCER PORTAL
                      </div>
                      <h2 className="mt-2 text-lg font-semibold text-slate-900">
                        Multi-Tier Requirement Sharing & Commission Splits
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Authorized Primary Vendors, Sub-vendors, and Freelance Recruiters inspect
                        shared jobs, submit duplicate-checked profiles, track client feedback, and
                        manage GST payout settings.
                      </p>
                    </div>
                    <div className="interactive-card rounded-xl border border-slate-200 bg-white p-6">
                      <div className="font-mono text-xs text-blue-700">
                        04. AUTOMATED BILLING & SUBSCRIPTIONS
                      </div>
                      <h2 className="mt-2 text-lg font-semibold text-slate-900">
                        GST Placement Invoicing & Time-Based Tenant Plans
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Marking a candidate Joined automatically drafts placement invoices with
                        tenant GST rates, while Super Admins manage Monthly, Quarterly, and Annual
                        SaaS subscriptions.
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ==================== PAGE: JOBS LISTING (NAUKRI / INDEED FACETED SEARCH) ==================== */}
            {page === "jobs" && cms && (
              <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <div className="border-b border-slate-200 pb-6">
                  <p className="text-xs font-medium text-blue-700">Live Careers & ATS Board</p>
                  <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
                    Open Positions ({filteredJobs.length})
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Search across verified client openings and run an instant AI Resume Eligibility
                    Check before applying.
                  </p>

                  {/* Top Search Bar */}
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="relative sm:col-span-6">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={jobSearch}
                        onChange={(e) => setJobSearch(e.target.value)}
                        placeholder="Search job title, skill, or hiring company..."
                        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div className="relative sm:col-span-4">
                      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={locationFilter}
                        onChange={(e) => setLocationFilter(e.target.value)}
                        placeholder="Filter by city (Bengaluru, Pune, Remote)..."
                        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setJobSearch("");
                        setLocationFilter("");
                        setCategoryFilter("All");
                        setTypeFilter("All");
                        setExpFilter("All");
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:col-span-2"
                    >
                      Reset Filters
                    </button>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Left Sidebar Facet Filters */}
                  <aside className="space-y-6 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-3 lg:self-start">
                    <div>
                      <h2 className="text-xs font-semibold text-slate-900">Domain Category</h2>
                      <div className="mt-2.5 space-y-1.5">
                        {["All", "IT", "Non-IT", "BPO", "Healthcare"].map((cat) => (
                          <button
                            key={cat}
                            onClick={() => setCategoryFilter(cat)}
                            className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs ${
                              categoryFilter === cat
                                ? "bg-blue-50 font-semibold text-blue-700"
                                : "text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            <span>{cat}</span>
                            <span className="font-mono tabular-nums text-[11px]">
                              {cat === "All"
                                ? jobs.length
                                : jobs.filter((j) => j.category === cat).length}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <h2 className="text-xs font-semibold text-slate-900">Employment Type</h2>
                      <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        aria-label="Filter by employment type"
                        className="mt-2 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
                      >
                        <option value="All">All Types</option>
                        <option value="FTE">FTE</option>
                        <option value="Permanent">Permanent</option>
                        <option value="Contract">Contract</option>
                        <option value="C2C">C2C</option>
                      </select>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <h2 className="text-xs font-semibold text-slate-900">Experience Level</h2>
                      <select
                        value={expFilter}
                        onChange={(e) => setExpFilter(e.target.value)}
                        aria-label="Filter by experience"
                        className="mt-2 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
                      >
                        <option value="All">All Experience Levels</option>
                        <option value="0-3">0 – 3 years</option>
                        <option value="3-6">3 – 6 years</option>
                        <option value="6+">6+ years</option>
                      </select>
                    </div>
                  </aside>

                  {/* Jobs Results Feed */}
                  <div className="space-y-4 lg:col-span-9">
                    {filteredJobs.length === 0 ? (
                      <div className="rounded-lg border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
                        No open requisitions match your current search or filter criteria.
                      </div>
                    ) : (
                      filteredJobs.map((job) => (
                        <div
                          key={job.id}
                          className="interactive-card flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-1.5">
                            <div className="font-mono text-xs text-slate-500">
                              {job.code} · {job.category} · {job.employmentType} · {job.positions}{" "}
                              seats
                            </div>
                            <button
                              onClick={() => onNavigate(`/jobs/${job.code}`)}
                              className="text-left text-lg font-semibold text-slate-900 transition-colors hover:text-blue-700"
                            >
                              {job.title}
                            </button>
                            <div className="text-xs font-medium text-slate-700">
                              {job.clientName}
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                {job.location}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>Exp: {job.experienceRange}</span>
                              {cms.showSalaryOnJobs && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                                    {job.ctcRange}
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-xs text-slate-500">
                              Skills: {job.mandatorySkills.join(" · ")}
                            </p>
                          </div>

                          <button
                            onClick={() => onNavigate(`/jobs/${job.code}`)}
                            className="btn-press rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                          >
                            View & Check Eligibility
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* ==================== PAGE: JOB DETAIL ==================== */}
            {page === "job-detail" && cms && (
              <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
                <button
                  onClick={() => onNavigate("/jobs")}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to All Jobs
                </button>

                {!selectedJob ? (
                  <div className="mt-8 rounded-lg border border-slate-200 bg-white p-12 text-center">
                    <h1 className="text-lg font-semibold text-slate-900">
                      Job requisition not found
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                      This opening may have been filled or closed.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 space-y-6">
                    {applySuccess && (
                      <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                        <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                        <span>{applySuccess}</span>
                      </div>
                    )}

                    <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
                      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="font-mono text-xs text-slate-500">
                            {selectedJob.code} · {selectedJob.category} ·{" "}
                            {selectedJob.employmentType}
                          </div>
                          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                            {selectedJob.title}
                          </h1>
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-4 w-4 text-slate-400" />
                              {selectedJob.location}
                            </span>
                            <span>·</span>
                            <span>{selectedJob.experienceRange}</span>
                            {cms.showSalaryOnJobs && (
                              <>
                                <span>·</span>
                                <span className="font-mono tabular-nums">{selectedJob.ctcRange}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <button
                            onClick={() => {
                              navigator.clipboard?.writeText(window.location.href);
                              setCopiedLink(true);
                              setTimeout(() => setCopiedLink(false), 2000);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            {copiedLink ? "Link Copied" : "Share URL"}
                          </button>
                          <button
                            onClick={openApplyModal}
                            className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                          >
                            Apply with AI Check
                          </button>
                        </div>
                      </div>

                      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
                        <div className="space-y-6 lg:col-span-8">
                          <div>
                            <h2 className="text-sm font-semibold text-slate-900">
                              Role Overview & Responsibilities
                            </h2>
                            <p className="mt-2 text-sm leading-relaxed text-slate-600">
                              {selectedJob.description}
                            </p>
                          </div>

                          <div>
                            <h2 className="text-sm font-semibold text-slate-900">
                              Mandatory Skills
                            </h2>
                            <p className="mt-2 text-sm text-slate-700">
                              {selectedJob.mandatorySkills.join(" · ")}
                            </p>
                          </div>

                          {selectedJob.optionalSkills.length > 0 && (
                            <div>
                              <h2 className="text-sm font-semibold text-slate-900">
                                Preferred / Good-to-Have Skills
                              </h2>
                              <p className="mt-2 text-sm text-slate-600">
                                {selectedJob.optionalSkills.join(" · ")}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-5 lg:col-span-4">
                          <h2 className="text-xs font-semibold text-slate-900">
                            Requisition Summary
                          </h2>
                          <dl className="space-y-3 text-xs">
                            <div className="flex justify-between">
                              <dt className="text-slate-500">Department</dt>
                              <dd className="font-medium text-slate-900">
                                {selectedJob.department}
                              </dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-slate-500">Open Positions</dt>
                              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                                {selectedJob.positions}
                              </dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-slate-500">Notice Period</dt>
                              <dd className="font-medium text-slate-900">
                                {selectedJob.noticePeriod}
                              </dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-slate-500">Application Deadline</dt>
                              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                                {selectedJob.deadline}
                              </dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-slate-500">Lead Recruiter</dt>
                              <dd className="font-medium text-slate-900">
                                {selectedJob.assignedRecruiter}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </div>
                    </div>

                    {/* Related Jobs Section on Job Detail Page */}
                    {relatedJobs.length > 0 && (
                      <div className="rounded-lg border border-slate-200 bg-white p-6">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                          <div>
                            <h2 className="text-base font-semibold text-slate-900">
                              Related Open Jobs ({relatedJobs.length})
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Similar roles matched by skills, domain category, and location
                            </p>
                          </div>
                          <button
                            onClick={() => onNavigate("/jobs")}
                            className="text-xs font-medium text-blue-700 hover:underline"
                          >
                            Browse All Jobs
                          </button>
                        </div>
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {relatedJobs.map((rel) => (
                            <div
                              key={rel.id}
                              className="interactive-card flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                            >
                              <div>
                                <div className="font-mono text-[11px] text-slate-500">
                                  {rel.code} · {rel.category} · {rel.employmentType}
                                </div>
                                <button
                                  onClick={() => onNavigate(`/jobs/${rel.code}`)}
                                  className="mt-1 text-left text-sm font-semibold text-slate-900 transition-colors hover:text-blue-700"
                                >
                                  {rel.title}
                                </button>
                                <div className="mt-1 text-xs text-slate-600">
                                  {rel.clientName} · {rel.location} · {rel.experienceRange}
                                  {cms.showSalaryOnJobs ? ` · ${rel.ctcRange}` : ""}
                                </div>
                                <div className="mt-1.5 text-[11px] text-slate-500">
                                  {rel.mandatorySkills.slice(0, 4).join(" · ")}
                                </div>
                              </div>
                              <div className="mt-3 flex justify-end">
                                <button
                                  onClick={() => onNavigate(`/jobs/${rel.code}`)}
                                  className="btn-press rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                                >
                                  View & Check Eligibility
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <AnimatePresence>
                {applyOpen && selectedJob && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4 backdrop-blur-xs"
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 0.97, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98, y: 4 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="my-8 w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                        <div>
                          <div className="text-xs font-medium text-blue-700">
                            Step {applyStep === "form" ? "1 of 3 · Candidate Form & Resume" : applyStep === "report" ? "2 of 3 · AI JD Match & Eligibility Report" : "3 of 3 · Application & Email Confirmed"}
                          </div>
                          <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
                            {selectedJob.title}
                          </h2>
                          <p className="font-mono text-xs text-slate-500">
                            {selectedJob.code} · {selectedJob.location}
                          </p>
                        </div>
                        <button
                          onClick={() => setApplyOpen(false)}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>

                      {applyError && (
                        <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          <span>{applyError}</span>
                        </div>
                      )}

                      {/* STEP 1: APPLICATION FORM & RESUME UPLOAD */}
                      {applyStep === "form" && (
                        <form onSubmit={handleEvaluateResume} className="mt-4 space-y-4">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Full Name
                              </label>
                              <input
                                required
                                value={appName}
                                onChange={(e) => setAppName(e.target.value)}
                                placeholder="e.g. Aarav Mehta"
                                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Email Address
                              </label>
                              <input
                                required
                                type="email"
                                value={appEmail}
                                onChange={(e) => setAppEmail(e.target.value)}
                                placeholder="candidate@email.com"
                                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Phone Number
                              </label>
                              <input
                                value={appPhone}
                                onChange={(e) => setAppPhone(e.target.value)}
                                placeholder="+91 98000 00000"
                                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Current City
                              </label>
                              <input
                                value={appLocation}
                                onChange={(e) => setAppLocation(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Total Experience (Years)
                              </label>
                              <input
                                type="number"
                                step="0.5"
                                min="0"
                                value={appExp}
                                onChange={(e) => setAppExp(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Notice Period
                              </label>
                              <input
                                value={appNoticePeriod}
                                onChange={(e) => setAppNoticePeriod(e.target.value)}
                                placeholder="e.g. 30 days / Immediate"
                                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Current CTC
                              </label>
                              <input
                                value={appCurrentCtc}
                                onChange={(e) => setAppCurrentCtc(e.target.value)}
                                placeholder="e.g. ₹18 LPA"
                                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Expected CTC
                              </label>
                              <input
                                value={appExpectedCtc}
                                onChange={(e) => setAppExpectedCtc(e.target.value)}
                                placeholder="e.g. ₹24 LPA"
                                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700">
                              Key Skills (comma separated)
                            </label>
                            <input
                              required
                              value={appSkills}
                              onChange={(e) => setAppSkills(e.target.value)}
                              placeholder="React, TypeScript, Node.js, PostgreSQL"
                              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            />
                          </div>

                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex items-center gap-2 text-xs font-medium text-slate-800">
                                <Upload className="h-4 w-4 text-blue-700" />
                                <span>Upload Resume (.pdf, .txt, .md · max 3 MB)</span>
                              </div>
                              <label className="cursor-pointer rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50">
                                {resumeFileName ? "Replace File" : "Choose Resume File"}
                                <input
                                  type="file"
                                  accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                                  onChange={handleResumeFileChange}
                                  className="hidden"
                                />
                              </label>
                            </div>
                            {resumeFileName && (
                              <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700">
                                <FileText className="h-3.5 w-3.5" />
                                <span>Attached: {resumeFileName}</span>
                              </div>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700">
                              Resume Text / Experience Summary
                            </label>
                            <textarea
                              rows={4}
                              value={appSummary}
                              onChange={(e) => setAppSummary(e.target.value)}
                              placeholder="Paste your resume details, project experience, certifications, and achievements for AI JD matching..."
                              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            />
                          </div>

                          <label className="flex items-start gap-2.5 text-xs text-slate-600">
                            <input
                              type="checkbox"
                              checked={appConsent}
                              onChange={(e) => setAppConsent(e.target.checked)}
                              className="mt-0.5 rounded border-slate-300 text-blue-700"
                            />
                            <span>{publicSettings.candidateConsentNotice}</span>
                          </label>

                          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
                            <button
                              type="button"
                              onClick={() => setApplyOpen(false)}
                              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={evaluateLoading}
                              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                            >
                              {evaluateLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Sparkles className="h-4 w-4" />
                              )}
                              Check AI Resume Match & Eligibility
                            </button>
                          </div>
                        </form>
                      )}

                      {/* STEP 2: AI MATCH & ELIGIBILITY REPORT */}
                      {applyStep === "report" && evaluationReport && (
                        <div className="mt-4 space-y-5">
                          <div
                            className={`rounded-lg border p-4 ${
                              evaluationReport.eligible
                                ? "border-emerald-200 bg-emerald-50"
                                : "border-red-200 bg-red-50"
                            }`}
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <div
                                  className={`text-sm font-semibold ${
                                    evaluationReport.eligible ? "text-emerald-900" : "text-red-900"
                                  }`}
                                >
                                  {evaluationReport.eligibilityStatus} · {evaluationReport.recommendation}
                                </div>
                                <p
                                  className={`mt-1 text-xs ${
                                    evaluationReport.eligible ? "text-emerald-800" : "text-red-800"
                                  }`}
                                >
                                  Minimum JD match score required: {evaluationReport.eligibilityThreshold}%
                                </p>
                              </div>
                              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                                {evaluationReport.overallScore}% Fit
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-4 border-y border-slate-200 py-4">
                            {[
                              { label: "Skills Match", val: evaluationReport.skillsScore },
                              { label: "Experience Fit", val: evaluationReport.experienceScore },
                              { label: "Qualification Fit", val: evaluationReport.qualificationScore },
                            ].map((metric) => (
                              <div key={metric.label} className="text-center">
                                <div className="text-xs text-slate-500">{metric.label}</div>
                                <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                                  {metric.val}%
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                  <motion.div
                                    initial={{ scaleX: 0 }}
                                    animate={{ scaleX: Math.min(1, Math.max(0.05, metric.val / 100)) }}
                                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                                    style={{ transformOrigin: "left" }}
                                    className={`h-full w-full ${
                                      metric.val >= 70
                                        ? "bg-emerald-600"
                                        : metric.val >= 50
                                        ? "bg-amber-500"
                                        : "bg-red-500"
                                    }`}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-3 text-xs">
                            <div>
                              <div className="font-semibold text-slate-800">AI Assessment Summary</div>
                              <p className="mt-1 leading-relaxed text-slate-600">
                                {evaluationReport.reportSummary}
                              </p>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                                <div className="font-semibold text-emerald-800">Matching Skills</div>
                                <p className="mt-1 text-slate-700">
                                  {evaluationReport.matchingSkills.length > 0
                                    ? evaluationReport.matchingSkills.join(" · ")
                                    : "None verified"}
                                </p>
                              </div>
                              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                                <div className="font-semibold text-amber-800">Missing / Gap Skills</div>
                                <p className="mt-1 text-slate-700">
                                  {evaluationReport.missingSkills.length > 0
                                    ? evaluationReport.missingSkills.join(" · ")
                                    : "No critical skill gaps"}
                                </p>
                              </div>
                            </div>

                            {evaluationReport.potentialMismatches.length > 0 && (
                              <div>
                                <div className="font-semibold text-slate-800">
                                  Potential Mismatches & Observations
                                </div>
                                <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">
                                  {evaluationReport.potentialMismatches.map((m, i) => (
                                    <li key={i}>{m}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {evaluationReport.evidenceQuotes.length > 0 && (
                              <div>
                                <div className="font-semibold text-slate-800">
                                  Resume Evidence Quotes
                                </div>
                                <ul className="mt-1 space-y-1 text-slate-600">
                                  {evaluationReport.evidenceQuotes.map((q, i) => (
                                    <li key={i}>“{q}”</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>

                          {/* Related Jobs surfaced right after Eligibility Check */}
                          {relatedJobs.length > 0 && (
                            <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
                              <div className="text-xs font-semibold text-slate-900">
                                Related Open Roles You Can Check Next
                              </div>
                              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {relatedJobs.slice(0, 2).map((rel) => (
                                  <button
                                    key={rel.id}
                                    type="button"
                                    onClick={() => {
                                      setApplyOpen(false);
                                      onNavigate(`/jobs/${rel.code}`);
                                    }}
                                    className="rounded border border-slate-200 bg-white p-2.5 text-left text-xs hover:border-blue-500"
                                  >
                                    <div className="font-semibold text-slate-900">{rel.title}</div>
                                    <div className="mt-0.5 text-slate-500">
                                      {rel.location} · {rel.experienceRange}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                            <button
                              type="button"
                              onClick={() => setApplyStep("form")}
                              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Edit Resume / Re-check
                            </button>

                            {evaluationReport.eligible ? (
                              <button
                                type="button"
                                onClick={handleApplySubmit}
                                disabled={applyLoading}
                                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                              >
                                {applyLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                                Submit Profile & Send Confirmation Email
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setApplyOpen(false);
                                  onNavigate("/jobs");
                                }}
                                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                              >
                                Browse Other Open Roles
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* STEP 3: APPLICATION & SENT EMAIL RECEIPT */}
                      {applyStep === "confirmed" && submittedReceipt && (
                        <div className="mt-4 space-y-4">
                          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                            <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                            <div className="text-xs text-emerald-900">
                              <div className="text-sm font-semibold">
                                Profile Submitted to {company?.name} ATS
                              </div>
                              <p className="mt-1">
                                Application ID:{" "}
                                <span className="font-mono font-medium">
                                  {submittedReceipt.application.id}
                                </span>{" "}
                                · Stage: {submittedReceipt.application.stage} · Score:{" "}
                                <span className="font-mono font-semibold tabular-nums">
                                  {submittedReceipt.application.aiMatchScore}%
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                              <span className="font-semibold text-slate-900">
                                Candidate Email Confirmation Receipt
                              </span>
                              <span className="font-mono text-slate-600">
                                {submittedReceipt.emailReceipt.status} ·{" "}
                                {submittedReceipt.emailReceipt.deliveryMode}
                              </span>
                            </div>
                            <dl className="mt-3 space-y-1.5 text-slate-700">
                              <div>
                                <span className="text-slate-500">From: </span>
                                {submittedReceipt.emailReceipt.from}
                              </div>
                              <div>
                                <span className="text-slate-500">To: </span>
                                <span className="font-medium text-slate-900">
                                  {submittedReceipt.emailReceipt.to}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500">Subject: </span>
                                <span className="font-medium text-slate-900">
                                  {submittedReceipt.emailReceipt.subject}
                                </span>
                              </div>
                            </dl>
                            <pre className="mt-3 whitespace-pre-wrap rounded border border-slate-200 bg-white p-3 font-sans text-xs leading-relaxed text-slate-700">
                              {submittedReceipt.emailReceipt.body}
                            </pre>
                          </div>

                          {relatedJobs.length > 0 && (
                            <div className="rounded-md border border-slate-200 bg-white p-3.5">
                              <div className="text-xs font-semibold text-slate-900">
                                Also Recommended For You
                              </div>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {relatedJobs.slice(0, 3).map((rel) => (
                                  <button
                                    key={rel.id}
                                    type="button"
                                    onClick={() => {
                                      setApplyOpen(false);
                                      onNavigate(`/jobs/${rel.code}`);
                                    }}
                                    className="rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                                  >
                                    {rel.title} ({rel.location})
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                            <button
                              type="button"
                              onClick={() => {
                                setApplyOpen(false);
                                setAppName("");
                                setAppEmail("");
                                setAppPhone("");
                                setAppSkills("");
                                setAppSummary("");
                                setResumeFileName(null);
                                setResumeFileBase64(null);
                              }}
                              className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800"
                            >
                              Done
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </motion.div>
                )}
                </AnimatePresence>
              </section>
            )}

            {/* ==================== PAGE: CLIENTS ==================== */}
            {page === "clients" && cms && (
              <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
                <div className="grid grid-cols-1 items-stretch gap-8 border-b border-slate-200 pb-10 lg:grid-cols-12">
                  <div className="flex flex-col justify-center lg:col-span-7">
                    <p className="text-xs font-semibold text-blue-700">Corporate Client Solutions</p>
                    <h1 className="mt-2 text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                      {cms.clientsHeadline}
                    </h1>
                    <p className="mt-3 text-base text-slate-600">{cms.clientsSubheadline}</p>
                    <div className="mt-6">
                      <button
                        onClick={() => onNavigate("/contact")}
                        className="btn-press rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                      >
                        Request Client Empanelment
                      </button>
                    </div>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5">
                    {!clientsImgFailed ? (
                      <img
                        src="/src/assets/images/clients_enterprise_campus_1796739684242.jpg"
                        alt="Enterprise corporate hiring campus"
                        referrerPolicy="no-referrer"
                        onError={() => setClientsImgFailed(true)}
                        className="h-full min-h-[240px] w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full min-h-[240px] items-center justify-center bg-slate-100 text-sm text-slate-500">
                        Enterprise Client Network
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
                  {cms.clientModels.map((model, idx) => (
                    <div key={idx} className="interactive-card rounded-xl border border-slate-200 bg-white p-6">
                      <div className="font-mono text-xs text-blue-700">0{idx + 1}.</div>
                      <h2 className="mt-2 text-lg font-semibold text-slate-900">{model.title}</h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{model.summary}</p>
                    </div>
                  ))}
                </div>

                {clients.length > 0 && (
                  <div className="mt-12 rounded-xl border border-slate-200 bg-slate-50/70 p-6">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Active Enterprise Client Partners
                    </h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {clients.map((c) => (
                        <div
                          key={c.id}
                          className="interactive-card flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4"
                        >
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {c.clientName}
                            </div>
                            <div className="text-xs text-slate-500">
                              {c.industry} · {c.location} · {c.companySize} employees
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* ==================== PAGE: CONTACT ==================== */}
            {page === "contact" && cms && (
              <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                  <div className="space-y-6 lg:col-span-5">
                    <div>
                      <p className="text-xs font-medium text-blue-700">Contact Us</p>
                      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                        Start a hiring conversation
                      </h1>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600">
                        Reach out for corporate client empanelment, vendor partnerships, or
                        enterprise workspace demos.
                      </p>
                    </div>

                    <div className="space-y-4 border-t border-slate-200 pt-6 text-sm text-slate-700">
                      <div className="flex items-start gap-3">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>{cms.contactEmail}</span>
                      </div>
                      <div className="flex items-start gap-3">
                        <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span className="font-mono">{cms.contactPhone}</span>
                      </div>
                      <div className="flex items-start gap-3">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>{cms.contactAddress}</span>
                      </div>
                      <div className="flex items-start gap-3">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>{cms.contactHours}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_10px_28px_-16px_rgba(15,23,42,0.12)] sm:p-8 lg:col-span-7">
                    <h2 className="text-lg font-semibold text-slate-900">Send an Inquiry</h2>

                    {contactSuccess && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900">
                        <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                        <span>{contactSuccess}</span>
                      </div>
                    )}
                    {contactError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{contactError}</span>
                      </div>
                    )}

                    <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            Full Name
                          </label>
                          <input
                            required
                            value={cName}
                            onChange={(e) => setCName(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm transition-colors focus:border-blue-600 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            Company Name
                          </label>
                          <input
                            value={cCompany}
                            onChange={(e) => setCCompany(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm transition-colors focus:border-blue-600 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            Work Email
                          </label>
                          <input
                            required
                            type="email"
                            value={cEmail}
                            onChange={(e) => setCEmail(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm transition-colors focus:border-blue-600 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Phone</label>
                          <input
                            value={cPhone}
                            onChange={(e) => setCPhone(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm transition-colors focus:border-blue-600 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Inquiry Type
                        </label>
                        <select
                          value={cType}
                          onChange={(e) =>
                            setCType(
                              e.target.value as
                                | "Client Hiring"
                                | "Vendor Partnership"
                                | "General Support"
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm transition-colors focus:border-blue-600 focus:outline-none"
                        >
                          <option value="Client Hiring">Client Hiring & Empanelment</option>
                          <option value="Vendor Partnership">Vendor Partnership</option>
                          <option value="General Support">General Support</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">Message</label>
                        <textarea
                          rows={4}
                          required
                          value={cMessage}
                          onChange={(e) => setCMessage(e.target.value)}
                          placeholder="Share your hiring roles, timelines, or partnership details..."
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm transition-colors focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={contactLoading}
                        className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                      >
                        {contactLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                        Submit Inquiry
                      </button>
                    </form>
                  </div>
                </div>
              </section>
            )}

            {/* ==================== PAGE: LOGIN ==================== */}
            {page === "login" && (
              <section className="relative overflow-hidden py-14">
                <div className="bg-architectural-grid bg-cobalt-radial pointer-events-none absolute inset-0 opacity-60" />
                <div className="relative mx-auto max-w-md px-4 sm:px-6">
                  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_16px_40px_-20px_rgba(15,23,42,0.16)] sm:p-8">
                    <h1 className="text-xl font-bold tracking-tight text-slate-900">Sign In</h1>
                    <p className="mt-1 text-xs text-slate-500">
                      Access your role-based dashboard (Super Admin, Company Admin, BDM, Recruiter,
                      or Candidate).
                    </p>

                    {!claimed && (
                      <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-900">
                        First time running Recruitment OS?{" "}
                        <button
                          onClick={() => {
                            setSignupType("admin");
                            onNavigate("/signup");
                          }}
                          className="font-semibold underline"
                        >
                          Claim Workspace Super Admin
                        </button>
                      </div>
                    )}

                    {authError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{authError}</span>
                      </div>
                    )}

                    <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Email Address
                        </label>
                        <input
                          required
                          type="email"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm transition-colors focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">Password</label>
                        <input
                          required
                          type="password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm transition-colors focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="btn-press inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                      >
                        {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                        Sign In
                      </button>
                    </form>

                    <p className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
                      Need an account?{" "}
                      <button
                        onClick={() => onNavigate("/signup")}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Sign Up
                      </button>
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* ==================== PAGE: SIGN UP ==================== */}
            {page === "signup" && (
              <section className="relative overflow-hidden py-12">
                <div className="bg-architectural-grid bg-cobalt-radial pointer-events-none absolute inset-0 opacity-60" />
                <div className="relative mx-auto max-w-lg px-4 sm:px-6">
                  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_16px_40px_-20px_rgba(15,23,42,0.16)] sm:p-8">
                    <h1 className="text-xl font-bold tracking-tight text-slate-900">
                      Create Your Recruitment OS Account
                    </h1>
                    <p className="mt-1 text-xs text-slate-500">
                      Register as a Candidate, create a new Recruitment Company, or complete initial
                      Super Admin setup.
                    </p>

                    <div className="mt-4 flex gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                      {!claimed && (
                        <button
                          type="button"
                          onClick={() => {
                            setSignupType("admin");
                            setAuthError(null);
                          }}
                          className={`relative flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            signupType === "admin" ? "text-slate-900" : "text-slate-600"
                          }`}
                        >
                          {signupType === "admin" && (
                            <motion.span
                              layoutId="signup-tab-bg"
                              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                              className="absolute inset-0 rounded-md bg-white shadow-xs"
                            />
                          )}
                          <span className="relative z-10">Super Admin Setup</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSignupType("candidate");
                          setAuthError(null);
                        }}
                        className={`relative flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          signupType === "candidate" ? "text-slate-900" : "text-slate-600"
                        }`}
                      >
                        {signupType === "candidate" && (
                          <motion.span
                            layoutId="signup-tab-bg"
                            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute inset-0 rounded-md bg-white shadow-xs"
                          />
                        )}
                        <span className="relative z-10">Candidate Sign Up</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSignupType("company");
                          setAuthError(null);
                        }}
                        className={`relative flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          signupType === "company" ? "text-slate-900" : "text-slate-600"
                        }`}
                      >
                        {signupType === "company" && (
                          <motion.span
                            layoutId="signup-tab-bg"
                            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute inset-0 rounded-md bg-white shadow-xs"
                          />
                        )}
                        <span className="relative z-10">Company Workspace</span>
                      </button>
                    </div>

                  {authError && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <form onSubmit={handleSignupSubmit} className="mt-5 space-y-4">
                    {signupType === "company" && (
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Company Name
                        </label>
                        <input
                          required
                          value={sCompanyName}
                          onChange={(e) => setSCompanyName(e.target.value)}
                          placeholder="e.g. Horizon Staffing Group"
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Full Name
                        </label>
                        <input
                          required
                          value={sName}
                          onChange={(e) => setSName(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">Email</label>
                        <input
                          required
                          type="email"
                          value={sEmail}
                          onChange={(e) => setSEmail(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    {signupType !== "admin" && (
                      <div>
                        <label className="block text-xs font-medium text-slate-700">City</label>
                        <input
                          value={sLocation}
                          onChange={(e) => setSLocation(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                    )}

                    {signupType === "candidate" && (
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Key Skills (comma separated)
                        </label>
                        <input
                          value={sSkills}
                          onChange={(e) => setSSkills(e.target.value)}
                          placeholder="React, TypeScript, Go, SQL"
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Password (min 6 characters)
                      </label>
                      <input
                        required
                        type="password"
                        minLength={6}
                        value={sPassword}
                        onChange={(e) => setSPassword(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="btn-press inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                    >
                      {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                      {signupType === "admin"
                        ? "Claim Super Admin & Continue"
                        : signupType === "company"
                        ? "Create Company Workspace"
                        : "Create Candidate Account"}
                    </button>
                  </form>

                  <p className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
                    Already registered?{" "}
                    <button
                      onClick={() => onNavigate("/login")}
                      className="font-medium text-blue-700 hover:underline"
                    >
                      Sign In
                    </button>
                  </p>
                  </div>
                </div>
              </section>
            )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Quiet Responsive Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="font-semibold text-slate-800">{brandName}</div>
            <div className="mt-1">{cms?.footerLegalText || "Powered by Recruitment OS"}</div>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button onClick={() => onNavigate("/")} className="hover:text-slate-900">
              Home
            </button>
            <button onClick={() => onNavigate("/about")} className="hover:text-slate-900">
              About
            </button>
            <button onClick={() => onNavigate("/ats")} className="hover:text-slate-900">
              ATS Platform
            </button>
            <button onClick={() => onNavigate("/jobs")} className="hover:text-slate-900">
              Jobs
            </button>
            <button onClick={() => onNavigate("/clients")} className="hover:text-slate-900">
              Clients
            </button>
            <button onClick={() => onNavigate("/contact")} className="hover:text-slate-900">
              Contact
            </button>
            <button onClick={() => onNavigate("/login")} className="hover:text-slate-900">
              Login
            </button>
            <button onClick={() => onNavigate("/signup")} className="hover:text-slate-900">
              Sign Up
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
