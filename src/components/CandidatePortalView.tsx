import React, { useEffect, useState } from "react";
import { Briefcase, Check, Clock, Globe, Mail, UserCheck } from "lucide-react";
import type {
  CandidateProfile,
  CommunicationLog,
  JobApplication,
  JobRequisition,
} from "../types/recruitment";

interface CandidatePortalViewProps {
  applications: JobApplication[];
  candidates: CandidateProfile[];
  jobs: JobRequisition[];
  communications: CommunicationLog[];
  onOpenCareerSite: () => void;
  onAcceptOffer: (applicationId: string) => Promise<void>;
  onUpdateProfile: (updates: {
    expectedCtc?: string;
    noticePeriod?: string;
    location?: string;
    skills?: string[];
    summary?: string;
    resumeText?: string;
  }) => Promise<void>;
}

export const CandidatePortalView: React.FC<CandidatePortalViewProps> = ({
  applications,
  candidates,
  jobs,
  communications,
  onOpenCareerSite,
  onAcceptOffer,
  onUpdateProfile,
}) => {
  const myProfile = candidates[0] || null;
  const [editingProfile, setEditingProfile] = useState(false);
  const [location, setLocation] = useState(myProfile?.location || "");
  const [expectedCtc, setExpectedCtc] = useState(myProfile?.expectedCtc || "");
  const [noticePeriod, setNoticePeriod] = useState(myProfile?.noticePeriod || "");
  const [skillsText, setSkillsText] = useState(myProfile?.skills.join(", ") || "");
  const [summary, setSummary] = useState(myProfile?.summary || "");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (myProfile) {
      setLocation(myProfile.location);
      setExpectedCtc(myProfile.expectedCtc);
      setNoticePeriod(myProfile.noticePeriod);
      setSkillsText(myProfile.skills.join(", "));
      setSummary(myProfile.summary);
    }
  }, [myProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      location,
      expectedCtc,
      noticePeriod,
      skills: skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      summary,
      resumeText: summary,
    });
    setEditingProfile(false);
    setSavedMsg("Candidate profile saved.");
    setTimeout(() => setSavedMsg(null), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">Candidate Self-Service Portal</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            My Applications, Offers & Profile
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track live hiring stages, AI match scores, offer releases, confirmation emails, and keep your profile updated.
          </p>
        </div>
        <button
          onClick={onOpenCareerSite}
          className="btn-press inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Globe className="h-4 w-4" />
          Browse Open Jobs
        </button>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          <Check className="h-4 w-4 text-emerald-700" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Candidate Profile Card */}
      {myProfile && (
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-4 w-4 text-blue-700" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">{myProfile.fullName}</h2>
                <p className="text-xs text-slate-500">
                  {myProfile.email} · {myProfile.location} · {myProfile.totalExperienceYears} yrs exp
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditingProfile(!editingProfile)}
              className="btn-press rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {editingProfile ? "Cancel Edit" : "Update Profile & Resume"}
            </button>
          </div>

          {!editingProfile ? (
            <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
              <div>
                <span className="text-slate-500">Expected CTC & Notice</span>
                <div className="mt-1 font-medium text-slate-900">
                  {myProfile.expectedCtc} · {myProfile.noticePeriod}
                </div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Verified Skills</span>
                <div className="mt-1 text-slate-800">
                  {myProfile.skills.join(" · ") || "No skills listed"}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Current City</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Expected CTC</label>
                  <input
                    value={expectedCtc}
                    onChange={(e) => setExpectedCtc(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Notice Period</label>
                  <input
                    value={noticePeriod}
                    onChange={(e) => setNoticePeriod(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Skills (comma separated)
                </label>
                <input
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Profile & Resume Highlights
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn-press rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-800"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Tracked Applications */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Tracked Applications ({applications.length})
          </h2>
          <Briefcase className="h-4 w-4 text-slate-400" />
        </div>
        {applications.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            You have no active applications yet. Browse open positions to run an AI eligibility check and apply.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {applications.map((app) => {
              const job = jobs.find((j) => j.id === app.jobId);
              const cand = candidates.find((c) => c.id === app.candidateId);
              const latest = app.history[app.history.length - 1];
              return (
                <div key={app.id} className="p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="font-mono text-xs text-slate-500">
                        {job?.code} · AI Match{" "}
                        <span className="font-semibold text-blue-700 tabular-nums">
                          {app.aiMatchScore}%
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {job?.title || "Open Role"}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Applicant: {cand?.fullName} · {job?.location}
                      </p>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      <div className="text-sm font-semibold text-blue-700">{app.stage}</div>
                      <div className="inline-flex items-center gap-1 font-mono text-xs text-slate-500 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {app.updatedAt}
                      </div>
                      {app.stage === "Offer Released" && (
                        <button
                          type="button"
                          onClick={() => onAcceptOffer(app.id)}
                          className="btn-press rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-emerald-800 whitespace-nowrap"
                        >
                          Accept Offer
                        </button>
                      )}
                    </div>
                  </div>
                  {latest && (
                    <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      Latest update ({latest.actor}): {latest.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Candidate Emails & Notifications */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Confirmation Emails & Interview Alerts ({communications.length})
          </h2>
          <Mail className="h-4 w-4 text-slate-400" />
        </div>
        {communications.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No notifications received yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {communications.map((msg) => (
              <div key={msg.id} className="px-6 py-4 text-xs">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <span className="font-semibold text-slate-900">
                    {msg.channel} · {msg.subjectOrTemplate}
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {msg.status} · {msg.sentAt}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-slate-600">{msg.messageBody}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
