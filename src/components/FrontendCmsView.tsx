import React, { useEffect, useState } from "react";
import { Check, Globe, Loader2, Save } from "lucide-react";
import type { FrontendCmsConfig } from "../types/recruitment";

interface FrontendCmsViewProps {
  cms: FrontendCmsConfig;
  onSaveCms: (updated: FrontendCmsConfig) => Promise<void>;
  onPreviewPage: (path: string) => void;
}

export const FrontendCmsView: React.FC<FrontendCmsViewProps> = ({
  cms,
  onSaveCms,
  onPreviewPage,
}) => {
  const [form, setForm] = useState<FrontendCmsConfig>(cms);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setForm(cms);
  }, [cms]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    try {
      await onSaveCms(form);
      setSavedNotice("Frontend CMS changes saved and published to the live public website.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Frontend Website CMS
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Edit public website pages (Home, About, Clients, Contact, Jobs display) without code
            changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onPreviewPage("/")}
            className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 shadow-2xs transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Globe className="h-3.5 w-3.5 text-blue-700" />
            Preview Public Site
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <Check className="h-4 w-4 text-emerald-700" />
          <span>{savedNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Home Page Hero & Branding */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Home Page & Brand Identity
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Site Brand Title</label>
              <input
                value={form.brandTitle}
                onChange={(e) => setForm({ ...form, brandTitle: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Hero Eyebrow</label>
              <input
                value={form.heroEyebrow}
                onChange={(e) => setForm({ ...form, heroEyebrow: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Hero Headline</label>
              <input
                value={form.heroHeadline}
                onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Hero Subheadline</label>
              <textarea
                rows={2}
                value={form.heroSubheadline}
                onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Primary CTA Button Label
              </label>
              <input
                value={form.heroPrimaryCta}
                onChange={(e) => setForm({ ...form, heroPrimaryCta: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Section 2: About & Clients Page */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            About & Clients Pages
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">About Headline</label>
              <input
                value={form.aboutHeadline}
                onChange={(e) => setForm({ ...form, aboutHeadline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">About Story</label>
              <textarea
                rows={3}
                value={form.aboutStory}
                onChange={(e) => setForm({ ...form, aboutStory: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Clients Headline</label>
              <input
                value={form.clientsHeadline}
                onChange={(e) => setForm({ ...form, clientsHeadline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Clients Subheadline
              </label>
              <textarea
                rows={2}
                value={form.clientsSubheadline}
                onChange={(e) => setForm({ ...form, clientsSubheadline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Contact Info & Page Visibility */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Contact Details, Footer & Public Visibility
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Contact Email</label>
              <input
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Contact Phone</label>
              <input
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Office Address</label>
              <input
                value={form.contactAddress}
                onChange={(e) => setForm({ ...form, contactAddress: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Support Hours</label>
              <input
                value={form.contactHours}
                onChange={(e) => setForm({ ...form, contactHours: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Footer Legal Text</label>
              <input
                value={form.footerLegalText}
                onChange={(e) => setForm({ ...form, footerLegalText: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-6 border-t border-slate-100 pt-4 text-xs text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.showSalaryOnJobs}
                onChange={(e) => setForm({ ...form, showSalaryOnJobs: e.target.checked })}
                className="rounded border-slate-300 text-blue-700"
              />
              Display CTC / compensation ranges on public Jobs & Job Detail pages
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.showClientsPage}
                onChange={(e) => setForm({ ...form, showClientsPage: e.target.checked })}
                className="rounded border-slate-300 text-blue-700"
              />
              Show Clients navigation page on public website
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-800 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save & Publish Frontend CMS
          </button>
        </div>
      </form>
    </div>
  );
};
