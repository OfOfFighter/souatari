import React, { useState, useCallback, useEffect } from 'react';
import { Tournament, Team, MatchResult, History, Ranking, PlayoffRound } from './types';
import TournamentView from './components/TournamentView';
import HistoryView from './components/HistoryView';
import { DownloadIcon, UploadIcon, HistoryIcon, TrophyIcon } from './components/icons';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useTranslations } from './i18n/LanguageContext';

const App: React.FC = () => {
  const { language, setLanguage, t } = useTranslations();
  const [activeView, setActiveView] = useState<'tournament' | 'history'>('tournament');
  const [tournamentName, setTournamentName] = useState<string>(t('tournament'));
  const [teams, setTeams] = useState<Team[]>([
    { id: 1, name: 'Team A' },
    { id: 2, name: 'Team B' },
    { id: 3, name: 'Team C' },
    { id: 4, name: 'Team D' },
  ]);
  const [matches, setMatches] = useState<MatchResult[][]>([]);
  const [history, setHistory] = useLocalStorage<History>('tournamentHistory', { tournaments: [], allTimeStats: {} });

  const initializeMatches = useCallback((currentTeams: Team[]) => {
    const teamCount = currentTeams.length;
    const newMatches = Array(teamCount).fill(null).map(() => Array(teamCount).fill(null));
    setMatches(newMatches);
  }, []);
  
  useEffect(() => {
    initializeMatches(teams);
  }, [teams, initializeMatches]);
  
  useEffect(() => {
    document.title = t('title');
  }, [t]);


  const handleFinishTournament = (ranking: Ranking[], playoffs: PlayoffRound[]) => {
    const roundNumber = (history.tournaments.filter(t => t.name.startsWith(tournamentName)).length) + 1;
    const newTournament: Tournament = {
      id: Date.now(),
      name: `${tournamentName} 第${roundNumber}回`,
      teams,
      matches,
      ranking,
      date: new Date().toISOString(),
      playoffs: playoffs.length > 0 ? playoffs : undefined,
    };

    // Update all-time stats
    const updatedStats = JSON.parse(JSON.stringify(history.allTimeStats));

    // Initialize new teams
    ranking.forEach(team => {
        if (!updatedStats[team.name]) {
            updatedStats[team.name] = { totalWins: 0, totalLosses: 0, headToHead: {} };
        }
    });

    // Update total wins/losses from final ranking
    ranking.forEach(teamRecord => {
        if (updatedStats[teamRecord.name]) {
             // We calculate from scratch based on all tournaments to ensure consistency
        }
    });

    const allTournaments = [...history.tournaments, newTournament];
    const freshStats: History['allTimeStats'] = {};

    allTournaments.forEach(tourney => {
        const allTeamsInTourney = tourney.teams;

        // Init stats for all teams in this tourney
        allTeamsInTourney.forEach(t => {
            if (!freshStats[t.name]) {
                freshStats[t.name] = { totalWins: 0, totalLosses: 0, headToHead: {} };
            }
        });
        
        const processMatches = (matchList: MatchResult[][], teamList: Team[]) => {
            for(let i=0; i < teamList.length; i++) {
                for (let j = i + 1; j < teamList.length; j++) {
                    const winnerId = matchList[i]?.[j];
                    if (winnerId) {
                        const teamA = teamList[i];
                        const teamB = teamList[j];
                        const winner = winnerId === teamA.id ? teamA : teamB;
                        const loser = winnerId === teamA.id ? teamB : teamA;

                        if (!freshStats[winner.name].headToHead[loser.name]) freshStats[winner.name].headToHead[loser.name] = { wins: 0, losses: 0 };
                        if (!freshStats[loser.name].headToHead[winner.name]) freshStats[loser.name].headToHead[winner.name] = { wins: 0, losses: 0 };
                        
                        freshStats[winner.name].headToHead[loser.name].wins++;
                        freshStats[loser.name].headToHead[winner.name].losses++;
                    }
                }
            }
        };
        
        processMatches(tourney.matches, tourney.teams);
        tourney.playoffs?.forEach(p => processMatches(p.matches, p.teams));

        tourney.ranking.forEach(r => {
            if(freshStats[r.name]){
                freshStats[r.name].totalWins += r.wins;
                freshStats[r.name].totalLosses += r.losses;
            }
        });
    });


    // Recalculate total wins/losses from scratch
    Object.values(freshStats).forEach(stat => {
        stat.totalWins = 0;
        stat.totalLosses = 0;
    });

    allTournaments.forEach(tourney => {
        tourney.ranking.forEach(rankInfo => {
            if(freshStats[rankInfo.name]) {
                freshStats[rankInfo.name].totalWins += rankInfo.wins;
                freshStats[rankInfo.name].totalLosses += rankInfo.losses;
            }
        });
    });


    setHistory({
      tournaments: [...history.tournaments, newTournament],
      allTimeStats: freshStats
    });
    
    // Reset for next tournament
    const currentTeams = teams.map(t => ({...t}));
    setTeams(currentTeams);
    initializeMatches(currentTeams);

    alert(t('tournamentSavedToHistory', { tournamentName: newTournament.name }));
    setActiveView('history');
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(history, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const totalTournaments = history.tournaments.length;
    const exportFileDefaultName = `${tournamentName}_history_${totalTournaments}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };
  
  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target?.result;
          if (typeof text === 'string') {
            const importedHistory: History = JSON.parse(text);
            if (importedHistory.tournaments && importedHistory.allTimeStats) {
              setHistory(importedHistory);

              if (importedHistory.tournaments.length > 0) {
                const mostRecentTournament = [...importedHistory.tournaments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
                const baseName = mostRecentTournament.name.replace(/ 第\d+回$/, '');
                setTournamentName(baseName);

                const newTeams = mostRecentTournament.teams.map(t => ({ id: t.id, name: t.name }));
                setTeams(newTeams);
                
                alert(t('importSuccessAndLoaded'));
                setActiveView('tournament');
              } else {
                 alert(t('importSuccess'));
                 setActiveView('history');
              }
            } else {
              throw new Error("Invalid file format");
            }
          }
        } catch (error) {
          console.error("Failed to import history:", error);
          alert(t('importFailed'));
        }
      };
      reader.readAsText(file);
      event.target.value = ''; // Reset input
    }
  };


  return (
    <div className="min-h-screen bg-primary font-sans">
      <header className="bg-secondary shadow-md">
        <nav className="container mx-auto px-6 py-3 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-text-primary">{t('title')}</h1>
          <div className="flex items-center space-x-2 md:space-x-4">
            <button onClick={() => setActiveView('tournament')} className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${activeView === 'tournament' ? 'bg-highlight/50 text-white' : 'hover:bg-accent'}`}>
                <TrophyIcon />
                <span>{t('tournament')}</span>
            </button>
            <button onClick={() => setActiveView('history')} className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${activeView === 'history' ? 'bg-highlight/50 text-white' : 'hover:bg-accent'}`}>
                <HistoryIcon />
                <span>{t('history')}</span>
            </button>
             <button onClick={handleExport} title={t('exportHistory')} className="p-2 bg-accent hover:bg-highlight/50 rounded-lg transition-colors"><DownloadIcon /></button>
            <label htmlFor="import-file" className="p-2 bg-accent hover:bg-highlight/50 rounded-lg transition-colors cursor-pointer" title={t('importHistory')}><UploadIcon /></label>
            <input type="file" id="import-file" accept=".json" className="hidden" onChange={handleImport} />
            <button
              onClick={() => setLanguage(language === 'ja' ? 'en' : 'ja')}
              className="p-2 w-12 bg-accent hover:bg-highlight/50 rounded-lg transition-colors font-semibold"
              title={t('languageToggle')}
            >
              {language === 'ja' ? 'J/E' : 'E/J'}
            </button>
          </div>
        </nav>
      </header>

      <main className="container mx-auto p-6">
        {activeView === 'tournament' ? (
          <TournamentView 
            teams={teams}
            setTeams={setTeams}
            matches={matches}
            setMatches={setMatches}
            tournamentName={tournamentName}
            setTournamentName={setTournamentName}
            onFinishTournament={handleFinishTournament}
          />
        ) : (
          <HistoryView history={history} />
        )}
      </main>
      
    </div>
  );
};

export default App;
