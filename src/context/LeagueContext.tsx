import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  LeagueDatabase,
  LeagueSettings,
  StandingsRow,
  Team,
  Match,
  Player,
  NewsItem,
  FinalFourConfig,
  RoundMvpAward,
  MvpPlayerLeaderboard,
  StandingsOverride,
} from '../types';
import { StorageService } from '../services/storage';
import { FirestoreLeagueService } from '../services/firestoreService';
import { auth, googleProvider } from '../firebase';
import {
  INITIAL_DATABASE,
  INITIAL_FINAL_FOUR,
  INITIAL_MATCHES,
  INITIAL_NEWS,
  INITIAL_TEAMS,
} from '../data/initialData';

interface LeagueContextType {
  db: LeagueDatabase;
  standings: StandingsRow[];
  teams: Team[];
  matches: Match[];
  players: Player[];
  news: NewsItem[];
  finalFour: FinalFourConfig;
  mvpAwards: RoundMvpAward[];
  mvpLeaderboard: MvpPlayerLeaderboard[];
  isAdmin: boolean;
  adminEmail: string | null;
  authReady: boolean;
  activeTab: string;
  selectedTeamId: string | null;
  selectedNewsId: string | null;
  selectedMatchId: string | null;
  standingsMode: 'auto' | 'manual';
  donationCard: string;
  setActiveTab: (tab: string) => void;
  setSelectedTeamId: (id: string | null) => void;
  setSelectedNewsId: (id: string | null) => void;
  setSelectedMatchId: (id: string | null) => void;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  refreshData: () => void;
  updateTeam: (team: Team) => Promise<void>;
  toggleTeamWithdrawn: (teamId: string) => Promise<void>;
  addPlayer: (player: Player) => void;
  updatePlayer: (player: Player) => void;
  deletePlayer: (playerId: string) => void;
  addMatch: (match: Match) => Promise<void>;
  updateMatch: (match: Match) => Promise<void>;
  deleteMatch: (matchId: string) => Promise<void>;
  addNews: (news: NewsItem) => Promise<void>;
  updateNews: (news: NewsItem) => Promise<void>;
  deleteNews: (newsId: string) => Promise<void>;
  updateFinalFour: (config: FinalFourConfig) => Promise<void>;
  addMvpAward: (award: RoundMvpAward) => Promise<void>;
  updateMvpAward: (award: RoundMvpAward) => Promise<void>;
  deleteMvpAward: (awardId: string) => Promise<void>;
  setStandingsMode: (mode: 'auto' | 'manual') => Promise<void>;
  moveTeamInStandings: (teamId: string, direction: 'up' | 'down') => Promise<void>;
  updateTeamStandingsOverride: (teamId: string, override: StandingsOverride) => Promise<void>;
  resetStandingsOverrides: () => Promise<void>;
  populateDemoResults: () => Promise<void>;
  clearAllResults: () => Promise<void>;
  resetDatabase: () => Promise<void>;
  exportDatabaseJson: () => string;
  importDatabaseJson: (jsonString: string) => Promise<{ success: boolean; error?: string }>;
}

const LeagueContext = createContext<LeagueContextType | undefined>(undefined);

export const LeagueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [teams, setTeams] = useState<Team[]>(INITIAL_TEAMS);
  const [matches, setMatches] = useState<Match[]>(INITIAL_MATCHES);
  const [news, setNews] = useState<NewsItem[]>(INITIAL_NEWS);
  const [mvpAwards, setMvpAwards] = useState<RoundMvpAward[]>([]);
  const [settings, setSettings] = useState<LeagueSettings>(INITIAL_DATABASE.settings);
  const [finalFour, setFinalFour] = useState<FinalFourConfig>(INITIAL_FINAL_FOUR);

  const [activeTab, setActiveTabState] = useState<string>('home');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [selectedNewsId, setSelectedNewsId] = useState<string | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  // Watch Firebase Authentication state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const adminOk = await FirestoreLeagueService.checkIsUserAdmin(user);
        setIsAdmin(adminOk);
        setAdminEmail(adminOk ? user.email || null : null);
        if (adminOk) {
          void FirestoreLeagueService.ensureInitialSeeded();
        }
      } else {
        setIsAdmin(false);
        setAdminEmail(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Subscribe to Firestore real-time updates only after authReady
  useEffect(() => {
    if (!authReady) return;
    const unsubscribe = FirestoreLeagueService.subscribeAll({
      onTeams: setTeams,
      onMatches: setMatches,
      onNews: setNews,
      onMvpAwards: setMvpAwards,
      onSettings: setSettings,
      onFinalFour: setFinalFour,
    });
    return () => unsubscribe();
  }, [authReady]);

  const db: LeagueDatabase = useMemo(
    () => ({
      version: '2.0.0-firebase',
      lastUpdated: new Date().toISOString(),
      settings,
      teams,
      players: [],
      matches,
      news,
      finalFour,
      mvpAwards,
    }),
    [settings, teams, matches, news, finalFour, mvpAwards]
  );

  const standings = useMemo(() => StorageService.calculateStandings(db), [db]);
  const mvpLeaderboard = useMemo(() => StorageService.getMvpLeaderboard(db), [db]);

  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const loginWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const adminOk = await FirestoreLeagueService.checkIsUserAdmin(cred.user);
      if (!adminOk) {
        const email = cred.user.email || 'невідомий акаунт';
        await signOut(auth);
        setIsAdmin(false);
        setAdminEmail(null);
        return {
          success: false,
          error: `Акаунт ${email} не має прав адміністратора АБЛ. Увійдіть із обліковим записом власника.`,
        };
      }
      setIsAdmin(true);
      setAdminEmail(cred.user.email || null);
      await FirestoreLeagueService.ensureInitialSeeded();
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Помилка входу через Google';
      if (msg.includes('popup-closed-by-user')) {
        return { success: false, error: 'Вікно входу було закрито.' };
      }
      return { success: false, error: `Не вдалося виконати вхід: ${msg}` };
    }
  };

  const logoutAdmin = async () => {
    await signOut(auth);
    setIsAdmin(false);
    setAdminEmail(null);
  };

  const refreshData = () => {
    // Firestore listeners keep state live automatically
  };

  const updateTeam = async (team: Team) => {
    await FirestoreLeagueService.saveTeam(team);
  };

  const toggleTeamWithdrawn = async (teamId: string) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    await FirestoreLeagueService.saveTeam({
      ...team,
      isWithdrawn: !team.isWithdrawn,
    });
  };

  // Player roster disabled per user request
  const addPlayer = (_player: Player) => {};
  const updatePlayer = (_player: Player) => {};
  const deletePlayer = (_playerId: string) => {};

  const addMatch = async (match: Match) => {
    await FirestoreLeagueService.saveMatch(match);
  };
  const updateMatch = async (match: Match) => {
    await FirestoreLeagueService.saveMatch(match);
  };
  const deleteMatch = async (matchId: string) => {
    await FirestoreLeagueService.deleteMatch(matchId);
  };

  const addNews = async (item: NewsItem) => {
    await FirestoreLeagueService.saveNews(item);
  };
  const updateNews = async (item: NewsItem) => {
    await FirestoreLeagueService.saveNews(item);
  };
  const deleteNews = async (newsId: string) => {
    await FirestoreLeagueService.deleteNews(newsId);
  };

  const updateFinalFour = async (config: FinalFourConfig) => {
    await FirestoreLeagueService.saveFinalFour(config);
  };

  const addMvpAward = async (award: RoundMvpAward) => {
    await FirestoreLeagueService.saveMvpAward(award);
  };
  const updateMvpAward = async (award: RoundMvpAward) => {
    await FirestoreLeagueService.saveMvpAward(award);
  };
  const deleteMvpAward = async (awardId: string) => {
    await FirestoreLeagueService.deleteMvpAward(awardId);
  };

  const setStandingsMode = async (mode: 'auto' | 'manual') => {
    const nextSettings: LeagueSettings = { ...settings, standingsMode: mode };
    if (
      mode === 'manual' &&
      (!nextSettings.manualOrder || nextSettings.manualOrder.length !== teams.length)
    ) {
      nextSettings.manualOrder = standings.map((s) => s.teamId);
    }
    await FirestoreLeagueService.saveSettings(nextSettings);
  };

  const moveTeamInStandings = async (teamId: string, direction: 'up' | 'down') => {
    let order = [...(settings.manualOrder || [])];
    if (order.length !== teams.length) {
      order = standings.map((s) => s.teamId);
    }
    const idx = order.indexOf(teamId);
    if (idx === -1) return;

    if (direction === 'up' && idx > 0) {
      [order[idx - 1], order[idx]] = [order[idx], order[idx - 1]];
    } else if (direction === 'down' && idx < order.length - 1) {
      [order[idx + 1], order[idx]] = [order[idx], order[idx + 1]];
    }

    await FirestoreLeagueService.saveSettings({
      ...settings,
      standingsMode: 'manual',
      manualOrder: order,
    });
  };

  const updateTeamStandingsOverride = async (teamId: string, override: StandingsOverride) => {
    const nextOverrides = {
      ...(settings.standingsOverrides || {}),
      [teamId]: {
        ...(settings.standingsOverrides?.[teamId] || {}),
        ...override,
      },
    };
    await FirestoreLeagueService.saveSettings({
      ...settings,
      standingsMode: 'manual',
      standingsOverrides: nextOverrides,
    });
  };

  const resetStandingsOverrides = async () => {
    await FirestoreLeagueService.saveSettings({
      ...settings,
      standingsMode: 'auto',
      standingsOverrides: {},
      manualOrder: [],
    });
  };

  const populateDemoResults = async () => {
    await FirestoreLeagueService.populateDemoResults(matches);
  };

  const clearAllResults = async () => {
    await FirestoreLeagueService.clearAllResults(matches);
  };

  const resetDatabase = async () => {
    await FirestoreLeagueService.resetToInitial();
  };

  const exportDatabaseJson = (): string => {
    return JSON.stringify(db, null, 2);
  };

  const importDatabaseJson = async (
    jsonString: string
  ): Promise<{ success: boolean; error?: string }> => {
    return FirestoreLeagueService.importDatabaseJson(jsonString);
  };

  return (
    <LeagueContext.Provider
      value={{
        db,
        standings,
        teams,
        matches,
        players: [],
        news,
        finalFour,
        mvpAwards,
        mvpLeaderboard,
        isAdmin,
        adminEmail,
        authReady,
        activeTab,
        selectedTeamId,
        selectedNewsId,
        selectedMatchId,
        standingsMode: settings?.standingsMode || 'auto',
        donationCard: settings?.donationCard || '4400005541086127',
        setActiveTab,
        setSelectedTeamId,
        setSelectedNewsId,
        setSelectedMatchId,
        loginWithGoogle,
        logoutAdmin,
        refreshData,
        updateTeam,
        toggleTeamWithdrawn,
        addPlayer,
        updatePlayer,
        deletePlayer,
        addMatch,
        updateMatch,
        deleteMatch,
        addNews,
        updateNews,
        deleteNews,
        updateFinalFour,
        addMvpAward,
        updateMvpAward,
        deleteMvpAward,
        setStandingsMode,
        moveTeamInStandings,
        updateTeamStandingsOverride,
        resetStandingsOverrides,
        populateDemoResults,
        clearAllResults,
        resetDatabase,
        exportDatabaseJson,
        importDatabaseJson,
      }}
    >
      {children}
    </LeagueContext.Provider>
  );
};

export const useLeague = (): LeagueContextType => {
  const context = useContext(LeagueContext);
  if (!context) {
    throw new Error('useLeague must be used within a LeagueProvider');
  }
  return context;
};
