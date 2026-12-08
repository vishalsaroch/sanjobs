import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  INITIAL_APPLICATIONS,
  INITIAL_AUDIT_EVENTS,
  INITIAL_CANDIDATES,
  INITIAL_CLIENTS,
  INITIAL_COMPANIES,
  INITIAL_INVOICES,
  INITIAL_JOBS,
  INITIAL_SUBSCRIPTION_INVOICES,
  INITIAL_SUBSCRIPTION_PLANS,
  INITIAL_TEAM,
  INITIAL_VENDORS,
} from "../src/data/seedData";
import type {
  AuditEvent,
  BackendSettingsConfig,
  CandidateProfile,
  ClientLead,
  CompanyTenant,
  ContactInquiry,
  FrontendCmsConfig,
  InvoiceRecord,
  JobApplication,
  JobRequisition,
  SubscriptionInvoice,
  SubscriptionPlanConfig,
  TeamMember,
  UserRole,
  VendorPartner,
  VendorSettingsConfig,
} from "../src/types/recruitment";

export interface UserAccountRecord {
  id: string;
  companyId: string;
  name: string;
  email: string;
  role: UserRole;
  baseRole: UserRole;
  passwordHash: string;
  department: string;
  status: "Active" | "Invited";
  createdAt: string;
}

export interface CommunicationLog {
  id: string;
  companyId: string;
  channel: "Email" | "WhatsApp";
  recipient: string;
  recipientType: "Candidate" | "Client" | "Vendor";
  subjectOrTemplate: string;
  messageBody: string;
  status: "Sent" | "Delivered" | "Queued";
  sentBy: string;
  sentAt: string;
}

export interface AutomationRule {
  id: string;
  companyId: string;
  name: string;
  triggerEvent:
    | "Application Received"
    | "Submitted to Client"
    | "Interview Scheduled"
    | "Candidate Selected"
    | "Candidate Joined";
  channel: "Email" | "WhatsApp" | "In-App + Invoice";
  targetRole: string;
  enabled: boolean;
  executionsCount: number;
}

export interface RecruitmentDatabase {
  adminClaimed: boolean;
  companies: CompanyTenant[];
  users: UserAccountRecord[];
  team: TeamMember[];
  clients: ClientLead[];
  jobs: JobRequisition[];
  candidates: CandidateProfile[];
  applications: JobApplication[];
  vendors: VendorPartner[];
  invoices: InvoiceRecord[];
  auditEvents: AuditEvent[];
  communications: CommunicationLog[];
  automations: AutomationRule[];
  cmsConfigs: FrontendCmsConfig[];
  backendSettings: BackendSettingsConfig[];
  contactInquiries: ContactInquiry[];
  subscriptionPlans: SubscriptionPlanConfig[];
  subscriptionInvoices: SubscriptionInvoice[];
  vendorSettingsList: VendorSettingsConfig[];
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "recruitment_os_db.json");

export function createDefaultCms(company: CompanyTenant): FrontendCmsConfig {
  return {
    companyId: company.id,
    brandTitle: company.name,
    heroEyebrow: `${company.industry} · ${company.location}`,
    heroHeadline: company.careerHeadline,
    heroSubheadline: company.careerSubheadline,
    heroPrimaryCta: "Explore Open Jobs",
    aboutHeadline: `Built for transparent, high-velocity hiring across ${company.location}`,
    aboutStory: `${company.name} operates a unified recruitment ecosystem connecting hiring managers, internal recruiters, empanelled staffing partners, and vetted specialists with verifiable AI matching and clean commercial terms.`,
    aboutMetrics: [
      { label: "Avg. Time to Shortlist", value: "38 hrs" },
      { label: "90-Day Retention Rate", value: "96.4%" },
      { label: "Empanelled Corporate Clients", value: "48+" },
      { label: "Verified Talent Network", value: "18,400+" },
    ],
    clientsHeadline: "Enterprise hiring models tailored for engineering, clinical, and operations teams",
    clientsSubheadline:
      "Every client engagement includes dedicated account management, GST-compliant invoicing, and live portal visibility into candidate shortlists.",
    clientModels: [
      {
        title: "Permanent & FTE Search",
        summary:
          "Success-fee contingency and retained search with 90-day replacement protection and evidence-backed candidate scorecards.",
      },
      {
        title: "Contract & C2C Staffing",
        summary:
          "Rapid deployment of vetted specialists with automated timesheet billing, vendor compliance, and monthly GST reconciliation.",
      },
      {
        title: "Vendor & Sub-Vendor RPO",
        summary:
          "Centralized requirement distribution across approved staffing partners with duplicate protection and transparent commission splits.",
      },
    ],
    contactEmail: `talent@${company.slug}.in`,
    contactPhone: "+91 80 4120 8800",
    contactAddress: `Level 9, Prestige Meridian Tower, ${company.location}`,
    contactHours: "Monday – Friday, 9:30 AM – 6:30 PM IST",
    footerLegalText: `${company.name} · GSTIN ${company.gstNumber} · Powered by Recruitment OS`,
    showSalaryOnJobs: true,
    showClientsPage: true,
  };
}

export function createDefaultSettings(companyId: string): BackendSettingsConfig {
  return {
    companyId,
    defaultCurrency: "INR",
    gstRatePercent: 18,
    aiScreeningEnabled: true,
    aiDefaultWeights: {
      skills: 45,
      experience: 30,
      qualification: 15,
      domain: 10,
    },
    smtpHost: "smtp.postmarkapp.com",
    smtpPort: 587,
    smtpSenderName: "Recruitment OS Talent Desk",
    smtpSenderEmail: "notifications@recruitmentos.in",
    smtpEncryption: "TLS",
    whatsappEnabled: true,
    whatsappPhoneNumberId: "109284710293841",
    whatsappBusinessId: "884120931029412",
    autoDuplicateCheck: true,
    candidateConsentNotice:
      "By submitting your profile, you consent to secure evaluation for open requisitions under company data retention policy.",
  };
}

export function createDefaultVendorSettings(
  companyId: string,
  tier: "Primary Vendor" | "Sub-vendor" | "Freelance Recruiter",
  vendorKey: string,
  orgName?: string
): VendorSettingsConfig {
  return {
    companyId,
    vendorKey,
    organizationName: orgName || `${tier} Desk`,
    tier,
    gstin: tier === "Freelance Recruiter" ? "Exempt (Individual PAN)" : "29AABCT8821K1Z4",
    panOrTaxId: "AABCT8821K",
    payoutMethod: tier === "Freelance Recruiter" ? "UPI Business" : "Bank Transfer (NEFT/IMPS)",
    bankOrUpiDetails:
      tier === "Freelance Recruiter"
        ? "kiran.talent@okicici"
        : "HDFC Bank · A/C •••• 4912 · IFSC HDFC0000142",
    billingCyclePreference:
      tier === "Freelance Recruiter" ? "Per Placement (Net 15)" : "Per Placement (Net 30)",
    notifyNewJobs: true,
    notifyFeedback: true,
    notifyPayouts: true,
  };
}

const INITIAL_COMMUNICATIONS: CommunicationLog[] = [
  {
    id: "comm_1",
    companyId: "comp_apex",
    channel: "WhatsApp",
    recipient: "Karthikeya Sharma (+91 98801 55210)",
    recipientType: "Candidate",
    subjectOrTemplate: "interview_reminder_v2",
    messageBody:
      "Hi Karthikeya, your Round 2 System Design interview with FinStack Cloud Systems is confirmed for Dec 10 at 11:00 AM IST.",
    status: "Delivered",
    sentBy: "Ananya Deshmukh",
    sentAt: "2026-12-07 15:00",
  },
  {
    id: "comm_2",
    companyId: "comp_apex",
    channel: "Email",
    recipient: "arvind.s@finstack.io",
    recipientType: "Client",
    subjectOrTemplate: "Candidate Shortlist: Staff Backend Engineer (REQ-2026-104)",
    messageBody:
      "Sharing verified profile and AI evaluation summary for Karthikeya Sharma (94% match).",
    status: "Sent",
    sentBy: "Ananya Deshmukh",
    sentAt: "2026-12-05 16:02",
  },
];

const INITIAL_AUTOMATIONS: AutomationRule[] = [
  {
    id: "auto_1",
    companyId: "comp_apex",
    name: "Auto-confirm Career Site Applications",
    triggerEvent: "Application Received",
    channel: "Email",
    targetRole: "Candidate",
    enabled: true,
    executionsCount: 28,
  },
  {
    id: "auto_2",
    companyId: "comp_apex",
    name: "WhatsApp Interview Reminder to Candidate",
    triggerEvent: "Interview Scheduled",
    channel: "WhatsApp",
    targetRole: "Candidate",
    enabled: true,
    executionsCount: 14,
  },
  {
    id: "auto_3",
    companyId: "comp_apex",
    name: "Trigger Placement Invoice Draft on Joining",
    triggerEvent: "Candidate Joined",
    channel: "In-App + Invoice",
    targetRole: "Finance Manager",
    enabled: true,
    executionsCount: 6,
  },
];

const INITIAL_INQUIRIES: ContactInquiry[] = [
  {
    id: "inq_1",
    companyId: "comp_apex",
    fullName: "Raghavendra Rao",
    companyName: "NovaPay Systems",
    email: "raghav@novapay.in",
    phone: "+91 98451 11902",
    inquiryType: "Client Hiring",
    message: "Looking to empanel an agency for 12 senior backend and SRE hires in Q1.",
    createdAt: "2026-12-07 10:45",
  },
];

function createSeedDatabase(): RecruitmentDatabase {
  return {
    adminClaimed: false,
    companies: INITIAL_COMPANIES,
    users: [],
    team: INITIAL_TEAM,
    clients: INITIAL_CLIENTS,
    jobs: INITIAL_JOBS,
    candidates: INITIAL_CANDIDATES,
    applications: INITIAL_APPLICATIONS,
    vendors: INITIAL_VENDORS,
    invoices: INITIAL_INVOICES,
    auditEvents: INITIAL_AUDIT_EVENTS,
    communications: INITIAL_COMMUNICATIONS,
    automations: INITIAL_AUTOMATIONS,
    cmsConfigs: INITIAL_COMPANIES.map((c) => createDefaultCms(c)),
    backendSettings: INITIAL_COMPANIES.map((c) => createDefaultSettings(c.id)),
    contactInquiries: INITIAL_INQUIRIES,
    subscriptionPlans: INITIAL_SUBSCRIPTION_PLANS,
    subscriptionInvoices: INITIAL_SUBSCRIPTION_INVOICES,
    vendorSettingsList: [
      createDefaultVendorSettings(
        "comp_apex",
        "Primary Vendor",
        "Primary Vendor",
        "TechBridge Staffing Solutions"
      ),
      createDefaultVendorSettings(
        "comp_apex",
        "Sub-vendor",
        "Sub-vendor",
        "Deccan Talent Associates"
      ),
      createDefaultVendorSettings(
        "comp_apex",
        "Freelance Recruiter",
        "Freelance Recruiter",
        "Kiran Kapoor Talent Desk"
      ),
    ],
  };
}

let cachedDb: RecruitmentDatabase | null = null;

export function loadDb(): RecruitmentDatabase {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<RecruitmentDatabase>;
      const seed = createSeedDatabase();
      const mergedCompanies = (parsed.companies?.length ? parsed.companies : seed.companies).map(
        (comp) => {
          const seedComp = seed.companies.find((s) => s.id === comp.id);
          return {
            ...comp,
            billingCycle: comp.billingCycle || seedComp?.billingCycle || "Monthly",
            subscriptionStart:
              comp.subscriptionStart || seedComp?.subscriptionStart || "2026-01-01",
            subscriptionExpiry:
              comp.subscriptionExpiry || seedComp?.subscriptionExpiry || "2026-12-31",
            autoRenew: comp.autoRenew ?? seedComp?.autoRenew ?? true,
            seatLimit: comp.seatLimit || seedComp?.seatLimit || 25,
            cyclePriceUsd: comp.cyclePriceUsd || seedComp?.cyclePriceUsd || comp.mrrUsd || 690,
          };
        }
      );
      cachedDb = {
        ...seed,
        ...parsed,
        companies: mergedCompanies,
        cmsConfigs: parsed.cmsConfigs?.length ? parsed.cmsConfigs : seed.cmsConfigs,
        backendSettings: parsed.backendSettings?.length
          ? parsed.backendSettings
          : seed.backendSettings,
        contactInquiries: parsed.contactInquiries ?? seed.contactInquiries,
        subscriptionPlans: parsed.subscriptionPlans?.length
          ? parsed.subscriptionPlans
          : seed.subscriptionPlans,
        subscriptionInvoices: parsed.subscriptionInvoices?.length
          ? parsed.subscriptionInvoices
          : seed.subscriptionInvoices,
        vendorSettingsList: parsed.vendorSettingsList?.length
          ? parsed.vendorSettingsList
          : seed.vendorSettingsList,
      };
      return cachedDb;
    } catch {
      cachedDb = createSeedDatabase();
      saveDb(cachedDb);
      return cachedDb;
    }
  }
  cachedDb = createSeedDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: RecruitmentDatabase): void {
  cachedDb = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_FILE);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}
