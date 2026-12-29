import { Award, TrendingUp, Trophy, Swords } from 'lucide-react';
import type { Tournament, UserAccount } from '../types/padel';
import { calculateStandings } from '../utils/matchmaker';
import { normalizePhone } from '../utils/storage';

interface UserLevelCardProps {
  user: UserAccount;
  tournaments: Tournament[];
}

interface LevelInfo {
  label: string;
  tier: string;
  nextLabel: string;
  progress: number;
  desc: string;
}

function getLevel(played: number, winRate: number): LevelInfo {
  if (played === 0) {
    return {
      label: 'Newcomer',
      tier: 'Lv. 1',
      nextLabel: 'Beginner',
      progress: 0,
      desc: 'Ikuti turnamen pertama untuk membuka level permainan Anda.',
    };
  }
  if (played >= 5 && winRate >= 80) {
    return {
      label: 'Pro / Champion',
      tier: 'Lv. 5',
      nextLabel: 'MAX',
      progress: 100,
      desc: 'Konsistensi menang sangat tinggi. Salah satu pemain terkuat di komunitas!',
    };
  }
  if (played >= 4 && winRate >= 65) {
    return {
      label: 'Upper Intermediate',
      tier: 'Lv. 4',
      nextLabel: 'Pro / Champion',
      progress: Math.min(95, Math.round(((winRate - 65) / 15) * 100)),
      desc: 'Performa solid dan sering mendominasi pertandingan.',
    };
  }
  if (played >= 3 && winRate >= 50) {
    return {
      label: 'Intermediate',
      tier: 'Lv. 3',
      nextLabel: 'Upper Intermediate',
      progress: Math.min(95, Math.round(((winRate - 50) / 15) * 100)),
      desc: 'Keseimbangan menang-kalah bagus dan konsisten di lapangan.',
    };
  }
  if (played >= 2 && winRate >= 35) {
    return {
      label: 'Lower Intermediate',
      tier: 'Lv. 2',
      nextLabel: 'Intermediate',
      progress: Math.min(95, Math.round(((winRate - 35) / 15) * 100)),
      desc: 'Mulai kompetitif dan terus berkembang dari setiap match.',
    };
  }
  return {
    label: 'Beginner',
    tier: 'Lv. 1',
    nextLabel: 'Lower Intermediate',
    progress: Math.min(90, Math.round((played / 2) * 50 + (winRate / 35) * 50)),
    desc: 'Terus tambah jam terbang bermain untuk menaikkan level Anda.',
  };
}

export function UserLevelCard({ user, tournaments }: UserLevelCardProps) {
  let played = 0;
  let wins = 0;
  let losses = 0;
  let draws = 0;
  let pointsFor = 0;

  for (const t of tournaments) {
    const myPlayer = t.players.find(
      (p) =>
        p.userId === user.id ||
        (p.phone && normalizePhone(p.phone) === normalizePhone(user.phone))
    );
    if (!myPlayer) continue;
    const standings = calculateStandings(t.players, t.rounds);
    const row = standings.find((s) => s.playerId === myPlayer.id);
    if (!row) continue;
    played += row.played;
    wins += row.wins;
    losses += row.losses;
    draws += row.draws;
    pointsFor += row.pointsFor;
  }

  const winRate = played > 0 ? Math.round((wins / played) * 100) : 0;
  const level = getLevel(played, winRate);

  return (
    <div className="mb-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                {level.tier}
              </span>
              <h3 className="text-lg font-extrabold tracking-tight text-white">
                {level.label}
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{level.desc}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-right tabular-nums">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Win Rate
            </div>
            <div className="inline-flex items-center gap-1 text-lg font-extrabold text-emerald-400">
              <TrendingUp className="h-4 w-4" />
              {winRate}%
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Match
            </div>
            <div className="inline-flex items-center gap-1 text-lg font-extrabold text-white">
              <Swords className="h-4 w-4 text-slate-400" />
              {played}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Turnamen
            </div>
            <div className="inline-flex items-center gap-1 text-lg font-extrabold text-white">
              <Trophy className="h-4 w-4 text-amber-400" />
              {tournaments.length}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
          <span>
            Rekor: <strong className="text-white">{wins}M</strong> /{' '}
            <strong className="text-white">{losses}K</strong> /{' '}
            <strong className="text-white">{draws}S</strong> • {pointsFor} total poin
          </span>
          <span>
            {level.nextLabel === 'MAX' ? 'Level Maksimal' : `Menuju ${level.nextLabel}`}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${level.progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
