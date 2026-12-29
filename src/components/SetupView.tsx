import { useState } from 'react';
import { Plus, Trash2, Trophy, Users, MapPin, Play, Check, Search } from 'lucide-react';
import type { Court, Gender, Player, ScoringMode, Tournament, TournamentFormat, UserAccount } from '../types/padel';
import { formatLabel, generateNextRound } from '../utils/matchmaker';

interface SetupViewProps {
  registeredUsers: UserAccount[];
  onCreate: (tournament: Tournament) => void;
}

const FORMATS: { id: TournamentFormat; desc: string }[] = [
  { id: 'americano', desc: 'Rotasi partner otomatis & adil' },
  { id: 'mexicano', desc: 'Pairing sesuai ranking terkini' },
  { id: 'mixicano', desc: 'Mix gender (1 M + 1 F)' },
  { id: 'team_americano', desc: 'Rotasi antar pemain/tim' },
  { id: 'koth', desc: 'Menang naik, kalah turun lapangan' },
];

const TARGET_SCORES = [16, 21, 24, 32];

export function SetupView({ registeredUsers, onCreate }: SetupViewProps) {
  const userList = registeredUsers.filter((u) => u.role === 'user');
  const [name, setName] = useState('Mabar Padel Weekend');
  const [scheduledAt, setScheduledAt] = useState(() => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  });
  const [format, setFormat] = useState<TournamentFormat>('americano');
  const [scoringMode, setScoringMode] = useState<ScoringMode>('points');
  const [targetScore, setTargetScore] = useState<number>(21);
  const [courts, setCourts] = useState<Court[]>([
    { id: 'c-1', name: 'Court 1' },
    { id: 'c-2', name: 'Court 2' },
  ]);
  const [playerInput, setPlayerInput] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [genderInput, setGenderInput] = useState<Gender>('M');
  const [players, setPlayers] = useState<Player[]>(() =>
    userList.slice(0, 8).map((u) => ({
      id: `p-${u.id}`,
      userId: u.id,
      name: u.name,
      phone: u.phone,
      gender: u.gender,
    }))
  );

  const toggleRegisteredUser = (u: UserAccount) => {
    setPlayers((prev) => {
      const exists = prev.some((p) => p.userId === u.id);
      if (exists) return prev.filter((p) => p.userId !== u.id);
      return [
        ...prev,
        {
          id: `p-${u.id}`,
          userId: u.id,
          name: u.name,
          phone: u.phone,
          gender: u.gender,
        },
      ];
    });
  };

  const filteredUsers = userList.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return u.name.toLowerCase().includes(q) || u.phone.includes(q);
  });

  const addPlayer = () => {
    const trimmed = playerInput.trim();
    if (!trimmed) return;
    setPlayers((prev) => [
      ...prev,
      { id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, name: trimmed, gender: genderInput },
    ]);
    setPlayerInput('');
  };

  const removePlayer = (id: string) => {
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  };

  const addCourt = () => {
    setCourts((prev) => [...prev, { id: `c-${Date.now()}`, name: `Court ${prev.length + 1}` }]);
  };

  const updateCourtName = (id: string, value: string) => {
    setCourts((prev) => prev.map((c) => (c.id === id ? { ...c, name: value } : c)));
  };

  const removeCourt = (id: string) => {
    if (courts.length <= 1) return;
    setCourts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleStart = () => {
    if (players.length < 4 || courts.length < 1) return;
    const firstRound = generateNextRound(players, courts, [], format);
    const now = new Date().toISOString();
    const tournament: Tournament = {
      id: `t-${Date.now()}`,
      name: name.trim() || 'Mabar Padel',
      format,
      scoringMode,
      targetScore,
      scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : now,
      courts,
      players,
      rounds: [firstRound],
      createdAt: now,
      updatedAt: now,
    };
    onCreate(tournament);
  };

  const canStart = players.length >= 4 && courts.length >= 1;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Setup Turnamen Baru</h2>
            <p className="text-sm text-slate-400">Atur format, lapangan, dan pemain seperti PDLup</p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">Nama Turnamen</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Mabar Padel Minggu Pagi"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">Tanggal & Waktu Turnamen</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">Mode Skor</label>
            <div className="mb-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setScoringMode('points');
                  setTargetScore(21);
                }}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  scoringMode === 'points'
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600'
                }`}
              >
                Poin (16/21/24/32)
              </button>
              <button
                type="button"
                onClick={() => {
                  setScoringMode('tennis');
                  setTargetScore(6);
                }}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  scoringMode === 'tennis'
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600'
                }`}
              >
                Skor Tennis (0/15/30/40/AD)
              </button>
            </div>
            <label className="mb-1 block text-xs text-slate-400">
              {scoringMode === 'tennis' ? 'Target Games per Set' : 'Skor Target per Match'}
            </label>
            <div className="flex gap-2">
              {(scoringMode === 'tennis' ? [4, 6, 8] : TARGET_SCORES).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setTargetScore(s)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    targetScore === s
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <label className="mb-2 block text-sm font-medium text-slate-300">Format Turnamen</label>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormat(f.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  format === f.id
                    ? 'border-emerald-500 bg-emerald-500/15'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className={`text-sm font-semibold ${format === f.id ? 'text-emerald-300' : 'text-white'}`}>
                  {formatLabel(f.id)}
                </div>
                <div className="mt-0.5 text-xs text-slate-400">{f.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-white">
              <MapPin className="h-4 w-4 text-emerald-400" />
              <h3 className="font-semibold">Lapangan ({courts.length})</h3>
            </div>
            <button
              type="button"
              onClick={addCourt}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah
            </button>
          </div>
          <div className="space-y-2">
            {courts.map((c) => (
              <div key={c.id} className="flex items-center gap-2">
                <input
                  type="text"
                  value={c.name}
                  onChange={(e) => updateCourtName(c.id, e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => removeCourt(c.id)}
                  disabled={courts.length <= 1}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
          <div className="mb-3 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-400" />
              <h3 className="font-semibold">Pemain Turnamen ({players.length})</h3>
            </div>
            <span className="text-[11px] text-slate-400">{userList.length} user terdaftar</span>
          </div>

          <div className="mb-3">
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Cari user terdaftar (nama / HP)..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-white outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60 p-2">
              {filteredUsers.map((u) => {
                const selected = players.some((p) => p.userId === u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggleRegisteredUser(u)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      selected
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3 text-emerald-400" />}
                    <span>{u.name}</span>
                    <span className="text-[10px] opacity-65">{u.phone.slice(-4)}</span>
                  </button>
                );
              })}
              {filteredUsers.length === 0 && (
                <span className="px-2 py-1 text-xs text-slate-500">User tidak ditemukan.</span>
              )}
            </div>
          </div>

          <div className="mb-3 flex gap-2">
            <input
              type="text"
              value={playerInput}
              onChange={(e) => setPlayerInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
              placeholder="Tambah tamu manual..."
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
            {format === 'mixicano' && (
              <select
                value={genderInput}
                onChange={(e) => setGenderInput(e.target.value as Gender)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white outline-none"
              >
                <option value="M">M</option>
                <option value="F">F</option>
              </select>
            )}
            <button
              type="button"
              onClick={addPlayer}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto pr-1">
            {players.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-medium text-slate-200"
              >
                {p.name}
                {format === 'mixicano' && (
                  <span className={p.gender === 'F' ? 'text-pink-400' : 'text-sky-400'}>
                    ({p.gender ?? 'M'})
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removePlayer(p.id)}
                  className="text-slate-500 hover:text-red-400"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          {players.length < 4 && (
            <p className="mt-2 text-xs text-amber-400">Minimal 4 pemain untuk memulai turnamen.</p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={handleStart}
        disabled={!canStart}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-4 text-base font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Play className="h-5 w-5 fill-current" />
        Mulai Turnamen & Generate Round 1
      </button>
    </div>
  );
}
