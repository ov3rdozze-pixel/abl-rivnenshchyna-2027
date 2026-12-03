import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  db,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
} from '../firebase';
import {
  FinalFourConfig,
  LeagueDatabase,
  LeagueSettings,
  Match,
  NewsItem,
  PlayoffMatch,
  RoundMvpAward,
  StandingsOverride,
  Team,
  VenueBadge,
} from '../types';
import {
  INITIAL_DATABASE,
  INITIAL_FINAL_FOUR,
  INITIAL_MATCHES,
  INITIAL_NEWS,
  INITIAL_TEAMS,
} from '../data/initialData';

const clampStr = (val: unknown, maxLen: number, fallback = ''): string => {
  const s = typeof val === 'string' ? val : fallback;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
};

const clampInt = (val: unknown, minVal: number, maxVal: number, fallback = 0): number => {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : fallback;
  return Math.max(minVal, Math.min(maxVal, n));
};

const sanitizeId = (val: unknown, fallback: string): string => {
  const raw = typeof val === 'string' ? val.replace(/[^a-zA-Z0-9_-]/g, '_') : '';
  return (raw.length > 0 ? raw : fallback).slice(0, 64);
};

export function sanitizeTeam(team: Team): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: sanitizeId(team.id, `team_${Date.now()}`),
    name: clampStr(team.name || 'КОМАНДА', 120) || 'КОМАНДА',
    shortName: clampStr(team.shortName || team.name || 'КЛУБ', 60) || 'КЛУБ',
    logoUrl: clampStr(team.logoUrl || '/logos/abl_league.png', 260000) || '/logos/abl_league.png',
    city: clampStr(team.city, 120),
    description: clampStr(team.description, 2000),
    history: clampStr(team.history, 4000),
    coach: clampStr(team.coach, 120),
    homeArena: clampStr(team.homeArena, 200),
    primaryColor: clampStr(team.primaryColor || '#f97316', 32) || '#f97316',
    secondaryColor: clampStr(team.secondaryColor || '#0f172a', 32) || '#0f172a',
    isWithdrawn: Boolean(team.isWithdrawn),
  };
  if (typeof team.foundedYear === 'number' && Number.isFinite(team.foundedYear)) {
    out.foundedYear = clampInt(team.foundedYear, 1900, 2100, 2020);
  }
  return out;
}

const VALID_BADGES: VenueBadge[] = ['Вдома', 'На виїзді', 'Нейтрал.', ''];

export function sanitizeMatch(match: Match): Record<string, unknown> {
  const validStatus =
    match.status === 'completed' || match.status === 'live' ? match.status : 'upcoming';

  const out: Record<string, unknown> = {
    id: sanitizeId(match.id, `m_${Date.now()}`),
    round: clampInt(match.round, 1, 100, 1),
    homeTeamId: sanitizeId(match.homeTeamId, 'kozyri'),
    awayTeamId: sanitizeId(match.awayTeamId, 'shpaniv'),
    date: clampStr(match.date || '2026-11-01', 20) || '2026-11-01',
    time: clampStr(match.time || '14:00', 20) || '14:00',
    venue: clampStr(match.venue || 'Арена АБЛ', 200) || 'Арена АБЛ',
    status: validStatus,
  };

  if (match.homeBadge !== undefined && VALID_BADGES.includes(match.homeBadge)) {
    out.homeBadge = match.homeBadge;
  }
  if (match.awayBadge !== undefined && VALID_BADGES.includes(match.awayBadge)) {
    out.awayBadge = match.awayBadge;
  }
  if (typeof match.homeScore === 'number' && Number.isFinite(match.homeScore)) {
    out.homeScore = clampInt(match.homeScore, 0, 500, 0);
  }
  if (typeof match.awayScore === 'number' && Number.isFinite(match.awayScore)) {
    out.awayScore = clampInt(match.awayScore, 0, 500, 0);
  }
  if (typeof match.notes === 'string' && match.notes.trim().length > 0) {
    out.notes = clampStr(match.notes, 1000);
  }
  return out;
}

export function sanitizeNewsItem(item: NewsItem): Record<string, unknown> {
  const gallery = Array.isArray(item.galleryImages)
    ? item.galleryImages
        .filter((img): img is string => typeof img === 'string' && img.length > 0 && img.length <= 200000)
        .slice(0, 4)
    : [];

  return {
    id: sanitizeId(item.id, `news_${Date.now()}`),
    title: clampStr(item.title || 'Новина АБЛ', 200) || 'Новина АБЛ',
    slug: clampStr(item.slug || `news-${Date.now()}`, 120) || `news-${Date.now()}`,
    excerpt: clampStr(item.excerpt, 500),
    content: clampStr(item.content || 'Деталі незабаром.', 20000) || 'Деталі незабаром.',
    imageUrl: clampStr(item.imageUrl || '/logos/abl_league.png', 250000) || '/logos/abl_league.png',
    galleryImages: gallery,
    publishedAt: clampStr(item.publishedAt || new Date().toISOString().split('T')[0], 20),
    author: clampStr(item.author || 'Редакція порталу', 120),
    category: clampStr(item.category || 'Новини', 80),
    featured: Boolean(item.featured),
  };
}

export function sanitizeMvpAward(award: RoundMvpAward): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: sanitizeId(award.id, `mvp_${Date.now()}`),
    round: clampInt(award.round, 1, 100, 1),
    playerName: clampStr(award.playerName || 'Гравець туру', 120) || 'Гравець туру',
    teamId: sanitizeId(award.teamId, 'kozyri'),
    points: clampInt(award.points, 0, 300, 0),
    rebounds: clampInt(award.rebounds, 0, 150, 0),
    assists: clampInt(award.assists, 0, 150, 0),
  };
  if (typeof award.playerId === 'string' && award.playerId) {
    out.playerId = clampStr(award.playerId, 64);
  }
  if (typeof award.photoUrl === 'string' && award.photoUrl && award.photoUrl.length <= 200000) {
    out.photoUrl = award.photoUrl;
  }
  if (typeof award.matchInfo === 'string' && award.matchInfo) {
    out.matchInfo = clampStr(award.matchInfo, 200);
  }
  if (typeof award.steals === 'number' && Number.isFinite(award.steals)) {
    out.steals = clampInt(award.steals, 0, 100, 0);
  }
  if (typeof award.blocks === 'number' && Number.isFinite(award.blocks)) {
    out.blocks = clampInt(award.blocks, 0, 100, 0);
  }
  if (typeof award.efficiency === 'number' && Number.isFinite(award.efficiency)) {
    out.efficiency = clampInt(award.efficiency, -100, 300, 0);
  }
  if (typeof award.description === 'string' && award.description) {
    out.description = clampStr(award.description, 1000);
  }
  if (typeof award.date === 'string' && award.date) {
    out.date = clampStr(award.date, 20);
  }
  return out;
}

export function sanitizeSettings(settings: LeagueSettings): Record<string, unknown> {
  const sanitizedOverrides: Record<string, StandingsOverride> = {};
  if (settings.standingsOverrides) {
    Object.entries(settings.standingsOverrides)
      .slice(0, 20)
      .forEach(([teamId, ov]) => {
        if (!ov) return;
        const cleanOv: StandingsOverride = {};
        if (typeof ov.played === 'number') cleanOv.played = clampInt(ov.played, 0, 200, 0);
        if (typeof ov.wins === 'number') cleanOv.wins = clampInt(ov.wins, 0, 200, 0);
        if (typeof ov.losses === 'number') cleanOv.losses = clampInt(ov.losses, 0, 200, 0);
        if (typeof ov.pointsScored === 'number') cleanOv.pointsScored = clampInt(ov.pointsScored, 0, 50000, 0);
        if (typeof ov.pointsAllowed === 'number') cleanOv.pointsAllowed = clampInt(ov.pointsAllowed, 0, 50000, 0);
        if (typeof ov.pointsDiff === 'number') cleanOv.pointsDiff = clampInt(ov.pointsDiff, -50000, 50000, 0);
        if (typeof ov.points === 'number') cleanOv.points = clampInt(ov.points, 0, 500, 0);
        sanitizedOverrides[sanitizeId(teamId, teamId)] = cleanOv;
      });
  }

  return {
    seasonName: clampStr(settings.seasonName || 'Сезон 2026–2027', 100),
    winPoints: clampInt(settings.winPoints, 0, 10, 2),
    lossPoints: clampInt(settings.lossPoints, 0, 10, 1),
    forfeitPoints: clampInt(settings.forfeitPoints, 0, 10, 0),
    standingsMode: settings.standingsMode === 'manual' ? 'manual' : 'auto',
    manualOrder: (settings.manualOrder || []).map((id) => sanitizeId(id, id)).slice(0, 20),
    standingsOverrides: sanitizedOverrides,
    donationCard: clampStr(settings.donationCard || '4400005541086127', 64),
  };
}

function sanitizePlayoffMatch(m: PlayoffMatch & { enabled?: boolean }): Record<string, unknown> {
  const out: Record<string, unknown> = {
    date: clampStr(m.date || '', 20),
    time: clampStr(m.time || '', 20),
    venue: clampStr(m.venue || '', 200),
    status: m.status === 'completed' ? 'completed' : 'upcoming',
  };
  if (m.homeTeamId) out.homeTeamId = sanitizeId(m.homeTeamId, '');
  if (m.awayTeamId) out.awayTeamId = sanitizeId(m.awayTeamId, '');
  if (typeof m.homeScore === 'number' && Number.isFinite(m.homeScore)) {
    out.homeScore = clampInt(m.homeScore, 0, 500, 0);
  }
  if (typeof m.awayScore === 'number' && Number.isFinite(m.awayScore)) {
    out.awayScore = clampInt(m.awayScore, 0, 500, 0);
  }
  if (m.winnerTeamId) out.winnerTeamId = sanitizeId(m.winnerTeamId, '');
  if (typeof m.enabled === 'boolean') out.enabled = m.enabled;
  return out;
}

export function sanitizeFinalFour(config: FinalFourConfig): Record<string, unknown> {
  const out: Record<string, unknown> = {
    isActive: Boolean(config.isActive),
    title: clampStr(config.title || 'Фінал чотирьох АБЛ Рівненщини', 120),
    season: clampStr(config.season || '2026–2027', 64),
    qualifiedTeamIds: (config.qualifiedTeamIds || []).map((id) => sanitizeId(id, id)).slice(0, 4),
    semiFinal1: sanitizePlayoffMatch(config.semiFinal1),
    semiFinal2: sanitizePlayoffMatch(config.semiFinal2),
    thirdPlaceMatch: sanitizePlayoffMatch(config.thirdPlaceMatch),
    finalMatch: sanitizePlayoffMatch(config.finalMatch),
  };
  if (config.championTeamId) out.championTeamId = clampStr(config.championTeamId, 64);
  if (config.mvpPlayerName) out.mvpPlayerName = clampStr(config.mvpPlayerName, 120);
  if (config.notes) out.notes = clampStr(config.notes, 1000);
  if (config.announcementDate) out.announcementDate = clampStr(config.announcementDate, 40);
  return out;
}

export interface LeagueRealtimeCallbacks {
  onTeams: (teams: Team[]) => void;
  onMatches: (matches: Match[]) => void;
  onNews: (news: NewsItem[]) => void;
  onMvpAwards: (awards: RoundMvpAward[]) => void;
  onSettings: (settings: LeagueSettings) => void;
  onFinalFour: (config: FinalFourConfig) => void;
}

export class FirestoreLeagueService {
  public static async checkIsUserAdmin(user: User | null): Promise<boolean> {
    if (!user || !user.emailVerified) return false;
    if (user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
      return true;
    }
    try {
      const snap = await getDoc(doc(db, 'admins', user.uid));
      return snap.exists();
    } catch {
      return false;
    }
  }

  public static subscribeAll(callbacks: LeagueRealtimeCallbacks): () => void {
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        collection(db, 'teams'),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => d.data() as Team);
            // Preserve initial canonical order for original teams
            const orderIndex = new Map(INITIAL_TEAMS.map((t, i) => [t.id, i]));
            list.sort((a, b) => (orderIndex.get(a.id) ?? 999) - (orderIndex.get(b.id) ?? 999));
            callbacks.onTeams(list);
          } else {
            callbacks.onTeams(INITIAL_TEAMS);
          }
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'teams')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'matches'),
        (snap) => {
          if (!snap.empty) {
            callbacks.onMatches(snap.docs.map((d) => d.data() as Match));
          } else {
            callbacks.onMatches(INITIAL_MATCHES);
          }
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'matches')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'news'),
        (snap) => {
          if (!snap.empty) {
            callbacks.onNews(snap.docs.map((d) => d.data() as NewsItem));
          } else {
            callbacks.onNews(INITIAL_NEWS);
          }
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'news')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'mvpAwards'),
        (snap) => {
          callbacks.onMvpAwards(snap.docs.map((d) => d.data() as RoundMvpAward));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'mvpAwards')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'leagueConfig', 'settings'),
        (snap) => {
          if (snap.exists()) {
            callbacks.onSettings(snap.data() as LeagueSettings);
          } else {
            callbacks.onSettings(INITIAL_DATABASE.settings);
          }
        },
        (error) => handleFirestoreError(error, OperationType.GET, 'leagueConfig/settings')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'leagueConfig', 'finalFour'),
        (snap) => {
          if (snap.exists()) {
            callbacks.onFinalFour(snap.data() as FinalFourConfig);
          } else {
            callbacks.onFinalFour(INITIAL_FINAL_FOUR);
          }
        },
        (error) => handleFirestoreError(error, OperationType.GET, 'leagueConfig/finalFour')
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }

  public static async ensureInitialSeeded(): Promise<void> {
    try {
      const teamsSnap = await getDocs(collection(db, 'teams'));
      if (!teamsSnap.empty) return;

      // Seed teams first so match/mvp referential integrity rules see all teams
      const teamsBatch = writeBatch(db);
      INITIAL_TEAMS.forEach((team) => {
        teamsBatch.set(doc(db, 'teams', team.id), sanitizeTeam(team));
      });
      teamsBatch.set(
        doc(db, 'leagueConfig', 'settings'),
        sanitizeSettings(INITIAL_DATABASE.settings)
      );
      teamsBatch.set(
        doc(db, 'leagueConfig', 'finalFour'),
        sanitizeFinalFour(INITIAL_FINAL_FOUR)
      );
      await teamsBatch.commit();

      const dataBatch = writeBatch(db);
      INITIAL_MATCHES.forEach((m) => {
        dataBatch.set(doc(db, 'matches', m.id), sanitizeMatch(m));
      });
      INITIAL_NEWS.forEach((n) => {
        dataBatch.set(doc(db, 'news', n.id), sanitizeNewsItem(n));
      });
      await dataBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'teams');
    }
  }

  public static async saveTeam(team: Team): Promise<void> {
    await this.ensureInitialSeeded();
    const clean = sanitizeTeam(team);
    const id = String(clean.id);
    try {
      await setDoc(doc(db, 'teams', id), clean);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teams/${id}`);
    }
  }

  public static async saveMatch(match: Match): Promise<void> {
    await this.ensureInitialSeeded();
    const clean = sanitizeMatch(match);
    const id = String(clean.id);
    try {
      await setDoc(doc(db, 'matches', id), clean);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `matches/${id}`);
    }
  }

  public static async deleteMatch(matchId: string): Promise<void> {
    await this.ensureInitialSeeded();
    try {
      await deleteDoc(doc(db, 'matches', matchId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `matches/${matchId}`);
    }
  }

  public static async saveNews(item: NewsItem): Promise<void> {
    await this.ensureInitialSeeded();
    const clean = sanitizeNewsItem(item);
    const id = String(clean.id);
    try {
      await setDoc(doc(db, 'news', id), clean);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `news/${id}`);
    }
  }

  public static async deleteNews(newsId: string): Promise<void> {
    await this.ensureInitialSeeded();
    try {
      await deleteDoc(doc(db, 'news', newsId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `news/${newsId}`);
    }
  }

  public static async saveMvpAward(award: RoundMvpAward): Promise<void> {
    await this.ensureInitialSeeded();
    const clean = sanitizeMvpAward(award);
    const id = String(clean.id);
    try {
      await setDoc(doc(db, 'mvpAwards', id), clean);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `mvpAwards/${id}`);
    }
  }

  public static async deleteMvpAward(awardId: string): Promise<void> {
    await this.ensureInitialSeeded();
    try {
      await deleteDoc(doc(db, 'mvpAwards', awardId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `mvpAwards/${awardId}`);
    }
  }

  public static async saveSettings(settings: LeagueSettings): Promise<void> {
    await this.ensureInitialSeeded();
    try {
      await setDoc(doc(db, 'leagueConfig', 'settings'), sanitizeSettings(settings));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'leagueConfig/settings');
    }
  }

  public static async saveFinalFour(config: FinalFourConfig): Promise<void> {
    await this.ensureInitialSeeded();
    try {
      await setDoc(doc(db, 'leagueConfig', 'finalFour'), sanitizeFinalFour(config));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'leagueConfig/finalFour');
    }
  }

  public static async populateDemoResults(currentMatches: Match[]): Promise<void> {
    await this.ensureInitialSeeded();
    if (currentMatches.length < 4) return;
    const demoScores: [number, number][] = [
      [78, 71],
      [84, 89],
      [92, 68],
      [65, 74],
    ];
    try {
      const batch = writeBatch(db);
      demoScores.forEach(([homeScore, awayScore], idx) => {
        const m = currentMatches[idx];
        if (!m) return;
        batch.set(
          doc(db, 'matches', m.id),
          sanitizeMatch({ ...m, status: 'completed', homeScore, awayScore })
        );
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'matches');
    }
  }

  public static async clearAllResults(currentMatches: Match[]): Promise<void> {
    await this.ensureInitialSeeded();
    try {
      const batch = writeBatch(db);
      currentMatches.forEach((m) => {
        const { homeScore: _h, awayScore: _a, ...rest } = m;
        batch.set(doc(db, 'matches', m.id), sanitizeMatch({ ...rest, status: 'upcoming' }));
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'matches');
    }
  }

  public static async resetToInitial(): Promise<void> {
    try {
      const [matchSnap, newsSnap, mvpSnap] = await Promise.all([
        getDocs(collection(db, 'matches')),
        getDocs(collection(db, 'news')),
        getDocs(collection(db, 'mvpAwards')),
      ]);

      const batch1 = writeBatch(db);
      INITIAL_TEAMS.forEach((team) => {
        batch1.set(doc(db, 'teams', team.id), sanitizeTeam(team));
      });
      batch1.set(doc(db, 'leagueConfig', 'settings'), sanitizeSettings(INITIAL_DATABASE.settings));
      batch1.set(doc(db, 'leagueConfig', 'finalFour'), sanitizeFinalFour(INITIAL_FINAL_FOUR));
      await batch1.commit();

      const batch2 = writeBatch(db);
      matchSnap.docs.forEach((d) => batch2.delete(d.ref));
      newsSnap.docs.forEach((d) => batch2.delete(d.ref));
      mvpSnap.docs.forEach((d) => batch2.delete(d.ref));
      INITIAL_MATCHES.forEach((m) => {
        batch2.set(doc(db, 'matches', m.id), sanitizeMatch(m));
      });
      INITIAL_NEWS.forEach((n) => {
        batch2.set(doc(db, 'news', n.id), sanitizeNewsItem(n));
      });
      await batch2.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'leagueConfig/settings');
    }
  }

  public static async importDatabaseJson(
    jsonString: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const parsed = JSON.parse(jsonString) as LeagueDatabase;
      if (!parsed.teams || !Array.isArray(parsed.teams) || parsed.teams.length === 0) {
        return { success: false, error: 'Некоректний формат файлу: відсутній список команд.' };
      }

      const [existingMatches, existingNews, existingMvp] = await Promise.all([
        getDocs(collection(db, 'matches')),
        getDocs(collection(db, 'news')),
        getDocs(collection(db, 'mvpAwards')),
      ]);

      const batch1 = writeBatch(db);
      parsed.teams.forEach((team) => {
        const clean = sanitizeTeam(team);
        batch1.set(doc(db, 'teams', String(clean.id)), clean);
      });
      batch1.set(
        doc(db, 'leagueConfig', 'settings'),
        sanitizeSettings(parsed.settings || INITIAL_DATABASE.settings)
      );
      batch1.set(
        doc(db, 'leagueConfig', 'finalFour'),
        sanitizeFinalFour(parsed.finalFour || INITIAL_FINAL_FOUR)
      );
      await batch1.commit();

      const batch2 = writeBatch(db);
      existingMatches.docs.forEach((d) => batch2.delete(d.ref));
      existingNews.docs.forEach((d) => batch2.delete(d.ref));
      existingMvp.docs.forEach((d) => batch2.delete(d.ref));

      (parsed.matches || []).forEach((m) => {
        const clean = sanitizeMatch(m);
        batch2.set(doc(db, 'matches', String(clean.id)), clean);
      });
      (parsed.news || []).forEach((n) => {
        const clean = sanitizeNewsItem(n);
        batch2.set(doc(db, 'news', String(clean.id)), clean);
      });
      (parsed.mvpAwards || []).forEach((a) => {
        const clean = sanitizeMvpAward(a);
        batch2.set(doc(db, 'mvpAwards', String(clean.id)), clean);
      });
      await batch2.commit();

      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Невідома помилка';
      return { success: false, error: `Помилка імпорту: ${message}` };
    }
  }
}
