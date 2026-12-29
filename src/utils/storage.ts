import type { Tournament, UserAccount } from '../types/padel';

const STORAGE_KEY = 'mabarpadel_tournaments_v1';
const USERS_KEY = 'mabarpadel_users_v1';
const SESSION_KEY = 'mabarpadel_session_v1';

export const DEFAULT_ADMIN_PHONE = '087702283151';

const SEED_USERS: UserAccount[] = [
  {
    id: 'u-admin-toha',
    name: 'Muhamad Toha',
    phone: '087702283151',
    gender: 'M',
    role: 'admin',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'u-admin',
    name: 'Admin MabarPadel',
    phone: '081234567890',
    gender: 'M',
    role: 'admin',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  { id: 'u-1', name: 'Andi', phone: '081200000001', gender: 'M', role: 'user', createdAt: '2026-01-02T00:00:00.000Z' },
  { id: 'u-2', name: 'Budi', phone: '081200000002', gender: 'M', role: 'user', createdAt: '2026-01-02T01:00:00.000Z' },
  { id: 'u-3', name: 'Citra', phone: '081200000003', gender: 'F', role: 'user', createdAt: '2026-01-02T02:00:00.000Z' },
  { id: 'u-4', name: 'Dewi', phone: '081200000004', gender: 'F', role: 'user', createdAt: '2026-01-02T03:00:00.000Z' },
  { id: 'u-5', name: 'Eko', phone: '081200000005', gender: 'M', role: 'user', createdAt: '2026-01-02T04:00:00.000Z' },
  { id: 'u-6', name: 'Fina', phone: '081200000006', gender: 'F', role: 'user', createdAt: '2026-01-02T05:00:00.000Z' },
  { id: 'u-7', name: 'Gilang', phone: '081200000007', gender: 'M', role: 'user', createdAt: '2026-01-02T06:00:00.000Z' },
  { id: 'u-8', name: 'Hana', phone: '081200000008', gender: 'F', role: 'user', createdAt: '2026-01-02T07:00:00.000Z' },
];

export function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '').trim();
}

export function loadTournaments(): Tournament[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Tournament[];
  } catch {
    return [];
  }
}

export function saveTournaments(tournaments: Tournament[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tournaments));
}

export function loadUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
      return SEED_USERS;
    }
    const parsed = JSON.parse(raw) as UserAccount[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
      return SEED_USERS;
    }
    return parsed;
  } catch {
    return SEED_USERS;
  }
}

export function saveUsers(users: UserAccount[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function loadSessionUserId(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: string | null): void {
  if (!userId) sessionStorage.removeItem(SESSION_KEY);
  else sessionStorage.setItem(SESSION_KEY, userId);
}
