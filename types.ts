export interface Team {
  id: number;
  name: string;
}

export type MatchResult = number | null; // Winning team's ID or null

export interface Ranking extends Team {
    wins: number;
    losses: number;
    gamesPlayed: number;
    winRate: number;
}

export interface PlayoffRound {
  name: string;
  teams: Team[];
  matches: MatchResult[][];
}

export interface Tournament {
  id: number;
  name: string;
  date: string;
  teams: Team[];
  matches: MatchResult[][];
  ranking: Ranking[];
  playoffs?: PlayoffRound[];
}

export interface HeadToHeadStats {
    wins: number;
    losses: number;
}

export interface AllTimeTeamStats {
    totalWins: number;
    totalLosses: number;
    headToHead: {
        [opponentName: string]: HeadToHeadStats;
    };
}

export interface History {
  tournaments: Tournament[];
  allTimeStats: {
    [teamName: string]: AllTimeTeamStats;
  };
}