import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bot,
  Briefcase,
  Building2,
  FileEdit,
  Globe,
  IndianRupee,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { apiFetch, setAuthToken } from "./lib/api";
import type {
  ApplicationStage,
  AuthUser,
  BackendSettingsConfig,
  CandidateProfile,
  ClientLead,
  FrontendCmsConfig,
  InvoiceRecord,
  JobApplication,
  JobRequisition,
  JobStatus,
  LeadStage,
  SubscriptionBillingCycle,
  TeamMember,
  UserRole,
  VendorPartner,
  VendorSettingsConfig,
  WorkspacePayload,
} from "./types/recruitment";
import { PublicSiteView, type PublicPage } from "./components/PublicSiteView";
import { OverviewView } from "./components/OverviewView";
import { ClientCrmView } from "./components/ClientCrmView";
import { JobsView } from "./components/JobsView";
import { AiEngineView } from "./components/AiEngineView";
import { AtsPipelineView } from "./components/AtsPipelineView";
import { VendorsFinanceView } from "./components/VendorsFinanceView";
import { SuperAdminView } from "./components/SuperAdminView";
import { ClientPortalView } from "./components/ClientPortalView";
import { VendorPortalView } from "./components/VendorPortalView";
import { CandidatePortalView } from "./components/CandidatePortalView";
import { CommsAutomationView } from "./components/CommsAutomationView";
import { FrontendCmsView } from "./components/FrontendCmsView";
import { BackendSettingsView } from "./components/BackendSettingsView";

type NavSection =
  | "overview"
  | "crm"
  | "jobs"
  | "ai-engine"
  | "ats"
  | "finance"
  | "comms"
  | "cms"
  | "settings"
  | "admin"
  | "client-portal"
  | "vendor-portal"
  | "candidate-portal";

const ALL_ROLES: UserRole[] = [
  "Super Admin",
  "Company Owner",
  "Company Admin",
  "HR Manager",
  "BDM",
  "Account Manager",
  "Recruitment Manager",
  "Recruiter",
  "Finance Manager",
  "Client",
  "Primary Vendor",
  "Sub-vendor",
  "Freelance Recruiter",
  "Candidate",
];

function roleToSlug(role: UserRole): string {
  switch (role) {
    case "Super Admin":
      return "super-admin";
    case "Company Owner":
    case "Company Admin":
      return "company-admin";
    case "BDM":
      return "business-development";
    case "Account Manager":
      return "account-manager";
    case "Recruitment Manager":
      return "recruitment-manager";
    case "HR Manager":
      return "hr-manager";
    case "Recruiter":
      return "recruiter";
    case "Finance Manager":
      return "finance";
    case "Client":
      return "client";
    case "Primary Vendor":
    case "Sub-vendor":
    case "Freelance Recruiter":
      return "vendor";
    case "Candidate":
      return "candidate";
  }
}

function defaultSectionForRole(_role: UserRole): NavSection {
  return "overview";
}

function parsePublicRoute(pathname: string): { page: PublicPage; jobCode?: string } | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/") return { page: "home" };
  if (clean === "/about") return { page: "about" };
  if (clean === "/ats") return { page: "ats" };
  if (clean === "/jobs") return { page: "jobs" };
  if (clean.startsWith("/jobs/")) {
    return { page: "job-detail", jobCode: decodeURIComponent(clean.slice(6)) };
  }
  if (clean === "/clients") return { page: "clients" };
  if (clean === "/contact") return { page: "contact" };
  if (clean === "/login") return { page: "login" };
  if (clean === "/signup") return { page: "signup" };
  return null;
}

function parseAppRoute(pathname: string): { roleSlug: string; section: NavSection } | null {
  if (!pathname.startsWith("/app")) return null;
  const parts = pathname.replace(/^\/app\/?/, "").split("/").filter(Boolean);
  const roleSlug = parts[0] || "";
  const section = (parts[1] || "overview") as NavSection;
  return { roleSlug, section };
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || "/");
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [claimed, setClaimed] = useState(false);

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [aiInitialJobId, setAiInitialJobId] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || "/");
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const loadAuthStatus = useCallback(async () => {
    try {
      const status = await apiFetch<{ claimed: boolean }>("/api/auth/status");
      setClaimed(status.claimed);
    } finally {
      setAuthStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuthStatus();
  }, [loadAuthStatus]);

  const loadWorkspace = useCallback(async () => {
    try {
      setWorkspaceError(null);
      const data = await apiFetch<WorkspacePayload>("/api/workspace");
      setWorkspace(data);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : "Failed to load workspace.");
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadWorkspace();
    }
  }, [currentUser, loadWorkspace]);

  const handleAuthenticated = (user: AuthUser, perms: string[]) => {
    setCurrentUser(user);
    setPermissions(perms);
    const targetSection = defaultSectionForRole(user.role);
    navigate(`/app/${roleToSlug(user.role)}/${targetSection}`);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setPermissions([]);
    setWorkspace(null);
    loadAuthStatus();
    navigate("/login");
  };

  const handleSwitchRole = async (role: UserRole, companyId?: string) => {
    try {
      const data = await apiFetch<{
        token: string;
        user: AuthUser;
        permissions: string[];
      }>("/api/auth/switch-role", {
        method: "POST",
        body: JSON.stringify({ role, companyId }),
      });
      setAuthToken(data.token);
      setCurrentUser(data.user);
      setPermissions(data.permissions);
      const targetSection = defaultSectionForRole(data.user.role);
      navigate(`/app/${roleToSlug(data.user.role)}/${targetSection}`);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : "Unable to switch role.");
    }
  };

  // Enforce role-based route guard when attempting to visit /app/...
  useEffect(() => {
    const appRoute = parseAppRoute(pathname);
    if (!appRoute) return;
    if (!currentUser && !authStatusLoading) {
      navigate("/login");
      return;
    }
    if (currentUser) {
      const expectedSlug = roleToSlug(currentUser.role);
      if (appRoute.roleSlug !== expectedSlug) {
        navigate(`/app/${expectedSlug}/${defaultSectionForRole(currentUser.role)}`);
      }
    }
  }, [pathname, currentUser, authStatusLoading, navigate]);

  if (authStatusLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
      </div>
    );
  }

  // 1. Public Website Pages (Home, About, Jobs, Job Detail, Clients, Contact, Login, Sign Up)
  const publicRoute = parsePublicRoute(pathname);
  if (publicRoute || !currentUser) {
    const pageInfo = publicRoute || { page: "login" as PublicPage };
    return (
      <PublicSiteView
        page={pageInfo.page}
        jobCode={pageInfo.jobCode}
        claimed={claimed}
        currentUser={currentUser}
        activeCompanySlug={workspace?.activeCompany.slug}
        onNavigate={navigate}
        onAuthenticated={handleAuthenticated}
        onEnterWorkspace={() => {
          if (currentUser) {
            navigate(
              `/app/${roleToSlug(currentUser.role)}/${defaultSectionForRole(currentUser.role)}`
            );
          } else {
            navigate("/login");
          }
        }}
      />
    );
  }

  if (!workspace) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
        <p className="text-xs">Loading {currentUser.role} workspace...</p>
      </div>
    );
  }

  const hasPerm = (p: string) => permissions.includes(p);
  const roleSlug = roleToSlug(currentUser.role);

  const navItems: {
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    show: boolean;
  }[] = [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutDashboard,
      show: hasPerm("dashboard.view"),
    },
    { id: "crm", label: "Client CRM", icon: Building2, show: hasPerm("crm.view") },
    {
      id: "jobs",
      label: "Jobs & Requisitions",
      icon: Briefcase,
      show:
        hasPerm("jobs.view") &&
        currentUser.role !== "Client" &&
        !["Primary Vendor", "Sub-vendor", "Freelance Recruiter"].includes(currentUser.role),
    },
    { id: "ai-engine", label: "AI Intelligence", icon: Bot, show: hasPerm("ai.use") },
    { id: "ats", label: "Candidate ATS", icon: Users, show: hasPerm("ats.view") },
    {
      id: "finance",
      label: "Vendors & Finance",
      icon: IndianRupee,
      show: hasPerm("finance.view") || hasPerm("vendors.view"),
    },
    { id: "comms", label: "Email & WhatsApp", icon: Mail, show: hasPerm("comms.view") },
    {
      id: "client-portal",
      label: "Client Portal",
      icon: Building2,
      show: currentUser.role === "Client",
    },
    {
      id: "vendor-portal",
      label: "Vendor Portal",
      icon: Briefcase,
      show: ["Primary Vendor", "Sub-vendor", "Freelance Recruiter"].includes(currentUser.role),
    },
    {
      id: "candidate-portal",
      label: "Candidate Portal",
      icon: Users,
      show: currentUser.role === "Candidate",
    },
    { id: "cms", label: "Frontend CMS", icon: FileEdit, show: hasPerm("cms.manage") },
    { id: "settings", label: "Backend Settings", icon: Settings, show: hasPerm("settings.manage") },
    {
      id: "admin",
      label: "Tenants & Teams",
      icon: ShieldCheck,
      show: hasPerm("admin.tenants") || hasPerm("users.manage"),
    },
  ];

  const visibleNav = navItems.filter((n) => n.show);
  const appRoute = parseAppRoute(pathname);
  const requestedSection = appRoute?.section || defaultSectionForRole(currentUser.role);
  const activeSection: NavSection = visibleNav.some((v) => v.id === requestedSection)
    ? requestedSection
    : visibleNav[0]?.id || defaultSectionForRole(currentUser.role);

  const navigateSection = (sec: NavSection) => {
    if (sec !== "ai-engine") setAiInitialJobId(undefined);
    navigate(`/app/${roleSlug}/${sec}`);
  };

  const activeNavLabel = visibleNav.find((n) => n.id === activeSection)?.label || "Workspace";
  const canPreviewRoles =
    currentUser.baseRole === "Super Admin" || currentUser.baseRole === "Company Owner";

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/90 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="border-b border-slate-200/80 px-5 py-4">
          <div className="font-display text-lg font-bold tracking-tight text-slate-900">
            Recruitment OS
          </div>
          {currentUser.baseRole === "Super Admin" ? (
            <div className="mt-3">
              <label className="block text-[11px] font-medium text-slate-500">
                Tenant Workspace
              </label>
              <select
                value={workspace.activeCompany.id}
                onChange={(e) => handleSwitchRole(currentUser.role, e.target.value)}
                aria-label="Select tenant workspace"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                {workspace.companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="mt-2 truncate text-xs font-medium text-slate-600">
              {workspace.activeCompany.name}
            </div>
          )}
        </div>

        <nav className="clean-scrollbar flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigateSection(item.id)}
                className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                  isActive
                    ? "text-blue-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="workspace-nav-active"
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 rounded-lg bg-blue-50/90"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-slate-200 p-4">
          {canPreviewRoles && (
            <div>
              <label className="block text-[11px] font-medium text-slate-500">
                Role-Based Route Preview
              </label>
              <select
                value={currentUser.role}
                onChange={(e) => handleSwitchRole(e.target.value as UserRole)}
                aria-label="Switch active role"
                className="mt-1 w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                {ALL_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/src/assets/images/avatar_recruiter_lead_1796735303433.jpg"
                alt="Workspace user"
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full border border-slate-200 object-cover"
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-900">
                  {currentUser.name}
                </div>
                <div className="truncate text-[11px] text-slate-500">{currentUser.role}</div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex w-72 flex-col bg-white p-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="font-display text-base font-bold text-slate-900">
                  Recruitment OS
                </span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        navigateSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        activeSection === item.id
                          ? "bg-blue-50 text-blue-700"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <button
                onClick={handleLogout}
                className="btn-press mt-4 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200/90 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="truncate text-xs font-medium text-slate-500">
              <span>{workspace.activeCompany.name}</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-mono text-[11px] text-slate-500">/{roleSlug}</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-slate-900">{activeNavLabel}</span>
            </div>
          </div>

          <button
            onClick={() => navigate("/")}
            className="btn-press inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-xs hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5 text-blue-700" />
            Public Website
          </button>
        </header>

        {workspaceError && (
          <div className="mx-6 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {workspaceError}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1320px] flex-1 p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeSection}-${currentUser.role}-${workspace.activeCompany.id}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            >
          {activeSection === "overview" && (
            <OverviewView
              tenant={workspace.activeCompany}
              companies={workspace.companies}
              activeRole={currentUser.role}
              userName={currentUser.name}
              team={workspace.team}
              jobs={workspace.jobs}
              clients={workspace.clients}
              candidates={workspace.candidates}
              applications={workspace.applications}
              vendors={workspace.vendors}
              invoices={workspace.invoices}
              subscriptionInvoices={workspace.subscriptionInvoices}
              auditEvents={workspace.auditEvents}
              onNavigate={(tab) => navigateSection(tab as NavSection)}
            />
          )}

          {activeSection === "crm" && (
            <ClientCrmView
              companyId={workspace.activeCompany.id}
              clients={workspace.clients}
              inquiries={workspace.inquiries}
              onAddClient={async (lead: ClientLead) => {
                await apiFetch("/api/clients", {
                  method: "POST",
                  body: JSON.stringify(lead),
                });
                await loadWorkspace();
              }}
              onUpdateStage={async (clientId: string, stage: LeadStage) => {
                await apiFetch(`/api/clients/${clientId}/stage`, {
                  method: "PATCH",
                  body: JSON.stringify({ stage }),
                });
                await loadWorkspace();
              }}
              onUpdateClient={async (clientId, updates) => {
                await apiFetch(`/api/clients/${clientId}`, {
                  method: "PATCH",
                  body: JSON.stringify(updates),
                });
                await loadWorkspace();
              }}
              onConvertInquiry={async (inquiryId: string) => {
                await apiFetch(`/api/clients/from-inquiry/${inquiryId}`, {
                  method: "POST",
                });
                await loadWorkspace();
              }}
              onCreateRequisitionForClient={
                hasPerm("jobs.manage") ? () => navigateSection("jobs") : undefined
              }
            />
          )}

          {activeSection === "jobs" && (
            <JobsView
              companyId={workspace.activeCompany.id}
              jobs={workspace.jobs}
              clients={workspace.clients}
              applications={workspace.applications}
              team={workspace.team}
              canManageJobs={hasPerm("jobs.manage")}
              onAddJob={async (job: JobRequisition) => {
                await apiFetch("/api/jobs", {
                  method: "POST",
                  body: JSON.stringify(job),
                });
                await loadWorkspace();
              }}
              onUpdateJobStatus={async (jobId: string, status: JobStatus) => {
                await apiFetch(`/api/jobs/${jobId}`, {
                  method: "PATCH",
                  body: JSON.stringify({ status }),
                });
                await loadWorkspace();
              }}
              onUpdateJobDetails={async (jobId, updates) => {
                await apiFetch(`/api/jobs/${jobId}`, {
                  method: "PATCH",
                  body: JSON.stringify(updates),
                });
                await loadWorkspace();
              }}
              onToggleVendorShare={async (jobId: string) => {
                const target = workspace.jobs.find((j) => j.id === jobId);
                await apiFetch(`/api/jobs/${jobId}`, {
                  method: "PATCH",
                  body: JSON.stringify({ sharedWithVendors: !target?.sharedWithVendors }),
                });
                await loadWorkspace();
              }}
              onNavigateAiMatch={(jobId) => {
                setAiInitialJobId(jobId);
                navigateSection("ai-engine");
              }}
            />
          )}

          {activeSection === "ai-engine" && (
            <AiEngineView
              companyId={workspace.activeCompany.id}
              jobs={workspace.jobs}
              clients={workspace.clients}
              candidates={workspace.candidates}
              initialJobId={aiInitialJobId}
              defaultWeights={workspace.settings.aiDefaultWeights}
              aiScreeningEnabled={workspace.settings.aiScreeningEnabled}
              onPublishJob={async (job: JobRequisition) => {
                await apiFetch("/api/jobs", {
                  method: "POST",
                  body: JSON.stringify(job),
                });
                await loadWorkspace();
              }}
              onSaveCandidate={async (candidate: CandidateProfile) => {
                await apiFetch("/api/candidates", {
                  method: "POST",
                  body: JSON.stringify(candidate),
                });
                await loadWorkspace();
              }}
              onSaveMatchToAts={async (app: JobApplication) => {
                await apiFetch("/api/applications", {
                  method: "POST",
                  body: JSON.stringify(app),
                });
                await loadWorkspace();
              }}
            />
          )}

          {activeSection === "ats" && (
            <AtsPipelineView
              applications={workspace.applications}
              candidates={workspace.candidates}
              jobs={workspace.jobs}
              canManageAts={hasPerm("ats.manage")}
              onUpdateStage={async (appId: string, stage: ApplicationStage, note?: string) => {
                await apiFetch(`/api/applications/${appId}/stage`, {
                  method: "PATCH",
                  body: JSON.stringify({ stage, note }),
                });
                await loadWorkspace();
              }}
              onAddCandidate={async (candidate) => {
                await apiFetch("/api/candidates", {
                  method: "POST",
                  body: JSON.stringify(candidate),
                });
                await loadWorkspace();
              }}
              onNavigateComms={hasPerm("comms.view") ? () => navigateSection("comms") : undefined}
            />
          )}

          {activeSection === "finance" && (
            <VendorsFinanceView
              companyId={workspace.activeCompany.id}
              vendors={workspace.vendors}
              invoices={workspace.invoices}
              jobs={workspace.jobs}
              gstRatePercent={workspace.settings.gstRatePercent}
              canManageFinance={hasPerm("finance.manage")}
              canManageVendors={hasPerm("vendors.manage")}
              onAddInvoice={async (inv: InvoiceRecord) => {
                await apiFetch("/api/invoices", {
                  method: "POST",
                  body: JSON.stringify({
                    ...inv,
                    applyGst: inv.gstAmountInr > 0,
                  }),
                });
                await loadWorkspace();
              }}
              onMarkInvoicePaid={async (invoiceId: string) => {
                await apiFetch(`/api/invoices/${invoiceId}/pay`, {
                  method: "PATCH",
                });
                await loadWorkspace();
              }}
              onAddVendor={async (vendor: Partial<VendorPartner>) => {
                await apiFetch("/api/vendors", {
                  method: "POST",
                  body: JSON.stringify(vendor),
                });
                await loadWorkspace();
              }}
              onToggleVendorCompliance={async (vendorId, updates) => {
                await apiFetch(`/api/vendors/${vendorId}/toggle`, {
                  method: "PATCH",
                  body: JSON.stringify(updates),
                });
                await loadWorkspace();
              }}
            />
          )}

          {activeSection === "comms" && (
            <CommsAutomationView
              communications={workspace.communications}
              automations={workspace.automations}
              onSendMessage={async (payload) => {
                await apiFetch("/api/communications", {
                  method: "POST",
                  body: JSON.stringify(payload),
                });
                await loadWorkspace();
              }}
              onToggleAutomation={async (id) => {
                await apiFetch(`/api/automations/${id}/toggle`, {
                  method: "PATCH",
                });
                await loadWorkspace();
              }}
            />
          )}

          {activeSection === "cms" && (
            <FrontendCmsView
              cms={workspace.cms}
              onSaveCms={async (updated: FrontendCmsConfig) => {
                await apiFetch("/api/cms", {
                  method: "PUT",
                  body: JSON.stringify(updated),
                });
                await loadWorkspace();
              }}
              onPreviewPage={(path) => navigate(path)}
            />
          )}

          {activeSection === "settings" && (
            <BackendSettingsView
              settings={workspace.settings}
              onSaveSettings={async (updated: BackendSettingsConfig) => {
                await apiFetch("/api/settings", {
                  method: "PUT",
                  body: JSON.stringify(updated),
                });
                await loadWorkspace();
              }}
            />
          )}

          {activeSection === "client-portal" && (
            <ClientPortalView
              companyName={workspace.activeCompany.name}
              jobs={workspace.jobs}
              applications={workspace.applications}
              candidates={workspace.candidates}
              invoices={workspace.invoices}
              onCreateJob={async (payload) => {
                await apiFetch("/api/jobs", {
                  method: "POST",
                  body: JSON.stringify(payload),
                });
                await loadWorkspace();
              }}
              onUpdateApplicationStage={async (appId, stage, note) => {
                await apiFetch(`/api/applications/${appId}/stage`, {
                  method: "PATCH",
                  body: JSON.stringify({ stage, note }),
                });
                await loadWorkspace();
              }}
            />
          )}

          {activeSection === "vendor-portal" && (
            <VendorPortalView
              role={currentUser.role}
              sharedJobs={workspace.jobs}
              applications={workspace.applications}
              candidates={workspace.candidates}
              invoices={workspace.invoices}
              vendors={workspace.vendors}
              vendorSettings={workspace.vendorSettings}
              onSubmitCandidate={async (payload) => {
                await apiFetch("/api/vendor/submit", {
                  method: "POST",
                  body: JSON.stringify(payload),
                });
                await loadWorkspace();
              }}
              onSaveVendorSettings={async (updated: VendorSettingsConfig) => {
                await apiFetch("/api/vendor/settings", {
                  method: "PUT",
                  body: JSON.stringify(updated),
                });
                await loadWorkspace();
              }}
            />
          )}

          {activeSection === "candidate-portal" && (
            <CandidatePortalView
              applications={workspace.applications}
              candidates={workspace.candidates}
              jobs={workspace.jobs}
              communications={workspace.communications}
              onOpenCareerSite={() => navigate("/jobs")}
              onAcceptOffer={async (appId: string) => {
                await apiFetch(`/api/applications/${appId}/stage`, {
                  method: "PATCH",
                  body: JSON.stringify({
                    stage: "Offer Accepted",
                    note: "Candidate accepted the released offer via Candidate Portal.",
                  }),
                });
                await loadWorkspace();
              }}
              onUpdateProfile={async (updates) => {
                await apiFetch("/api/candidate/profile", {
                  method: "PATCH",
                  body: JSON.stringify(updates),
                });
                await loadWorkspace();
              }}
            />
          )}

          {activeSection === "admin" && (
            <SuperAdminView
              companies={workspace.companies}
              activeCompanyId={workspace.activeCompany.id}
              team={workspace.team}
              subscriptionPlans={workspace.subscriptionPlans}
              subscriptionInvoices={workspace.subscriptionInvoices}
              canManageTenants={hasPerm("admin.tenants")}
              onSwitchCompany={(companyId) => handleSwitchRole(currentUser.role, companyId)}
              onToggleCompanyStatus={async (companyId) => {
                await apiFetch(`/api/companies/${companyId}/toggle`, {
                  method: "PATCH",
                });
                await loadWorkspace();
              }}
              onAddCompany={async (company) => {
                await apiFetch("/api/companies", {
                  method: "POST",
                  body: JSON.stringify(company),
                });
                await loadWorkspace();
              }}
              onInviteMember={async (member: TeamMember) => {
                await apiFetch("/api/users", {
                  method: "POST",
                  body: JSON.stringify(member),
                });
                await loadWorkspace();
              }}
              onUpdateMemberRole={async (userId, updates) => {
                await apiFetch(`/api/users/${userId}/role`, {
                  method: "PATCH",
                  body: JSON.stringify(updates),
                });
                await loadWorkspace();
              }}
              onUpdateSubscription={async (
                companyId,
                payload: {
                  plan: "Starter" | "Growth" | "Enterprise";
                  billingCycle: SubscriptionBillingCycle;
                  subscriptionStart: string;
                  subscriptionExpiry: string;
                  autoRenew: boolean;
                  seatLimit: number;
                  aiTokenLimit: number;
                  generateInvoice?: boolean;
                }
              ) => {
                await apiFetch(`/api/companies/${companyId}/subscription`, {
                  method: "PATCH",
                  body: JSON.stringify(payload),
                });
                await loadWorkspace();
              }}
              onCreateSubscriptionInvoice={async (companyId: string) => {
                await apiFetch("/api/subscriptions/invoices", {
                  method: "POST",
                  body: JSON.stringify({ companyId }),
                });
                await loadWorkspace();
              }}
              onMarkSubscriptionInvoicePaid={async (invoiceId: string) => {
                await apiFetch(`/api/subscriptions/invoices/${invoiceId}/pay`, {
                  method: "PATCH",
                });
                await loadWorkspace();
              }}
            />
          )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
