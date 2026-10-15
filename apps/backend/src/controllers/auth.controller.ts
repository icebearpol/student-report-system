import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';

const JWT_SECRET = process.env.JWT_SECRET as string;
const TOKEN_EXPIRY = '7d';
const ALLOWED_DOMAIN = (process.env.ALLOWED_EMAIL_DOMAIN || '').trim().toLowerCase();
const ADMIN_SIGNUP_CODE = (process.env.ADMIN_SIGNUP_CODE || '').trim();
const CHOOSABLE_ROLES = ['STUDENT', 'PROFESSOR', 'PREFER_NOT_TO_SAY'];
const ADMIN_WINDOW_MS = 15 * 60 * 1000;
const ADMIN_MAX_TRIES = 5;
const adminHits = new Map<string, number[]>();

export const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,24}$/;

console.log(
  ALLOWED_DOMAIN
    ? `[auth] Only @${ALLOWED_DOMAIN} emails can sign up or log in (admins are exempt).`
    : '[auth] ALLOWED_EMAIL_DOMAIN is empty - any email can sign up. Set it before the defense.'
);
console.log(
  ADMIN_SIGNUP_CODE
    ? '[auth] Admin sign-up is ON (needs the admin access code).'
    : '[auth] Admin sign-up is OFF - set ADMIN_SIGNUP_CODE in apps/backend/.env to turn it on.'
);

interface DbUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  username: string | null;
  studentId: string | null;
  profileCompleted: boolean;
  emailVerified: boolean;
  urgentBlocked: boolean;
}

export function signToken(user: { id: string; role: string }) {
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

function isSchoolEmail(email: string) {
  if (!ALLOWED_DOMAIN) return true;
  return String(email).trim().toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`);
}

function domainMessage() {
  return `CampusFix is only for St. Mary's College of Tagum. Please use your school email (@${ALLOWED_DOMAIN}).`;
}

export function toAuthUser(user: DbUser, token: string) {
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.role.toLowerCase(),
    username: user.username ?? undefined,
    studentId: user.studentId ?? undefined,
    profileCompleted: user.profileCompleted,
    emailVerified: user.role === 'ADMIN' || isSchoolEmail(user.email),
    urgentBlocked: user.urgentBlocked,
    token,
  };
}

export function parseRole(value: unknown): Role | null {
  const normalized = String(value ?? 'STUDENT').trim().toUpperCase().replace(/[\s-]+/g, '_');
  return CHOOSABLE_ROLES.includes(normalized) ? (normalized as Role) : null;
}

export function readProfile(body: any):
  | { error: string }
  | { username: string; studentId: string | null; role: Role } {
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
  const role = parseRole(body.role);

  if (!USERNAME_PATTERN.test(username)) {
    return { error: 'Usernames must be 3 to 24 characters and use only letters, numbers, dots, dashes or underscores.' };
  }
  if (studentId.length > 20) {
    return { error: 'That student ID is too long.' };
  }
  if (!role) {
    return { error: 'Please choose a valid role.' };
  }
  return { username, studentId: studentId || null, role };
}

async function syncVerified(user: any) {
  const shouldBeVerified = user.role === 'ADMIN' || isSchoolEmail(user.email);
  if (shouldBeVerified && !user.emailVerified) {
    return prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } });
  }
  return user;
}

export async function checkSignup(req: Request, res: Response) {
  const { email } = req.body;
  if (!isSchoolEmail(email)) {
    return res.status(400).json({ error: domainMessage() });
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  return res.status(200).json({ ok: true });
}

export async function signup(req: Request, res: Response) {
  const { name, email, password } = req.body;

  if (!isSchoolEmail(email)) {
    return res.status(400).json({ error: domainMessage() });
  }

  const profile = readProfile(req.body);
  if ('error' in profile) {
    return res.status(400).json({ error: profile.error });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const usernameTaken = await prisma.user.findFirst({
    where: { username: { equals: profile.username, mode: 'insensitive' } },
    select: { id: true },
  });
  if (usernameTaken) {
    return res.status(409).json({ error: 'That username is already taken. Please choose another one.' });
  }

  if (profile.studentId) {
    const idTaken = await prisma.user.findFirst({ where: { studentId: profile.studentId }, select: { id: true } });
    if (idTaken) {
      return res.status(409).json({ error: 'That student ID is already linked to another account.' });
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const fullName = name && String(name).trim() ? String(name).trim() : String(email).split('@')[0];

  try {
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        username: profile.username,
        studentId: profile.studentId,
        role: profile.role,
        profileCompleted: true,
        firstLogin: false,
        emailVerified: true,
      },
    });
    return res.status(201).json(toAuthUser(user, signToken(user)));
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return res.status(409).json({ error: 'That email, username or student ID is already in use.' });
    }
    throw error;
  }
}

export async function adminSignup(req: Request, res: Response) {
  if (!ADMIN_SIGNUP_CODE) {
    return res.status(403).json({ error: 'Admin sign-up is turned off. Ask the system owner to enable it.' });
  }

  const key = req.ip || 'unknown';
  const now = Date.now();
  const recent = (adminHits.get(key) || []).filter((t) => now - t < ADMIN_WINDOW_MS);
  if (recent.length >= ADMIN_MAX_TRIES) {
    adminHits.set(key, recent);
    return res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes and try again.' });
  }
  recent.push(now);
  adminHits.set(key, recent);

  const { name, email, password, adminCode } = req.body;

  const supplied = Buffer.from(String(adminCode || ''));
  const expected = Buffer.from(ADMIN_SIGNUP_CODE);
  const codeOk = supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
  if (!codeOk) {
    return res.status(403).json({ error: 'That admin access code is not correct.' });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const fullName = name && String(name).trim() ? String(name).trim() : String(email).split('@')[0];

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName,
      role: 'ADMIN',
      profileCompleted: true,
      firstLogin: false,
      emailVerified: true,
    },
  });

  await prisma.auditLog.create({
    data: { userId: user.id, action: 'admin_account_created', detail: user.email },
  });

  return res.status(201).json(toAuthUser(user, signToken(user)));
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;

  const found = await prisma.user.findUnique({ where: { email } });

  if ((!found || found.role !== 'ADMIN') && !isSchoolEmail(email)) {
    return res.status(403).json({ error: domainMessage() });
  }
  if (!found) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const passwordMatches = await bcrypt.compare(password, found.passwordHash);
  if (!passwordMatches) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const user = await syncVerified(found);
  return res.status(200).json(toAuthUser(user, signToken(user)));
}

export async function me(req: Request, res: Response) {
  const found = await prisma.user.findUnique({ where: { id: req.user!.sub } });
  if (!found) {
    return res.status(404).json({ error: 'Account not found.' });
  }
  const user = await syncVerified(found);
  return res.status(200).json(toAuthUser(user, signToken(user)));
}

export async function changePassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = req.body;
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Please fill in both passwords.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Your new password must be at least 6 characters.' });
  }
  if (newPassword === currentPassword) {
    return res.status(400).json({ error: 'Your new password must be different from the current one.' });
  }

  const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });
  if (!user) {
    return res.status(404).json({ error: 'Account not found.' });
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    return res.status(403).json({ error: 'Your current password is not correct.' });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 10) },
  });
  return res.status(200).json({ success: true });
}

export async function deleteAccount(req: Request, res: Response) {
  const { password } = req.body;
  if (typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Please enter your password to confirm.' });
  }

  const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });
  if (!user) {
    return res.status(404).json({ error: 'Account not found.' });
  }
  if (user.role === 'ADMIN') {
    return res.status(403).json({ error: 'Administrator accounts cannot be deleted from the app.' });
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    return res.status(403).json({ error: 'Your password is not correct.' });
  }

  await prisma.$transaction([
    prisma.report.updateMany({ where: { authorId: user.id }, data: { authorId: null, anonymous: true } }),
    prisma.reportComment.updateMany({ where: { authorId: user.id }, data: { authorId: null } }),
    prisma.notification.deleteMany({ where: { userId: user.id } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);

  return res.status(200).json({ success: true });
}