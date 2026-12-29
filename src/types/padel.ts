export type TournamentFormat =
  | 'americano'
  | 'mexicano'
  | 'mixicano'
  | 'team_americano'
  | 'koth';

export type ScoringMode = 'points' | 'tennis';

export type Gender = 'M' | 'F';

export type UserRole = 'admin' | 'user';

export interface UserAccount {
  id: string;
  name: string;
  phone: string;
  gender: Gender;
  role: UserRole;
  createdAt: string;
}

export interface Player {
  id: string;
  name: string;
  phone?: string;
  userId?: string;
  gender?: Gender;
  teamId?: string;
}

export interface Court {
  id: string;
  name: string;
}

export interface Match {
  id: string;
  roundNumber: number;
  courtId: string;
  teamA: [string, string];
  teamB: [string, string];
  scoreA: number | null;
  scoreB: number | null;
  /** Tennis live point index: 0='0', 1='15', 2='30', 3='40', 4='AD' */
  tennisPointA?: number;
  tennisPointB?: number;
  completed: boolean;
}

export interface Round {
  number: number;
  matches: Match[];
  sittingOut: string[];
}

export interface PlayerStanding {
  playerId: string;
  name: string;
  rank: number;
  played: number;
  wins: number;
  losses: number;
  draws: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDiff: number;
}

export interface Tournament {
  id: string;
  name: string;
  format: TournamentFormat;
  scoringMode?: ScoringMode;
  targetScore: number;
  scheduledAt?: string;
  finished?: boolean;
  courts: Court[];
  players: Player[];
  rounds: Round[];
  createdAt: string;
  updatedAt: string;
}
