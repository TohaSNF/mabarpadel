import { Trophy, Users, Swords, PlusCircle, Trash2, ArrowRight, Calendar, Layers } from 'lucide-react';
import type { Tournament, UserAccount } from '../types/padel';
import { formatLabel } from '../utils/matchmaker';

interface AdminDashboardViewProps {
  tournaments: Tournament[];
  users: UserAccount[];
  onCreateNew: () => void;
  onOpenTournament: (tournamentId: string) => void;
  onToggleFinishTournament: (tournamentId: string) => void;
  onDeleteTournament: (tournamentId: string) => void;
  onOpenUsers: () => void;
}

function isMatchDone(t: Tournament, m: Tournament['rounds'][number]['matches'][number]): boolean {
  if (m.completed) return true;
  const sA = m.scoreA ?? 0;
  const sB = m.scoreB ?? 0;
  if (t.scoringMode === 'tennis') {
    return sA >= t.targetScore || sB >= t.targetScore;
  }
  return sA + sB === t.targetScore;
}

export function AdminDashboardView({
  tournaments,
  users,
  onCreateNew,
  onOpenTournament,
  onToggleFinishTournament,
  onDeleteTournament,
  onOpenUsers,
}: AdminDashboardViewProps) {
  const registeredUsers = users.filter((u) => u.role === 'user');
  const totalRounds = tournaments.reduce((sum, t) => sum + t.rounds.length, 0);
  const totalMatches = tournaments.reduce(
    (sum, t) => sum + t.rounds.reduce((rSum, r) => rSum + r.matches.length, 0),
    0
  );
  const completedMatches = tournaments.reduce(
    (sum, t) =>
      sum +
      (t.finished
        ? t.rounds.reduce((rSum, r) => rSum + r.matches.length, 0)
        : t.rounds.reduce(
            (rSum, r) => rSum + r.matches.filter((m) => isMatchDone(t, m)).length,
            0
          )),
    0
  );

  return (
    <div className="space-y-6">
      {/* Welcome / CTA Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 p-6">
        <div>
          <h2 className="text-xl font-bold text-white">Dashboard Admin</h2>
          <p className="mt-1 text-sm text-slate-400">
            Ringkasan turnamen, pertandingan, dan pemain terdaftar MabarPadel.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
        >
          <PlusCircle className="h-4 w-4" />
          Buat Turnamen Baru
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Turnamen</span>
            <Trophy className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white">{tournaments.length}</div>
          <div className="mt-0.5 text-xs text-slate-500">Total turnamen dibuat</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">User Terdaftar</span>
            <Users className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white">{registeredUsers.length}</div>
          <div className="mt-0.5 text-xs text-slate-500">Siap ikut turnamen</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Total Round</span>
            <Layers className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white">{totalRounds}</div>
          <div className="mt-0.5 text-xs text-slate-500">Di semua turnamen</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Match Selesai</span>
            <Swords className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-white">
            {completedMatches}{' '}
            <span className="text-sm font-medium text-slate-500">/ {totalMatches}</span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Pertandingan terekam</div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Tournaments List */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Daftar Turnamen
            </h3>
            <span className="text-xs text-slate-500">{tournaments.length} item</span>
          </div>

          {tournaments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-10 text-center">
              <Trophy className="mx-auto mb-3 h-10 w-10 text-slate-600" />
              <h4 className="font-semibold text-white">Belum Ada Turnamen</h4>
              <p className="mt-1 text-xs text-slate-400">
                Mulai buat turnamen pertama Anda dan pilih pemain dari user yang sudah mendaftar.
              </p>
              <button
                type="button"
                onClick={onCreateNew}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/30"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Buat Turnamen Pertama
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {tournaments.map((t) => {
                const tMatches = t.rounds.reduce((s, r) => s + r.matches.length, 0);
                const tDone = t.finished
                  ? tMatches
                  : t.rounds.reduce(
                      (s, r) => s + r.matches.filter((m) => isMatchDone(t, m)).length,
                      0
                    );
                const pct = t.finished ? 100 : tMatches > 0 ? Math.round((tDone / tMatches) * 100) : 0;

                return (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 transition hover:border-slate-700"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-white">{t.name}</h4>
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                            {formatLabel(t.format)}
                          </span>
                          {t.finished && (
                            <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                              Selesai
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span>{t.players.length} pemain</span>
                          <span>•</span>
                          <span>{t.courts.length} lapangan</span>
                          <span>•</span>
                          <span>{t.rounds.length} round</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(t.scheduledAt ?? t.createdAt).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleFinishTournament(t.id)}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            t.finished
                              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300'
                          }`}
                        >
                          {t.finished ? 'Buka' : 'Finish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenTournament(t.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                        >
                          Kelola
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTournament(t.id)}
                          className="rounded-xl p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-400"
                          title="Hapus turnamen"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                        <span>Progress Match</span>
                        <span>
                          {tDone}/{tMatches} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Users Card */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              User Terbaru
            </h3>
            <button
              type="button"
              onClick={onOpenUsers}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Lihat Semua →
            </button>
          </div>

          <div className="divide-y divide-slate-800/70 rounded-2xl border border-slate-800 bg-slate-900/80">
            {registeredUsers.slice(-5).reverse().map((u) => (
              <div key={u.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <div className="text-sm font-semibold text-white">{u.name}</div>
                  <div className="font-mono text-[11px] text-slate-400">{u.phone}</div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    u.gender === 'F'
                      ? 'bg-pink-500/15 text-pink-300'
                      : 'bg-sky-500/15 text-sky-300'
                  }`}
                >
                  {u.gender === 'F' ? 'F' : 'M'}
                </span>
              </div>
            ))}
            {registeredUsers.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500">
                Belum ada user terdaftar.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
