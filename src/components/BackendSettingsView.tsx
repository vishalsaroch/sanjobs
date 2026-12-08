import React, { useEffect, useState } from "react";
import { Check, Loader2, Save } from "lucide-react";
import type { BackendSettingsConfig } from "../types/recruitment";

interface BackendSettingsViewProps {
  settings: BackendSettingsConfig;
  onSaveSettings: (updated: BackendSettingsConfig) => Promise<void>;
}

export const BackendSettingsView: React.FC<BackendSettingsViewProps> = ({
  settings,
  onSaveSettings,
}) => {
  const [form, setForm] = useState<BackendSettingsConfig>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    try {
      await onSaveSettings(form);
      setSavedNotice("Backend workspace settings updated and persisted.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Backend System & Integration Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure billing currency & GST rules, AI matching defaults, SMTP mail server, WhatsApp
          Business Cloud IDs, and ATS compliance.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <Check className="h-4 w-4 text-emerald-700" />
          <span>{savedNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Finance & AI Defaults */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Finance & AI Screening Engine
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Default Currency</label>
              <select
                value={form.defaultCurrency}
                onChange={(e) =>
                  setForm({ ...form, defaultCurrency: e.target.value as "INR" | "USD" })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Default GST Rate (%)
              </label>
              <input
                type="number"
                value={form.gstRatePercent}
                onChange={(e) => setForm({ ...form, gstRatePercent: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.aiScreeningEnabled}
                  onChange={(e) => setForm({ ...form, aiScreeningEnabled: e.target.checked })}
                  className="rounded border-slate-300 text-blue-700"
                />
                Enable AI JD & Resume Screening
              </label>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
            {(["skills", "experience", "qualification", "domain"] as const).map((k) => (
              <div key={k}>
                <label className="block text-xs font-medium capitalize text-slate-700">
                  {k} Weight (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.aiDefaultWeights[k]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      aiDefaultWeights: {
                        ...form.aiDefaultWeights,
                        [k]: Number(e.target.value),
                      },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                />
              </div>
            ))}
          </div>
        </div>

        {/* SMTP & WhatsApp */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
              SMTP Email Configuration
            </h2>
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700">SMTP Host</label>
                  <input
                    value={form.smtpHost}
                    onChange={(e) => setForm({ ...form, smtpHost: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Port</label>
                  <input
                    type="number"
                    value={form.smtpPort}
                    onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Sender Name</label>
                  <input
                    value={form.smtpSenderName}
                    onChange={(e) => setForm({ ...form, smtpSenderName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Encryption</label>
                  <select
                    value={form.smtpEncryption}
                    onChange={(e) =>
                      setForm({ ...form, smtpEncryption: e.target.value as "TLS" | "SSL" })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="TLS">TLS (STARTTLS)</option>
                    <option value="SSL">SSL</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Sender Email</label>
                <input
                  type="email"
                  value={form.smtpSenderEmail}
                  onChange={(e) => setForm({ ...form, smtpSenderEmail: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
              WhatsApp Business & Compliance
            </h2>
            <div className="mt-4 space-y-4">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.whatsappEnabled}
                  onChange={(e) => setForm({ ...form, whatsappEnabled: e.target.checked })}
                  className="rounded border-slate-300 text-blue-700"
                />
                Enable WhatsApp Business Cloud API Alerts
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Phone Number ID
                  </label>
                  <input
                    value={form.whatsappPhoneNumberId}
                    onChange={(e) =>
                      setForm({ ...form, whatsappPhoneNumberId: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Business Account ID
                  </label>
                  <input
                    value={form.whatsappBusinessId}
                    onChange={(e) => setForm({ ...form, whatsappBusinessId: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.autoDuplicateCheck}
                  onChange={(e) => setForm({ ...form, autoDuplicateCheck: e.target.checked })}
                  className="rounded border-slate-300 text-blue-700"
                />
                Enforce automatic candidate duplicate detection by email & phone
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Candidate Consent Policy Notice
                </label>
                <textarea
                  rows={2}
                  value={form.candidateConsentNotice}
                  onChange={(e) =>
                    setForm({ ...form, candidateConsentNotice: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-800 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Backend Settings
          </button>
        </div>
      </form>
    </div>
  );
};
