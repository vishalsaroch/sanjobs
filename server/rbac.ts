import type { UserRole } from "../src/types/recruitment";

export type Permission =
  | "dashboard.view"
  | "crm.view"
  | "crm.manage"
  | "jobs.view"
  | "jobs.manage"
  | "ai.use"
  | "ats.view"
  | "ats.manage"
  | "vendors.view"
  | "vendors.manage"
  | "finance.view"
  | "finance.manage"
  | "comms.view"
  | "comms.manage"
  | "client_portal.view"
  | "client_portal.act"
  | "vendor_portal.view"
  | "vendor_portal.submit"
  | "candidate_portal.view"
  | "cms.manage"
  | "settings.manage"
  | "admin.tenants"
  | "users.manage";

export const ALL_ROLES: UserRole[] = [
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

const ALL_INTERNAL_PERMISSIONS: Permission[] = [
  "dashboard.view",
  "crm.view",
  "crm.manage",
  "jobs.view",
  "jobs.manage",
  "ai.use",
  "ats.view",
  "ats.manage",
  "vendors.view",
  "vendors.manage",
  "finance.view",
  "finance.manage",
  "comms.view",
  "comms.manage",
  "client_portal.view",
  "client_portal.act",
  "vendor_portal.view",
  "vendor_portal.submit",
  "cms.manage",
  "settings.manage",
  "users.manage",
];

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  "Super Admin": [...ALL_INTERNAL_PERMISSIONS, "admin.tenants", "candidate_portal.view"],
  "Company Owner": [...ALL_INTERNAL_PERMISSIONS],
  "Company Admin": [...ALL_INTERNAL_PERMISSIONS],
  "HR Manager": [
    "dashboard.view",
    "jobs.view",
    "jobs.manage",
    "ai.use",
    "ats.view",
    "ats.manage",
    "comms.view",
    "comms.manage",
    "users.manage",
  ],
  BDM: [
    "dashboard.view",
    "crm.view",
    "crm.manage",
    "jobs.view",
    "comms.view",
    "comms.manage",
  ],
  "Account Manager": [
    "dashboard.view",
    "crm.view",
    "crm.manage",
    "jobs.view",
    "jobs.manage",
    "ats.view",
    "ats.manage",
    "comms.view",
    "comms.manage",
  ],
  "Recruitment Manager": [
    "dashboard.view",
    "jobs.view",
    "jobs.manage",
    "ai.use",
    "ats.view",
    "ats.manage",
    "vendors.view",
    "vendors.manage",
    "comms.view",
    "comms.manage",
  ],
  Recruiter: [
    "dashboard.view",
    "jobs.view",
    "ai.use",
    "ats.view",
    "ats.manage",
    "comms.view",
    "comms.manage",
  ],
  "Finance Manager": [
    "dashboard.view",
    "vendors.view",
    "finance.view",
    "finance.manage",
    "comms.view",
    "comms.manage",
  ],
  Client: ["dashboard.view", "client_portal.view", "client_portal.act", "jobs.view", "jobs.manage"],
  "Primary Vendor": ["dashboard.view", "vendor_portal.view", "vendor_portal.submit", "jobs.view"],
  "Sub-vendor": ["dashboard.view", "vendor_portal.view", "vendor_portal.submit", "jobs.view"],
  "Freelance Recruiter": ["dashboard.view", "vendor_portal.view", "vendor_portal.submit", "jobs.view"],
  Candidate: ["dashboard.view", "candidate_portal.view"],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
