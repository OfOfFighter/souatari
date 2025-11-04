import React, { useState, useMemo } from 'react';
import { History, Tournament, AllTimeTeamStats, PlayoffRound, Team } from '../types';
import { useTranslations } from '../i18n/LanguageContext';

const PlayoffDetails: React.FC<{ playoff: PlayoffRound }> = ({ playoff }) => {
    const { t } = useTranslations();
    const rankings = useMemo(() => {
        const stats = playoff.teams.map((team) => {
            let wins = 0;
            let losses = 0;
            const teamIndex = playoff.teams.findIndex(t => t.id === team.id);

            for (let i = 0; i < playoff.teams.length; i++) {
                if (i === teamIndex) continue;
                const result = playoff.matches[teamIndex]?.[i];
                if (result === team.id) wins++;
                else if (result !== null) losses++;
            }
            const gamesPlayed = wins + losses;
            const winRate = gamesPlayed > 0 ? wins / gamesPlayed : 0;
            return { ...team, wins, losses, winRate };
        });
        return stats.sort((a, b) => b.winRate - a.winRate || b.wins - a.wins);
    }, [playoff]);
    
    return (
        <div className="bg-primary/50 p-3 rounded-md mt-2">
            <h5 className="font-semibold text-center mb-2">{playoff.name}</h5>
             <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-accent">
                        <th className="p-1 text-left">{t('rank')}</th>
                        <th className="p-1 text-left">{t('team')}</th>
                        <th className="p-1 text-center">{t('wins')}</th>
                        <th className="p-1 text-center">{t('losses')}</th>
                    </tr>
                </thead>
                <tbody>
                    {rankings.map((r, i) => (
                        <tr key={r.id} className="border-b border-accent/50">
                            <td className="p-1">{i + 1}</td>
                            <td className="p-1">{r.name}</td>
                            <td className="p-1 text-center text-win">{r.wins}</td>
                            <td className="p-1 text-center text-loss">{r.losses}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

const TournamentDetails: React.FC<{ tournament: Tournament }> = ({ tournament }) => {
    const { t } = useTranslations();
    return (
        <div className="bg-accent/30 p-4 rounded-lg mt-2 space-y-4">
            <div>
                <h4 className="font-semibold mb-2">{t('finalRankings')}</h4>
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-accent">
                            <th className="p-1 text-left">{t('rank')}</th>
                            <th className="p-1 text-left">{t('team')}</th>
                            <th className="p-1 text-center">{t('wins')}</th>
                            <th className="p-1 text-center">{t('losses')}</th>
                            <th className="p-1 text-center">{t('winRate')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tournament.ranking.map((r, i) => (
                            <tr key={r.id} className="border-b border-accent/50">
                                <td className="p-1">{i + 1}</td>
                                <td className="p-1">{r.name}</td>
                                <td className="p-1 text-center">{r.wins}</td>
                                <td className="p-1 text-center">{r.losses}</td>
                                <td className="p-1 text-center">{(r.winRate * 100).toFixed(1)}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {tournament.playoffs && tournament.playoffs.length > 0 && (
                <div>
                    <h4 className="font-semibold mb-2">{t('playoffs')}</h4>
                    <div className="space-y-2">
                        {tournament.playoffs.map((playoff, index) => (
                            <PlayoffDetails key={index} playoff={playoff} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

const AllTimeStats: React.FC<{ stats: { [teamName: string]: AllTimeTeamStats } }> = ({ stats }) => {
    // FIX: Destructure language from useTranslations to use it for conditional rendering.
    const { t, language } = useTranslations();
    const [selectedTeam, setSelectedTeam] = useState<string | null>(null);

    const sortedStats = useMemo(() => {
        return Object.entries(stats).sort(([, a], [, b]) => {
            const winRateA = a.totalLosses + a.totalWins === 0 ? 0 : a.totalWins / (a.totalLosses + a.totalWins);
            const winRateB = b.totalLosses + b.totalWins === 0 ? 0 : b.totalWins / (b.totalLosses + b.totalWins);
            if (winRateB !== winRateA) {
                return winRateB - winRateA;
            }
            return b.totalWins - a.totalWins;
        });
    }, [stats]);

    return (
        <div className="bg-secondary p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-bold mb-4">{t('allTimeStats')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <h3 className="text-lg font-semibold mb-2">{t('overallRankings')}</h3>
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-accent">
                                <th className="p-2">{t('team')}</th>
                                <th className="p-2 text-center">{t('wins')}</th>
                                <th className="p-2 text-center">{t('losses')}</th>
                                <th className="p-2 text-center">{t('winRate')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedStats.map(([name, data]) => (
                                <tr key={name} className={`border-b border-accent/50 hover:bg-accent/30 cursor-pointer ${selectedTeam === name ? 'bg-accent/50' : ''}`} onClick={() => setSelectedTeam(name)}>
                                    <td className="p-2 font-semibold">{name}</td>
                                    <td className="p-2 text-center text-win">{data.totalWins}</td>
                                    <td className="p-2 text-center text-loss">{data.totalLosses}</td>
                                    <td className="p-2 text-center">
                                        {(data.totalWins + data.totalLosses > 0 ? (data.totalWins / (data.totalWins + data.totalLosses)) * 100 : 0).toFixed(1)}%
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div>
                    <h3 className="text-lg font-semibold mb-2">{t('headToHead')} {selectedTeam && `(${selectedTeam})`}</h3>
                    {selectedTeam && stats[selectedTeam] ? (
                        <div className="max-h-80 overflow-y-auto">
                        <table className="w-full text-left">
                             <thead>
                                <tr className="border-b border-accent sticky top-0 bg-secondary">
                                    <th className="p-2">{t('opponent')}</th>
                                    <th className="p-2 text-center">{t('result')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(stats[selectedTeam].headToHead).sort(([a], [b]) => a.localeCompare(b)).map(([opponent, h2h]) => (
                                    <tr key={opponent} className="border-b border-accent/50">
                                        <td className="p-2">{opponent}</td>
                                        <td className="p-2 text-center">
                                            {language === 'ja' ?
                                                <span><span className="text-win">{h2h.wins}勝</span> - <span className="text-loss">{h2h.losses}敗</span></span>
                                                : <span><span className="text-win">{h2h.wins}W</span> - <span className="text-loss">{h2h.losses}L</span></span>
                                            }
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        </div>
                    ) : (
                        <p className="text-highlight mt-4 text-center">{t('selectTeamForH2H')}</p>
                    )}
                </div>
            </div>
        </div>
    );
};


const HistoryView: React.FC<{ history: History }> = ({ history }) => {
    const { t } = useTranslations();
    const [expandedTournament, setExpandedTournament] = useState<number | null>(null);

    const toggleTournament = (id: number) => {
        setExpandedTournament(expandedTournament === id ? null : id);
    };
    
    const sortedTournaments = useMemo(() => {
        return [...history.tournaments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [history.tournaments]);

    if (history.tournaments.length === 0) {
        return (
            <div className="text-center p-10 bg-secondary rounded-lg">
                <h2 className="text-2xl font-bold text-text-primary">{t('noHistory')}</h2>
                <p className="text-highlight mt-2">{t('finishTournamentToSave')}</p>
            </div>
        )
    }

    return (
        <div className="space-y-8">
            <AllTimeStats stats={history.allTimeStats} />
            <div className="bg-secondary p-6 rounded-lg shadow-lg">
                <h2 className="text-xl font-bold mb-4">{t('tournamentHistory')}</h2>
                <div className="space-y-2">
                    {sortedTournaments.map((t) => (
                        <div key={t.id} className="bg-accent/50 rounded-lg">
                            <button onClick={() => toggleTournament(t.id)} className="w-full text-left p-4 flex justify-between items-center hover:bg-accent transition-colors">
                                <div>
                                    <p className="font-bold text-lg">{t.name}</p>
                                    <p className="text-sm text-highlight">{new Date(t.date).toLocaleDateString()}</p>
                                </div>
                                <span className={`transform transition-transform ${expandedTournament === t.id ? 'rotate-180' : 'rotate-0'}`}>▼</span>
                            </button>
                            {expandedTournament === t.id && <TournamentDetails tournament={t} />}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default HistoryView;