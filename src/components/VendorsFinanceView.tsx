import React, { useState } from "react";
import { CheckCircle2, IndianRupee, Network, Plus, X } from "lucide-react";
import type { InvoiceRecord, JobRequisition, VendorPartner } from "../types/recruitment";

interface VendorsFinanceViewProps {
  companyId: string;
  vendors: VendorPartner[];
  invoices: InvoiceRecord[];
  jobs: JobRequisition[];
  gstRatePercent?: number;
  canManageFinance?: boolean;
  canManageVendors?: boolean;
  onAddInvoice: (invoice: InvoiceRecord) => void;
  onMarkInvoicePaid: (invoiceId: string) => void;
  onAddVendor: (vendor: Partial<VendorPartner>) => Promise<void>;
  onToggleVendorCompliance: (
    vendorId: string,
    updates: { gstVerified?: boolean; agreementSigned?: boolean }
  ) => Promise<void>;
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const VendorsFinanceView: React.FC<VendorsFinanceViewProps> = ({
  companyId,
  vendors,
  invoices,
  jobs,
  gstRatePercent = 18,
  canManageFinance = true,
  canManageVendors = true,
  onAddInvoice,
  onMarkInvoicePaid,
  onAddVendor,
  onToggleVendorCompliance,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [partyName, setPartyName] = useState("");
  const [type, setType] = useState<"Client Invoice" | "Vendor Payout" | "Recruiter Commission">(
    "Client Invoice"
  );
  const [jobTitle, setJobTitle] = useState(jobs[0]?.title || "Staff Engineer");
  const [candidateName, setCandidateName] = useState("");
  const [baseAmount, setBaseAmount] = useState("250000");
  const [applyGst, setApplyGst] = useState(true);

  const [vName, setVName] = useState("");
  const [vTier, setVTier] = useState<"Primary Vendor" | "Sub-vendor">("Primary Vendor");
  const [vContact, setVContact] = useState("");
  const [vEmail, setVEmail] = useState("");
  const [vCommission, setVCommission] = useState("55");
  const [vGstVerified, setVGstVerified] = useState(true);
  const [vAgreementSigned, setVAgreementSigned] = useState(true);

  const totalClientBilled = invoices
    .filter((i) => i.type === "Client Invoice")
    .reduce((acc, i) => acc + i.totalAmountInr, 0);
  const totalVendorPayables = invoices
    .filter((i) => i.type === "Vendor Payout")
    .reduce((acc, i) => acc + i.totalAmountInr, 0);
  const totalCommissions = invoices
    .filter((i) => i.type === "Recruiter Commission")
    .reduce((acc, i) => acc + i.totalAmountInr, 0);

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const base = Number(baseAmount) || 0;
    const gst = applyGst ? Math.round((base * gstRatePercent) / 100) : 0;
    const record: InvoiceRecord = {
      id: `inv_${Date.now()}`,
      companyId,
      invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      type,
      partyName: partyName.trim() || "FinStack Cloud Systems",
      jobTitle,
      candidateName: candidateName.trim() || "Placed Candidate",
      baseAmountInr: base,
      gstAmountInr: gst,
      totalAmountInr: base + gst,
      commissionRule: applyGst ? `Standard Fee + ${gstRatePercent}% GST` : "Net Commission Entry",
      status: "Issued",
      dueDate: "2026-12-30",
    };
    onAddInvoice(record);
    setPartyName("");
    setCandidateName("");
    setShowModal(false);
  };

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim() || !vContact.trim() || !vEmail.trim()) return;
    await onAddVendor({
      name: vName.trim(),
      tier: vTier,
      contactName: vContact.trim(),
      email: vEmail.trim(),
      commissionPercent: Number(vCommission) || 55,
      gstVerified: vGstVerified,
      agreementSigned: vAgreementSigned,
    });
    setVName("");
    setVContact("");
    setVEmail("");
    setShowVendorModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Vendor Network, Billing & Commissions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Multi-tier vendor empanelment, GST invoicing ({gstRatePercent}%), sub-vendor splits, and recruiter commission snapshots.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {canManageVendors && (
            <button
              onClick={() => setShowVendorModal(true)}
              className="btn-press inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-xs hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Empanel Vendor Partner
            </button>
          )}
          {canManageFinance && (
            <button
              onClick={() => setShowModal(true)}
              className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Generate Invoice / Payout
            </button>
          )}
        </div>
      </div>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Client Invoicing (Incl. GST)</span>
            <IndianRupee className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatInr(totalClientBilled)}
          </div>
        </div>
        <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Vendor & Sub-Vendor Payouts</span>
            <Network className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatInr(totalVendorPayables)}
          </div>
        </div>
        <div className="interactive-card rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Recruiter Commissions</span>
            <CheckCircle2 className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatInr(totalCommissions)}
          </div>
        </div>
      </div>

      {/* Vendor Collaboration Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Empanelled Vendors & Sub-Vendors</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-6 py-3">Vendor Partner</th>
                <th className="px-6 py-3">Tier</th>
                <th className="px-6 py-3 text-right">Split %</th>
                <th className="px-6 py-3">Compliance</th>
                <th className="px-6 py-3 text-right">Submissions</th>
                <th className="px-6 py-3 text-right">Selections</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vendors.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{v.name}</div>
                    <div className="text-xs text-slate-500">
                      {v.contactName} · {v.email}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-700 whitespace-nowrap">{v.tier}</td>
                  <td className="px-6 py-4 text-right font-mono text-xs text-slate-900 tabular-nums">
                    {v.commissionPercent}%
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600 whitespace-nowrap">
                    {canManageVendors ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleVendorCompliance(v.id, { gstVerified: !v.gstVerified })
                          }
                          className={`rounded border px-2 py-0.5 text-xs ${
                            v.gstVerified
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          {v.gstVerified ? "GST Verified" : "Verify GST"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleVendorCompliance(v.id, { agreementSigned: !v.agreementSigned })
                          }
                          className={`rounded border px-2 py-0.5 text-xs ${
                            v.agreementSigned
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          {v.agreementSigned ? "MSA Signed" : "Sign MSA"}
                        </button>
                      </div>
                    ) : (
                      <span>
                        {v.gstVerified ? "GST Verified" : "GST Pending"} ·{" "}
                        {v.agreementSigned ? "MSA Signed" : "MSA Pending"}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                    {v.submissionsCount}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                    {v.selectionsCount}
                  </td>
                  <td className="px-6 py-4 text-xs font-medium text-emerald-700">{v.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoices & Commission Snapshots */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Invoices, GST & Commission Ledger
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-6 py-3">Invoice #</th>
                <th className="px-6 py-3">Type & Party</th>
                <th className="px-6 py-3">Placement & Rule</th>
                <th className="px-6 py-3 text-right">Base</th>
                <th className="px-6 py-3 text-right">GST</th>
                <th className="px-6 py-3 text-right">Total</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{inv.partyName}</div>
                    <div className="text-xs text-slate-500">{inv.type}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs text-slate-800">
                      {inv.candidateName} · {inv.jobTitle}
                    </div>
                    <div className="text-xs text-slate-500">{inv.commissionRule}</div>
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    {formatInr(inv.baseAmountInr)}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {formatInr(inv.gstAmountInr)}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatInr(inv.totalAmountInr)}
                  </td>
                  <td className="px-6 py-4 text-xs font-medium whitespace-nowrap">
                    <span
                      className={
                        inv.status === "Paid"
                          ? "text-emerald-700"
                          : inv.status === "Overdue"
                          ? "text-red-700"
                          : "text-amber-700"
                      }
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {canManageFinance && inv.status !== "Paid" && (
                      <button
                        onClick={() => onMarkInvoicePaid(inv.id)}
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">New Financial Record</h2>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateInvoice} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Record Type</label>
                <select
                  value={type}
                  onChange={(e) =>
                    setType(
                      e.target.value as
                        | "Client Invoice"
                        | "Vendor Payout"
                        | "Recruiter Commission"
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="Client Invoice">Client Invoice</option>
                  <option value="Vendor Payout">Vendor Payout</option>
                  <option value="Recruiter Commission">Recruiter Commission</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Client / Vendor / Recruiter Name
                </label>
                <input
                  required
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder="e.g. FinStack Cloud Systems"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Job Title</label>
                <input
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Candidate Name</label>
                <input
                  required
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  placeholder="Joined Candidate"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Base Fee Amount (INR)
                </label>
                <input
                  type="number"
                  required
                  value={baseAmount}
                  onChange={(e) => setBaseAmount(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={applyGst}
                  onChange={(e) => setApplyGst(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700"
                />
                Apply {gstRatePercent}% GST to invoice total
              </label>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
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
                  Issue Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Empanel Vendor Modal */}
      {showVendorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Empanel Vendor Partner</h2>
              <button
                onClick={() => setShowVendorModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateVendor} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Vendor Company Name</label>
                <input
                  required
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  placeholder="e.g. Summit IT Staffing Partners"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Vendor Tier</label>
                  <select
                    value={vTier}
                    onChange={(e) => setVTier(e.target.value as "Primary Vendor" | "Sub-vendor")}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Primary Vendor">Primary Vendor</option>
                    <option value="Sub-vendor">Sub-vendor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Fee Split %</label>
                  <input
                    type="number"
                    min="1"
                    max="95"
                    value={vCommission}
                    onChange={(e) => setVCommission(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Primary Contact Name</label>
                <input
                  required
                  value={vContact}
                  onChange={(e) => setVContact(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Vendor Email</label>
                <input
                  required
                  type="email"
                  value={vEmail}
                  onChange={(e) => setVEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={vGstVerified}
                    onChange={(e) => setVGstVerified(e.target.checked)}
                    className="rounded border-slate-300 text-blue-700"
                  />
                  GST Verified
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={vAgreementSigned}
                    onChange={(e) => setVAgreementSigned(e.target.checked)}
                    className="rounded border-slate-300 text-blue-700"
                  />
                  MSA Signed
                </label>
              </div>
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowVendorModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Save Vendor Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
