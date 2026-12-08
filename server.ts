import express, { type NextFunction, type Request, type Response } from "express";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import nodemailer from "nodemailer";
import { GoogleGenAI, Type } from "@google/genai";
import { ALL_ROLES, ROLE_PERMISSIONS, hasPermission, type Permission } from "./server/rbac";
import {
  createDefaultCms,
  createDefaultSettings,
  createDefaultVendorSettings,
  hashPassword,
  loadDb,
  saveDb,
  verifyPassword,
  type AutomationRule,
  type CommunicationLog,
  type RecruitmentDatabase,
  type UserAccountRecord,
} from "./server/store";
import type {
  ApplicationStage,
  BackendSettingsConfig,
  CandidateProfile,
  ClientLead,
  CompanyTenant,
  ContactInquiry,
  EmailReceipt,
  FrontendCmsConfig,
  InvoiceRecord,
  JobApplication,
  JobRequisition,
  JobStatus,
  LeadStage,
  PublicEvaluationReport,
  RoleSnapshotPayload,
  SubscriptionBillingCycle,
  SubscriptionInvoice,
  UserRole,
  VendorPartner,
  VendorSettingsConfig,
} from "./src/types/recruitment";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

// Ephemeral random signing key fallback when SESSION_SECRET is unset
const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

interface SessionPayload {
  userId: string;
  name: string;
  email: string;
  companyId: string;
  role: UserRole;
  baseRole: UserRole;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  session?: SessionPayload;
}

function signToken(payload: Omit<SessionPayload, "exp">): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Session expired or invalid." });
    return;
  }
  req.session = payload;
  next();
}

function requirePermission(permission: Permission) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.session) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (!hasPermission(req.session.role, permission)) {
      res.status(403).json({
        error: `Role "${req.session.role}" does not have permission "${permission}".`,
      });
      return;
    }
    next();
  };
}

function appendAudit(
  companyId: string,
  session: SessionPayload,
  action: string,
  entity: string
) {
  const db = loadDb();
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  db.auditEvents.unshift({
    id: `aud_${Date.now()}`,
    companyId,
    actor: session.name,
    role: session.role,
    action,
    entity,
    timestamp: now,
  });
  saveDb(db);
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function generateWithRetry(
  ai: ReturnType<typeof getGeminiClient>,
  params: Parameters<ReturnType<typeof getGeminiClient>["models"]["generateContent"]>[0]
) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt === 0 && (msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("429"))) {
        await new Promise((resolve) => setTimeout(resolve, 900));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

interface EvaluationTokenPayload {
  companyId: string;
  jobId: string;
  email: string;
  report: Omit<PublicEvaluationReport, "evaluationToken">;
  exp: number;
}

function signEvaluationToken(payload: Omit<EvaluationTokenPayload, "exp">): string {
  const fullPayload: EvaluationTokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 30,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyEvaluationToken(token: string): EvaluationTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as EvaluationTokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function incrementCompanyAiTokens(db: RecruitmentDatabase, companyId: string, tokens: number) {
  const comp = db.companies.find((c) => c.id === companyId);
  if (comp) {
    comp.aiTokensUsed += tokens;
  }
}

async function sendTransactionalEmail(params: {
  db: RecruitmentDatabase;
  companyId: string;
  toEmail: string;
  recipientType: "Candidate" | "Client" | "Vendor";
  subject: string;
  body: string;
  sentBy: string;
}): Promise<EmailReceipt> {
  const { db, companyId, toEmail, recipientType, subject, body, sentBy } = params;
  const settings =
    db.backendSettings.find((s) => s.companyId === companyId) ||
    createDefaultSettings(companyId);
  const fromAddress = `${settings.smtpSenderName} <${settings.smtpSenderEmail}>`;
  const sentAt = new Date().toISOString().slice(0, 16).replace("T", " ");
  let deliveryMode: "SMTP" | "Platform Outbox" = "Platform Outbox";
  let status: "Sent" | "Delivered" | "Queued" = "Sent";

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  if (smtpUser && smtpPass && settings.smtpHost) {
    try {
      const transporter = nodemailer.createTransport({
        host: settings.smtpHost,
        port: Number(settings.smtpPort) || 587,
        secure: settings.smtpEncryption === "SSL",
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: fromAddress,
        to: toEmail,
        subject,
        text: body,
      });
      deliveryMode = "SMTP";
      status = "Delivered";
    } catch (err) {
      console.warn("SMTP send fallback to Platform Outbox:", err instanceof Error ? err.message : err);
      deliveryMode = "Platform Outbox";
      status = "Sent";
    }
  }

  const commId = `comm_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  db.communications.unshift({
    id: commId,
    companyId,
    channel: "Email",
    recipient: toEmail,
    recipientType,
    subjectOrTemplate: subject,
    messageBody: body,
    status,
    sentBy,
    sentAt,
  });

  return {
    id: commId,
    from: fromAddress,
    to: toEmail,
    subject,
    body,
    status,
    deliveryMode,
    sentAt,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "recruitment-os" });
  });

  // ============================================================================
  // PUBLIC AUTH & CAREER PORTAL ROUTES
  // ============================================================================

  app.get("/api/auth/status", (_req, res) => {
    const db = loadDb();
    res.json({
      claimed: db.adminClaimed || Boolean(process.env.ADMIN_PASSCODE),
      hasEnvPasscode: Boolean(process.env.ADMIN_PASSCODE),
      publicCompanies: db.companies.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        domain: c.domain,
        industry: c.industry,
        location: c.location,
      })),
    });
  });

  app.post("/api/auth/claim-admin", (req, res) => {
    const db = loadDb();
    if (db.adminClaimed || process.env.ADMIN_PASSCODE) {
      res.status(403).json({ error: "Workspace admin has already been claimed." });
      return;
    }
    const { name, email, password, companyId } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      companyId?: string;
    };
    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      res.status(400).json({ error: "Name, valid email, and password (min 6 chars) are required." });
      return;
    }

    const targetCompany =
      db.companies.find((c) => c.id === companyId) || db.companies[0];

    const newUser: UserAccountRecord = {
      id: `usr_${Date.now()}`,
      companyId: targetCompany.id,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: "Super Admin",
      baseRole: "Super Admin",
      passwordHash: hashPassword(password),
      department: "Executive",
      status: "Active",
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    db.adminClaimed = true;
    saveDb(db);

    const token = signToken({
      userId: newUser.id,
      name: newUser.name,
      email: newUser.email,
      companyId: newUser.companyId,
      role: newUser.role,
      baseRole: newUser.baseRole,
    });

    res.json({
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        companyId: newUser.companyId,
        role: newUser.role,
        baseRole: newUser.baseRole,
      },
      permissions: ROLE_PERMISSIONS[newUser.role],
    });
  });

  app.post("/api/auth/register", (req, res) => {
    const db = loadDb();
    const { companyName, industry, location, gstNumber, ownerName, email, password } = req.body as {
      companyName?: string;
      industry?: string;
      location?: string;
      gstNumber?: string;
      ownerName?: string;
      email?: string;
      password?: string;
    };

    if (!companyName?.trim() || !ownerName?.trim() || !email?.trim() || !password || password.length < 6) {
      res.status(400).json({
        error: "Company name, owner name, email, and password (min 6 chars) are required.",
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email === normalizedEmail)) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const slug = companyName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    const todayIso = new Date().toISOString().slice(0, 10);
    const nextMonthDate = new Date();
    nextMonthDate.setMonth(nextMonthDate.getMonth() + 1);
    const newCompany: CompanyTenant = {
      id: `comp_${Date.now()}`,
      name: companyName.trim(),
      slug,
      domain: `careers.${slug}.in`,
      industry: industry?.trim() || "Staffing & Executive Search",
      location: location?.trim() || "Bengaluru, India",
      gstNumber: gstNumber?.trim() || "29AABCR0000M1Z5",
      plan: "Growth",
      billingCycle: "Monthly",
      subscriptionStart: todayIso,
      subscriptionExpiry: nextMonthDate.toISOString().slice(0, 10),
      autoRenew: true,
      seatLimit: 25,
      cyclePriceUsd: 690,
      status: "Active",
      mrrUsd: 690,
      activeUsers: 1,
      aiTokensUsed: 0,
      aiTokenLimit: 600000,
      careerHeadline: `Careers at ${companyName.trim()}`,
      careerSubheadline: `Join our partner clients and build high-impact teams through ${companyName.trim()}.`,
    };

    const ownerUser: UserAccountRecord = {
      id: `usr_${Date.now()}`,
      companyId: newCompany.id,
      name: ownerName.trim(),
      email: normalizedEmail,
      role: "Company Owner",
      baseRole: "Company Owner",
      passwordHash: hashPassword(password),
      department: "Executive",
      status: "Active",
      createdAt: new Date().toISOString(),
    };

    db.companies.push(newCompany);
    db.cmsConfigs.push(createDefaultCms(newCompany));
    db.backendSettings.push(createDefaultSettings(newCompany.id));
    db.users.push(ownerUser);
    db.team.push({
      id: ownerUser.id,
      companyId: newCompany.id,
      name: ownerUser.name,
      email: ownerUser.email,
      role: "Company Owner",
      department: "Executive",
      branch: newCompany.location,
      monthlyTargetPlacements: 4,
      placementsCompleted: 0,
      status: "Active",
    });
    db.adminClaimed = true;
    saveDb(db);

    const token = signToken({
      userId: ownerUser.id,
      name: ownerUser.name,
      email: ownerUser.email,
      companyId: newCompany.id,
      role: "Company Owner",
      baseRole: "Company Owner",
    });

    res.status(201).json({
      token,
      user: {
        id: ownerUser.id,
        name: ownerUser.name,
        email: ownerUser.email,
        companyId: newCompany.id,
        role: "Company Owner",
        baseRole: "Company Owner",
      },
      permissions: ROLE_PERMISSIONS["Company Owner"],
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const db = loadDb();
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email?.trim() || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const envPasscode = process.env.ADMIN_PASSCODE;

    if (envPasscode && password === envPasscode) {
      const targetCompany = db.companies[0];
      const existing = db.users.find((u) => u.email === normalizedEmail);
      const role: UserRole = existing?.role || "Super Admin";
      const token = signToken({
        userId: existing?.id || "usr_env_admin",
        name: existing?.name || "Platform Admin",
        email: normalizedEmail,
        companyId: existing?.companyId || targetCompany.id,
        role,
        baseRole: role,
      });
      res.json({
        token,
        user: {
          id: existing?.id || "usr_env_admin",
          name: existing?.name || "Platform Admin",
          email: normalizedEmail,
          companyId: existing?.companyId || targetCompany.id,
          role,
          baseRole: role,
        },
        permissions: ROLE_PERMISSIONS[role],
      });
      return;
    }

    const user = db.users.find((u) => u.email === normalizedEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const token = signToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      companyId: user.companyId,
      role: user.role,
      baseRole: user.baseRole,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        companyId: user.companyId,
        role: user.role,
        baseRole: user.baseRole,
      },
      permissions: ROLE_PERMISSIONS[user.role],
    });
  });

  app.post("/api/auth/switch-role", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const session = req.session!;
    if (session.baseRole !== "Super Admin" && session.baseRole !== "Company Owner") {
      res.status(403).json({
        error: "Only Super Admin or Company Owner accounts may preview other roles.",
      });
      return;
    }

    const { role, companyId } = req.body as { role?: UserRole; companyId?: string };
    const nextRole = role && ALL_ROLES.includes(role) ? role : session.role;
    const db = loadDb();

    let nextCompanyId = session.companyId;
    if (companyId && session.baseRole === "Super Admin") {
      if (db.companies.some((c) => c.id === companyId)) {
        nextCompanyId = companyId;
      }
    }

    const token = signToken({
      userId: session.userId,
      name: session.name,
      email: session.email,
      companyId: nextCompanyId,
      role: nextRole,
      baseRole: session.baseRole,
    });

    res.json({
      token,
      user: {
        id: session.userId,
        name: session.name,
        email: session.email,
        companyId: nextCompanyId,
        role: nextRole,
        baseRole: session.baseRole,
      },
      permissions: ROLE_PERMISSIONS[nextRole],
    });
  });

  app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const session = req.session!;
    res.json({
      user: {
        id: session.userId,
        name: session.name,
        email: session.email,
        companyId: session.companyId,
        role: session.role,
        baseRole: session.baseRole,
      },
      permissions: ROLE_PERMISSIONS[session.role],
    });
  });

  // Candidate Self-Service Sign-Up
  app.post("/api/auth/signup-candidate", (req, res) => {
    const db = loadDb();
    const { name, email, password, location, skills, companyId } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      location?: string;
      skills?: string[];
      companyId?: string;
    };

    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      res.status(400).json({ error: "Name, valid email, and password (min 6 chars) are required." });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email === normalizedEmail)) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const targetCompany =
      db.companies.find((c) => c.id === companyId) || db.companies[0];

    const userId = `usr_${Date.now()}`;
    const user: UserAccountRecord = {
      id: userId,
      companyId: targetCompany.id,
      name: name.trim(),
      email: normalizedEmail,
      role: "Candidate",
      baseRole: "Candidate",
      passwordHash: hashPassword(password),
      department: "Candidate",
      status: "Active",
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);

    if (!db.candidates.some((c) => c.companyId === targetCompany.id && c.email.toLowerCase() === normalizedEmail)) {
      db.candidates.unshift({
        id: `cand_${Date.now()}`,
        companyId: targetCompany.id,
        fullName: name.trim(),
        email: normalizedEmail,
        phone: "Not provided",
        location: location?.trim() || targetCompany.location,
        currentRole: "Candidate",
        currentCompany: "Open to opportunities",
        totalExperienceYears: 2,
        currentCtc: "Not specified",
        expectedCtc: "As per market",
        noticePeriod: "30 days",
        skills: Array.isArray(skills) ? skills : [],
        education: "Verified on signup",
        source: "Career Site",
        assignedRecruiter: "Ananya Deshmukh",
        summary: "Registered via public candidate sign-up portal.",
        resumeText: "",
        createdAt: new Date().toISOString().slice(0, 10),
      });
    }

    saveDb(db);
    const token = signToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      companyId: user.companyId,
      role: "Candidate",
      baseRole: "Candidate",
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        companyId: user.companyId,
        role: "Candidate",
        baseRole: "Candidate",
      },
      permissions: ROLE_PERMISSIONS["Candidate"],
    });
  });

  // Public Website CMS + Jobs + Clients + Contact API
  app.get("/api/public/site", (req, res) => {
    const db = loadDb();
    const slug = typeof req.query.slug === "string" ? req.query.slug : undefined;
    const company =
      (slug ? db.companies.find((c) => c.slug === slug) : undefined) || db.companies[0];
    const cms =
      db.cmsConfigs.find((c) => c.companyId === company.id) || createDefaultCms(company);
    const settings =
      db.backendSettings.find((s) => s.companyId === company.id) ||
      createDefaultSettings(company.id);
    const publicJobs = db.jobs.filter(
      (j) =>
        j.companyId === company.id &&
        j.status === "Active" &&
        j.visibility === "Public"
    );
    const activeClients = db.clients
      .filter((cl) => cl.companyId === company.id && cl.stage === "Active Client")
      .map((cl) => ({
        id: cl.id,
        clientName: cl.clientName,
        industry: cl.industry,
        location: cl.location,
        companySize: cl.companySize,
      }));
    res.json({
      company,
      cms,
      jobs: publicJobs,
      clients: activeClients,
      publicSettings: {
        aiScreeningEnabled: settings.aiScreeningEnabled,
        candidateConsentNotice: settings.candidateConsentNotice,
      },
    });
  });

  app.get("/api/public/jobs/:code", (req, res) => {
    const db = loadDb();
    const job = db.jobs.find(
      (j) =>
        (j.code.toLowerCase() === req.params.code.toLowerCase() || j.id === req.params.code) &&
        j.status === "Active" &&
        j.visibility === "Public"
    );
    if (!job) {
      res.status(404).json({ error: "Job requisition not found or closed." });
      return;
    }
    const company = db.companies.find((c) => c.id === job.companyId) || db.companies[0];
    const cms =
      db.cmsConfigs.find((c) => c.companyId === company.id) || createDefaultCms(company);
    const settings =
      db.backendSettings.find((s) => s.companyId === company.id) ||
      createDefaultSettings(company.id);

    const jobSkillsLower = new Set(
      [...job.mandatorySkills, ...job.optionalSkills].map((s) => s.toLowerCase())
    );
    const relatedJobs = db.jobs
      .filter(
        (candidateJob) =>
          candidateJob.id !== job.id &&
          candidateJob.companyId === company.id &&
          candidateJob.status === "Active" &&
          candidateJob.visibility === "Public"
      )
      .map((candidateJob) => {
        const overlap = [...candidateJob.mandatorySkills, ...candidateJob.optionalSkills].filter(
          (s) => jobSkillsLower.has(s.toLowerCase())
        ).length;
        const score =
          overlap * 3 +
          (candidateJob.category === job.category ? 2 : 0) +
          (candidateJob.location.split(" ")[0].toLowerCase() ===
          job.location.split(" ")[0].toLowerCase()
            ? 1
            : 0);
        return { job: candidateJob, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((item) => item.job);

    res.json({
      company,
      cms,
      job,
      relatedJobs,
      publicSettings: {
        aiScreeningEnabled: settings.aiScreeningEnabled,
        candidateConsentNotice: settings.candidateConsentNotice,
      },
    });
  });

  app.post("/api/public/contact", (req, res) => {
    const db = loadDb();
    const { companyId, fullName, companyName, email, phone, inquiryType, message } =
      req.body as Partial<ContactInquiry>;
    if (!fullName?.trim() || !email?.trim() || !message?.trim()) {
      res.status(400).json({ error: "Name, email, and message are required." });
      return;
    }
    const targetCompany =
      db.companies.find((c) => c.id === companyId) || db.companies[0];
    const now = new Date().toISOString().slice(0, 16).replace("T", " ");
    const inquiry: ContactInquiry = {
      id: `inq_${Date.now()}`,
      companyId: targetCompany.id,
      fullName: fullName.trim(),
      companyName: companyName?.trim() || "Direct Inquiry",
      email: email.trim(),
      phone: phone?.trim() || "Not provided",
      inquiryType: inquiryType || "Client Hiring",
      message: message.trim(),
      createdAt: now,
    };
    db.contactInquiries.unshift(inquiry);
    db.auditEvents.unshift({
      id: `aud_${Date.now()}`,
      companyId: targetCompany.id,
      actor: inquiry.fullName,
      role: "Website Visitor",
      action: `Submitted ${inquiry.inquiryType} inquiry`,
      entity: inquiry.companyName,
      timestamp: now,
    });
    saveDb(db);
    res.status(201).json({ data: inquiry });
  });

  // Public Career Portal API (no login required, strictly public tenant jobs)
  app.get("/api/public/careers/:slug", (req, res) => {
    const db = loadDb();
    const company =
      db.companies.find((c) => c.slug === req.params.slug) || db.companies[0];
    const publicJobs = db.jobs.filter(
      (j) =>
        j.companyId === company.id &&
        j.status === "Active" &&
        j.visibility === "Public"
    );
    res.json({ company, jobs: publicJobs });
  });

  // Step 1: AI Resume Match & Eligibility Report before submission
  app.post("/api/public/careers/:slug/evaluate", async (req, res) => {
    try {
      const db = loadDb();
      const company = db.companies.find((c) => c.slug === req.params.slug);
      if (!company) {
        res.status(404).json({ error: "Company career site not found." });
        return;
      }

      const {
        jobId,
        fullName,
        email,
        phone,
        location,
        totalExperienceYears,
        currentCtc,
        expectedCtc,
        noticePeriod,
        skills,
        resumeText,
        resumeFileBase64,
        resumeFileMimeType,
        resumeFileName,
      } = req.body as {
        jobId?: string;
        fullName?: string;
        email?: string;
        phone?: string;
        location?: string;
        totalExperienceYears?: number;
        currentCtc?: string;
        expectedCtc?: string;
        noticePeriod?: string;
        skills?: string[];
        resumeText?: string;
        resumeFileBase64?: string;
        resumeFileMimeType?: string;
        resumeFileName?: string;
      };

      const job = db.jobs.find(
        (j) =>
          j.id === jobId &&
          j.companyId === company.id &&
          j.status === "Active" &&
          j.visibility === "Public"
      );
      if (!job || !fullName?.trim() || !email?.trim()) {
        res.status(400).json({ error: "Valid active job, full name, and email are required." });
        return;
      }

      if (!resumeText?.trim() && !resumeFileBase64) {
        res.status(400).json({
          error: "Please upload a resume file or provide your resume summary/highlights for AI JD matching.",
        });
        return;
      }

      const settings =
        db.backendSettings.find((s) => s.companyId === company.id) ||
        createDefaultSettings(company.id);

      const normalizedEmail = email.trim().toLowerCase();
      if (settings.autoDuplicateCheck) {
        const existingCand = db.candidates.find(
          (c) => c.companyId === company.id && c.email.toLowerCase() === normalizedEmail
        );
        if (
          existingCand &&
          db.applications.some(
            (a) =>
              a.companyId === company.id &&
              a.jobId === job.id &&
              a.candidateId === existingCand.id
          )
        ) {
          res.status(409).json({
            error: "An application with this email already exists for this requisition.",
          });
          return;
        }
      }

      const ELIGIBILITY_THRESHOLD = 60;
      const weights = settings.aiDefaultWeights;
      const promptText = `Evaluate this candidate profile & resume against the target Job Description using tenant weights: Skills ${weights.skills}%, Experience ${weights.experience}%, Qualification ${weights.qualification}%, Domain ${weights.domain}%.
Determine objectively whether the candidate is eligible for submission (overallScore >= ${ELIGIBILITY_THRESHOLD} AND core mandatory skills/experience fit without fatal mismatches).

TARGET JOB DESCRIPTION:
Code: ${job.code}
Title: ${job.title}
Department: ${job.department} (${job.category})
Experience Required: ${job.experienceRange}
Mandatory Skills: ${job.mandatorySkills.join(", ")}
Optional Skills: ${job.optionalSkills.join(", ")}
Location: ${job.location}
Compensation Range: ${job.ctcRange}
Notice Period Expectation: ${job.noticePeriod}
Description: ${job.description}

CANDIDATE FORM PROFILE:
Full Name: ${fullName.trim()}
Email: ${normalizedEmail}
Location: ${location || "Not specified"}
Years of Experience: ${Number(totalExperienceYears) || 0}
Current CTC: ${currentCtc || "Not specified"}
Expected CTC: ${expectedCtc || "Not specified"}
Notice Period: ${noticePeriod || "Not specified"}
Declared Skills: ${(Array.isArray(skills) ? skills : []).join(", ")}
Uploaded File: ${resumeFileName || "None"}

RESUME CONTENT:
${resumeText?.trim() || "(See attached resume document)"}`;

      const allowedMimes = ["application/pdf", "text/plain", "text/markdown"];
      const contentParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (
        resumeFileBase64 &&
        resumeFileMimeType &&
        allowedMimes.includes(resumeFileMimeType) &&
        resumeFileBase64.length <= 4 * 1024 * 1024
      ) {
        contentParts.push({
          inlineData: {
            mimeType: resumeFileMimeType,
            data: resumeFileBase64,
          },
        });
      }
      contentParts.push({ text: promptText });

      const ai = getGeminiClient();
      const response = await generateWithRetry(ai, {
        model: "gemini-4-hydrogen",
        contents: contentParts.length > 1 ? { parts: contentParts } : promptText,
        config: {
          systemInstruction:
            "You are an objective enterprise ATS resume-to-JD eligibility evaluator. Base scores strictly on concrete skill, experience, and domain evidence in the resume and form profile. Never fabricate skills or experience not present.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: { type: Type.NUMBER },
              skillsScore: { type: Type.NUMBER },
              experienceScore: { type: Type.NUMBER },
              qualificationScore: { type: Type.NUMBER },
              matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              evidenceQuotes: { type: Type.ARRAY, items: { type: Type.STRING } },
              potentialMismatches: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendation: { type: Type.STRING },
              reportSummary: { type: Type.STRING },
            },
            required: [
              "overallScore",
              "skillsScore",
              "experienceScore",
              "qualificationScore",
              "matchingSkills",
              "missingSkills",
              "evidenceQuotes",
              "potentialMismatches",
              "recommendation",
              "reportSummary",
            ],
          },
        },
      });

      const parsed = JSON.parse(response.text || "{}") as {
        overallScore: number;
        skillsScore: number;
        experienceScore: number;
        qualificationScore: number;
        matchingSkills: string[];
        missingSkills: string[];
        evidenceQuotes: string[];
        potentialMismatches: string[];
        recommendation: string;
        reportSummary: string;
      };

      const overallScore = Math.max(0, Math.min(100, Math.round(Number(parsed.overallScore) || 0)));
      const skillsScore = Math.max(0, Math.min(100, Math.round(Number(parsed.skillsScore) || 0)));
      const experienceScore = Math.max(
        0,
        Math.min(100, Math.round(Number(parsed.experienceScore) || 0))
      );
      const qualificationScore = Math.max(
        0,
        Math.min(100, Math.round(Number(parsed.qualificationScore) || 0))
      );
      const eligible = overallScore >= ELIGIBILITY_THRESHOLD;
      const eligibilityStatus: "Eligible" | "Not Eligible" = eligible
        ? "Eligible"
        : "Not Eligible";

      const reportBody: Omit<PublicEvaluationReport, "evaluationToken"> = {
        overallScore,
        skillsScore,
        experienceScore,
        qualificationScore,
        eligible,
        eligibilityStatus,
        eligibilityThreshold: ELIGIBILITY_THRESHOLD,
        matchingSkills: Array.isArray(parsed.matchingSkills) ? parsed.matchingSkills : [],
        missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [],
        evidenceQuotes: Array.isArray(parsed.evidenceQuotes) ? parsed.evidenceQuotes : [],
        potentialMismatches: Array.isArray(parsed.potentialMismatches)
          ? parsed.potentialMismatches
          : [],
        recommendation:
          parsed.recommendation || (eligible ? "Eligible for ATS Shortlisting" : "Below JD Threshold"),
        reportSummary: parsed.reportSummary || "",
      };

      const evaluationToken = signEvaluationToken({
        companyId: company.id,
        jobId: job.id,
        email: normalizedEmail,
        report: reportBody,
      });

      incrementCompanyAiTokens(db, company.id, 1400);
      saveDb(db);

      res.json({
        data: {
          ...reportBody,
          evaluationToken,
        } satisfies PublicEvaluationReport,
      });
    } catch (error) {
      const raw =
        error instanceof Error ? error.message : "Failed to run AI resume eligibility check.";
      const isTransient = raw.includes("503") || raw.includes("UNAVAILABLE") || raw.includes("429");
      res.status(isTransient ? 503 : 500).json({
        error: isTransient
          ? "AI screening service is momentarily busy. Please click Check AI Resume Match & Eligibility again in a few seconds."
          : raw,
      });
    }
  });

  // Step 2: Conditional Submission (only if AI Evaluation verifies Eligible) + Email Candidate
  app.post("/api/public/careers/:slug/apply", async (req, res) => {
    const db = loadDb();
    const company = db.companies.find((c) => c.slug === req.params.slug);
    if (!company) {
      res.status(404).json({ error: "Company career site not found." });
      return;
    }

    const {
      jobId,
      fullName,
      email,
      phone,
      location,
      totalExperienceYears,
      currentCtc,
      expectedCtc,
      noticePeriod,
      skills,
      summary,
      evaluationToken,
    } = req.body as {
      jobId?: string;
      fullName?: string;
      email?: string;
      phone?: string;
      location?: string;
      totalExperienceYears?: number;
      currentCtc?: string;
      expectedCtc?: string;
      noticePeriod?: string;
      skills?: string[];
      summary?: string;
      evaluationToken?: string;
    };

    const job = db.jobs.find(
      (j) => j.id === jobId && j.companyId === company.id && j.status === "Active"
    );
    if (!job || !fullName?.trim() || !email?.trim()) {
      res.status(400).json({ error: "Valid job, full name, and email are required." });
      return;
    }

    if (!evaluationToken) {
      res.status(400).json({
        error: "Please run AI Resume Match & Eligibility Check before submitting your profile.",
      });
      return;
    }

    const verifiedEval = verifyEvaluationToken(evaluationToken);
    const normalizedEmail = email.trim().toLowerCase();
    if (
      !verifiedEval ||
      verifiedEval.companyId !== company.id ||
      verifiedEval.jobId !== job.id ||
      verifiedEval.email !== normalizedEmail
    ) {
      res.status(403).json({
        error: "AI eligibility report expired or does not match applicant email. Please re-run AI Match.",
      });
      return;
    }

    if (!verifiedEval.report.eligible) {
      res.status(403).json({
        error: `Profile scored ${verifiedEval.report.overallScore}% (minimum ${verifiedEval.report.eligibilityThreshold}% required). Only eligible profiles can be submitted for this role.`,
      });
      return;
    }

    const settings =
      db.backendSettings.find((s) => s.companyId === company.id) ||
      createDefaultSettings(company.id);

    const existingCand = db.candidates.find(
      (c) => c.companyId === company.id && c.email.toLowerCase() === normalizedEmail
    );
    if (
      settings.autoDuplicateCheck &&
      existingCand &&
      db.applications.some(
        (a) =>
          a.companyId === company.id &&
          a.jobId === job.id &&
          a.candidateId === existingCand.id
      )
    ) {
      res.status(409).json({
        error: "You have already submitted an application for this position.",
      });
      return;
    }

    const now = new Date().toISOString().slice(0, 16).replace("T", " ");
    const candId = existingCand ? existingCand.id : `cand_${Date.now()}`;

    const candidate: CandidateProfile = existingCand
      ? {
          ...existingCand,
          phone: phone?.trim() || existingCand.phone,
          location: location?.trim() || existingCand.location,
          totalExperienceYears: Number(totalExperienceYears) || existingCand.totalExperienceYears,
          currentCtc: currentCtc?.trim() || existingCand.currentCtc,
          expectedCtc: expectedCtc?.trim() || existingCand.expectedCtc,
          noticePeriod: noticePeriod?.trim() || existingCand.noticePeriod,
          skills: Array.isArray(skills) && skills.length > 0 ? skills : existingCand.skills,
          summary: summary?.trim() || existingCand.summary,
          resumeText: summary?.trim() || existingCand.resumeText,
        }
      : {
          id: candId,
          companyId: company.id,
          fullName: fullName.trim(),
          email: normalizedEmail,
          phone: phone?.trim() || "Not provided",
          location: location?.trim() || company.location,
          currentRole: "Direct Applicant",
          currentCompany: "Not specified",
          totalExperienceYears: Number(totalExperienceYears) || 2,
          currentCtc: currentCtc?.trim() || "Not specified",
          expectedCtc: expectedCtc?.trim() || "As per market",
          noticePeriod: noticePeriod?.trim() || "30 days",
          skills: Array.isArray(skills) ? skills : [],
          education: "Verified on application",
          source: "Career Site",
          assignedRecruiter: job.assignedRecruiter,
          summary: summary?.trim() || "Applied via public career website.",
          resumeText: summary?.trim() || "",
          createdAt: new Date().toISOString().slice(0, 10),
        };

    const initialStage: ApplicationStage =
      verifiedEval.report.overallScore >= 80 ? "Shortlisted" : "Screening";

    const application: JobApplication = {
      id: `app_${Date.now()}`,
      companyId: company.id,
      jobId: job.id,
      candidateId: candId,
      stage: initialStage,
      aiMatchScore: verifiedEval.report.overallScore,
      skillsScore: verifiedEval.report.skillsScore,
      experienceScore: verifiedEval.report.experienceScore,
      matchingSkills: verifiedEval.report.matchingSkills,
      missingSkills: verifiedEval.report.missingSkills,
      evidenceQuotes:
        verifiedEval.report.evidenceQuotes.length > 0
          ? verifiedEval.report.evidenceQuotes
          : [candidate.summary],
      submittedBy: `Career Website (${company.domain})`,
      updatedAt: now,
      history: [
        {
          stage: "Application Received",
          timestamp: now,
          actor: candidate.fullName,
          note: `Submitted via ${company.domain} after passing AI Eligibility Check (${verifiedEval.report.overallScore}%).`,
        },
        {
          stage: initialStage,
          timestamp: now,
          actor: "AI Screening Engine",
          note: `${verifiedEval.report.recommendation}: ${verifiedEval.report.reportSummary}`,
        },
      ],
    };

    if (!existingCand) {
      db.candidates.unshift(candidate);
    } else {
      const idx = db.candidates.findIndex((c) => c.id === existingCand.id);
      if (idx >= 0) db.candidates[idx] = candidate;
    }
    db.applications.unshift(application);

    const autoRule = db.automations.find(
      (r) =>
        r.companyId === company.id &&
        r.triggerEvent === "Application Received" &&
        r.enabled
    );
    if (autoRule) autoRule.executionsCount += 1;

    const emailSubject = `Application Confirmed: ${job.title} (${job.code}) — ${company.name}`;
    const emailBody = `Dear ${candidate.fullName},

Thank you for applying for ${job.title} (${job.code}) at ${company.name}.

Your profile passed our AI Resume Eligibility Review with an overall JD match score of ${verifiedEval.report.overallScore}% (Skills: ${verifiedEval.report.skillsScore}%, Experience: ${verifiedEval.report.experienceScore}%).
Matched Skills: ${verifiedEval.report.matchingSkills.join(", ") || "Verified in resume"}

Current ATS Stage: ${application.stage}
Assigned Recruiter: ${job.assignedRecruiter}
Application Reference: ${application.id}

Our recruitment team will follow up with next steps shortly.

Regards,
${company.name} Talent Acquisition Team`;

    const emailReceipt = await sendTransactionalEmail({
      db,
      companyId: company.id,
      toEmail: normalizedEmail,
      recipientType: "Candidate",
      subject: emailSubject,
      body: emailBody,
      sentBy: "Career Portal Automation",
    });

    db.auditEvents.unshift({
      id: `aud_${Date.now()}`,
      companyId: company.id,
      actor: candidate.fullName,
      role: "Candidate",
      action: `Applied (${verifiedEval.report.overallScore}% AI Eligible) & confirmation emailed`,
      entity: `${job.code} · ${job.title}`,
      timestamp: now,
    });
    saveDb(db);

    res.status(201).json({
      candidate,
      application,
      report: verifiedEval.report,
      emailReceipt,
    });
  });

  // ============================================================================
  // AUTHENTICATED & TENANT-ISOLATED SAAS WORKSPACE APIs
  // ============================================================================

  app.get("/api/workspace", requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const session = req.session!;
    const db = loadDb();
    const companyId = session.companyId;
    const role = session.role;

    const activeCompany =
      db.companies.find((c) => c.id === companyId) || db.companies[0];

    const allTenantJobs = db.jobs.filter((j) => j.companyId === companyId);
    const visibleJobs =
      role === "Primary Vendor" || role === "Sub-vendor" || role === "Freelance Recruiter"
        ? allTenantJobs.filter((j) => j.sharedWithVendors && j.status === "Active")
        : allTenantJobs;

    const allTenantCandidates = db.candidates.filter((c) => c.companyId === companyId);
    const visibleCandidates =
      role === "Candidate" && session.baseRole === "Candidate"
        ? allTenantCandidates.filter(
            (c) => c.email.toLowerCase() === session.email.toLowerCase()
          )
        : allTenantCandidates;

    const candidateIdSet = new Set(visibleCandidates.map((c) => c.id));
    const allTenantApps = db.applications.filter((a) => a.companyId === companyId);
    const visibleApps =
      role === "Client"
        ? allTenantApps.filter((a) =>
            [
              "Submitted to Client",
              "Client Review",
              "Interview",
              "Feedback",
              "Selected",
              "Offer Released",
              "Offer Accepted",
              "Joined",
            ].includes(a.stage)
          )
        : role === "Candidate" && session.baseRole === "Candidate"
        ? allTenantApps.filter((a) => candidateIdSet.has(a.candidateId))
        : role === "Primary Vendor" || role === "Sub-vendor" || role === "Freelance Recruiter"
        ? allTenantApps.filter(
            (a) =>
              a.submittedBy.toLowerCase().includes(role.toLowerCase()) ||
              a.submittedBy.toLowerCase().includes("vendor") ||
              a.submittedBy.toLowerCase().includes(session.name.toLowerCase())
          )
        : allTenantApps;

    const visibleClients = hasPermission(role, "crm.view")
      ? db.clients.filter((c) => c.companyId === companyId)
      : [];

    const visibleInvoices =
      hasPermission(role, "finance.view") ||
      role === "Client" ||
      role === "Primary Vendor" ||
      role === "Sub-vendor" ||
      role === "Freelance Recruiter"
        ? db.invoices.filter((i) => {
            if (i.companyId !== companyId) return false;
            if (role === "Client") return i.type === "Client Invoice";
            if (
              role === "Primary Vendor" ||
              role === "Sub-vendor" ||
              role === "Freelance Recruiter"
            ) {
              return i.type === "Vendor Payout";
            }
            return true;
          })
        : [];

    const cms =
      db.cmsConfigs.find((c) => c.companyId === companyId) || createDefaultCms(activeCompany);
    const settings =
      db.backendSettings.find((s) => s.companyId === companyId) ||
      createDefaultSettings(companyId);
    const inquiries =
      hasPermission(role, "crm.view") || hasPermission(role, "cms.manage")
        ? db.contactInquiries.filter((i) => i.companyId === companyId)
        : [];

    const visibleComms =
      role === "Candidate"
        ? db.communications.filter(
            (c) =>
              c.companyId === companyId &&
              (session.baseRole !== "Candidate" ||
                c.recipient.toLowerCase().includes(session.email.toLowerCase()))
          )
        : db.communications.filter((c) => c.companyId === companyId);

    const isVendorRole =
      role === "Primary Vendor" || role === "Sub-vendor" || role === "Freelance Recruiter";
    const vendorTierKey = role;
    const vendorSettings = isVendorRole
      ? db.vendorSettingsList.find(
          (v) => v.companyId === companyId && v.vendorKey === vendorTierKey
        ) || createDefaultVendorSettings(companyId, role, vendorTierKey)
      : undefined;

    const visibleSubscriptionInvoices =
      session.baseRole === "Super Admin"
        ? db.subscriptionInvoices
        : role === "Company Owner" || role === "Company Admin" || role === "Finance Manager"
        ? db.subscriptionInvoices.filter((inv) => inv.companyId === companyId)
        : [];

    res.json({
      activeCompany,
      companies:
        session.baseRole === "Super Admin"
          ? db.companies
          : db.companies.filter((c) => c.id === companyId),
      team: db.team.filter((m) => m.companyId === companyId),
      clients: visibleClients,
      jobs: visibleJobs,
      candidates: visibleCandidates,
      applications: visibleApps,
      vendors: db.vendors.filter((v) => v.companyId === companyId),
      invoices: visibleInvoices,
      auditEvents: db.auditEvents.filter((e) => e.companyId === companyId).slice(0, 25),
      communications: visibleComms,
      automations: db.automations.filter((a) => a.companyId === companyId),
      cms,
      settings,
      inquiries,
      subscriptionPlans: db.subscriptionPlans,
      subscriptionInvoices: visibleSubscriptionInvoices,
      vendorSettings,
    });
  });

  // Frontend CMS Management
  app.put(
    "/api/cms",
    requireAuth,
    requirePermission("cms.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const body = req.body as Partial<FrontendCmsConfig>;
      const activeCompany =
        db.companies.find((c) => c.id === session.companyId) || db.companies[0];
      const existingIdx = db.cmsConfigs.findIndex((c) => c.companyId === session.companyId);
      const base =
        existingIdx >= 0 ? db.cmsConfigs[existingIdx] : createDefaultCms(activeCompany);

      const updated: FrontendCmsConfig = {
        ...base,
        ...body,
        companyId: session.companyId,
      };
      if (existingIdx >= 0) {
        db.cmsConfigs[existingIdx] = updated;
      } else {
        db.cmsConfigs.push(updated);
      }
      saveDb(db);
      appendAudit(session.companyId, session, "Published Frontend CMS updates", updated.brandTitle);
      res.json({ data: updated });
    }
  );

  // Backend Settings Management
  app.put(
    "/api/settings",
    requireAuth,
    requirePermission("settings.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const body = req.body as Partial<BackendSettingsConfig>;
      const existingIdx = db.backendSettings.findIndex((s) => s.companyId === session.companyId);
      const base =
        existingIdx >= 0
          ? db.backendSettings[existingIdx]
          : createDefaultSettings(session.companyId);

      const updated: BackendSettingsConfig = {
        ...base,
        ...body,
        companyId: session.companyId,
      };
      if (existingIdx >= 0) {
        db.backendSettings[existingIdx] = updated;
      } else {
        db.backendSettings.push(updated);
      }
      saveDb(db);
      appendAudit(session.companyId, session, "Updated Backend Settings", session.companyId);
      res.json({ data: updated });
    }
  );

  // Clients CRM
  app.post(
    "/api/clients",
    requireAuth,
    requirePermission("crm.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const body = req.body as Partial<ClientLead>;
      if (!body.clientName?.trim() || !body.contactPerson?.trim()) {
        res.status(400).json({ error: "Client name and contact person are required." });
        return;
      }

      const newLead: ClientLead = {
        id: `cli_${Date.now()}`,
        companyId: session.companyId,
        clientName: body.clientName.trim(),
        industry: body.industry?.trim() || "Technology",
        companySize: body.companySize || "100-250",
        location: body.location?.trim() || "Bengaluru",
        contactPerson: body.contactPerson.trim(),
        email: body.email?.trim() || "contact@client.com",
        phone: body.phone?.trim() || "+91 98000 00000",
        gstNumber: body.gstNumber?.trim() || "29AAACC0000A1Z5",
        commercialTerms: body.commercialTerms?.trim() || "8.33% Annual CTC · Net 30",
        stage: "New Lead",
        estimatedAnnualValueInr: Number(body.estimatedAnnualValueInr) || 1800000,
        assignedBdm: session.name,
        agreementStatus: "Not Shared",
        lastFollowUp: new Date().toISOString().slice(0, 10),
        notes: body.notes || "Added via Client CRM.",
      };

      db.clients.unshift(newLead);
      saveDb(db);
      appendAudit(session.companyId, session, "Created client lead", newLead.clientName);
      res.status(201).json({ data: newLead });
    }
  );

  app.patch(
    "/api/clients/:id/stage",
    requireAuth,
    requirePermission("crm.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const { stage } = req.body as { stage?: LeadStage };
      const client = db.clients.find(
        (c) => c.id === req.params.id && c.companyId === session.companyId
      );
      if (!client || !stage) {
        res.status(404).json({ error: "Client not found in your workspace." });
        return;
      }
      client.stage = stage;
      client.lastFollowUp = new Date().toISOString().slice(0, 10);
      saveDb(db);
      appendAudit(session.companyId, session, `Moved CRM stage to ${stage}`, client.clientName);
      res.json({ data: client });
    }
  );

  app.patch(
    "/api/clients/:id",
    requireAuth,
    requirePermission("crm.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const client = db.clients.find(
        (c) => c.id === req.params.id && c.companyId === session.companyId
      );
      if (!client) {
        res.status(404).json({ error: "Client not found in your workspace." });
        return;
      }
      const { agreementStatus, notes, commercialTerms } = req.body as {
        agreementStatus?: ClientLead["agreementStatus"];
        notes?: string;
        commercialTerms?: string;
      };
      if (agreementStatus) client.agreementStatus = agreementStatus;
      if (typeof notes === "string") client.notes = notes.trim();
      if (typeof commercialTerms === "string" && commercialTerms.trim()) {
        client.commercialTerms = commercialTerms.trim();
      }
      client.lastFollowUp = new Date().toISOString().slice(0, 10);
      saveDb(db);
      appendAudit(session.companyId, session, "Updated client agreement / notes", client.clientName);
      res.json({ data: client });
    }
  );

  app.post(
    "/api/clients/from-inquiry/:inquiryId",
    requireAuth,
    requirePermission("crm.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const inquiry = db.contactInquiries.find(
        (i) => i.id === req.params.inquiryId && i.companyId === session.companyId
      );
      if (!inquiry) {
        res.status(404).json({ error: "Inquiry not found." });
        return;
      }
      if (inquiry.convertedClientId) {
        res.status(409).json({ error: "Inquiry has already been converted to CRM." });
        return;
      }
      const newLead: ClientLead = {
        id: `cli_${Date.now()}`,
        companyId: session.companyId,
        clientName: inquiry.companyName,
        industry: "Technology",
        companySize: "100-250",
        location: "India",
        contactPerson: inquiry.fullName,
        email: inquiry.email,
        phone: inquiry.phone,
        gstNumber: "Pending",
        commercialTerms: "8.33% Annual CTC · Net 30",
        stage: "New Lead",
        estimatedAnnualValueInr: 1800000,
        assignedBdm: session.name,
        agreementStatus: "Not Shared",
        lastFollowUp: new Date().toISOString().slice(0, 10),
        notes: inquiry.message,
      };
      inquiry.convertedClientId = newLead.id;
      db.clients.unshift(newLead);
      saveDb(db);
      appendAudit(session.companyId, session, "Converted inquiry to CRM lead", newLead.clientName);
      res.status(201).json({ data: newLead });
    }
  );

  // Jobs & Requisitions
  app.post(
    "/api/jobs",
    requireAuth,
    requirePermission("jobs.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const body = req.body as Partial<JobRequisition>;
      if (!body.title?.trim()) {
        res.status(400).json({ error: "Job title is required." });
        return;
      }
      const matchedClient =
        db.clients.find(
          (c) => c.id === body.clientId && c.companyId === session.companyId
        ) || db.clients.find((c) => c.companyId === session.companyId);

      const isClientPortalRequest = session.role === "Client";
      const newJob: JobRequisition = {
        id: `job_${Date.now()}`,
        companyId: session.companyId,
        code: `REQ-2026-${Math.floor(200 + Math.random() * 799)}`,
        clientId: matchedClient?.id || "cli_direct",
        clientName: body.clientName || matchedClient?.clientName || "Direct Enterprise Client",
        title: body.title.trim(),
        department: body.department || "Engineering",
        category: body.category || "IT",
        employmentType: body.employmentType || "FTE",
        status: isClientPortalRequest ? "Pending Approval" : body.status || "Active",
        experienceRange: body.experienceRange || "4 - 7 years",
        ctcRange: body.ctcRange || "₹24L - ₹36L",
        location: body.location || "Bengaluru",
        positions: Number(body.positions) || 1,
        noticePeriod: body.noticePeriod || "30 days",
        mandatorySkills: Array.isArray(body.mandatorySkills) ? body.mandatorySkills : [],
        optionalSkills: Array.isArray(body.optionalSkills) ? body.optionalSkills : [],
        description: body.description || "Open requisition released to sourcing.",
        assignedRecruiter: body.assignedRecruiter || (isClientPortalRequest ? "Ananya Deshmukh" : session.name),
        sharedWithVendors: isClientPortalRequest ? false : Boolean(body.sharedWithVendors),
        deadline: body.deadline || "2027-01-20",
        visibility: body.visibility || "Public",
      };

      db.jobs.unshift(newJob);
      saveDb(db);
      appendAudit(
        session.companyId,
        session,
        isClientPortalRequest ? "Client raised hiring requirement (Pending Approval)" : "Published job requisition",
        `${newJob.code} · ${newJob.title}`
      );
      res.status(201).json({ data: newJob });
    }
  );

  app.patch(
    "/api/jobs/:id",
    requireAuth,
    requirePermission("jobs.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const job = db.jobs.find(
        (j) => j.id === req.params.id && j.companyId === session.companyId
      );
      if (!job) {
        res.status(404).json({ error: "Job not found in your workspace." });
        return;
      }
      const { status, sharedWithVendors, assignedRecruiter, visibility } = req.body as {
        status?: JobStatus;
        sharedWithVendors?: boolean;
        assignedRecruiter?: string;
        visibility?: JobRequisition["visibility"];
      };
      if (status) job.status = status;
      if (typeof sharedWithVendors === "boolean") job.sharedWithVendors = sharedWithVendors;
      if (assignedRecruiter?.trim()) job.assignedRecruiter = assignedRecruiter.trim();
      if (visibility) job.visibility = visibility;
      saveDb(db);
      appendAudit(session.companyId, session, "Updated job requisition", job.code);
      res.json({ data: job });
    }
  );

  // Vendors Management
  app.post(
    "/api/vendors",
    requireAuth,
    requirePermission("vendors.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const body = req.body as Partial<VendorPartner>;
      if (!body.name?.trim() || !body.contactName?.trim() || !body.email?.trim()) {
        res.status(400).json({ error: "Vendor name, contact name, and email are required." });
        return;
      }
      const vendor: VendorPartner = {
        id: `ven_${Date.now()}`,
        companyId: session.companyId,
        name: body.name.trim(),
        tier: body.tier || "Primary Vendor",
        contactName: body.contactName.trim(),
        email: body.email.trim().toLowerCase(),
        commissionPercent: Number(body.commissionPercent) || 55,
        gstVerified: Boolean(body.gstVerified),
        agreementSigned: Boolean(body.agreementSigned),
        sharedJobIds: [],
        submissionsCount: 0,
        selectionsCount: 0,
        status: "Active",
      };
      db.vendors.unshift(vendor);
      saveDb(db);
      appendAudit(session.companyId, session, "Empanelled vendor partner", vendor.name);
      res.status(201).json({ data: vendor });
    }
  );

  app.patch(
    "/api/vendors/:id/toggle",
    requireAuth,
    requirePermission("vendors.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const vendor = db.vendors.find(
        (v) => v.id === req.params.id && v.companyId === session.companyId
      );
      if (!vendor) {
        res.status(404).json({ error: "Vendor not found." });
        return;
      }
      const { gstVerified, agreementSigned } = req.body as {
        gstVerified?: boolean;
        agreementSigned?: boolean;
      };
      if (typeof gstVerified === "boolean") vendor.gstVerified = gstVerified;
      if (typeof agreementSigned === "boolean") vendor.agreementSigned = agreementSigned;
      saveDb(db);
      appendAudit(session.companyId, session, "Updated vendor compliance", vendor.name);
      res.json({ data: vendor });
    }
  );

  // Candidates & ATS Applications
  app.post(
    "/api/candidates",
    requireAuth,
    requirePermission("ats.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const body = req.body as Partial<CandidateProfile>;
      if (!body.fullName?.trim() || !body.email?.trim()) {
        res.status(400).json({ error: "Candidate name and email are required." });
        return;
      }
      const normalizedEmail = body.email.trim().toLowerCase();
      const settings =
        db.backendSettings.find((s) => s.companyId === session.companyId) ||
        createDefaultSettings(session.companyId);
      if (
        settings.autoDuplicateCheck &&
        db.candidates.some(
          (c) => c.companyId === session.companyId && c.email.toLowerCase() === normalizedEmail
        )
      ) {
        res.status(409).json({
          error: "Duplicate candidate detected: a profile with this email already exists in ATS.",
        });
        return;
      }

      const candidate: CandidateProfile = {
        id: `cand_${Date.now()}`,
        companyId: session.companyId,
        fullName: body.fullName.trim(),
        email: normalizedEmail,
        phone: body.phone?.trim() || "Not specified",
        location: body.location?.trim() || "India",
        currentRole: body.currentRole?.trim() || "Specialist",
        currentCompany: body.currentCompany?.trim() || "Not specified",
        totalExperienceYears: Number(body.totalExperienceYears) || 0,
        currentCtc: body.currentCtc || "Not specified",
        expectedCtc: body.expectedCtc || "Not specified",
        noticePeriod: body.noticePeriod || "30 days",
        skills: Array.isArray(body.skills) ? body.skills : [],
        education: body.education || "Not specified",
        source: body.source || "Recruiter",
        assignedRecruiter: session.name,
        summary: body.summary || "",
        resumeText: body.resumeText || "",
        createdAt: new Date().toISOString().slice(0, 10),
      };
      db.candidates.unshift(candidate);
      saveDb(db);
      appendAudit(session.companyId, session, "Added candidate profile", candidate.fullName);
      res.status(201).json({ data: candidate });
    }
  );

  // Candidate Self-Service Profile Update
  app.patch(
    "/api/candidate/profile",
    requireAuth,
    requirePermission("candidate_portal.view"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const { expectedCtc, noticePeriod, location, skills, summary, resumeText } = req.body as {
        expectedCtc?: string;
        noticePeriod?: string;
        location?: string;
        skills?: string[];
        summary?: string;
        resumeText?: string;
      };
      const cand =
        db.candidates.find(
          (c) =>
            c.companyId === session.companyId &&
            c.email.toLowerCase() === session.email.toLowerCase()
        ) || db.candidates.find((c) => c.companyId === session.companyId);

      if (!cand) {
        res.status(404).json({ error: "Candidate profile not found." });
        return;
      }
      if (expectedCtc !== undefined) cand.expectedCtc = expectedCtc;
      if (noticePeriod !== undefined) cand.noticePeriod = noticePeriod;
      if (location !== undefined) cand.location = location;
      if (Array.isArray(skills)) cand.skills = skills;
      if (summary !== undefined) cand.summary = summary;
      if (resumeText !== undefined) cand.resumeText = resumeText;

      saveDb(db);
      appendAudit(session.companyId, session, "Candidate updated profile", cand.fullName);
      res.json({ data: cand });
    }
  );

  // Vendor submission route (accessible to Vendors & Internal ATS managers)
  app.post(
    "/api/vendor/submit",
    requireAuth,
    requirePermission("vendor_portal.submit"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const { jobId, fullName, email, phone, location, totalExperienceYears, skills, summary } =
        req.body as {
          jobId?: string;
          fullName?: string;
          email?: string;
          phone?: string;
          location?: string;
          totalExperienceYears?: number;
          skills?: string[];
          summary?: string;
        };

      const job = db.jobs.find(
        (j) =>
          j.id === jobId &&
          j.companyId === session.companyId &&
          j.sharedWithVendors &&
          j.status === "Active"
      );
      if (!job || !fullName?.trim() || !email?.trim()) {
        res.status(400).json({
          error: "Shared active job, candidate full name, and email are required.",
        });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const settings =
        db.backendSettings.find((s) => s.companyId === session.companyId) ||
        createDefaultSettings(session.companyId);
      const existingCand = db.candidates.find(
        (c) => c.companyId === session.companyId && c.email.toLowerCase() === normalizedEmail
      );
      if (
        settings.autoDuplicateCheck &&
        existingCand &&
        db.applications.some(
          (a) =>
            a.companyId === session.companyId &&
            a.jobId === job.id &&
            a.candidateId === existingCand.id
        )
      ) {
        res.status(409).json({
          error: "Duplicate ownership check: this candidate is already submitted for this requisition.",
        });
        return;
      }

      const now = new Date().toISOString().slice(0, 16).replace("T", " ");
      const candId = existingCand ? existingCand.id : `cand_${Date.now()}`;
      const candSkills = Array.isArray(skills) ? skills : [];
      const mandatoryLower = job.mandatorySkills.map((s) => s.toLowerCase());
      const matched = candSkills.filter((s) =>
        mandatoryLower.some((m) => m.includes(s.toLowerCase()) || s.toLowerCase().includes(m))
      );
      const missing = job.mandatorySkills.filter(
        (m) => !matched.some((s) => m.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(m.toLowerCase()))
      );
      const skillsScore =
        job.mandatorySkills.length > 0
          ? Math.round((matched.length / job.mandatorySkills.length) * 100)
          : 80;
      const overallScore = Math.max(55, Math.min(96, Math.round(skillsScore * 0.65 + 30)));

      const candidate: CandidateProfile = existingCand || {
        id: candId,
        companyId: session.companyId,
        fullName: fullName.trim(),
        email: normalizedEmail,
        phone: phone?.trim() || "Not provided",
        location: location?.trim() || "India",
        currentRole: "Vendor Submitted Candidate",
        currentCompany: "Verified by Vendor",
        totalExperienceYears: Number(totalExperienceYears) || 4,
        currentCtc: "As per vendor sheet",
        expectedCtc: "Within budget",
        noticePeriod: "30 days",
        skills: candSkills,
        education: "Verified",
        source: "Vendor",
        assignedRecruiter: job.assignedRecruiter,
        summary: summary?.trim() || `Submitted by ${session.role}.`,
        resumeText: summary?.trim() || "",
        createdAt: new Date().toISOString().slice(0, 10),
      };

      const application: JobApplication = {
        id: `app_${Date.now()}`,
        companyId: session.companyId,
        jobId: job.id,
        candidateId: candId,
        stage: "Screening",
        aiMatchScore: overallScore,
        skillsScore,
        experienceScore: 80,
        matchingSkills: matched.length > 0 ? matched : candSkills.slice(0, 4),
        missingSkills: missing,
        evidenceQuotes: [candidate.summary],
        submittedBy: `${session.name} (${session.role})`,
        updatedAt: now,
        history: [
          {
            stage: "Screening",
            timestamp: now,
            actor: `${session.name} (${session.role})`,
            note: `Vendor candidate submission for ${job.code}.`,
          },
        ],
      };

      if (!existingCand) {
        db.candidates.unshift(candidate);
      }
      db.applications.unshift(application);
      const matchingVendor = db.vendors.find(
        (v) => v.companyId === session.companyId && v.tier === session.role
      );
      if (matchingVendor) {
        matchingVendor.submissionsCount += 1;
      }
      saveDb(db);
      appendAudit(
        session.companyId,
        session,
        `Vendor submitted candidate for ${job.code}`,
        candidate.fullName
      );
      res.status(201).json({ candidate, application });
    }
  );

  app.post(
    "/api/applications",
    requireAuth,
    requirePermission("ats.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const body = req.body as Partial<JobApplication>;
      if (!body.jobId || !body.candidateId) {
        res.status(400).json({ error: "jobId and candidateId are required." });
        return;
      }
      const now = new Date().toISOString().slice(0, 16).replace("T", " ");
      const appRecord: JobApplication = {
        id: `app_${Date.now()}`,
        companyId: session.companyId,
        jobId: body.jobId,
        candidateId: body.candidateId,
        stage: body.stage || "Screening",
        aiMatchScore: body.aiMatchScore ?? 80,
        skillsScore: body.skillsScore ?? 80,
        experienceScore: body.experienceScore ?? 80,
        matchingSkills: body.matchingSkills || [],
        missingSkills: body.missingSkills || [],
        evidenceQuotes: body.evidenceQuotes || [],
        submittedBy: session.name,
        updatedAt: now,
        history: body.history || [
          {
            stage: body.stage || "Screening",
            timestamp: now,
            actor: session.name,
            note: "Logged to ATS pipeline.",
          },
        ],
      };
      db.applications.unshift(appRecord);
      saveDb(db);
      appendAudit(session.companyId, session, "Added ATS application", appRecord.id);
      res.status(201).json({ data: appRecord });
    }
  );

  app.patch(
    "/api/applications/:id/stage",
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const { stage, note } = req.body as { stage?: ApplicationStage; note?: string };
      const isCandidateAcceptingOffer =
        session.role === "Candidate" && stage === "Offer Accepted";
      const canAct =
        hasPermission(session.role, "ats.manage") ||
        hasPermission(session.role, "client_portal.act") ||
        isCandidateAcceptingOffer;

      if (!canAct) {
        res.status(403).json({ error: "You do not have permission to update application stages." });
        return;
      }

      const db = loadDb();
      const appRecord = db.applications.find(
        (a) => a.id === req.params.id && a.companyId === session.companyId
      );
      if (!appRecord || !stage) {
        res.status(404).json({ error: "Application not found." });
        return;
      }

      const candidate = db.candidates.find((c) => c.id === appRecord.candidateId);
      const job = db.jobs.find((j) => j.id === appRecord.jobId);
      if (isCandidateAcceptingOffer) {
        if (
          session.baseRole === "Candidate" &&
          candidate &&
          candidate.email.toLowerCase() !== session.email.toLowerCase()
        ) {
          res.status(403).json({ error: "You can only accept your own offers." });
          return;
        }
        if (appRecord.stage !== "Offer Released") {
          res.status(400).json({ error: "Offer can only be accepted once released." });
          return;
        }
      }

      const now = new Date().toISOString().slice(0, 16).replace("T", " ");
      appRecord.stage = stage;
      appRecord.updatedAt = now;
      appRecord.history.push({
        stage,
        timestamp: now,
        actor: `${session.name} (${session.role})`,
        note: note?.trim() || `Stage transitioned to ${stage}.`,
      });

      // Connected Role Automations:
      if (stage === "Interview" && candidate && job) {
        const interviewRule = db.automations.find(
          (r) =>
            r.companyId === session.companyId &&
            r.triggerEvent === "Interview Scheduled" &&
            r.enabled
        );
        if (interviewRule) {
          interviewRule.executionsCount += 1;
          db.communications.unshift({
            id: `comm_${Date.now()}`,
            companyId: session.companyId,
            channel: "WhatsApp",
            recipient: `${candidate.fullName} (${candidate.phone})`,
            recipientType: "Candidate",
            subjectOrTemplate: "interview_reminder_v2",
            messageBody: `Interview update for ${job.title} (${job.code}): ${note?.trim() || "Please check your portal for schedule details."}`,
            status: "Delivered",
            sentBy: `${session.name} (Automation)`,
            sentAt: now,
          });
        }
      }

      if (stage === "Offer Released" && candidate && job) {
        await sendTransactionalEmail({
          db,
          companyId: session.companyId,
          toEmail: candidate.email,
          recipientType: "Candidate",
          subject: `Offer Released: ${job.title} (${job.code})`,
          body: `Congratulations ${candidate.fullName}, an offer has been released for ${job.title} (${job.code}). Please review and accept in your Candidate Portal.`,
          sentBy: session.name,
        });
      }

      if (stage === "Joined") {
        const autoRule = db.automations.find(
          (r) =>
            r.companyId === session.companyId &&
            r.triggerEvent === "Candidate Joined" &&
            r.enabled
        );
        if (autoRule && candidate && job) {
          autoRule.executionsCount += 1;
          const alreadyInvoiced = db.invoices.some(
            (i) =>
              i.companyId === session.companyId &&
              i.candidateName.toLowerCase() === candidate.fullName.toLowerCase() &&
              i.jobTitle === job.title
          );
          if (!alreadyInvoiced) {
            const settings =
              db.backendSettings.find((s) => s.companyId === session.companyId) ||
              createDefaultSettings(session.companyId);
            const gstRate = Number(settings.gstRatePercent) || 18;
            const base = 240000;
            const gst = Math.round((base * gstRate) / 100);
            db.invoices.unshift({
              id: `inv_${Date.now()}`,
              companyId: session.companyId,
              invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`,
              type: "Client Invoice",
              partyName: job.clientName,
              jobTitle: job.title,
              candidateName: candidate.fullName,
              baseAmountInr: base,
              gstAmountInr: gst,
              totalAmountInr: base + gst,
              commissionRule: `Auto-Draft on Joining + ${gstRate}% GST`,
              status: "Issued",
              dueDate: "2027-01-15",
            });
          }
        }
      }

      saveDb(db);
      appendAudit(session.companyId, session, `Moved application to ${stage}`, appRecord.id);
      res.json({ data: appRecord });
    }
  );

  // Finance & Commissions
  app.post(
    "/api/invoices",
    requireAuth,
    requirePermission("finance.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const body = req.body as Partial<InvoiceRecord> & { applyGst?: boolean };
      const settings =
        db.backendSettings.find((s) => s.companyId === session.companyId) ||
        createDefaultSettings(session.companyId);
      const gstRate = Number(settings.gstRatePercent) || 18;
      const base = Number(body.baseAmountInr) || 0;
      const gst = body.applyGst !== false ? Math.round((base * gstRate) / 100) : 0;

      const invoice: InvoiceRecord = {
        id: `inv_${Date.now()}`,
        companyId: session.companyId,
        invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`,
        type: body.type || "Client Invoice",
        partyName: body.partyName?.trim() || "Enterprise Client",
        jobTitle: body.jobTitle?.trim() || "Placement Fee",
        candidateName: body.candidateName?.trim() || "Placed Candidate",
        baseAmountInr: base,
        gstAmountInr: gst,
        totalAmountInr: base + gst,
        commissionRule: gst > 0 ? `Standard Fee + ${gstRate}% GST` : "Net Commission Snapshot",
        status: "Issued",
        dueDate: "2026-12-30",
      };

      db.invoices.unshift(invoice);
      saveDb(db);
      appendAudit(session.companyId, session, `Issued ${invoice.type}`, invoice.invoiceNumber);
      res.status(201).json({ data: invoice });
    }
  );

  app.patch(
    "/api/invoices/:id/pay",
    requireAuth,
    requirePermission("finance.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const inv = db.invoices.find(
        (i) => i.id === req.params.id && i.companyId === session.companyId
      );
      if (!inv) {
        res.status(404).json({ error: "Invoice not found." });
        return;
      }
      inv.status = "Paid";
      saveDb(db);
      appendAudit(session.companyId, session, "Marked invoice Paid", inv.invoiceNumber);
      res.json({ data: inv });
    }
  );

  // Communications (Email & WhatsApp) & Workflow Automations
  app.post(
    "/api/communications",
    requireAuth,
    requirePermission("comms.manage"),
    async (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const { channel, recipient, recipientType, subjectOrTemplate, messageBody } =
        req.body as Partial<CommunicationLog>;
      if (!recipient?.trim() || !messageBody?.trim()) {
        res.status(400).json({ error: "Recipient and message body are required." });
        return;
      }

      if ((channel || "Email") === "Email") {
        const receipt = await sendTransactionalEmail({
          db,
          companyId: session.companyId,
          toEmail: recipient.trim(),
          recipientType: recipientType || "Candidate",
          subject: subjectOrTemplate?.trim() || "Recruitment Update",
          body: messageBody.trim(),
          sentBy: session.name,
        });
        saveDb(db);
        appendAudit(session.companyId, session, "Dispatched Email message", recipient.trim());
        res.status(201).json({ data: db.communications[0], emailReceipt: receipt });
        return;
      }

      const log: CommunicationLog = {
        id: `comm_${Date.now()}`,
        companyId: session.companyId,
        channel: "WhatsApp",
        recipient: recipient.trim(),
        recipientType: recipientType || "Candidate",
        subjectOrTemplate: subjectOrTemplate?.trim() || "WhatsApp Template",
        messageBody: messageBody.trim(),
        status: "Delivered",
        sentBy: session.name,
        sentAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      };
      db.communications.unshift(log);
      saveDb(db);
      appendAudit(session.companyId, session, `Dispatched ${log.channel} message`, log.recipient);
      res.status(201).json({ data: log });
    }
  );

  app.patch(
    "/api/automations/:id/toggle",
    requireAuth,
    requirePermission("comms.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const rule: AutomationRule | undefined = db.automations.find(
        (r) => r.id === req.params.id && r.companyId === session.companyId
      );
      if (!rule) {
        res.status(404).json({ error: "Automation rule not found." });
        return;
      }
      rule.enabled = !rule.enabled;
      saveDb(db);
      res.json({ data: rule });
    }
  );

  // Team Management & Tenant Provisioning
  app.post(
    "/api/users",
    requireAuth,
    requirePermission("users.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const { name, email, role, department, password } = req.body as {
        name?: string;
        email?: string;
        role?: UserRole;
        department?: string;
        password?: string;
      };
      if (!name?.trim() || !email?.trim() || !role || !ALL_ROLES.includes(role)) {
        res.status(400).json({ error: "Valid name, email, and role are required." });
        return;
      }
      const normalizedEmail = email.trim().toLowerCase();
      if (db.users.some((u) => u.email === normalizedEmail)) {
        res.status(409).json({ error: "User email already exists." });
        return;
      }

      const memberId = `usr_${Date.now()}`;
      if (password && password.length >= 6) {
        db.users.push({
          id: memberId,
          companyId: session.companyId,
          name: name.trim(),
          email: normalizedEmail,
          role,
          baseRole: role,
          passwordHash: hashPassword(password),
          department: department?.trim() || "Operations",
          status: "Active",
          createdAt: new Date().toISOString(),
        });
      }

      const teamMember = {
        id: memberId,
        companyId: session.companyId,
        name: name.trim(),
        email: normalizedEmail,
        role,
        department: department?.trim() || "Operations",
        branch: "HQ",
        monthlyTargetPlacements: role === "Recruiter" ? 5 : 0,
        placementsCompleted: 0,
        status: password ? ("Active" as const) : ("Invited" as const),
      };
      db.team.push(teamMember);
      saveDb(db);
      appendAudit(session.companyId, session, `Added ${role} user`, teamMember.email);
      res.status(201).json({ data: teamMember });
    }
  );

  app.patch(
    "/api/users/:id/role",
    requireAuth,
    requirePermission("users.manage"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const member = db.team.find(
        (m) => m.id === req.params.id && m.companyId === session.companyId
      );
      if (!member) {
        res.status(404).json({ error: "Team member not found in your workspace." });
        return;
      }
      const { role, monthlyTargetPlacements } = req.body as {
        role?: UserRole;
        monthlyTargetPlacements?: number;
      };
      if (role && ALL_ROLES.includes(role)) {
        member.role = role;
        const userRec = db.users.find((u) => u.id === member.id && u.companyId === session.companyId);
        if (userRec) {
          userRec.role = role;
          userRec.baseRole = role;
        }
      }
      if (typeof monthlyTargetPlacements === "number" && monthlyTargetPlacements >= 0) {
        member.monthlyTargetPlacements = monthlyTargetPlacements;
      }
      saveDb(db);
      appendAudit(session.companyId, session, `Updated team role for ${member.name}`, member.role);
      res.json({ data: member });
    }
  );

  app.post(
    "/api/companies",
    requireAuth,
    requirePermission("admin.tenants"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const { name, industry, location, gstNumber } = req.body as Partial<CompanyTenant>;
      if (!name?.trim()) {
        res.status(400).json({ error: "Company name is required." });
        return;
      }
      const slug = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
      const todayIso = new Date().toISOString().slice(0, 10);
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const newComp: CompanyTenant = {
        id: `comp_${Date.now()}`,
        name: name.trim(),
        slug,
        domain: `careers.${slug}.in`,
        industry: industry?.trim() || "Executive & IT Staffing",
        location: location?.trim() || "Mumbai, India",
        gstNumber: gstNumber?.trim() || "27AABCR0000M1Z2",
        plan: "Growth",
        billingCycle: "Monthly",
        subscriptionStart: todayIso,
        subscriptionExpiry: nextMonth.toISOString().slice(0, 10),
        autoRenew: true,
        seatLimit: 25,
        cyclePriceUsd: 690,
        status: "Active",
        mrrUsd: 690,
        activeUsers: 1,
        aiTokensUsed: 0,
        aiTokenLimit: 600000,
        careerHeadline: `Explore open roles with ${name.trim()}`,
        careerSubheadline: "Verified hiring requisitions routed directly into Recruitment OS.",
      };
      db.companies.push(newComp);
      db.cmsConfigs.push(createDefaultCms(newComp));
      db.backendSettings.push(createDefaultSettings(newComp.id));
      saveDb(db);
      appendAudit(session.companyId, session, "Provisioned tenant company", newComp.name);
      res.status(201).json({ data: newComp });
    }
  );

  app.patch(
    "/api/companies/:id/toggle",
    requireAuth,
    requirePermission("admin.tenants"),
    (req: AuthenticatedRequest, res: Response) => {
      const db = loadDb();
      const comp = db.companies.find((c) => c.id === req.params.id);
      if (!comp) {
        res.status(404).json({ error: "Company not found." });
        return;
      }
      comp.status = comp.status === "Active" ? "Suspended" : "Active";
      saveDb(db);
      res.json({ data: comp });
    }
  );

  // Role-Scoped User & Related Data Snapshot (Super Admin & Company Admin)
  app.get(
    "/api/admin/role-snapshot",
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      if (!hasPermission(session.role, "users.manage") && !hasPermission(session.role, "admin.tenants")) {
        res.status(403).json({ error: "Insufficient role permissions to inspect role snapshots." });
        return;
      }

      const db = loadDb();
      const companyId = session.companyId;
      const requestedRole = (typeof req.query.role === "string" ? req.query.role : "Recruiter") as UserRole;
      const role: UserRole = ALL_ROLES.includes(requestedRole) ? requestedRole : "Recruiter";
      const userId = typeof req.query.userId === "string" ? req.query.userId : "";

      const tenantUsers = db.team.filter((m) => m.companyId === companyId && m.role === role);
      const selectedUser = userId ? tenantUsers.find((u) => u.id === userId) : undefined;
      const tenantJobs = db.jobs.filter((j) => j.companyId === companyId);
      const tenantClients = db.clients.filter((c) => c.companyId === companyId);
      const tenantCandidates = db.candidates.filter((c) => c.companyId === companyId);
      const tenantApps = db.applications.filter((a) => a.companyId === companyId);
      const tenantVendors = db.vendors.filter((v) => v.companyId === companyId);
      const tenantInvoices = db.invoices.filter((i) => i.companyId === companyId);

      let jobs = tenantJobs;
      let clients = tenantClients;
      let candidates = tenantCandidates;
      let applications = tenantApps;
      let vendors = tenantVendors;
      let invoices = tenantInvoices;

      if (role === "BDM" || role === "Account Manager") {
        clients = selectedUser
          ? tenantClients.filter((c) => c.assignedBdm.toLowerCase().includes(selectedUser.name.toLowerCase()))
          : tenantClients;
        const clientIds = new Set(clients.map((c) => c.id));
        jobs = role === "BDM" ? tenantJobs.filter((j) => clientIds.has(j.clientId)) : tenantJobs;
        const jobIds = new Set(jobs.map((j) => j.id));
        applications = tenantApps.filter((a) => jobIds.has(a.jobId));
        const candIds = new Set(applications.map((a) => a.candidateId));
        candidates = tenantCandidates.filter((c) => candIds.has(c.id));
        vendors = [];
        invoices = tenantInvoices.filter((i) => i.type === "Client Invoice");
      } else if (role === "Recruiter" || role === "Recruitment Manager" || role === "HR Manager") {
        jobs = selectedUser
          ? tenantJobs.filter((j) => j.assignedRecruiter.toLowerCase().includes(selectedUser.name.toLowerCase()))
          : tenantJobs;
        const jobIds = new Set(jobs.map((j) => j.id));
        applications = tenantApps.filter((a) => jobIds.has(a.jobId));
        candidates = selectedUser
          ? tenantCandidates.filter(
              (c) =>
                c.assignedRecruiter.toLowerCase().includes(selectedUser.name.toLowerCase()) ||
                applications.some((a) => a.candidateId === c.id)
            )
          : tenantCandidates;
        clients = [];
        invoices = selectedUser
          ? tenantInvoices.filter(
              (i) =>
                i.type === "Recruiter Commission" &&
                i.partyName.toLowerCase().includes(selectedUser.name.toLowerCase())
            )
          : tenantInvoices.filter((i) => i.type === "Recruiter Commission");
      } else if (role === "Finance Manager") {
        clients = tenantClients;
        jobs = tenantJobs;
        candidates = [];
        applications = tenantApps.filter((a) => ["Selected", "Offer Released", "Offer Accepted", "Joined"].includes(a.stage));
        invoices = tenantInvoices;
      } else if (role === "Client") {
        jobs = tenantJobs;
        clients = selectedUser
          ? tenantClients.filter(
              (c) =>
                c.contactPerson.toLowerCase().includes(selectedUser.name.toLowerCase()) ||
                c.clientName.toLowerCase().includes(selectedUser.department.toLowerCase())
            )
          : tenantClients;
        applications = tenantApps.filter((a) =>
          [
            "Submitted to Client",
            "Client Review",
            "Interview",
            "Feedback",
            "Selected",
            "Offer Released",
            "Offer Accepted",
            "Joined",
          ].includes(a.stage)
        );
        const candIds = new Set(applications.map((a) => a.candidateId));
        candidates = tenantCandidates.filter((c) => candIds.has(c.id));
        vendors = [];
        invoices = tenantInvoices.filter((i) => i.type === "Client Invoice");
      } else if (role === "Primary Vendor" || role === "Sub-vendor" || role === "Freelance Recruiter") {
        jobs = tenantJobs.filter((j) => j.sharedWithVendors && j.status === "Active");
        vendors = tenantVendors.filter((v) =>
          role === "Freelance Recruiter" ? true : v.tier === role
        );
        applications = tenantApps.filter(
          (a) =>
            a.submittedBy.toLowerCase().includes(role.toLowerCase()) ||
            a.submittedBy.toLowerCase().includes("vendor") ||
            (selectedUser && a.submittedBy.toLowerCase().includes(selectedUser.name.toLowerCase()))
        );
        const candIds = new Set(applications.map((a) => a.candidateId));
        candidates = tenantCandidates.filter((c) => candIds.has(c.id) || c.source === "Vendor");
        clients = [];
        invoices = tenantInvoices.filter((i) => {
          if (i.type !== "Vendor Payout") return false;
          if (selectedUser && i.partyName.toLowerCase().includes(selectedUser.name.toLowerCase())) return true;
          return (
            i.partyName.toLowerCase().includes(role.toLowerCase()) ||
            i.commissionRule.toLowerCase().includes(role.toLowerCase())
          );
        });
        if (invoices.length === 0) {
          invoices = tenantInvoices.filter((i) => i.type === "Vendor Payout");
        }
      } else if (role === "Candidate") {
        jobs = tenantJobs.filter((j) => j.status === "Active" && j.visibility === "Public");
        clients = [];
        vendors = [];
        invoices = [];
      }

      const totalFinanceInr = invoices.reduce((sum, inv) => sum + inv.totalAmountInr, 0);

      const snapshot: RoleSnapshotPayload = {
        role,
        companyId,
        users: tenantUsers,
        jobs,
        clients,
        candidates,
        applications,
        vendors,
        invoices,
        summary: {
          userCount: tenantUsers.length,
          jobCount: jobs.length,
          clientCount: clients.length,
          candidateCount: candidates.length,
          applicationCount: applications.length,
          invoiceCount: invoices.length,
          totalFinanceInr,
        },
      };

      res.json({ data: snapshot });
    }
  );

  // Super Admin Time-Based Subscription Management & SaaS Billing
  app.patch(
    "/api/companies/:id/subscription",
    requireAuth,
    requirePermission("admin.tenants"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const comp = db.companies.find((c) => c.id === req.params.id);
      if (!comp) {
        res.status(404).json({ error: "Company tenant not found." });
        return;
      }

      const {
        plan,
        billingCycle,
        subscriptionStart,
        subscriptionExpiry,
        autoRenew,
        seatLimit,
        aiTokenLimit,
        generateInvoice,
      } = req.body as {
        plan?: "Starter" | "Growth" | "Enterprise";
        billingCycle?: SubscriptionBillingCycle;
        subscriptionStart?: string;
        subscriptionExpiry?: string;
        autoRenew?: boolean;
        seatLimit?: number;
        aiTokenLimit?: number;
        generateInvoice?: boolean;
      };

      const nextPlan = plan || comp.plan;
      const nextCycle = billingCycle || comp.billingCycle || "Monthly";
      const planCfg = db.subscriptionPlans.find((p) => p.plan === nextPlan);

      comp.plan = nextPlan;
      comp.billingCycle = nextCycle;
      if (subscriptionStart) comp.subscriptionStart = subscriptionStart;

      if (subscriptionExpiry) {
        comp.subscriptionExpiry = subscriptionExpiry;
      } else if (billingCycle || plan) {
        const start = new Date(comp.subscriptionStart || new Date().toISOString().slice(0, 10));
        const months = nextCycle === "Annual" ? 12 : nextCycle === "Quarterly" ? 3 : 1;
        start.setMonth(start.getMonth() + months);
        comp.subscriptionExpiry = start.toISOString().slice(0, 10);
      }

      if (typeof autoRenew === "boolean") comp.autoRenew = autoRenew;

      if (planCfg) {
        comp.mrrUsd = planCfg.monthlyPriceUsd;
        comp.cyclePriceUsd =
          nextCycle === "Annual"
            ? planCfg.annualPriceUsd
            : nextCycle === "Quarterly"
            ? planCfg.quarterlyPriceUsd
            : planCfg.monthlyPriceUsd;
        comp.seatLimit = typeof seatLimit === "number" && seatLimit > 0 ? seatLimit : planCfg.seatLimit;
        comp.aiTokenLimit =
          typeof aiTokenLimit === "number" && aiTokenLimit > 0 ? aiTokenLimit : planCfg.aiTokenLimit;
      }

      if (generateInvoice) {
        const base = comp.cyclePriceUsd;
        const gst = Math.round(base * 0.18);
        const nowIso = new Date().toISOString().slice(0, 10);
        const inv: SubscriptionInvoice = {
          id: `subinv_${Date.now()}`,
          invoiceNumber: `SAAS-2026-${Math.floor(1100 + Math.random() * 8899)}`,
          companyId: comp.id,
          companyName: comp.name,
          plan: comp.plan,
          billingCycle: comp.billingCycle,
          periodStart: comp.subscriptionStart,
          periodEnd: comp.subscriptionExpiry,
          baseAmountUsd: base,
          gstAmountUsd: gst,
          totalAmountUsd: base + gst,
          status: "Due",
          issuedAt: nowIso,
          dueDate: nowIso,
        };
        db.subscriptionInvoices.unshift(inv);
      }

      saveDb(db);
      appendAudit(
        session.companyId,
        session,
        `Updated subscription (${comp.plan} · ${comp.billingCycle})`,
        comp.name
      );
      res.json({ data: comp });
    }
  );

  app.post(
    "/api/subscriptions/invoices",
    requireAuth,
    requirePermission("admin.tenants"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const { companyId, status } = req.body as {
        companyId?: string;
        status?: "Paid" | "Due" | "Overdue";
      };
      const comp = db.companies.find((c) => c.id === companyId);
      if (!comp) {
        res.status(404).json({ error: "Company not found." });
        return;
      }
      const base = comp.cyclePriceUsd || comp.mrrUsd;
      const gst = Math.round(base * 0.18);
      const nowIso = new Date().toISOString().slice(0, 10);
      const due = new Date();
      due.setDate(due.getDate() + 14);
      const invoice: SubscriptionInvoice = {
        id: `subinv_${Date.now()}`,
        invoiceNumber: `SAAS-2026-${Math.floor(1100 + Math.random() * 8899)}`,
        companyId: comp.id,
        companyName: comp.name,
        plan: comp.plan,
        billingCycle: comp.billingCycle,
        periodStart: comp.subscriptionStart,
        periodEnd: comp.subscriptionExpiry,
        baseAmountUsd: base,
        gstAmountUsd: gst,
        totalAmountUsd: base + gst,
        status: status || "Due",
        issuedAt: nowIso,
        dueDate: due.toISOString().slice(0, 10),
      };
      db.subscriptionInvoices.unshift(invoice);
      saveDb(db);
      appendAudit(session.companyId, session, "Generated SaaS subscription invoice", invoice.invoiceNumber);
      res.status(201).json({ data: invoice });
    }
  );

  app.patch(
    "/api/subscriptions/invoices/:id/pay",
    requireAuth,
    requirePermission("admin.tenants"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const inv = db.subscriptionInvoices.find((i) => i.id === req.params.id);
      if (!inv) {
        res.status(404).json({ error: "Subscription invoice not found." });
        return;
      }
      inv.status = "Paid";
      saveDb(db);
      appendAudit(session.companyId, session, "Marked SaaS subscription invoice Paid", inv.invoiceNumber);
      res.json({ data: inv });
    }
  );

  // Vendor / Sub-vendor / Freelancer Settings
  app.put(
    "/api/vendor/settings",
    requireAuth,
    requirePermission("vendor_portal.view"),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.session!;
      const db = loadDb();
      const role = session.role;
      const tier: "Primary Vendor" | "Sub-vendor" | "Freelance Recruiter" =
        role === "Sub-vendor" || role === "Freelance Recruiter" ? role : "Primary Vendor";
      const vendorKey = tier;
      const body = req.body as Partial<VendorSettingsConfig>;

      const idx = db.vendorSettingsList.findIndex(
        (v) => v.companyId === session.companyId && v.vendorKey === vendorKey
      );
      const base =
        idx >= 0
          ? db.vendorSettingsList[idx]
          : createDefaultVendorSettings(session.companyId, tier, vendorKey);

      const updated: VendorSettingsConfig = {
        ...base,
        ...body,
        companyId: session.companyId,
        vendorKey,
        tier,
      };
      if (idx >= 0) {
        db.vendorSettingsList[idx] = updated;
      } else {
        db.vendorSettingsList.push(updated);
      }
      saveDb(db);
      appendAudit(session.companyId, session, `Updated ${tier} portal billing settings`, updated.organizationName);
      res.json({ data: updated });
    }
  );

  // ============================================================================
  // SERVER-SIDE GEMINI AI INTELLIGENCE ROUTES (Protected by ai.use)
  // ============================================================================

  app.post(
    "/api/ai/parse-jd",
    requireAuth,
    requirePermission("ai.use"),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = loadDb();
        const settings = db.backendSettings.find((s) => s.companyId === req.session!.companyId);
        if (settings && !settings.aiScreeningEnabled) {
          res.status(403).json({ error: "AI screening is disabled in Backend Settings." });
          return;
        }
        const { rawText } = req.body as { rawText?: string };
        if (!rawText || !rawText.trim()) {
          res.status(400).json({ error: "Please provide job description text to parse." });
          return;
        }

        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `Extract structured job requirement details from the following job description. Only extract facts explicitly present or clearly implied by the JD.\n\nJOB DESCRIPTION:\n${rawText}`,
          config: {
            systemInstruction:
              "You are an enterprise recruitment JD extraction engine. Extract accurate structured fields without inventing missing details.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                jobTitle: { type: Type.STRING },
                department: { type: Type.STRING },
                category: { type: Type.STRING },
                experienceRange: { type: Type.STRING },
                mandatorySkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                optionalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                education: { type: Type.STRING },
                responsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
                location: { type: Type.STRING },
                ctcRange: { type: Type.STRING },
                employmentType: { type: Type.STRING },
                noticePeriod: { type: Type.STRING },
                summary: { type: Type.STRING },
              },
              required: [
                "jobTitle",
                "department",
                "category",
                "experienceRange",
                "mandatorySkills",
                "optionalSkills",
                "education",
                "responsibilities",
                "location",
                "ctcRange",
                "employmentType",
                "noticePeriod",
                "summary",
              ],
            },
          },
        });

        const parsed = JSON.parse(response.text || "{}");
        res.json({ data: parsed });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to parse job description.";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/ai/parse-resume",
    requireAuth,
    requirePermission("ai.use"),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = loadDb();
        const settings = db.backendSettings.find((s) => s.companyId === req.session!.companyId);
        if (settings && !settings.aiScreeningEnabled) {
          res.status(403).json({ error: "AI screening is disabled in Backend Settings." });
          return;
        }
        const { rawText } = req.body as { rawText?: string };
        if (!rawText || !rawText.trim()) {
          res.status(400).json({ error: "Please provide resume text to parse." });
          return;
        }

        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `Parse the following candidate resume into structured ATS profile fields. Never fabricate contact details, CTC, or companies that are not stated.\n\nRESUME TEXT:\n${rawText}`,
          config: {
            systemInstruction:
              "You are an enterprise AI resume parser. Extract structured candidate data strictly from the provided text.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                fullName: { type: Type.STRING },
                email: { type: Type.STRING },
                phone: { type: Type.STRING },
                location: { type: Type.STRING },
                currentRole: { type: Type.STRING },
                currentCompany: { type: Type.STRING },
                totalExperienceYears: { type: Type.NUMBER },
                technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                nonTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                education: { type: Type.STRING },
                certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
                currentCtc: { type: Type.STRING },
                expectedCtc: { type: Type.STRING },
                noticePeriod: { type: Type.STRING },
                linkedinUrl: { type: Type.STRING },
                summary: { type: Type.STRING },
              },
              required: [
                "fullName",
                "email",
                "phone",
                "location",
                "currentRole",
                "currentCompany",
                "totalExperienceYears",
                "technicalSkills",
                "nonTechnicalSkills",
                "education",
                "certifications",
                "currentCtc",
                "expectedCtc",
                "noticePeriod",
                "linkedinUrl",
                "summary",
              ],
            },
          },
        });

        const parsed = JSON.parse(response.text || "{}");
        res.json({ data: parsed });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to parse resume.";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/ai/match",
    requireAuth,
    requirePermission("ai.use"),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = loadDb();
        const settings = db.backendSettings.find((s) => s.companyId === req.session!.companyId);
        if (settings && !settings.aiScreeningEnabled) {
          res.status(403).json({ error: "AI screening is disabled in Backend Settings." });
          return;
        }
        const { job, candidate, weights } = req.body as {
          job?: Record<string, unknown>;
          candidate?: Record<string, unknown>;
          weights?: { skills: number; experience: number; qualification: number; domain: number };
        };

        if (!job || !candidate) {
          res.status(400).json({ error: "Job and candidate records are required for matching." });
          return;
        }

        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `Evaluate candidate fit against the job requirement using weights: Skills ${weights?.skills ?? 45}%, Experience ${weights?.experience ?? 30}%, Qualification ${weights?.qualification ?? 15}%, Domain ${weights?.domain ?? 10}%.\n\nJOB:\n${JSON.stringify(
            job,
            null,
            2
          )}\n\nCANDIDATE:\n${JSON.stringify(candidate, null, 2)}`,
          config: {
            systemInstruction:
              "You are an objective recruitment matching assistant. Evaluate strictly on skills, experience, qualification, and domain evidence present in the candidate profile. Never invent facts or consider protected attributes.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallScore: { type: Type.NUMBER },
                skillsScore: { type: Type.NUMBER },
                experienceScore: { type: Type.NUMBER },
                qualificationScore: { type: Type.NUMBER },
                matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                evidenceQuotes: { type: Type.ARRAY, items: { type: Type.STRING } },
                potentialMismatches: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendation: { type: Type.STRING },
                aiSummary: { type: Type.STRING },
              },
              required: [
                "overallScore",
                "skillsScore",
                "experienceScore",
                "qualificationScore",
                "matchingSkills",
                "missingSkills",
                "evidenceQuotes",
                "potentialMismatches",
                "recommendation",
                "aiSummary",
              ],
            },
          },
        });

        const parsed = JSON.parse(response.text || "{}");
        res.json({ data: parsed });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to run AI match.";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/ai/interview-questions",
    requireAuth,
    requirePermission("ai.use"),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { jobTitle, requiredSkills, candidateName, candidateSummary } = req.body as {
          jobTitle?: string;
          requiredSkills?: string[];
          candidateName?: string;
          candidateSummary?: string;
        };

        if (!jobTitle) {
          res.status(400).json({ error: "Job title is required to generate interview guides." });
          return;
        }

        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `Generate a structured interview guide for ${candidateName || "the candidate"} applying for ${jobTitle}.\nRequired Skills: ${(requiredSkills || []).join(", ")}\nCandidate Background: ${candidateSummary || "Not provided"}`,
          config: {
            systemInstruction:
              "You are an enterprise technical and HR interview architect. Generate crisp, high-signal interview questions and evaluation criteria.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                technicalQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      whatToLookFor: { type: Type.STRING },
                    },
                    required: ["question", "whatToLookFor"],
                  },
                },
                experienceQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      followUp: { type: Type.STRING },
                    },
                    required: ["question", "followUp"],
                  },
                },
                hrQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["technicalQuestions", "experienceQuestions", "hrQuestions"],
            },
          },
        });

        const parsed = JSON.parse(response.text || "{}");
        res.json({ data: parsed });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to generate interview guide.";
        res.status(500).json({ error: message });
      }
    }
  );

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Recruitment OS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
