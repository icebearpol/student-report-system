export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'professor' | 'admin' | 'prefer_not_to_say';
  username?: string;
  token: string;
}

const LS_TOKEN = 'campus_token';
const LS_USER = 'campus_user';
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '';

function saveSession(user: AuthUser) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LS_TOKEN, user.token);
  localStorage.setItem(LS_USER, JSON.stringify(user));
  document.cookie = `campus_token=${user.token}; Path=/; Max-Age=${7 * 24 * 60 * 60}`;
}

export function getCurrentUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LS_USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(LS_TOKEN);
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

export function logout() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(LS_TOKEN);
  localStorage.removeItem(LS_USER);
  document.cookie = `campus_token=; Path=/; Max-Age=0`;
}

async function post(path: string, payload: unknown, fallback: string): Promise<any> {
  if (!API_BASE) {
    throw new Error('The app is not connected to the server yet.');
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.');
  }

  const text = await res.text();
  if (!res.ok) {
    let message = fallback;
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed.error === 'string') message = parsed.error;
      else if (Array.isArray(parsed.errors) && parsed.errors[0]?.path === 'email') message = 'Please enter a valid email address.';
      else if (Array.isArray(parsed.errors) && parsed.errors[0]?.path === 'password') message = 'Your password must be at least 6 characters.';
    } catch {}
    throw new Error(message);
  }
  return JSON.parse(text);
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const data = await post('/auth/login', { email, password }, 'Login failed.');
  const user: AuthUser = data.user ?? data;
  if (user.role !== 'admin') {
    throw new Error('This account does not have admin access.');
  }
  saveSession(user);
  return user;
}

export async function adminSignup(name: string, email: string, password: string, adminCode: string): Promise<AuthUser> {
  const data = await post('/auth/admin-signup', { name, email, password, adminCode }, 'Sign-up failed.');
  const user: AuthUser = data.user ?? data;
  saveSession(user);
  return user;
}