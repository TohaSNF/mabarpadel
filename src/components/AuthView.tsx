import { useState } from 'react';
import { Trophy, ShieldCheck, UserPlus, LogIn, Phone, User, Lock, Sun, Moon } from 'lucide-react';
import type { Gender, UserAccount } from '../types/padel';
import { normalizePhone } from '../utils/storage';

interface AuthViewProps {
  users: UserAccount[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignUp: (name: string, phone: string, gender: Gender) => UserAccount | { error: string };
  onLogin: (user: UserAccount) => void;
}

type Mode = 'signup' | 'login' | 'admin';

export function AuthView({ users, theme, onToggleTheme, onSignUp, onLogin }: AuthViewProps) {
  const [mode, setMode] = useState<Mode>('signup');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<Gender>('M');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'admin') {
      const expectedPassword =
        (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined) || 'MabarPadel2026!';
      if (password !== expectedPassword) {
        setError('Password admin salah.');
        return;
      }
      const admin = users.find((u) => u.role === 'admin');
      if (!admin) {
        setError('Akun admin tidak ditemukan.');
        return;
      }
      onLogin(admin);
      return;
    }

    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || cleanPhone.length < 6) {
      setError('Masukkan nomor HP yang valid (minimal 6 digit).');
      return;
    }

    if (mode === 'signup') {
      const cleanName = name.trim();
      if (!cleanName) {
        setError('Masukkan nama lengkap Anda.');
        return;
      }
      const res = onSignUp(cleanName, cleanPhone, gender);
      if ('error' in res) {
        setError(res.error);
        return;
      }
      onLogin(res);
      return;
    }

    // User login
    const found = users.find((u) => normalizePhone(u.phone) === cleanPhone && u.role === 'user');
    if (!found) {
      setError('Nomor HP belum terdaftar. Silakan Sign Up terlebih dahulu.');
      return;
    }
    onLogin(found);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <button
        type="button"
        onClick={onToggleTheme}
        title={theme === 'dark' ? 'Ganti ke Daylight Court (Light)' : 'Ganti ke Night Court (Dark)'}
        className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-emerald-500"
      >
        {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        {theme === 'dark' ? 'Daylight' : 'Night'}
      </button>

      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20">
            <Trophy className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">MabarPadel</h1>
          <p className="mt-1 text-sm text-slate-400">
            Padel Matchmaker & Live Scoreboard
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
          <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'signup'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Masuk User
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError('');
                setPhone('');
              }}
              className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'admin'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Nama Lengkap</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Raka Pratama"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3.5 text-sm text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Gender</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender('M')}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        gender === 'M'
                          ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                          : 'border-slate-700 bg-slate-950 text-slate-400'
                      }`}
                    >
                      Laki-laki (M)
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender('F')}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        gender === 'F'
                          ? 'border-pink-500 bg-pink-500/20 text-pink-300'
                          : 'border-slate-700 bg-slate-950 text-slate-400'
                      }`}
                    >
                      Perempuan (F)
                    </button>
                  </div>
                </div>
              </>
            )}

            {mode === 'admin' ? (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Password Admin</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password admin"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3.5 text-sm text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Nomor HP</label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3.5 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
                mode === 'admin'
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              }`}
            >
              {mode === 'signup' && 'Daftar & Lihat Hasil Turnamen'}
              {mode === 'login' && 'Masuk ke Dashboard User'}
              {mode === 'admin' && 'Masuk ke Dashboard Admin'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-500">
          Sudah ada {users.filter((u) => u.role === 'user').length} pemain terdaftar yang siap ditambahkan admin ke turnamen.
        </p>
      </div>
    </div>
  );
}
