import React, { useState } from "react";
import { Building2, Plus, Search, X } from "lucide-react";
import type { ClientLead, ContactInquiry, LeadStage } from "../types/recruitment";

interface ClientCrmViewProps {
  companyId: string;
  clients: ClientLead[];
  inquiries?: ContactInquiry[];
  onAddClient: (lead: ClientLead) => Promise<void> | void;
  onUpdateStage: (clientId: string, stage: LeadStage) => Promise<void> | void;
  onUpdateClient: (
    clientId: string,
    updates: {
      agreementStatus?: ClientLead["agreementStatus"];
      notes?: string;
      commercialTerms?: string;
    }
  ) => Promise<void> | void;
  onConvertInquiry: (inquiryId: string) => Promise<void> | void;
  onCreateRequisitionForClient?: (client: ClientLead) => void;
}

const LEAD_STAGES: LeadStage[] = [
  "New Lead",
  "Contacted",
  "Meeting Scheduled",
  "Proposal Shared",
  "Negotiation",
  "Agreement Pending",
  "Vendor Empanelled",
  "Active Client",
  "Inactive / Lost",
];

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const ClientCrmView: React.FC<ClientCrmViewProps> = ({
  companyId,
  clients,
  inquiries = [],
  onAddClient,
  onUpdateStage,
  onUpdateClient,
  onConvertInquiry,
  onCreateRequisitionForClient,
}) => {
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("All");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const [clientName, setClientName] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [commercialTerms, setCommercialTerms] = useState("8.33% Annual CTC · Net 30");
  const [estimatedValue, setEstimatedValue] = useState("2400000");

  const filteredClients = clients.filter((c) => {
    const matchesStage = stageFilter === "All" || c.stage === stageFilter;
    const q = search.toLowerCase();
    const matchesQuery =
      !q ||
      c.clientName.toLowerCase().includes(q) ||
      c.contactPerson.toLowerCase().includes(q) ||
      c.industry.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q);
    return matchesStage && matchesQuery;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !contactPerson.trim()) return;
    const newLead: ClientLead = {
      id: `cli_${Date.now()}`,
      companyId,
      clientName: clientName.trim(),
      industry: industry.trim() || "Technology",
      companySize: "100-250",
      location: location.trim() || "Bengaluru",
      contactPerson: contactPerson.trim(),
      email: email.trim() || "contact@client.com",
      phone: phone.trim() || "+91 98000 00000",
      gstNumber: gstNumber.trim() || "29AAACC0000A1Z5",
      commercialTerms: commercialTerms.trim(),
      stage: "New Lead",
      estimatedAnnualValueInr: Number(estimatedValue) || 1500000,
      assignedBdm: "Rohan Kulkarni",
      agreementStatus: "Not Shared",
      lastFollowUp: new Date().toISOString().slice(0, 10),
      notes: "Created in Client CRM pipeline.",
    };
    onAddClient(newLead);
    setClientName("");
    setIndustry("");
    setLocation("");
    setContactPerson("");
    setEmail("");
    setPhone("");
    setGstNumber("");
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Client CRM & Business Development
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track leads from initial outreach through agreement signing, GST verification, and active hiring.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          New Client Lead
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients, contacts, cities..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1">
          {["All", "New Lead", "Proposal Shared", "Agreement Pending", "Active Client"].map(
            (tab) => (
              <button
                key={tab}
                onClick={() => setStageFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  stageFilter === tab
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab}
              </button>
            )
          )}
        </div>
      </div>

      {/* CRM Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {filteredClients.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Building2 className="h-8 w-8 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No client accounts match</h3>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search filter or create a new client lead.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Client & Location</th>
                  <th className="px-5 py-3">Primary Contact</th>
                  <th className="px-5 py-3">Commercials & GST</th>
                  <th className="px-5 py-3">Agreement</th>
                  <th className="px-5 py-3 text-right">Est. Annual Value</th>
                  <th className="px-5 py-3">Pipeline Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-900">{client.clientName}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {client.industry} · {client.location}
                      </div>
                      {editingNoteId === client.id ? (
                        <div className="mt-2 flex items-center gap-1.5">
                          <input
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Follow-up call note..."
                            className="w-48 rounded border border-slate-200 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await onUpdateClient(client.id, { notes: noteDraft });
                              setEditingNoteId(null);
                            }}
                            className="rounded bg-blue-700 px-2 py-1 text-xs font-medium text-white"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(client.id);
                            setNoteDraft(client.notes || "");
                          }}
                          className="mt-1 text-left text-xs text-slate-500 hover:text-blue-700"
                        >
                          Note: {client.notes || "Add follow-up note"}
                        </button>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-sm text-slate-800">{client.contactPerson}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {client.email} · {client.phone}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-xs text-slate-700">{client.commercialTerms}</div>
                      <div className="mt-0.5 font-mono text-xs text-slate-500">
                        GST: {client.gstNumber}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-700 whitespace-nowrap">
                      <select
                        value={client.agreementStatus}
                        onChange={(e) =>
                          onUpdateClient(client.id, {
                            agreementStatus: e.target.value as ClientLead["agreementStatus"],
                          })
                        }
                        aria-label={`Agreement status for ${client.clientName}`}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                      >
                        <option value="Not Shared">Not Shared</option>
                        <option value="Pending Review">Pending Review</option>
                        <option value="Signed">Signed</option>
                      </select>
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatInr(client.estimatedAnnualValueInr)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <select
                          value={client.stage}
                          onChange={(e) => onUpdateStage(client.id, e.target.value as LeadStage)}
                          aria-label={`Stage for ${client.clientName}`}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                        >
                          {LEAD_STAGES.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage}
                            </option>
                          ))}
                        </select>
                        {client.stage === "Active Client" && onCreateRequisitionForClient && (
                          <button
                            type="button"
                            onClick={() => onCreateRequisitionForClient(client)}
                            className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                          >
                            + Job
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Website Contact Inquiries */}
      {inquiries.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Inbound Website Contact Inquiries ({inquiries.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {inq.fullName} · {inq.companyName}
                  </div>
                  <div className="text-xs text-slate-500">
                    {inq.inquiryType} · {inq.email} · {inq.phone} ·{" "}
                    <span className="font-mono tabular-nums">{inq.createdAt}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">{inq.message}</p>
                </div>
                {inq.convertedClientId ? (
                  <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
                    Converted to CRM
                  </span>
                ) : (
                  <button
                    onClick={() => onConvertInquiry(inq.id)}
                    className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0"
                  >
                    Convert to CRM Lead
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Client Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Create Client Lead</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Company Name</label>
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g. CloudScale India Pvt Ltd"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Industry</label>
                  <input
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="e.g. Enterprise SaaS"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Contact Person</label>
                  <input
                    required
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="HR / TA Manager Name"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Location</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Bengaluru"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ta@company.com"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">GSTIN</label>
                  <input
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                    placeholder="29AAACC1234M1Z5"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Commercial Terms
                  </label>
                  <input
                    value={commercialTerms}
                    onChange={(e) => setCommercialTerms(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Est. Annual Fee Value (INR)
                  </label>
                  <input
                    type="number"
                    value={estimatedValue}
                    onChange={(e) => setEstimatedValue(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Save Client Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
