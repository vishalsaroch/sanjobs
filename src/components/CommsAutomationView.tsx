import React, { useState } from "react";
import { Mail, MessageSquare, Send, Zap } from "lucide-react";
import type { AutomationRule, CommunicationLog } from "../types/recruitment";

interface CommsAutomationViewProps {
  communications: CommunicationLog[];
  automations: AutomationRule[];
  onSendMessage: (payload: {
    channel: "Email" | "WhatsApp";
    recipient: string;
    recipientType: "Candidate" | "Client" | "Vendor";
    subjectOrTemplate: string;
    messageBody: string;
  }) => Promise<void>;
  onToggleAutomation: (id: string) => Promise<void>;
}

export const CommsAutomationView: React.FC<CommsAutomationViewProps> = ({
  communications,
  automations,
  onSendMessage,
  onToggleAutomation,
}) => {
  const [channel, setChannel] = useState<"Email" | "WhatsApp">("WhatsApp");
  const [recipientType, setRecipientType] = useState<"Candidate" | "Client" | "Vendor">(
    "Candidate"
  );
  const [recipient, setRecipient] = useState("");
  const [subjectOrTemplate, setSubjectOrTemplate] = useState("interview_reminder_v2");
  const [messageBody, setMessageBody] = useState(
    "Hello, your recruitment update is ready. Please confirm your availability for the upcoming interview slot."
  );

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient.trim() || !messageBody.trim()) return;
    await onSendMessage({
      channel,
      recipient,
      recipientType,
      subjectOrTemplate,
      messageBody,
    });
    setRecipient("");
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Email Campaigns, WhatsApp & Workflow Automation
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Dispatch candidate alerts, client shortlist emails, WhatsApp template reminders, and
          event-driven recruitment automations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Composer */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Dispatch Outreach Message</h2>
          <form onSubmit={handleDispatch} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Channel</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as "Email" | "WhatsApp")}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="WhatsApp">WhatsApp Business</option>
                  <option value="Email">SMTP Email</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Audience</label>
                <select
                  value={recipientType}
                  onChange={(e) =>
                    setRecipientType(e.target.value as "Candidate" | "Client" | "Vendor")
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="Candidate">Candidate</option>
                  <option value="Client">Client</option>
                  <option value="Vendor">Vendor</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Recipient Email or WhatsApp Number
              </label>
              <input
                required
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g. +91 98450 22190 or candidate@email.com"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {channel === "WhatsApp" ? "Approved Template ID" : "Email Subject"}
              </label>
              <input
                value={subjectOrTemplate}
                onChange={(e) => setSubjectOrTemplate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Message Content</label>
              <textarea
                rows={4}
                required
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="btn-press inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-800"
            >
              <Send className="h-4 w-4" />
              Send {channel} Notification
            </button>
          </form>
        </div>

        {/* Automation Rules + Delivery History */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-base font-semibold text-slate-900">Workflow Automation Rules</h2>
              <Zap className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              {automations.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900">{rule.name}</div>
                    <div className="text-xs text-slate-500">
                      Trigger: {rule.triggerEvent} · Channel: {rule.channel} ·{" "}
                      <span className="font-mono tabular-nums">{rule.executionsCount} runs</span>
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleAutomation(rule.id)}
                    className={`btn-press rounded-md border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      rule.enabled
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {rule.enabled ? "Enabled" : "Paused"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="border-b border-slate-100 pb-4 text-base font-semibold text-slate-900">
              Outreach Delivery History
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {communications.map((c) => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                      {c.channel === "Email" ? (
                        <Mail className="h-3.5 w-3.5 text-slate-500" />
                      ) : (
                        <MessageSquare className="h-3.5 w-3.5 text-emerald-700" />
                      )}
                      {c.recipient} · {c.recipientType}
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {c.status} · {c.sentAt}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-700">{c.subjectOrTemplate}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{c.messageBody}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
