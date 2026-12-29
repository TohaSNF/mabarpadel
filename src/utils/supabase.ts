import { createClient } from '@supabase/supabase-js';
import type { Tournament, UserAccount } from '../types/padel';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!)
  : null;

export async function dbFetchUsers(): Promise<UserAccount[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('users')
    .select('id, name, phone, gender, role, created_at')
    .order('created_at', { ascending: true });
  if (error || !data) {
    console.warn('Supabase fetch users failed:', error?.message);
    return null;
  }
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    gender: row.gender === 'F' ? 'F' : 'M',
    role: row.role === 'admin' ? 'admin' : 'user',
    createdAt: row.created_at,
  }));
}

export async function dbUpsertUser(user: UserAccount): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('users').upsert({
    id: user.id,
    name: user.name,
    phone: user.phone,
    gender: user.gender,
    role: user.role,
    created_at: user.createdAt,
  });
  if (error) console.warn('Supabase upsert user failed:', error.message);
}

export async function dbDeleteUser(userId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('users').delete().eq('id', userId);
  if (error) console.warn('Supabase delete user failed:', error.message);
}

export async function dbFetchTournaments(): Promise<Tournament[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('tournaments')
    .select('data')
    .order('updated_at', { ascending: false });
  if (error || !data) {
    console.warn('Supabase fetch tournaments failed:', error?.message);
    return null;
  }
  return data.map((row) => row.data as Tournament);
}

export async function dbUpsertTournament(tournament: Tournament): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('tournaments').upsert({
    id: tournament.id,
    data: tournament,
    updated_at: tournament.updatedAt ?? new Date().toISOString(),
  });
  if (error) console.warn('Supabase upsert tournament failed:', error.message);
}

export async function dbDeleteTournament(tournamentId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('tournaments').delete().eq('id', tournamentId);
  if (error) console.warn('Supabase delete tournament failed:', error.message);
}
