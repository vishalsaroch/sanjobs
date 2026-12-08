export type UserRole =
  | "Super Admin"
  | "Company Owner"
  | "Company Admin"
  | "HR Manager"
  | "BDM"
  | "Account Manager"
  | "Recruitment Manager"
  | "Recruiter"
  | "Finance Manager"
  | "Client"
  | "Primary Vendor"
  | "Sub-vendor"
  | "Freelance Recruiter"
  | "Candidate";

export type LeadStage =
  | "New Lead"
  | "Contacted"
  | "Meeting Scheduled"
  | "Proposal Shared"
  | "Negotiation"
  | "Agreement Pending"
  | "Vendor Empanelled"
  | "Active Client"
  | "Inactive / Lost";

export type JobStatus =
  | "Draft"
  | "Pending Approval"
  | "Active"
  | "On Hold"
  | "Closed";

export type EmploymentType =
  | "FTE"
  | "Contract"
  | "C2C"
  | "C2H"
  | "Permanent"
  | "Temporary";

export type ApplicationStage =
  | "Application Received"
  | "Screening"
  | "Shortlisted"
  | "Submitted to Client"
  | "Client Review"
  | "Interview"
  | "Feedback"
  | "Selected"
  | "Offer Released"
  | "Offer Accepted"
  | "Joined"
  | "Rejected"
  | "On Hold";

export type SubscriptionBillingCycle = "Monthly" | "Quarterly" | "Annual";

export interface SubscriptionPlanConfig {
  id: string;
  plan: "Starter" | "Growth" | "Enterprise";
  targetAudience: string;
  monthlyPriceUsd: number;
  quarterlyPriceUsd: number;
  annualPriceUsd: number;
  seatLimit: number;
  aiTokenLimit: number;
  highlights: string[];
}

export interface SubscriptionInvoice {
  id: string;
  invoiceNumber: string;
  companyId: string;
  companyName: string;
  plan: "Starter" | "Growth" | "Enterprise";
  billingCycle: SubscriptionBillingCycle;
  periodStart: string;
  periodEnd: string;
  baseAmountUsd: number;
  gstAmountUsd: number;
  totalAmountUsd: number;
  status: "Paid" | "Due" | "Overdue";
  issuedAt: string;
  dueDate: string;
}

export interface VendorSettingsConfig {
  companyId: string;
  vendorKey: string;
  organizationName: string;
  tier: "Primary Vendor" | "Sub-vendor" | "Freelance Recruiter";
  gstin: string;
  panOrTaxId: string;
  payoutMethod: "Bank Transfer (NEFT/IMPS)" | "UPI Business" | "Wire / SWIFT";
  bankOrUpiDetails: string;
  billingCyclePreference: "Monthly" | "Per Placement (Net 15)" | "Per Placement (Net 30)";
  notifyNewJobs: boolean;
  notifyFeedback: boolean;
  notifyPayouts: boolean;
}

export interface CompanyTenant {
  id: string;
  name: string;
  slug: string;
  domain: string;
  industry: string;
  location: string;
  gstNumber: string;
  plan: "Starter" | "Growth" | "Enterprise";
  billingCycle: SubscriptionBillingCycle;
  subscriptionStart: string;
  subscriptionExpiry: string;
  autoRenew: boolean;
  seatLimit: number;
  cyclePriceUsd: number;
  status: "Active" | "Trial" | "Suspended";
  mrrUsd: number;
  activeUsers: number;
  aiTokensUsed: number;
  aiTokenLimit: number;
  careerHeadline: string;
  careerSubheadline: string;
}

export interface TeamMember {
  id: string;
  companyId: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  branch: string;
  monthlyTargetPlacements: number;
  placementsCompleted: number;
  status: "Active" | "Invited";
}

export interface ClientLead {
  id: string;
  companyId: string;
  clientName: string;
  industry: string;
  companySize: string;
  location: string;
  contactPerson: string;
  email: string;
  phone: string;
  gstNumber: string;
  commercialTerms: string;
  stage: LeadStage;
  estimatedAnnualValueInr: number;
  assignedBdm: string;
  agreementStatus: "Signed" | "Pending Review" | "Not Shared";
  lastFollowUp: string;
  notes: string;
}

export interface JobRequisition {
  id: string;
  companyId: string;
  code: string;
  clientId: string;
  clientName: string;
  title: string;
  department: string;
  category: "IT" | "Non-IT" | "BPO" | "Healthcare";
  employmentType: EmploymentType;
  status: JobStatus;
  experienceRange: string;
  ctcRange: string;
  location: string;
  positions: number;
  noticePeriod: string;
  mandatorySkills: string[];
  optionalSkills: string[];
  description: string;
  assignedRecruiter: string;
  sharedWithVendors: boolean;
  deadline: string;
  visibility: "Internal" | "Vendors" | "Public";
}

export interface CandidateProfile {
  id: string;
  companyId: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  currentRole: string;
  currentCompany: string;
  totalExperienceYears: number;
  currentCtc: string;
  expectedCtc: string;
  noticePeriod: string;
  skills: string[];
  education: string;
  source: "Career Site" | "Recruiter" | "Vendor" | "LinkedIn" | "AI Import";
  assignedRecruiter: string;
  summary: string;
  resumeText: string;
  createdAt: string;
}

export interface ApplicationLogEntry {
  stage: ApplicationStage;
  timestamp: string;
  actor: string;
  note: string;
}

export interface JobApplication {
  id: string;
  companyId: string;
  jobId: string;
  candidateId: string;
  stage: ApplicationStage;
  aiMatchScore: number;
  skillsScore: number;
  experienceScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  evidenceQuotes: string[];
  submittedBy: string;
  updatedAt: string;
  history: ApplicationLogEntry[];
}

export interface VendorPartner {
  id: string;
  companyId: string;
  name: string;
  tier: "Primary Vendor" | "Sub-vendor";
  contactName: string;
  email: string;
  commissionPercent: number;
  gstVerified: boolean;
  agreementSigned: boolean;
  sharedJobIds: string[];
  submissionsCount: number;
  selectionsCount: number;
  status: "Active" | "Onboarding";
}

export interface InvoiceRecord {
  id: string;
  companyId: string;
  invoiceNumber: string;
  type: "Client Invoice" | "Vendor Payout" | "Recruiter Commission";
  partyName: string;
  jobTitle: string;
  candidateName: string;
  baseAmountInr: number;
  gstAmountInr: number;
  totalAmountInr: number;
  commissionRule: string;
  status: "Issued" | "Paid" | "Overdue" | "Pending";
  dueDate: string;
}

export interface AuditEvent {
  id: string;
  companyId: string;
  actor: string;
  role: string;
  action: string;
  entity: string;
  timestamp: string;
}

export interface ParsedJdResult {
  jobTitle: string;
  department: string;
  category: "IT" | "Non-IT" | "BPO" | "Healthcare";
  experienceRange: string;
  mandatorySkills: string[];
  optionalSkills: string[];
  education: string;
  responsibilities: string[];
  location: string;
  ctcRange: string;
  employmentType: EmploymentType;
  noticePeriod: string;
  summary: string;
}

export interface ParsedResumeResult {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  currentRole: string;
  currentCompany: string;
  totalExperienceYears: number;
  technicalSkills: string[];
  nonTechnicalSkills: string[];
  education: string;
  certifications: string[];
  currentCtc: string;
  expectedCtc: string;
  noticePeriod: string;
  linkedinUrl: string;
  summary: string;
}

export interface AiMatchResult {
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  qualificationScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  evidenceQuotes: string[];
  potentialMismatches: string[];
  recommendation: string;
  aiSummary: string;
}

export interface AiInterviewGuide {
  technicalQuestions: { question: string; whatToLookFor: string }[];
  experienceQuestions: { question: string; followUp: string }[];
  hrQuestions: string[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  companyId: string;
  role: UserRole;
  baseRole: UserRole;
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

export interface FrontendCmsConfig {
  companyId: string;
  brandTitle: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCta: string;
  aboutHeadline: string;
  aboutStory: string;
  aboutMetrics: { label: string; value: string }[];
  clientsHeadline: string;
  clientsSubheadline: string;
  clientModels: { title: string; summary: string }[];
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  contactHours: string;
  footerLegalText: string;
  showSalaryOnJobs: boolean;
  showClientsPage: boolean;
}

export interface BackendSettingsConfig {
  companyId: string;
  defaultCurrency: "INR" | "USD";
  gstRatePercent: number;
  aiScreeningEnabled: boolean;
  aiDefaultWeights: {
    skills: number;
    experience: number;
    qualification: number;
    domain: number;
  };
  smtpHost: string;
  smtpPort: number;
  smtpSenderName: string;
  smtpSenderEmail: string;
  smtpEncryption: "TLS" | "SSL";
  whatsappEnabled: boolean;
  whatsappPhoneNumberId: string;
  whatsappBusinessId: string;
  autoDuplicateCheck: boolean;
  candidateConsentNotice: string;
}

export interface ContactInquiry {
  id: string;
  companyId: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  inquiryType: "Client Hiring" | "Vendor Partnership" | "General Support";
  message: string;
  createdAt: string;
  convertedClientId?: string;
}

export interface PublicEvaluationReport {
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  qualificationScore: number;
  eligible: boolean;
  eligibilityStatus: "Eligible" | "Not Eligible";
  eligibilityThreshold: number;
  matchingSkills: string[];
  missingSkills: string[];
  evidenceQuotes: string[];
  potentialMismatches: string[];
  recommendation: string;
  reportSummary: string;
  evaluationToken: string;
}

export interface EmailReceipt {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  status: "Sent" | "Delivered" | "Queued";
  deliveryMode: "SMTP" | "Platform Outbox";
  sentAt: string;
}

export interface RoleSnapshotPayload {
  role: UserRole;
  companyId: string;
  users: TeamMember[];
  jobs: JobRequisition[];
  clients: ClientLead[];
  candidates: CandidateProfile[];
  applications: JobApplication[];
  vendors: VendorPartner[];
  invoices: InvoiceRecord[];
  summary: {
    userCount: number;
    jobCount: number;
    clientCount: number;
    candidateCount: number;
    applicationCount: number;
    invoiceCount: number;
    totalFinanceInr: number;
  };
}

export interface WorkspacePayload {
  activeCompany: CompanyTenant;
  companies: CompanyTenant[];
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
  cms: FrontendCmsConfig;
  settings: BackendSettingsConfig;
  inquiries: ContactInquiry[];
  subscriptionPlans: SubscriptionPlanConfig[];
  subscriptionInvoices: SubscriptionInvoice[];
  vendorSettings?: VendorSettingsConfig;
}
