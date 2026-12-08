import React from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  CheckCircle2,
  IndianRupee,
  Layers,
  Users,
} from "lucide-react";
import type {
  AuditEvent,
  CandidateProfile,
  ClientLead,
  CompanyTenant,
  InvoiceRecord,
  JobApplication,
  JobRequisition,
  SubscriptionInvoice,
  TeamMember,
  UserRole,
  VendorPartner,
} from "../types/recruitment";

interface OverviewViewProps {
  tenant: CompanyTenant;
  companies: CompanyTenant[];
  activeRole: UserRole;
  userName: string;
  team: TeamMember[];
  jobs: JobRequisition[];
  clients: ClientLead[];
  candidates: CandidateProfile[];
  applications: JobApplication[];
  vendors: VendorPartner[];
  invoices: InvoiceRecord[];
  subscriptionInvoices: SubscriptionInvoice[];
  auditEvents: AuditEvent[];
  onNavigate: (tab: string) => void;
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  tenant,
  companies,
  activeRole,
  userName,
  team,
  jobs,
  clients,
  candidates,
  applications,
  vendors,
  invoices,
  subscriptionInvoices,
  auditEvents,
  onNavigate,
}) => {
  const activeJobs = jobs.filter((j) => j.status === "Active");
  const openPositions = activeJobs.reduce((acc, j) => acc + j.positions, 0);
  const activeClients = clients.filter((c) => c.stage === "Active Client").length;

  const clientInvoices = invoices.filter((i) => i.type === "Client Invoice");
  const vendorInvoices = invoices.filter((i) => i.type === "Vendor Payout");
  const recruiterInvoices = invoices.filter((i) => i.type === "Recruiter Commission");

  const collectedClientInr = clientInvoices
    .filter((i) => i.status === "Paid")
    .reduce((acc, i) => acc + i.totalAmountInr, 0);
  const pendingClientInr = clientInvoices
    .filter((i) => i.status !== "Paid")
    .reduce((acc, i) => acc + i.totalAmountInr, 0);
  const totalVendorPayoutInr = vendorInvoices.reduce((acc, i) => acc + i.totalAmountInr, 0);
  const paidVendorPayoutInr = vendorInvoices
    .filter((i) => i.status === "Paid")
    .reduce((acc, i) => acc + i.totalAmountInr, 0);
  const recruiterCommissionInr = recruiterInvoices.reduce((acc, i) => acc + i.totalAmountInr, 0);
  const totalGstInr = invoices.reduce((acc, i) => acc + i.gstAmountInr, 0);

  const isVendorRole =
    activeRole === "Primary Vendor" ||
    activeRole === "Sub-vendor" ||
    activeRole === "Freelance Recruiter";
  const isClientRole = activeRole === "Client";
  const isCandidateRole = activeRole === "Candidate";
  const isBdmRole = activeRole === "BDM" || activeRole === "Account Manager";
  const isFinanceRole = activeRole === "Finance Manager";
  const isSuperAdmin = activeRole === "Super Admin";

  const stageCounts = [
    { label: "Screening", count: applications.filter((a) => a.stage === "Screening").length },
    { label: "Shortlisted", count: applications.filter((a) => a.stage === "Shortlisted").length },
    {
      label: "Submitted to Client",
      count: applications.filter((a) => a.stage === "Submitted to Client").length,
    },
    { label: "Interview", count: applications.filter((a) => a.stage === "Interview").length },
    {
      label: "Offer / Selected / Joined",
      count: applications.filter((a) =>
        ["Selected", "Offer Released", "Offer Accepted", "Joined"].includes(a.stage)
      ).length,
    },
  ];
  const maxStage = Math.max(1, ...stageCounts.map((s) => s.count));

  const primaryAction = (() => {
    if (isSuperAdmin) return { label: "Subscriptions & Tenants", tab: "admin" };
    if (isBdmRole) return { label: "Open Client CRM", tab: "crm" };
    if (isFinanceRole) return { label: "Manage Billing & Vendors", tab: "finance" };
    if (isClientRole) return { label: "Open Client Portal", tab: "client-portal" };
    if (isVendorRole) return { label: "Open Vendor Workspace", tab: "vendor-portal" };
    if (isCandidateRole) return { label: "Open Candidate Portal", tab: "candidate-portal" };
    return { label: "Manage Requisitions", tab: "jobs" };
  })();

  const secondaryAction = (() => {
    if (isSuperAdmin) return { label: "Team & Role Inspector", tab: "admin" };
    if (isClientRole) return { label: "Review Shortlists", tab: "client-portal" };
    if (isVendorRole) return { label: "View Commission Invoices", tab: "vendor-portal" };
    if (isCandidateRole) return { label: "Update Resume Profile", tab: "candidate-portal" };
    if (isBdmRole) return { label: "View Active Jobs", tab: "jobs" };
    if (isFinanceRole) return { label: "Audit Communications", tab: "comms" };
    return { label: "Open AI Screening", tab: "ai-engine" };
  })();

  const totalPlatformMrrUsd = companies.reduce((sum, c) => sum + c.mrrUsd, 0);
  const totalSaasBilledUsd = subscriptionInvoices.reduce((sum, i) => sum + i.totalAmountUsd, 0);
  const crmPipelineInr = clients.reduce((sum, c) => sum + c.estimatedAnnualValueInr, 0);
  const avgMatchScore =
    applications.length > 0
      ? Math.round(applications.reduce((s, a) => s + a.aiMatchScore, 0) / applications.length)
      : 0;

  return (
    <div className="space-y-6">
      {/* Role Dashboard Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">
            {activeRole} Dashboard · {tenant.name} · {tenant.location}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Welcome back, {userName}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Live role-scoped metrics, dynamic operational records, and financial ledger synced to
            your {activeRole} permissions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onNavigate(secondaryAction.tab)}
            className="btn-press inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {secondaryAction.label}
          </button>
          <button
            onClick={() => onNavigate(primaryAction.tab)}
            className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            {primaryAction.label}
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Role-Specific 4-Column KPI + Finance Strip */}
      {isSuperAdmin ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Tenant Companies</span>
              <Building2 className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {companies.length}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                {companies.filter((c) => c.status === "Active").length} active
              </span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Platform SaaS MRR</span>
              <IndianRupee className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatUsd(totalPlatformMrrUsd)}/mo
              </span>
              <span className="text-xs text-emerald-700 tabular-nums">
                {formatUsd(totalSaasBilledUsd)} billed
              </span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Tenant Billing Collected</span>
              <Layers className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatInr(collectedClientInr)}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                {formatInr(pendingClientInr)} pending
              </span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Active Requisitions & Team</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {activeJobs.length} jobs
              </span>
              <span className="text-xs text-slate-500 tabular-nums">{team.length} role users</span>
            </div>
          </div>
        </div>
      ) : isVendorRole ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Shared Requirements</span>
              <Briefcase className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {activeJobs.length}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">{openPositions} seats open</span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Submitted Profiles</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {applications.length}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">{avgMatchScore}% avg AI match</span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Commission Earnings</span>
              <IndianRupee className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatInr(totalVendorPayoutInr)}
              </span>
              <span className="text-xs text-emerald-700 tabular-nums">
                {formatInr(paidVendorPayoutInr)} settled
              </span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Pending Payout Due</span>
              <IndianRupee className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatInr(Math.max(0, totalVendorPayoutInr - paidVendorPayoutInr))}
              </span>
              <span className="text-xs text-slate-500">{vendorInvoices.length} invoices</span>
            </div>
          </div>
        </div>
      ) : isClientRole ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Active Hiring Requisitions</span>
              <Briefcase className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {activeJobs.length}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">{openPositions} positions</span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Shortlisted for Review</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {applications.length}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">{avgMatchScore}% avg AI fit</span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Settled Placement Billing</span>
              <IndianRupee className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatInr(collectedClientInr)}
              </span>
              <span className="text-xs text-emerald-700">Incl. GST</span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Outstanding Invoices</span>
              <IndianRupee className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatInr(pendingClientInr)}
              </span>
              <span className="text-xs text-slate-500">{clientInvoices.length} total</span>
            </div>
          </div>
        </div>
      ) : isCandidateRole ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>My Applications</span>
              <Briefcase className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {applications.length}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">{activeJobs.length} live jobs</span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Average AI Match Fit</span>
              <CheckCircle2 className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {avgMatchScore}%
              </span>
              <span className="text-xs text-emerald-700">Verified JD scores</span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Offers Released / Accepted</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {
                  applications.filter((a) =>
                    ["Offer Released", "Offer Accepted", "Joined"].includes(a.stage)
                  ).length
                }
              </span>
              <span className="text-xs text-slate-500">Active offer stage</span>
            </div>
          </div>
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Target Compensation</span>
              <IndianRupee className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-lg font-semibold text-slate-900">
                {candidates[0]?.expectedCtc || "Market Standard"}
              </span>
              <span className="text-xs text-slate-500">{candidates[0]?.noticePeriod || "30 days"}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{isBdmRole ? "CRM Pipeline Value" : "Active Requisitions"}</span>
              <Briefcase className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {isBdmRole ? formatInr(crmPipelineInr) : activeJobs.length}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                {isBdmRole ? `${clients.length} accounts` : `${openPositions} open seats`}
              </span>
            </div>
          </div>

          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{isFinanceRole ? "Pending Receivables" : "Candidate Talent Pool"}</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {isFinanceRole ? formatInr(pendingClientInr) : candidates.length}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                {isFinanceRole ? `${clientInvoices.length} client bills` : `${applications.length} pipelines`}
              </span>
            </div>
          </div>

          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{isFinanceRole ? "Vendor & Recruiter Payouts" : "Empanelled Clients"}</span>
              <Building2 className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {isFinanceRole
                  ? formatInr(totalVendorPayoutInr + recruiterCommissionInr)
                  : activeClients}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                {isFinanceRole
                  ? `${vendors.length} vendors`
                  : `${clients.length} total accounts`}
              </span>
            </div>
          </div>

          <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>
                {activeRole === "Recruiter" ? "Recruiter Commission" : "Collected Billing (INR)"}
              </span>
              <IndianRupee className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatInr(
                  activeRole === "Recruiter" ? recruiterCommissionInr : collectedClientInr
                )}
              </span>
              <span className="text-xs text-emerald-700 tabular-nums">
                {activeRole === "Recruiter"
                  ? `${recruiterInvoices.length} payouts`
                  : `GST: ${formatInr(totalGstInr)}`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Role-Specific Dynamic Records + Finance Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {isSuperAdmin
                  ? "Tenant Subscription & Plan Health"
                  : isBdmRole
                  ? "Client CRM Pipeline & Agreements"
                  : isFinanceRole
                  ? "Live Billing, GST & Payout Ledger"
                  : "ATS Application Pipeline Distribution"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Dynamic real-time records scoped for {activeRole}
              </p>
            </div>
            <button
              onClick={() =>
                onNavigate(
                  isSuperAdmin
                    ? "admin"
                    : isBdmRole
                    ? "crm"
                    : isFinanceRole
                    ? "finance"
                    : isVendorRole
                    ? "vendor-portal"
                    : isClientRole
                    ? "client-portal"
                    : isCandidateRole
                    ? "candidate-portal"
                    : "ats"
                )
              }
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
            >
              Open Full Module
            </button>
          </div>

          {isSuperAdmin ? (
            <div className="mt-4 divide-y divide-slate-100">
              {companies.map((c) => (
                <div key={c.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {c.name} · <span className="font-mono text-xs text-blue-700">{c.plan}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      Cycle: {c.billingCycle} · Seats: {c.activeUsers}/{c.seatLimit} · Expires:{" "}
                      <span className="font-mono tabular-nums">{c.subscriptionExpiry}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatUsd(c.cyclePriceUsd)} / {c.billingCycle}
                    </div>
                    <div className="text-xs text-slate-500">
                      {c.status} · {c.autoRenew ? "Auto-Renew On" : "Manual Renewal"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : isBdmRole ? (
            <div className="mt-4 divide-y divide-slate-100">
              {clients.slice(0, 5).map((cl) => (
                <div key={cl.id} className="flex items-center justify-between py-3 text-xs">
                  <div>
                    <div className="text-sm font-medium text-slate-900">{cl.clientName}</div>
                    <div className="text-slate-500">
                      {cl.stage} · Agreement: {cl.agreementStatus} · {cl.commercialTerms}
                    </div>
                  </div>
                  <div className="text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatInr(cl.estimatedAnnualValueInr)}
                  </div>
                </div>
              ))}
            </div>
          ) : isFinanceRole ? (
            <div className="mt-4 divide-y divide-slate-100">
              {invoices.slice(0, 5).map((inv) => (
                <div key={inv.id} className="flex items-center justify-between py-3 text-xs">
                  <div>
                    <div className="font-mono font-medium text-slate-900">
                      {inv.invoiceNumber} · {inv.type}
                    </div>
                    <div className="text-slate-500">
                      {inv.partyName} · {inv.candidateName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatInr(inv.totalAmountInr)}
                    </div>
                    <div className="text-slate-500">
                      {inv.status} · Due {inv.dueDate}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {stageCounts.map((stage) => {
                const widthPct = Math.max(8, Math.round((stage.count / maxStage) * 100));
                return (
                  <div key={stage.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{stage.label}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {stage.count} candidates
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: stage.count === 0 ? 0 : widthPct / 100 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        style={{ transformOrigin: "left" }}
                        className="h-full w-full rounded-full bg-blue-700"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Panel: Role Finance Summary + Audit/Feedback Feed */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {isVendorRole
                  ? "Latest Client & ATS Feedback"
                  : isCandidateRole
                  ? "Application Stage Updates"
                  : "Finance Summary & Audit Stream"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isVendorRole || isCandidateRole
                  ? "Real-time feedback & stage timestamps"
                  : `Subscription: ${tenant.plan} (${tenant.billingCycle}) · Renews ${tenant.subscriptionExpiry}`}
              </p>
            </div>
            <CheckCircle2 className="h-4 w-4 text-slate-400" />
          </div>

          {!isVendorRole && !isCandidateRole && invoices.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
              <div>
                <div className="text-slate-500">Settled Invoices</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                  {formatInr(
                    invoices
                      .filter((i) => i.status === "Paid")
                      .reduce((s, i) => s + i.totalAmountInr, 0)
                  )}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Pending / Issued</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {formatInr(
                    invoices
                      .filter((i) => i.status !== "Paid")
                      .reduce((s, i) => s + i.totalAmountInr, 0)
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 divide-y divide-slate-100">
            {isVendorRole || isCandidateRole ? (
              applications.slice(0, 4).map((app) => {
                const cand = candidates.find((c) => c.id === app.candidateId);
                const job = jobs.find((j) => j.id === app.jobId);
                const latest = app.history[app.history.length - 1];
                return (
                  <div key={app.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-800">
                        {cand?.fullName || "Candidate"} · {app.stage}
                      </span>
                      <span className="font-mono tabular-nums">{app.updatedAt}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700">
                      {job ? `${job.code} · ${job.title}` : app.jobId}
                    </p>
                    {latest && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {latest.actor}: {latest.note}
                      </p>
                    )}
                  </div>
                );
              })
            ) : (
              auditEvents.slice(0, 4).map((ev) => (
                <div key={ev.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-800">
                      {ev.actor} · {ev.role}
                    </span>
                    <span className="font-mono tabular-nums whitespace-nowrap">{ev.timestamp}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{ev.action}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{ev.entity}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* High-Density Dynamic Table: Relevant Jobs OR Invoices */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {isFinanceRole
                ? "All Invoices & Commission Records"
                : isVendorRole
                ? "Shared Vendor Requirements"
                : isCandidateRole
                ? "Recommended Open Roles"
                : "Priority Open Requisitions"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Live records filtered by your {activeRole} workspace scope
            </p>
          </div>
          <button
            onClick={() => onNavigate(primaryAction.tab)}
            className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
          >
            View All
          </button>
        </div>

        <div className="overflow-x-auto">
          {isFinanceRole ? (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-6 py-3">Invoice #</th>
                  <th className="px-6 py-3">Type & Party</th>
                  <th className="px-6 py-3">Candidate & Role</th>
                  <th className="px-6 py-3 text-right">Base (INR)</th>
                  <th className="px-6 py-3 text-right">Total (Incl. GST)</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-6 py-3.5 text-xs">
                      <div className="font-medium text-slate-900">{inv.partyName}</div>
                      <div className="text-slate-500">{inv.type}</div>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-700">
                      {inv.candidateName} · {inv.jobTitle}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {formatInr(inv.baseAmountInr)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {formatInr(inv.totalAmountInr)}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium text-slate-700">{inv.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-6 py-3">Code</th>
                  <th className="px-6 py-3">Role & Client</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Compensation</th>
                  <th className="px-6 py-3 text-right">Seats</th>
                  <th className="px-6 py-3">Owner</th>
                  <th className="px-6 py-3 text-right">Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.slice(0, 6).map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {job.code}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-slate-900">{job.title}</div>
                      <div className="text-xs text-slate-500">
                        {job.clientName} · {job.location}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                      {job.employmentType} · {job.category}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {job.ctcRange}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-800 tabular-nums">
                      {job.positions}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                      {job.assignedRecruiter}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {job.deadline}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
