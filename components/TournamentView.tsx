import React, { useState, useMemo, useEffect } from 'react';
import { Team, MatchResult, Ranking, PlayoffRound } from '../types';
import { calculateRankings, findTies } from '../services/statsCalculator';
import { ShuffleIcon, ChevronDownIcon } from './icons';
import { useTranslations } from '../i18n/LanguageContext';

interface TournamentViewProps {
  teams: Team[];
  setTeams: React.Dispatch<React.SetStateAction<Team[]>>;
  matches: MatchResult[][];
  setMatches: React.Dispatch<React.SetStateAction<MatchResult[][]>>;
  tournamentName: string;
  setTournamentName: React.Dispatch<React.SetStateAction<string>>;
  onFinishTournament: (ranking: Ranking[], playoffs: PlayoffRound[]) => void;
}

const TournamentView: React.FC<TournamentViewProps> = ({
  teams,
  setTeams,
  matches,
  setMatches,
  tournamentName,
  setTournamentName,
  onFinishTournament,
}) => {
  const { t } = useTranslations();
  const [playoffs, setPlayoffs] = useState<PlayoffRound[]>([]);
  const [schedule, setSchedule] = useState<{ team1: Team; team2: Team }[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(true);
  const [firstGoer, setFirstGoer] = useState<Team | null>(null);

  const teamMap = useMemo(() => new Map(teams.map(t => [t.id, t])), [teams]);
  const teamIndexMap = useMemo(() => new Map(teams.map((t, i) => [t.id, i])), [teams]);


  useEffect(() => {
    // Reset schedule if teams change
    setSchedule([]);
  }, [teams]);

  const rankings = useMemo(() => calculateRankings(teams, matches, playoffs), [teams, matches, playoffs]);
  const ties = useMemo(() => findTies(rankings), [rankings]);

  const nextMatch = useMemo(() => {
    if (schedule.length === 0) return null;
    for (const match of schedule) {
      const index1 = teamIndexMap.get(match.team1.id);
      const index2 = teamIndexMap.get(match.team2.id);
      if (index1 !== undefined && index2 !== undefined && matches[index1]?.[index2] === null) {
        return match;
      }
    }
    return null; // All scheduled matches are played
  }, [schedule, matches, teamIndexMap]);

  useEffect(() => {
    if (nextMatch) {
      // Randomly select who goes first
      const first = Math.random() < 0.5 ? nextMatch.team1 : nextMatch.team2;
      setFirstGoer(first);
    } else {
      // Reset when there's no next match
      setFirstGoer(null);
    }
  }, [nextMatch]); // This effect runs only when nextMatch changes


  const handleTeamNameChange = (id: number, name: string) => {
    setTeams(teams.map(team => (team.id === id ? { ...team, name } : team)));
  };

  const addTeam = () => {
    const newId = teams.length > 0 ? Math.max(...teams.map(t => t.id)) + 1 : 1;
    const newTeam = { id: newId, name: `Team ${teams.length + 1}` };
    setTeams([...teams, newTeam]);
  };

  const removeTeam = (id: number) => {
    if (teams.length <= 2) {
      alert(t('minTwoTeams'));
      return;
    }
    setTeams(teams.filter(team => team.id !== id));
  };
  
  const handleMatchClick = (i: number, j: number, winnerId: number) => {
    const newMatches = matches.map(row => [...row]);
    if (newMatches[i][j] === winnerId) {
      newMatches[i][j] = null; // Unset winner
    } else {
      newMatches[i][j] = winnerId;
    }
    newMatches[j][i] = newMatches[i][j];
    setMatches(newMatches);
  };

  const generateSchedule = () => {
    if (teams.length < 2) return;
    const allMatches: { team1: Team, team2: Team }[] = [];
    for (let i = 0; i < teams.length; i++) {
        for (let j = i + 1; j < teams.length; j++) {
            allMatches.push({ team1: teams[i], team2: teams[j] });
        }
    }

    // Fisher-Yates shuffle
    for (let i = allMatches.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [allMatches[i], allMatches[j]] = [allMatches[j], allMatches[i]];
    }
    setSchedule(allMatches);
  };

  const createPlayoff = (tiedTeams: Team[]) => {
    const teamCount = tiedTeams.length;
    const newPlayoff: PlayoffRound = {
        name: t('playoffFor', { teams: tiedTeams.map(t=>t.name).join(', ') }),
        teams: tiedTeams,
        matches: Array(teamCount).fill(null).map(() => Array(teamCount).fill(null))
    };
    setPlayoffs([...playoffs, newPlayoff]);
  };

  const handlePlayoffMatchClick = (playoffIndex: number, i: number, j: number, winnerId: number) => {
    const newPlayoffs = [...playoffs];
    const playoff = newPlayoffs[playoffIndex];
    const newMatches = playoff.matches.map(row => [...row]);
    if(newMatches[i][j] === winnerId) {
        newMatches[i][j] = null;
    } else {
        newMatches[i][j] = winnerId;
    }
    newMatches[j][i] = newMatches[i][j];
    playoff.matches = newMatches;
    setPlayoffs(newPlayoffs);
  };
  
  const allGamesPlayed = useMemo(() => {
    for (let i = 0; i < teams.length; i++) {
        for (let j = i + 1; j < teams.length; j++) {
            if (matches[i]?.[j] === null) return false;
        }
    }
    for(const playoff of playoffs) {
        const p_teams = playoff.teams;
        for(let i=0; i < p_teams.length; i++) {
            for(let j=i+1; j < p_teams.length; j++) {
                if(playoff.matches[i]?.[j] === null) return false;
            }
        }
    }
    return true;
  }, [teams, matches, playoffs]);


  const handleFinish = () => {
    if(!allGamesPlayed) {
        if(!window.confirm(t('incompleteMatchesConfirmation'))) {
            return;
        }
    }
    onFinishTournament(rankings, playoffs);
    setSchedule([]);
  };

  return (
    <div className="space-y-8">
      <section className="bg-secondary rounded-lg shadow-lg">
        <button onClick={() => setIsSettingsOpen(!isSettingsOpen)} className="w-full flex justify-between items-center p-4">
            <h2 className="text-xl font-bold">{t('tournamentSettings')}</h2>
            <ChevronDownIcon className={`w-6 h-6 transform transition-transform ${isSettingsOpen ? 'rotate-180' : ''}`} />
        </button>
        {isSettingsOpen && (
            <div className="p-6 pt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label htmlFor="tournament-name" className="block text-sm font-medium text-highlight mb-1">{t('tournamentName')}</label>
                    <input
                    id="tournament-name"
                    type="text"
                    value={tournamentName}
                    onChange={(e) => setTournamentName(e.target.value)}
                    className="w-full bg-primary p-2 border border-accent rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>
                <div>
                    <h3 className="text-lg font-semibold mb-2">{t('teamManagement')}</h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                    {teams.map((team) => (
                        <div key={team.id} className="flex items-center space-x-2">
                        <input
                            type="text"
                            value={team.name}
                            onChange={(e) => handleTeamNameChange(team.id, e.target.value)}
                            className="flex-grow bg-primary p-2 border border-accent rounded-md"
                        />
                        <button onClick={() => removeTeam(team.id)} className="text-red-500 hover:text-red-400 p-2 rounded-full bg-accent/50">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                        </div>
                    ))}
                    </div>
                    <button onClick={addTeam} className="mt-2 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors">
                    {t('addTeam')}
                    </button>
                </div>
                </div>
            </div>
        )}
      </section>

      <section className="bg-secondary p-6 rounded-lg shadow-lg">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">{t('roundRobinTable')}</h2>
            <button onClick={generateSchedule} className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors">
                <ShuffleIcon />
                <span>{t('generateSchedule')}</span>
            </button>
        </div>
        <div className="bg-primary/70 text-center p-4 rounded-lg mb-4 border border-accent">
            {nextMatch && firstGoer ? (
                <div className="py-2">
                    <p className="text-lg">
                        {t('nextMatch', { team1: nextMatch.team1.name, team2: nextMatch.team2.name }).split(nextMatch.team1.name)[0]}
                        <span className="font-bold text-yellow-300">{nextMatch.team1.name}</span>
                        {t('nextMatch', { team1: nextMatch.team1.name, team2: nextMatch.team2.name }).split(nextMatch.team1.name)[1].split(nextMatch.team2.name)[0]}
                        <span className="font-bold text-yellow-300">{nextMatch.team2.name}</span>
                        {t('nextMatch', { team1: nextMatch.team1.name, team2: nextMatch.team2.name }).split(nextMatch.team2.name)[1]}
                    </p>
                    <p className="block mt-2 text-xl">
                         {t('firstGoer', { firstGoer: firstGoer.name }).split(firstGoer.name)[0]}
                         <span className="font-bold text-cyan-300 underline animate-pulse">{firstGoer.name}</span>
                         {t('firstGoer', { firstGoer: firstGoer.name }).split(firstGoer.name)[1]}
                    </p>
                    <p className="text-sm text-highlight mt-2 block">{t('enterResultPrompt')}</p>
                </div>
            ) : (
                 <p className="text-lg font-bold text-green-400 py-2">
                    {schedule.length > 0 ? t('allMatchesFinished') : t('pressGenerateSchedule')}
                </p>
            )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[600px]">
            <thead>
              <tr>
                <th className="border border-accent p-2 bg-primary"></th>
                {teams.map((team, i) => (
                  <th key={team.id} className="border border-accent p-2 bg-primary text-highlight whitespace-nowrap" title={team.name}>
                    {i+1}. {team.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {teams.map((rowTeam, i) => (
                <tr key={rowTeam.id}>
                  <td className="border border-accent p-2 bg-primary font-bold whitespace-nowrap">
                    <span className="text-highlight mr-2">{i + 1}</span>{rowTeam.name}
                  </td>
                  {teams.map((colTeam, j) => {
                    if (i === j) {
                      return <td key={colTeam.id} className="border border-accent p-2 bg-gray-700"></td>;
                    }
                    const winnerId = matches[i]?.[j];
                    const isRowWinner = winnerId === rowTeam.id;
                    const isColWinner = winnerId === colTeam.id;
                    
                    const isNextMatchCell = nextMatch &&
                      ((rowTeam.id === nextMatch.team1.id && colTeam.id === nextMatch.team2.id) ||
                       (rowTeam.id === nextMatch.team2.id && colTeam.id === nextMatch.team1.id));
                    
                    const shouldHighlight = i > j && isNextMatchCell;

                    return (
                      <td key={colTeam.id} className={`border p-1 text-center transition-colors ${shouldHighlight ? 'animate-pulse-border border-yellow-300/50' : 'border-accent'}`}>
                        { i > j ? (
                          <div className="flex justify-center items-center space-x-1">
                              <button title={t('teamWins', { teamName: rowTeam.name })} onClick={() => handleMatchClick(i, j, rowTeam.id)} className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${isRowWinner ? 'bg-win text-white font-bold' : 'bg-primary hover:bg-highlight/30'}`}>
                                ←
                              </button>
                              <button title={t('teamWins', { teamName: colTeam.name })} onClick={() => handleMatchClick(i, j, colTeam.id)} className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${isColWinner ? 'bg-win text-white font-bold' : 'bg-primary hover:bg-highlight/30'}`}>
                                ↑
                              </button>
                          </div>
                        ) : <span></span> }
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-secondary p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-bold mb-4">{t('currentRankings')}</h2>
            <table className="w-full text-left">
                <thead>
                    <tr className="border-b border-accent">
                        <th className="p-2">{t('rank')}</th>
                        <th className="p-2">{t('team')}</th>
                        <th className="p-2 text-center">{t('wins')}</th>
                        <th className="p-2 text-center">{t('losses')}</th>
                        <th className="p-2 text-center">{t('winRate')}</th>
                    </tr>
                </thead>
                <tbody>
                    {rankings.map((r, i) => (
                        <tr key={r.id} className="border-b border-accent/50">
                            <td className="p-2">{i + 1}</td>
                            <td className="p-2 font-semibold">{r.name}</td>
                            <td className="p-2 text-center text-win">{r.wins}</td>
                            <td className="p-2 text-center text-loss">{r.losses}</td>
                            <td className="p-2 text-center">{(r.winRate * 100).toFixed(1)}%</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {ties.length > 0 && (
                <div className="mt-4">
                    <h3 className="font-semibold text-yellow-400 mb-2">{t('tiedRankings')}</h3>
                    {ties.map((tieGroup, index) => (
                        <div key={index} className="bg-accent/30 p-3 rounded-md mb-2 flex justify-between items-center">
                            <span>{t('teamsAreTied', { teams: tieGroup.map(t => t.name).join(', ') })}</span>
                            <button onClick={() => createPlayoff(tieGroup)} className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold py-1 px-3 rounded-md">
                                {t('createPlayoff')}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
        
        <div className="bg-secondary p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-bold mb-4">{t('matchSchedule')}</h2>
            {schedule.length > 0 ? (
                <ol className="list-decimal list-inside space-y-2 max-h-80 overflow-y-auto">
                    {schedule.map((match, index) => {
                         const index1 = teamIndexMap.get(match.team1.id);
                         const index2 = teamIndexMap.get(match.team2.id);
                         const isPlayed = index1 !== undefined && index2 !== undefined && matches[index1]?.[index2] !== null;
                         return (
                            <li key={index} className={`p-2 rounded-md ${isPlayed ? 'bg-primary/50 text-gray-400 line-through' : 'bg-accent/30'}`}>
                                {t('matchup', {team1: match.team1.name, team2: match.team2.name})}
                            </li>
                         )
                    })}
                </ol>
            ) : (
                <p className="text-highlight text-center mt-4">{t('pressGenerateScheduleToCreate')}</p>
            )}
        </div>

      </section>
        
      {playoffs.length > 0 && (
            <section className="bg-secondary p-6 rounded-lg shadow-lg space-y-4">
                <h2 className="text-xl font-bold">{t('playoffs')}</h2>
                {playoffs.map((playoff, pIndex) => (
                    <div key={pIndex} className="bg-primary/50 p-4 rounded-md">
                        <h3 className="font-semibold mb-2">{playoff.name}</h3>
                        <div className="overflow-x-auto">
                           <table className="w-full text-sm">
                            <thead>
                                <tr>
                                    <th className="p-1 border-b border-accent"></th>
                                    {playoff.teams.map(t => <th key={t.id} className="p-1 border-b border-accent font-semibold text-highlight">{t.name}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {playoff.teams.map((rowTeam, i) => (
                                    <tr key={rowTeam.id}>
                                        <td className="p-1 font-semibold text-highlight border-r border-accent">{rowTeam.name}</td>
                                        {playoff.teams.map((colTeam, j) => {
                                            if (i === j) return <td key={colTeam.id} className="bg-gray-700"></td>;
                                            const winnerId = playoff.matches[i]?.[j];
                                            const isRowWinner = winnerId === rowTeam.id;
                                            const isColWinner = winnerId === colTeam.id;
                                            const needsInput = i > j && winnerId === null;
                                            return (
                                                <td key={colTeam.id} className={`p-1 text-center border transition-colors ${needsInput ? 'animate-pulse-border border-yellow-300/50' : 'border-transparent'}`}>
                                                     { i > j ? (
                                                        <div className="flex justify-center items-center space-x-1">
                                                            <button title={t('teamWins', {teamName: rowTeam.name})} onClick={() => handlePlayoffMatchClick(pIndex, i, j, rowTeam.id)} className={`w-5 h-5 rounded-full flex items-center justify-center text-xs transition-colors ${isRowWinner ? 'bg-win text-white' : 'bg-accent/50 hover:bg-highlight/30'}`}>←</button>
                                                            <button title={t('teamWins', {teamName: colTeam.name})} onClick={() => handlePlayoffMatchClick(pIndex, i, j, colTeam.id)} className={`w-5 h-5 rounded-full flex items-center justify-center text-xs transition-colors ${isColWinner ? 'bg-win text-white' : 'bg-accent/50 hover:bg-highlight/30'}`}>↑</button>
                                                        </div>
                                                     ) : <span></span>}
                                                </td>
                                            )
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                           </table>
                        </div>
                    </div>
                ))}
            </section>
        )}

      <section className="mt-8 flex justify-center">
        <button 
          onClick={handleFinish}
          className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg text-lg transition-colors shadow-lg"
        >
          {t('finishTournament')}
        </button>
      </section>
    </div>
  );
};

export default TournamentView;
