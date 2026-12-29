import type {
  Court,
  Match,
  Player,
  PlayerStanding,
  Round,
  TournamentFormat,
} from '../types/padel';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function calculateStandings(players: Player[], rounds: Round[]): PlayerStanding[] {
  const map = new Map<string, PlayerStanding>();

  for (const p of players) {
    map.set(p.id, {
      playerId: p.id,
      name: p.name,
      rank: 0,
      played: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      pointDiff: 0,
    });
  }

  for (const round of rounds) {
    for (const match of round.matches) {
      if (match.scoreA === null || match.scoreB === null) continue;
      const a = match.scoreA;
      const b = match.scoreB;

      for (const pid of match.teamA) {
        const s = map.get(pid);
        if (!s) continue;
        s.played += 1;
        s.pointsFor += a;
        s.pointsAgainst += b;
        if (a > b) s.wins += 1;
        else if (a < b) s.losses += 1;
        else s.draws += 1;
      }

      for (const pid of match.teamB) {
        const s = map.get(pid);
        if (!s) continue;
        s.played += 1;
        s.pointsFor += b;
        s.pointsAgainst += a;
        if (b > a) s.wins += 1;
        else if (b < a) s.losses += 1;
        else s.draws += 1;
      }
    }
  }

  const list = Array.from(map.values()).map((s) => ({
    ...s,
    pointDiff: s.pointsFor - s.pointsAgainst,
  }));

  list.sort((a, b) => {
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    if (b.pointDiff !== a.pointDiff) return b.pointDiff - a.pointDiff;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.name.localeCompare(b.name);
  });

  return list.map((s, idx) => ({ ...s, rank: idx + 1 }));
}

function getPartnerCounts(rounds: Round[]): Map<string, number> {
  const counts = new Map<string, number>();
  const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  for (const r of rounds) {
    for (const m of r.matches) {
      const kA = key(m.teamA[0], m.teamA[1]);
      const kB = key(m.teamB[0], m.teamB[1]);
      counts.set(kA, (counts.get(kA) ?? 0) + 1);
      counts.set(kB, (counts.get(kB) ?? 0) + 1);
    }
  }
  return counts;
}

function getGamesPlayed(players: Player[], rounds: Round[]): Map<string, number> {
  const played = new Map<string, number>();
  for (const p of players) played.set(p.id, 0);
  for (const r of rounds) {
    for (const m of r.matches) {
      for (const pid of [...m.teamA, ...m.teamB]) {
        if (played.has(pid)) played.set(pid, (played.get(pid) ?? 0) + 1);
      }
    }
  }
  return played;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function generateNextRound(
  players: Player[],
  courts: Court[],
  rounds: Round[],
  format: TournamentFormat
): Round {
  const roundNumber = rounds.length + 1;
  const maxMatches = Math.min(courts.length, Math.floor(players.length / 4));
  const activeCount = maxMatches * 4;

  const gamesPlayed = getGamesPlayed(players, rounds);
  const partnerCounts = getPartnerCounts(rounds);
  const standings = calculateStandings(players, rounds);
  const rankMap = new Map(standings.map((s) => [s.playerId, s.rank]));

  // Sort by fewest games played first, then randomize tie
  const prioritized = shuffle(players).sort(
    (a, b) => (gamesPlayed.get(a.id) ?? 0) - (gamesPlayed.get(b.id) ?? 0)
  );

  const activePlayers = prioritized.slice(0, activeCount);
  const sittingOut = prioritized.slice(activeCount).map((p) => p.id);
  const matches: Match[] = [];

  if (format === 'mexicano') {
    const ranked = [...activePlayers].sort(
      (a, b) => (rankMap.get(a.id) ?? 999) - (rankMap.get(b.id) ?? 999)
    );
    for (let i = 0; i < maxMatches; i++) {
      const group = ranked.slice(i * 4, i * 4 + 4);
      matches.push({
        id: makeId('m'),
        roundNumber,
        courtId: courts[i].id,
        teamA: [group[0].id, group[3].id],
        teamB: [group[1].id, group[2].id],
        scoreA: null,
        scoreB: null,
        completed: false,
      });
    }
  } else if (format === 'koth' && rounds.length > 0) {
    // Winners move up a court, losers move down a court
    const prevRound = rounds[rounds.length - 1];
    const courtSlots: string[][] = Array.from({ length: courts.length }, () => []);

    prevRound.matches.forEach((m, idx) => {
      const aWon = (m.scoreA ?? 0) >= (m.scoreB ?? 0);
      const winners = aWon ? m.teamA : m.teamB;
      const losers = aWon ? m.teamB : m.teamA;
      const upIdx = Math.max(0, idx - 1);
      const downIdx = Math.min(maxMatches - 1, idx + 1);
      courtSlots[upIdx].push(...winners);
      courtSlots[downIdx].push(...losers);
    });

    const used = new Set<string>();
    const pool = shuffle(activePlayers.map((p) => p.id));

    for (let i = 0; i < maxMatches; i++) {
      const slot = courtSlots[i].filter((id) => !used.has(id) && players.some((p) => p.id === id));
      while (slot.length < 4 && pool.length > 0) {
        const candidate = pool.shift()!;
        if (!used.has(candidate) && !slot.includes(candidate)) {
          slot.push(candidate);
        }
      }
      const chosen = slot.slice(0, 4);
      chosen.forEach((id) => used.add(id));
      if (chosen.length === 4) {
        matches.push({
          id: makeId('m'),
          roundNumber,
          courtId: courts[i].id,
          teamA: [chosen[0], chosen[1]],
          teamB: [chosen[2], chosen[3]],
          scoreA: null,
          scoreB: null,
          completed: false,
        });
      }
    }
  } else if (format === 'mixicano') {
    const males = shuffle(activePlayers.filter((p) => p.gender === 'M'));
    const females = shuffle(activePlayers.filter((p) => p.gender !== 'M'));
    const combined: Player[] = [];
    while (males.length > 0 || females.length > 0) {
      if (males.length > 0) combined.push(males.shift()!);
      if (females.length > 0) combined.push(females.shift()!);
    }
    for (let i = 0; i < maxMatches; i++) {
      const group = combined.slice(i * 4, i * 4 + 4);
      matches.push({
        id: makeId('m'),
        roundNumber,
        courtId: courts[i].id,
        teamA: [group[0].id, group[1].id],
        teamB: [group[2].id, group[3].id],
        scoreA: null,
        scoreB: null,
        completed: false,
      });
    }
  } else {
    // Americano & Team Americano: pick pairings minimizing repeated partners
    const pool = shuffle(activePlayers);
    for (let i = 0; i < maxMatches; i++) {
      const group = pool.slice(i * 4, i * 4 + 4);
      const [p0, p1, p2, p3] = group;

      const options: Array<[[Player, Player], [Player, Player]]> = [
        [[p0, p1], [p2, p3]],
        [[p0, p2], [p1, p3]],
        [[p0, p3], [p1, p2]],
      ];

      let best = options[0];
      let bestCost = Infinity;

      for (const opt of options) {
        const cost =
          (partnerCounts.get(pairKey(opt[0][0].id, opt[0][1].id)) ?? 0) +
          (partnerCounts.get(pairKey(opt[1][0].id, opt[1][1].id)) ?? 0);
        if (cost < bestCost) {
          bestCost = cost;
          best = opt;
        }
      }

      matches.push({
        id: makeId('m'),
        roundNumber,
        courtId: courts[i].id,
        teamA: [best[0][0].id, best[0][1].id],
        teamB: [best[1][0].id, best[1][1].id],
        scoreA: null,
        scoreB: null,
        completed: false,
      });
    }
  }

  return {
    number: roundNumber,
    matches,
    sittingOut,
  };
}

export function formatLabel(format: TournamentFormat): string {
  switch (format) {
    case 'americano':
      return 'Americano';
    case 'mexicano':
      return 'Mexicano';
    case 'mixicano':
      return 'Mixicano';
    case 'team_americano':
      return 'Team Americano';
    case 'koth':
      return 'King of the Hill';
  }
}
