import { useEffect, useState } from 'react';
import {
  Trophy,
  Swords,
  PlusCircle,
  Users,
  LogOut,
  ShieldCheck,
  User as UserIcon,
  LayoutDashboard,
  Sun,
  Moon,
} from 'lucide-react';
import type { Gender, Tournament, UserAccount } from './types/padel';
import {
  loadSessionUserId,
  loadTournaments,
  loadUsers,
  normalizePhone,
  saveSessionUserId,
  saveTournaments,
  saveUsers,
} from './utils/storage';
import {
  dbDeleteTournament,
  dbDeleteUser,
  dbFetchTournaments,
  dbFetchUsers,
  dbUpsertTournament,
  dbUpsertUser,
  isSupabaseConfigured,
  supabase,
} from './utils/supabase';
import { formatLabel, generateNextRound } from './utils/matchmaker';
import { AuthView } from './components/AuthView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { SetupView } from './components/SetupView';
import { MatchesView } from './components/MatchesView';
import { LeaderboardView } from './components/LeaderboardView';
import { UsersDirectoryView } from './components/UsersDirectoryView';
import { ProfileEditModal } from './components/ProfileEditModal';
import { UserLevelCard } from './components/UserLevelCard';

type AdminViewMode = 'dashboard' | 'setup' | 'tournament' | 'users';
type Tab = 'matches' | 'leaderboard' | 'users';

export function App() {
  const [users, setUsers] = useState<UserAccount[]>(() => loadUsers());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => loadSessionUserId());
  const [tournaments, setTournaments] = useState<Tournament[]>(() => loadTournaments());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const saved = loadTournaments();
    return saved[0]?.id ?? null;
  });
  const [activeTab, setActiveTab] = useState<Tab>('matches');
  const [activeRoundIndex, setActiveRoundIndex] = useState<number>(0);
  const [adminView, setAdminView] = useState<AdminViewMode>('dashboard');
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('mabarpadel_theme_v1') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('mabarpadel_theme_v1', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    saveTournaments(tournaments);
  }, [tournaments]);

  useEffect(() => {
    saveUsers(users);
  }, [users]);

  useEffect(() => {
    saveSessionUserId(currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'mabarpadel_tournaments_v1') {
        setTournaments(loadTournaments());
      } else if (e.key === 'mabarpadel_users_v1') {
        setUsers(loadUsers());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Sync with Supabase on mount + Realtime updates across devices
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    const refreshAll = async () => {
      const [remoteUsers, remoteTournaments] = await Promise.all([
        dbFetchUsers(),
        dbFetchTournaments(),
      ]);
      if (!active) return;
      if (remoteUsers && remoteUsers.length > 0) setUsers(remoteUsers);
      if (remoteTournaments) setTournaments(remoteTournaments);
    };

    void refreshAll();

    const channel = supabase
      .channel('mabarpadel-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
        void dbFetchUsers().then((r) => active && r && r.length > 0 && setUsers(r));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournaments' }, () => {
        void dbFetchTournaments().then((r) => active && r && setTournaments(r));
      })
      .subscribe();

    return () => {
      active = false;
      void supabase?.removeChannel(channel);
    };
  }, []);

  const currentUser = users.find((u) => u.id === currentUserId) ?? null;
  const isAdmin = currentUser?.role === 'admin';

  const isUserParticipant = (t: Tournament, user: UserAccount) =>
    t.players.some(
      (p) =>
        p.userId === user.id ||
        (p.phone && normalizePhone(p.phone) === normalizePhone(user.phone))
    );

  const formatTournamentDate = (t: Tournament) =>
    new Date(t.scheduledAt ?? t.createdAt).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const sortedTournaments = [...tournaments].sort(
    (a, b) =>
      new Date(b.scheduledAt ?? b.createdAt).getTime() -
      new Date(a.scheduledAt ?? a.createdAt).getTime()
  );

  const visibleTournaments = isAdmin
    ? sortedTournaments
    : currentUser
      ? sortedTournaments.filter((t) => isUserParticipant(t, currentUser))
      : [];

  const activeTournament =
    visibleTournaments.find((t) => t.id === activeId) ?? visibleTournaments[0] ?? null;

  const handleUpdateUser = (
    userId: string,
    name: string,
    phone: string
  ): { error?: string } => {
    const cleanPhone = normalizePhone(phone);
    if (users.some((u) => u.id !== userId && normalizePhone(u.phone) === cleanPhone)) {
      return { error: 'Nomor HP sudah digunakan oleh akun lain.' };
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, name, phone: cleanPhone } : u))
    );
    const existing = users.find((u) => u.id === userId);
    if (existing) {
      void dbUpsertUser({ ...existing, name, phone: cleanPhone });
    }
    // Keep player name & phone in sync across existing tournaments
    setTournaments((prev) =>
      prev.map((t) => {
        const hasPlayer = t.players.some((p) => p.userId === userId);
        if (!hasPlayer) return t;
        const updated = {
          ...t,
          updatedAt: new Date().toISOString(),
          players: t.players.map((p) =>
            p.userId === userId ? { ...p, name, phone: cleanPhone } : p
          ),
        };
        void dbUpsertTournament(updated);
        return updated;
      })
    );
    return {};
  };

  const handleDeleteUser = (userId: string) => {
    if (!isAdmin) return;
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    void dbDeleteUser(userId);
  };

  const handleSignUp = (
    name: string,
    phone: string,
    gender: Gender
  ): UserAccount | { error: string } => {
    const cleanPhone = normalizePhone(phone);
    if (users.some((u) => normalizePhone(u.phone) === cleanPhone)) {
      return { error: 'Nomor HP sudah terdaftar. Silakan gunakan tab Masuk User.' };
    }
    const newUser: UserAccount = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name,
      phone: cleanPhone,
      gender,
      role: 'user',
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, newUser]);
    void dbUpsertUser(newUser);
    return newUser;
  };

  const handleLogin = (user: UserAccount) => {
    setCurrentUserId(user.id);
    setActiveTab('matches');
    setAdminView('dashboard');
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setAdminView('dashboard');
  };

  const handleCreate = (t: Tournament) => {
    setTournaments((prev) => [t, ...prev]);
    void dbUpsertTournament(t);
    setActiveId(t.id);
    setActiveRoundIndex(0);
    setActiveTab('matches');
    setAdminView('tournament');
  };

  const handleUpdateScore = (
    roundNumber: number,
    matchId: string,
    scoreA: number,
    scoreB: number,
    tennisPointA?: number,
    tennisPointB?: number
  ) => {
    if (!activeTournament || !isAdmin) return;
    const isTennis = activeTournament.scoringMode === 'tennis';
    setTournaments((prev) =>
      prev.map((t) => {
        if (t.id !== activeTournament.id) return t;
        const updated = {
          ...t,
          updatedAt: new Date().toISOString(),
          rounds: t.rounds.map((r) => {
            if (r.number !== roundNumber) return r;
            return {
              ...r,
              matches: r.matches.map((m) =>
                m.id === matchId
                  ? {
                      ...m,
                      scoreA,
                      scoreB,
                      tennisPointA: tennisPointA ?? m.tennisPointA,
                      tennisPointB: tennisPointB ?? m.tennisPointB,
                      completed: isTennis
                        ? scoreA >= t.targetScore || scoreB >= t.targetScore
                        : scoreA + scoreB === t.targetScore,
                    }
                  : m
              ),
            };
          }),
        };
        void dbUpsertTournament(updated);
        return updated;
      })
    );
  };

  const handleReplacePlayer = (
    roundNumber: number,
    matchId: string,
    team: 'A' | 'B',
    slot: 0 | 1,
    newPlayerId: string
  ) => {
    if (!activeTournament || !isAdmin) return;
    setTournaments((prev) =>
      prev.map((t) => {
        if (t.id !== activeTournament.id) return t;
        return {
          ...t,
          updatedAt: new Date().toISOString(),
          rounds: t.rounds.map((r) => {
            if (r.number !== roundNumber) return r;
            const targetMatch = r.matches.find((m) => m.id === matchId);
            if (!targetMatch) return r;
            const oldPlayerId = team === 'A' ? targetMatch.teamA[slot] : targetMatch.teamB[slot];
            if (oldPlayerId === newPlayerId) return r;

            const updatedMatches = r.matches.map((m) => {
              const teamA: [string, string] = [...m.teamA];
              const teamB: [string, string] = [...m.teamB];

              if (m.id === matchId) {
                if (team === 'A') teamA[slot] = newPlayerId;
                else teamB[slot] = newPlayerId;
              } else {
                for (let i = 0 as 0 | 1; i <= 1; i = (i + 1) as 0 | 1) {
                  if (teamA[i] === newPlayerId) teamA[i] = oldPlayerId;
                  if (teamB[i] === newPlayerId) teamB[i] = oldPlayerId;
                }
              }

              if (m.id === matchId) {
                for (let i = 0 as 0 | 1; i <= 1; i = (i + 1) as 0 | 1) {
                  if (!(team === 'A' && i === slot) && teamA[i] === newPlayerId) {
                    teamA[i] = oldPlayerId;
                  }
                  if (!(team === 'B' && i === slot) && teamB[i] === newPlayerId) {
                    teamB[i] = oldPlayerId;
                  }
                }
              }

              return { ...m, teamA, teamB };
            });

            const updatedSittingOut = r.sittingOut.includes(newPlayerId)
              ? r.sittingOut.map((id) => (id === newPlayerId ? oldPlayerId : id))
              : r.sittingOut;

            return { ...r, matches: updatedMatches, sittingOut: updatedSittingOut };
          }),
        };
      })
    );
  };

  const handleGenerateNextRound = () => {
    if (!activeTournament || !isAdmin) return;
    const nextRound = generateNextRound(
      activeTournament.players,
      activeTournament.courts,
      activeTournament.rounds,
      activeTournament.format
    );
    setTournaments((prev) =>
      prev.map((t) => {
        if (t.id !== activeTournament.id) return t;
        const updated = { ...t, updatedAt: new Date().toISOString(), rounds: [...t.rounds, nextRound] };
        void dbUpsertTournament(updated);
        return updated;
      })
    );
    setActiveRoundIndex(activeTournament.rounds.length);
  };

  const handleDeleteTournament = (id: string) => {
    if (!isAdmin) return;
    const next = tournaments.filter((t) => t.id !== id);
    setTournaments(next);
    void dbDeleteTournament(id);
    if (activeId === id) {
      setActiveId(next[0]?.id ?? null);
      setActiveRoundIndex(0);
      if (next.length === 0) setAdminView('dashboard');
    }
  };

  const handleToggleFinishTournament = (id: string) => {
    if (!isAdmin) return;
    setTournaments((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const updated = { ...t, finished: !t.finished, updatedAt: new Date().toISOString() };
        void dbUpsertTournament(updated);
        return updated;
      })
    );
  };

  if (!currentUser) {
    return (
      <AuthView
        users={users}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignUp={handleSignUp}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="no-print sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-white">MabarPadel</h1>
              <p className="text-xs text-slate-400">
                {isAdmin ? 'Dashboard Admin' : 'Dashboard User (Lihat Hasil)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              title="Edit profil (nama & no HP)"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:brightness-110 ${
                isAdmin
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  : 'border-sky-500/40 bg-sky-500/15 text-sky-300'
              }`}
            >
              {isAdmin ? <ShieldCheck className="h-3.5 w-3.5" /> : <UserIcon className="h-3.5 w-3.5" />}
              {currentUser.name}
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setAdminView('dashboard')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    adminView === 'dashboard'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setAdminView('users')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    adminView === 'users'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Users
                </button>
                <button
                  type="button"
                  onClick={() => setAdminView('setup')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    adminView === 'setup'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  }`}
                >
                  <PlusCircle className="h-4 w-4" />
                  Turnamen Baru
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Ganti ke Daylight Court (Light)' : 'Ganti ke Night Court (Dark)'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-emerald-500"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{theme === 'dark' ? 'Daylight' : 'Night'}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-red-500/50 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {!isAdmin && (
          <UserLevelCard user={currentUser} tournaments={visibleTournaments} />
        )}

        {isAdmin && adminView === 'dashboard' ? (
          <AdminDashboardView
            tournaments={sortedTournaments}
            users={users}
            onCreateNew={() => setAdminView('setup')}
            onOpenTournament={(id) => {
              const t = tournaments.find((x) => x.id === id);
              setActiveId(id);
              setActiveRoundIndex(t ? Math.max(0, t.rounds.length - 1) : 0);
              setActiveTab('matches');
              setAdminView('tournament');
            }}
            onToggleFinishTournament={handleToggleFinishTournament}
            onDeleteTournament={handleDeleteTournament}
            onOpenUsers={() => setAdminView('users')}
          />
        ) : isAdmin && adminView === 'setup' ? (
          <SetupView registeredUsers={users} onCreate={handleCreate} />
        ) : isAdmin && adminView === 'users' ? (
          <UsersDirectoryView
            users={users}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
          />
        ) : !activeTournament ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-center">
            <Trophy className="mx-auto mb-3 h-10 w-10 text-slate-600" />
            <h2 className="text-lg font-bold text-white">Belum Ada Riwayat Turnamen</h2>
            <p className="mt-1 text-sm text-slate-400">
              Anda ({currentUser.name} • {currentUser.phone}) belum terdaftar sebagai partisipan di turnamen mana pun.
              Leaderboard hanya muncul untuk turnamen yang Anda ikuti.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {!isAdmin && visibleTournaments.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {visibleTournaments.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveId(t.id);
                      setActiveRoundIndex(Math.max(0, t.rounds.length - 1));
                    }}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      t.id === activeTournament.id
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                        : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.name} • {formatTournamentDate(t)}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">{activeTournament.name}</h2>
                <p className="text-sm text-slate-400">
                  {formatTournamentDate(activeTournament)} • {formatLabel(activeTournament.format)} • Target{' '}
                  {activeTournament.targetScore} poin • {activeTournament.players.length} pemain •{' '}
                  {activeTournament.courts.length} lapangan
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleToggleFinishTournament(activeTournament.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                      activeTournament.finished
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                        : 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                    }`}
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    {activeTournament.finished ? 'Selesai (Buka Kembali)' : 'Finish Turnamen'}
                  </button>
                )}

                <div className="flex rounded-xl border border-slate-800 bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('matches')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    activeTab === 'matches'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" />
                  Matches
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('leaderboard')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    activeTab === 'leaderboard'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  Leaderboard
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('users')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                      activeTab === 'users'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Users
                  </button>
                )}
                </div>
              </div>
            </div>

            {activeTab === 'matches' ? (
              <MatchesView
                tournament={activeTournament}
                activeRoundIndex={activeRoundIndex}
                readOnly={!isAdmin}
                onSelectRound={setActiveRoundIndex}
                onUpdateScore={handleUpdateScore}
                onReplacePlayer={handleReplacePlayer}
                onGenerateNextRound={handleGenerateNextRound}
              />
            ) : activeTab === 'leaderboard' ? (
              <LeaderboardView tournament={activeTournament} />
            ) : (
              <UsersDirectoryView
                users={users}
                onUpdateUser={handleUpdateUser}
                onDeleteUser={handleDeleteUser}
              />
            )}
          </div>
        )}
      </main>

      {showProfileModal && (
        <ProfileEditModal
          user={currentUser}
          onSave={(name, phone) => handleUpdateUser(currentUser.id, name, phone)}
          onClose={() => setShowProfileModal(false)}
        />
      )}
    </div>
  );
}

export default App;
