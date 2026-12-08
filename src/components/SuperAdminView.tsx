import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  CalendarClock,
  Check,
  CreditCard,
  Eye,
  Loader2,
  Plus,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { apiFetch } from "../lib/api";
import type {
  CompanyTenant,
  RoleSnapshotPayload,
  SubscriptionBillingCycle,
  SubscriptionInvoice,
  SubscriptionPlanConfig,
  TeamMember,
  UserRole,
} from "../types/recruitment";

interface SuperAdminViewProps {
  companies: CompanyTenant[];
  activeCompanyId: string;
  team: TeamMember[];
  subscriptionPlans: SubscriptionPlanConfig[];
  subscriptionInvoices: SubscriptionInvoice[];
  canManageTenants: boolean;
  onSwitchCompany: (companyId: string) => void;
  onToggleCompanyStatus: (companyId: string) => void;
  onAddCompany: (company: CompanyTenant) => void;
  onInviteMember: (member: TeamMember) => void;
  onUpdateMemberRole: (
    userId: string,
    updates: { role?: UserRole; monthlyTargetPlacements?: number }
  ) => Promise<void>;
  onUpdateSubscription: (
    companyId: string,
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
  ) => Promise<void>;
  onCreateSubscriptionInvoice: (companyId: string) => Promise<void>;
  onMarkSubscriptionInvoicePaid: (invoiceId: string) => Promise<void>;
}

const ROLES: UserRole[] = [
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

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const SuperAdminView: React.FC<SuperAdminViewProps> = ({
  companies,
  activeCompanyId,
  team,
  subscriptionPlans,
  subscriptionInvoices,
  canManageTenants,
  onSwitchCompany,
  onToggleCompanyStatus,
  onAddCompany,
  onInviteMember,
  onUpdateMemberRole,
  onUpdateSubscription,
  onCreateSubscriptionInvoice,
  onMarkSubscriptionInvoicePaid,
}) => {
  const [subTab, setSubTab] = useState<"subscriptions" | "role-inspector" | "team">(
    canManageTenants ? "subscriptions" : "role-inspector"
  );
  const [pricingCyclePreview, setPricingCyclePreview] =
    useState<SubscriptionBillingCycle>("Monthly");

  const [showTenantModal, setShowTenantModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [editingSubCompany, setEditingSubCompany] = useState<CompanyTenant | null>(null);

  // Tenant modal state
  const [compName, setCompName] = useState("");
  const [compIndustry, setCompIndustry] = useState("");
  const [compLocation, setCompLocation] = useState("");
  const [compGst, setCompGst] = useState("");

  // Invite modal state
  const [memName, setMemName] = useState("");
  const [memEmail, setMemEmail] = useState("");
  const [memRole, setMemRole] = useState<UserRole>("Recruiter");
  const [memDept, setMemDept] = useState("Engineering");

  // Subscription edit modal state
  const [subPlan, setSubPlan] = useState<"Starter" | "Growth" | "Enterprise">("Growth");
  const [subCycle, setSubCycle] = useState<SubscriptionBillingCycle>("Monthly");
  const [subStart, setSubStart] = useState("");
  const [subExpiry, setSubExpiry] = useState("");
  const [subSeats, setSubSeats] = useState("25");
  const [subTokens, setSubTokens] = useState("600000");
  const [subAutoRenew, setSubAutoRenew] = useState(true);
  const [subGenInvoice, setSubGenInvoice] = useState(true);
  const [subSaving, setSubSaving] = useState(false);

  // Role-Scoped User & Data Inspector state
  const [inspectedRole, setInspectedRole] = useState<UserRole>("Recruiter");
  const [inspectedUserId, setInspectedUserId] = useState<string>("");
  const [snapshot, setSnapshot] = useState<RoleSnapshotPayload | null>(null);
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchRoleSnapshot() {
      setSnapshotLoading(true);
      try {
        const query = new URLSearchParams({ role: inspectedRole });
        if (inspectedUserId) query.set("userId", inspectedUserId);
        const res = await apiFetch<{ data: RoleSnapshotPayload }>(
          `/api/admin/role-snapshot?${query.toString()}`
        );
        if (!cancelled) setSnapshot(res.data);
      } finally {
        if (!cancelled) setSnapshotLoading(false);
      }
    }
    fetchRoleSnapshot();
    return () => {
      cancelled = true;
    };
  }, [inspectedRole, inspectedUserId, activeCompanyId, team]);

  const totalMrr = companies.reduce((acc, c) => acc + c.mrrUsd, 0);
  const totalUsers = companies.reduce((acc, c) => acc + c.activeUsers, 0);
  const collectedSubUsd = subscriptionInvoices
    .filter((i) => i.status === "Paid")
    .reduce((acc, i) => acc + i.totalAmountUsd, 0);
  const pendingSubUsd = subscriptionInvoices
    .filter((i) => i.status !== "Paid")
    .reduce((acc, i) => acc + i.totalAmountUsd, 0);

  const openEditSubscription = (c: CompanyTenant) => {
    setEditingSubCompany(c);
    setSubPlan(c.plan);
    setSubCycle(c.billingCycle || "Monthly");
    setSubStart(c.subscriptionStart || "2026-01-01");
    setSubExpiry(c.subscriptionExpiry || "2027-01-01");
    setSubSeats(String(c.seatLimit || 25));
    setSubTokens(String(c.aiTokenLimit || 600000));
    setSubAutoRenew(Boolean(c.autoRenew));
    setSubGenInvoice(true);
  };

  const handlePlanOrCycleChange = (
    nextPlan: "Starter" | "Growth" | "Enterprise",
    nextCycle: SubscriptionBillingCycle
  ) => {
    setSubPlan(nextPlan);
    setSubCycle(nextCycle);
    const planCfg = subscriptionPlans.find((p) => p.plan === nextPlan);
    if (planCfg) {
      setSubSeats(String(planCfg.seatLimit));
      setSubTokens(String(planCfg.aiTokenLimit));
    }
    const baseDate = new Date(subStart || new Date().toISOString().slice(0, 10));
    const months = nextCycle === "Annual" ? 12 : nextCycle === "Quarterly" ? 3 : 1;
    baseDate.setMonth(baseDate.getMonth() + months);
    setSubExpiry(baseDate.toISOString().slice(0, 10));
  };

  const handleSaveSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubCompany) return;
    setSubSaving(true);
    try {
      await onUpdateSubscription(editingSubCompany.id, {
        plan: subPlan,
        billingCycle: subCycle,
        subscriptionStart: subStart,
        subscriptionExpiry: subExpiry,
        autoRenew: subAutoRenew,
        seatLimit: Number(subSeats) || 25,
        aiTokenLimit: Number(subTokens) || 600000,
        generateInvoice: subGenInvoice,
      });
      setNotice(
        `Updated ${editingSubCompany.name} subscription to ${subPlan} (${subCycle}, expires ${subExpiry}).`
      );
      setEditingSubCompany(null);
    } finally {
      setSubSaving(false);
    }
  };

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compName.trim()) return;
    const slug = compName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    const today = new Date().toISOString().slice(0, 10);
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const newComp: CompanyTenant = {
      id: `comp_${Date.now()}`,
      name: compName.trim(),
      slug,
      domain: `careers.${slug}.in`,
      industry: compIndustry.trim() || "Executive & IT Staffing",
      location: compLocation.trim() || "Mumbai, India",
      gstNumber: compGst.trim() || "27AABCR0000M1Z2",
      plan: "Growth",
      billingCycle: "Monthly",
      subscriptionStart: today,
      subscriptionExpiry: nextMonth.toISOString().slice(0, 10),
      autoRenew: true,
      seatLimit: 25,
      cyclePriceUsd: 690,
      status: "Active",
      mrrUsd: 690,
      activeUsers: 5,
      aiTokensUsed: 0,
      aiTokenLimit: 600000,
      careerHeadline: `Explore open roles with ${compName.trim()}`,
      careerSubheadline:
        "Verified hiring requisitions routed directly into our Recruitment OS ATS.",
    };
    onAddCompany(newComp);
    setCompName("");
    setCompIndustry("");
    setCompLocation("");
    setCompGst("");
    setShowTenantModal(false);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memName.trim() || !memEmail.trim()) return;
    onInviteMember({
      id: `usr_${Date.now()}`,
      companyId: activeCompanyId,
      name: memName.trim(),
      email: memEmail.trim(),
      role: memRole,
      department: memDept,
      branch: "HQ",
      monthlyTargetPlacements: memRole === "Recruiter" ? 5 : 0,
      placementsCompleted: 0,
      status: "Invited",
    });
    setMemName("");
    setMemEmail("");
    setShowInviteModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {canManageTenants
              ? "Platform Subscriptions, Tenants & Role Explorer"
              : "Team Directory & Role-Scoped Data Explorer"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {canManageTenants
              ? "Configure time-based SaaS pricing & billing cycles, manage tenant workspaces, and inspect role-scoped user data."
              : "Inspect users grouped by role along with their assigned requisitions, clients, candidates, and payouts."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowInviteModal(true)}
            className="btn-press inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Users className="h-4 w-4" />
            Invite User
          </button>
          {canManageTenants && (
            <button
              onClick={() => setShowTenantModal(true)}
              className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Register Tenant Company
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-700" />
            {notice}
          </span>
          <button onClick={() => setNotice(null)} className="text-emerald-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {canManageTenants && (
          <button
            onClick={() => setSubTab("subscriptions")}
            className={`relative px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === "subscriptions"
                ? "text-blue-700"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Subscriptions & SaaS Billing
            {subTab === "subscriptions" && (
              <motion.span
                layoutId="admin-subtab-underline"
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
              />
            )}
          </button>
        )}
        <button
          onClick={() => setSubTab("role-inspector")}
          className={`relative px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            subTab === "role-inspector"
              ? "text-blue-700"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Users & Data by Role
          {subTab === "role-inspector" && (
            <motion.span
              layoutId="admin-subtab-underline"
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
            />
          )}
        </button>
        <button
          onClick={() => setSubTab("team")}
          className={`relative px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            subTab === "team" ? "text-blue-700" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Workspace Team Directory ({team.length})
          {subTab === "team" && (
            <motion.span
              layoutId="admin-subtab-underline"
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
            />
          )}
        </button>
      </div>

      {/* ==================== TAB 1: SUBSCRIPTIONS & TIME-BASED BILLING ==================== */}
      {canManageTenants && subTab === "subscriptions" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-medium text-slate-500">Registered Tenants</span>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {companies.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {companies.filter((c) => c.status === "Active").length} active · {totalUsers} seats
              </div>
            </div>
            <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-medium text-slate-500">Monthly Recurring Revenue</span>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                ${totalMrr.toLocaleString()}/mo
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                ARR run-rate ${(totalMrr * 12).toLocaleString()}
              </div>
            </div>
            <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-medium text-slate-500">Collected Plan Billing</span>
              <div className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                ${collectedSubUsd.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-500">Incl. 18% GST</div>
            </div>
            <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-medium text-slate-500">Due / Renewal Invoices</span>
              <div className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
                ${pendingSubUsd.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {subscriptionInvoices.filter((i) => i.status !== "Paid").length} open invoices
              </div>
            </div>
          </div>

          {/* Time-Based Plan Pricing Matrix */}
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Time-Based SaaS Subscription Plans
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Monthly, Quarterly (10% discount), and Annual (20% discount) licensing tiers
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
                {(["Monthly", "Quarterly", "Annual"] as SubscriptionBillingCycle[]).map((cycle) => (
                  <button
                    key={cycle}
                    onClick={() => setPricingCyclePreview(cycle)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      pricingCyclePreview === cycle
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {cycle}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {subscriptionPlans.map((plan) => {
                const cyclePrice =
                  pricingCyclePreview === "Annual"
                    ? plan.annualPriceUsd
                    : pricingCyclePreview === "Quarterly"
                    ? plan.quarterlyPriceUsd
                    : plan.monthlyPriceUsd;
                const cycleSuffix =
                  pricingCyclePreview === "Annual"
                    ? "/ yr"
                    : pricingCyclePreview === "Quarterly"
                    ? "/ qtr"
                    : "/ mo";
                return (
                  <div key={plan.id} className="interactive-card rounded-xl border border-slate-200 bg-slate-50/50 p-5">
                    <div className="text-xs font-semibold text-blue-700">{plan.plan}</div>
                    <p className="mt-1 text-xs text-slate-600">{plan.targetAudience}</p>
                    <div className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                      ${cyclePrice.toLocaleString()}{" "}
                      <span className="text-xs font-normal text-slate-500">{cycleSuffix}</span>
                    </div>
                    <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 text-xs text-slate-700">
                      {plan.highlights.map((h) => (
                        <div key={h} className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-blue-700" />
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tenant Subscriptions Table */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Tenant Subscriptions & Renewal Schedule
              </h2>
              <CalendarClock className="h-4 w-4 text-slate-400" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Company</th>
                    <th className="px-6 py-3">Plan & Billing Cycle</th>
                    <th className="px-6 py-3">Start → Expiry</th>
                    <th className="px-6 py-3">Seats & AI Quota</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {companies.map((c) => {
                    const isActiveTenant = c.id === activeCompanyId;
                    const usagePct = Math.min(
                      100,
                      Math.round((c.aiTokensUsed / Math.max(1, c.aiTokenLimit)) * 100)
                    );
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-900">
                            {c.name}{" "}
                            {isActiveTenant && (
                              <span className="ml-1 text-xs font-medium text-blue-700">
                                (Active)
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {c.domain} · GST: {c.gstNumber}
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          <div className="font-semibold text-slate-900">
                            {c.plan} · {c.billingCycle}
                          </div>
                          <div className="text-slate-500">
                            ${(c.cyclePriceUsd || c.mrrUsd).toLocaleString()} ({c.autoRenew ? "Auto-Renew" : "Manual"})
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {c.subscriptionStart} → {c.subscriptionExpiry}
                        </td>
                        <td className="px-6 py-4">
                          <div className="w-44">
                            <div className="flex justify-between font-mono text-xs text-slate-600 tabular-nums">
                              <span>
                                {c.activeUsers}/{c.seatLimit} seats
                              </span>
                              <span>{usagePct}% AI</span>
                            </div>
                            <div className="mt-1 h-1.5 w-full rounded bg-slate-100">
                              <div
                                className="h-full rounded bg-blue-700"
                                style={{ width: `${usagePct}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-medium">
                          <span
                            className={
                              c.status === "Active" ? "text-emerald-700" : "text-amber-700"
                            }
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => openEditSubscription(c)}
                              className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100"
                            >
                              Manage Plan
                            </button>
                            <button
                              onClick={() => onCreateSubscriptionInvoice(c.id)}
                              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Bill Cycle
                            </button>
                            {!isActiveTenant && (
                              <button
                                onClick={() => onSwitchCompany(c.id)}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
                              >
                                Switch To
                              </button>
                            )}
                            <button
                              onClick={() => onToggleCompanyStatus(c.id)}
                              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {c.status === "Active" ? "Suspend" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Platform SaaS Subscription Billing Ledger */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Subscription Billing & Invoice Ledger ({subscriptionInvoices.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Time-based plan invoices with 18% GST and payment settlement status
                </p>
              </div>
              <CreditCard className="h-4 w-4 text-slate-400" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Invoice #</th>
                    <th className="px-6 py-3">Tenant & Plan</th>
                    <th className="px-6 py-3">Billing Period</th>
                    <th className="px-6 py-3 text-right">Base (USD)</th>
                    <th className="px-6 py-3 text-right">GST (18%)</th>
                    <th className="px-6 py-3 text-right">Total (USD)</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscriptionInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-700">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-6 py-3.5 text-xs">
                        <div className="font-medium text-slate-900">{inv.companyName}</div>
                        <div className="text-slate-500">
                          {inv.plan} · {inv.billingCycle}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                        {inv.periodStart} → {inv.periodEnd}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                        ${inv.baseAmountUsd.toLocaleString()}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                        ${inv.gstAmountUsd.toLocaleString()}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        ${inv.totalAmountUsd.toLocaleString()}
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
                      <td className="px-6 py-3.5 text-right">
                        {inv.status !== "Paid" ? (
                          <button
                            onClick={() => onMarkSubscriptionInvoicePaid(inv.id)}
                            className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                          >
                            Mark Paid
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Settled</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: USERS & DATA BY ROLE (SUPER ADMIN + COMPANY ADMIN) ==================== */}
      {subTab === "role-inspector" && (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Role-Based User & Related Data Inspector
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Select any role or specific user to inspect their assigned requisitions, CRM
                  clients, candidates, vendor submissions, and financial payouts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={inspectedRole}
                  onChange={(e) => {
                    setInspectedRole(e.target.value as UserRole);
                    setInspectedUserId("");
                  }}
                  aria-label="Filter by role"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      Role: {r}
                    </option>
                  ))}
                </select>
                {snapshot && snapshot.users.length > 0 && (
                  <select
                    value={inspectedUserId}
                    onChange={(e) => setInspectedUserId(e.target.value)}
                    aria-label="Filter by specific user"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                  >
                    <option value="">All Users in {inspectedRole}</option>
                    {snapshot.users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {snapshotLoading || !snapshot ? (
              <div className="flex items-center justify-center py-12 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-700" />
                Loading {inspectedRole} users and role-scoped records...
              </div>
            ) : (
              <div className="mt-5 space-y-6">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-xs text-slate-500">Users in Role</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {snapshot.summary.userCount}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-xs text-slate-500">Related Jobs</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {snapshot.summary.jobCount}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-xs text-slate-500">Related Clients</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {snapshot.summary.clientCount}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-xs text-slate-500">ATS Pipelines</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {snapshot.summary.applicationCount}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-xs text-slate-500">Role Finance Total</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-blue-700 tabular-nums">
                      {formatInr(snapshot.summary.totalFinanceInr)}
                    </div>
                  </div>
                </div>

                {/* Matching Users */}
                <div>
                  <h3 className="text-xs font-semibold text-slate-700">
                    Registered Users in {inspectedRole} ({snapshot.users.length})
                  </h3>
                  {snapshot.users.length === 0 ? (
                    <p className="mt-2 rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                      No users currently assigned to {inspectedRole} in this tenant. Use Invite User
                      to add one.
                    </p>
                  ) : (
                    <div className="mt-2 divide-y divide-slate-100 rounded-md border border-slate-200">
                      {snapshot.users.map((u) => (
                        <div
                          key={u.id}
                          className="flex flex-col gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <div className="font-semibold text-slate-900">{u.name}</div>
                            <div className="text-slate-500">
                              {u.email} · {u.department} · {u.branch}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-slate-600 tabular-nums">
                              Placements: {u.placementsCompleted}/{u.monthlyTargetPlacements}
                            </span>
                            <button
                              onClick={() =>
                                setInspectedUserId(inspectedUserId === u.id ? "" : u.id)
                              }
                              className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-medium ${
                                inspectedUserId === u.id
                                  ? "border-blue-700 bg-blue-700 text-white"
                                  : "border-slate-200 text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <Eye className="h-3 w-3" />
                              {inspectedUserId === u.id ? "Showing User Data" : "Filter User Data"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Related Operational Records */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-md border border-slate-200 p-4">
                    <h3 className="border-b border-slate-100 pb-2 text-xs font-semibold text-slate-900">
                      Role-Related Requisitions ({snapshot.jobs.length})
                    </h3>
                    {snapshot.jobs.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">No requisitions in scope.</p>
                    ) : (
                      <div className="mt-2 divide-y divide-slate-100 text-xs">
                        {snapshot.jobs.slice(0, 5).map((j) => (
                          <div key={j.id} className="flex justify-between py-2.5">
                            <div>
                              <div className="font-medium text-slate-900">{j.title}</div>
                              <div className="text-slate-500">
                                {j.code} · {j.clientName} · {j.location}
                              </div>
                            </div>
                            <div className="text-right font-mono text-slate-700 tabular-nums">
                              {j.status}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-md border border-slate-200 p-4">
                    <h3 className="border-b border-slate-100 pb-2 text-xs font-semibold text-slate-900">
                      Role-Related Invoices & Payouts ({snapshot.invoices.length})
                    </h3>
                    {snapshot.invoices.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        No financial records scoped to {inspectedRole}.
                      </p>
                    ) : (
                      <div className="mt-2 divide-y divide-slate-100 text-xs">
                        {snapshot.invoices.slice(0, 5).map((inv) => (
                          <div key={inv.id} className="flex justify-between py-2.5">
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
                              <div className="text-slate-500">{inv.status}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {(snapshot.clients.length > 0 || snapshot.applications.length > 0) && (
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {snapshot.clients.length > 0 && (
                      <div className="rounded-md border border-slate-200 p-4">
                        <h3 className="border-b border-slate-100 pb-2 text-xs font-semibold text-slate-900">
                          Assigned CRM Client Accounts ({snapshot.clients.length})
                        </h3>
                        <div className="mt-2 divide-y divide-slate-100 text-xs">
                          {snapshot.clients.slice(0, 5).map((cl) => (
                            <div key={cl.id} className="flex justify-between py-2.5">
                              <div>
                                <div className="font-medium text-slate-900">{cl.clientName}</div>
                                <div className="text-slate-500">
                                  {cl.stage} · {cl.contactPerson}
                                </div>
                              </div>
                              <div className="font-mono font-semibold text-slate-800 tabular-nums">
                                {formatInr(cl.estimatedAnnualValueInr)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {snapshot.applications.length > 0 && (
                      <div className="rounded-md border border-slate-200 p-4">
                        <h3 className="border-b border-slate-100 pb-2 text-xs font-semibold text-slate-900">
                          Role ATS Submissions & Feedback ({snapshot.applications.length})
                        </h3>
                        <div className="mt-2 divide-y divide-slate-100 text-xs">
                          {snapshot.applications.slice(0, 5).map((app) => {
                            const cand = snapshot.candidates.find((c) => c.id === app.candidateId);
                            return (
                              <div key={app.id} className="flex justify-between py-2.5">
                                <div>
                                  <div className="font-medium text-slate-900">
                                    {cand?.fullName || app.candidateId}
                                  </div>
                                  <div className="text-slate-500">
                                    {app.submittedBy} · {app.stage}
                                  </div>
                                </div>
                                <div className="font-mono font-semibold text-blue-700 tabular-nums">
                                  {app.aiMatchScore}% Fit
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: WORKSPACE TEAM DIRECTORY ==================== */}
      {subTab === "team" && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Active Workspace Team & Role Assignments
            </h2>
            <ShieldCheck className="h-4 w-4 text-slate-400" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-6 py-3">Member</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Department & Branch</th>
                  <th className="px-6 py-3 text-right">Monthly Target</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {team.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-slate-900">{m.name}</div>
                      <div className="text-xs text-slate-500">{m.email}</div>
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium text-slate-800">
                      <select
                        value={m.role}
                        onChange={(e) =>
                          onUpdateMemberRole(m.id, { role: e.target.value as UserRole })
                        }
                        aria-label={`Role for ${m.name}`}
                        className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800"
                      >
                        {!ROLES.includes(m.role) && <option value={m.role}>{m.role}</option>}
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      {m.department} · {m.branch}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-800 tabular-nums">
                      <div className="inline-flex items-center gap-1.5">
                        <span>{m.placementsCompleted} /</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          defaultValue={m.monthlyTargetPlacements}
                          onBlur={(e) => {
                            const next = Number(e.target.value);
                            if (!Number.isNaN(next) && next !== m.monthlyTargetPlacements) {
                              onUpdateMemberRole(m.id, { monthlyTargetPlacements: next });
                            }
                          }}
                          aria-label={`Monthly target for ${m.name}`}
                          className="w-12 rounded border border-slate-200 px-1.5 py-0.5 text-right font-mono text-xs"
                        />
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-700">{m.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manage Subscription Modal */}
      {editingSubCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Manage Subscription · {editingSubCompany.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Assign time-based plan tier, billing cadence, seat cap, and invoice billing
                </p>
              </div>
              <button
                onClick={() => setEditingSubCompany(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSubscription} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Plan Tier</label>
                  <select
                    value={subPlan}
                    onChange={(e) =>
                      handlePlanOrCycleChange(
                        e.target.value as "Starter" | "Growth" | "Enterprise",
                        subCycle
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Starter">Starter ($290/mo)</option>
                    <option value="Growth">Growth ($690/mo)</option>
                    <option value="Enterprise">Enterprise ($1,490/mo)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Billing Cycle</label>
                  <select
                    value={subCycle}
                    onChange={(e) =>
                      handlePlanOrCycleChange(
                        subPlan,
                        e.target.value as SubscriptionBillingCycle
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Monthly">Monthly (1 mo)</option>
                    <option value="Quarterly">Quarterly (3 mos · 10% off)</option>
                    <option value="Annual">Annual (12 mos · 20% off)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Start Date</label>
                  <input
                    type="date"
                    value={subStart}
                    onChange={(e) => setSubStart(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Expiry Date</label>
                  <input
                    type="date"
                    value={subExpiry}
                    onChange={(e) => setSubExpiry(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Seat Limit</label>
                  <input
                    type="number"
                    value={subSeats}
                    onChange={(e) => setSubSeats(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    AI Token Limit
                  </label>
                  <input
                    type="number"
                    step="50000"
                    value={subTokens}
                    onChange={(e) => setSubTokens(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={subAutoRenew}
                    onChange={(e) => setSubAutoRenew(e.target.checked)}
                    className="rounded border-slate-300 text-blue-700"
                  />
                  Enable automatic cycle renewal at expiry
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={subGenInvoice}
                    onChange={(e) => setSubGenInvoice(e.target.checked)}
                    className="rounded border-slate-300 text-blue-700"
                  />
                  Generate subscription cycle invoice (with 18% GST) now
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingSubCompany(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={subSaving}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {subSaving ? "Saving..." : "Save Subscription & Apply"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Register Tenant Modal */}
      {showTenantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Register Recruitment Company</h2>
              <button
                onClick={() => setShowTenantModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTenant} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Company Name</label>
                <input
                  required
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  placeholder="e.g. Horizon Executive Search"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Industry Focus</label>
                <input
                  value={compIndustry}
                  onChange={(e) => setCompIndustry(e.target.value)}
                  placeholder="e.g. BFSI & Leadership Staffing"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Headquarters</label>
                <input
                  value={compLocation}
                  onChange={(e) => setCompLocation(e.target.value)}
                  placeholder="Mumbai, India"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">GSTIN</label>
                <input
                  value={compGst}
                  onChange={(e) => setCompGst(e.target.value)}
                  placeholder="27AABCH1122K1Z9"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowTenantModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Provision Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite Member Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Invite Workspace User</h2>
              <button
                onClick={() => setShowInviteModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Full Name</label>
                <input
                  required
                  value={memName}
                  onChange={(e) => setMemName(e.target.value)}
                  placeholder="e.g. Priya Nair"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Work Email</label>
                <input
                  type="email"
                  required
                  value={memEmail}
                  onChange={(e) => setMemEmail(e.target.value)}
                  placeholder="priya@company.in"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Assigned Role</label>
                <select
                  value={memRole}
                  onChange={(e) => setMemRole(e.target.value as UserRole)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Department</label>
                <input
                  value={memDept}
                  onChange={(e) => setMemDept(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
