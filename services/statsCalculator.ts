import { Team, MatchResult, Ranking, PlayoffRound } from '../types';

export const calculateRankings = (
  teams: Team[],
  matches: MatchResult[][],
  playoffs: PlayoffRound[] = []
): Ranking[] => {
  if (!teams.length) {
    return [];
  }

  const statsMap = new Map<number, { wins: number; losses: number }>();
  teams.forEach(team => statsMap.set(team.id, { wins: 0, losses: 0 }));

  // Calculate stats from main tournament matches
  for (let i = 0; i < teams.length; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      const winnerId = matches[i]?.[j];
      if (winnerId) {
        const teamAId = teams[i].id;
        const teamBId = teams[j].id;
        const loserId = winnerId === teamAId ? teamBId : teamAId;
        
        statsMap.get(winnerId)!.wins++;
        statsMap.get(loserId)!.losses++;
      }
    }
  }
  
  // Add stats from playoff rounds
  playoffs.forEach(playoff => {
    const playoffTeams = playoff.teams;
    for (let i = 0; i < playoffTeams.length; i++) {
        for (let j = i + 1; j < playoffTeams.length; j++) {
            const winnerId = playoff.matches[i]?.[j];
            if(winnerId) {
                const teamAId = playoffTeams[i].id;
                const teamBId = playoffTeams[j].id;
                const loserId = winnerId === teamAId ? teamBId : teamAId;

                statsMap.get(winnerId)!.wins++;
                statsMap.get(loserId)!.losses++;
            }
        }
    }
  });


  const stats = teams.map(team => {
    const { wins, losses } = statsMap.get(team.id)!;
    const gamesPlayed = wins + losses;
    const winRate = gamesPlayed > 0 ? wins / gamesPlayed : 0;
    return { ...team, wins, losses, gamesPlayed, winRate };
  });

  stats.sort((a, b) => {
    if (b.winRate !== a.winRate) {
      return b.winRate - a.winRate;
    }
    if (b.wins !== a.wins) {
      return b.wins - a.wins;
    }
    return a.name.localeCompare(b.name);
  });

  return stats;
};


export const findTies = (rankings: Ranking[]): Ranking[][] => {
    if (rankings.length < 2) return [];

    const ties: { [key: string]: Ranking[] } = {};
    rankings.forEach(r => {
        const key = r.winRate.toFixed(10); // Use a fixed precision key for win rates
        if (!ties[key]) {
            ties[key] = [];
        }
        ties[key].push(r);
    });

    return Object.values(ties).filter(group => group.length > 1);
}