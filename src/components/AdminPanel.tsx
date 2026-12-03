import React, { useState, useEffect } from 'react';
import { useLeague } from '../context/LeagueContext';
import {
  Team,
  Player,
  Match,
  NewsItem,
  FinalFourConfig,
  RoundMvpAward,
  StandingsOverride,
  VenueBadge,
} from '../types';
import { VenueStatusBadge } from './VenueStatusBadge';
import { compressImageToDataUrl } from '../utils/imageUpload';
import {
  Settings,
  Trophy,
  Shield,
  Users,
  Calendar,
  Newspaper,
  Database,
  Plus,
  Trash2,
  Edit2,
  Check,
  RotateCcw,
  Download,
  Upload,
  AlertTriangle,
  Flame,
  Save,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  Award,
  X,
  Clock,
  MapPin,
  Star,
  Lock,
  Image as ImageIcon,
  Ban,
  Undo2,
} from 'lucide-react';

export const AdminPanel: React.FC = () => {
  const {
    db,
    standings,
    teams,
    players,
    matches,
    news,
    finalFour,
    mvpAwards,
    mvpLeaderboard,
    standingsMode,
    setStandingsMode,
    moveTeamInStandings,
    updateTeamStandingsOverride,
    resetStandingsOverrides,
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
    populateDemoResults,
    clearAllResults,
    resetDatabase,
    adminEmail,
    exportDatabaseJson,
    importDatabaseJson,
  } = useLeague();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'standings' | 'teams' | 'players' | 'matches' | 'mvp' | 'news' | 'finalfour' | 'database'
  >('overview');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setErrorMessage(null);
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(null), 3000);
  };

  const showError = (msg: string) => {
    setSaveMessage(null);
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 4500);
  };

  // ----------------------------------------------------
  // STANDINGS ROW EDIT STATE
  // ----------------------------------------------------
  const [editingStandingsTeamId, setEditingStandingsTeamId] = useState<string | null>(null);
  const [standingsOverrideForm, setStandingsOverrideForm] = useState<StandingsOverride>({});

  // ----------------------------------------------------
  // TEAMS EDIT STATE
  // ----------------------------------------------------
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);

  const handleSaveTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;
    updateTeam(editingTeam);
    setEditingTeam(null);
    showNotification(`Дані команди ${editingTeam.name} збережено!`);
  };

  // ----------------------------------------------------
  // PLAYERS EDIT STATE (ROSTER & TRANSFERS)
  // ----------------------------------------------------
  const [playerTeamFilter, setPlayerTeamFilter] = useState<string>('kozyri');
  const [isAddingPlayer, setIsAddingPlayer] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [newPlayer, setNewPlayer] = useState<Partial<Player>>({
    teamId: 'kozyri',
    name: '',
    number: 10,
    position: 'SG',
    positionNameUk: 'Атакуючий захисник',
    heightCm: 190,
    birthYear: 2000,
    stats: { games: 0, points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0 },
  });

  const handleSaveNewPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayer.name || !newPlayer.teamId) return;
    const playerToAdd: Player = {
      id: `p_${Date.now()}`,
      teamId: newPlayer.teamId,
      name: newPlayer.name,
      number: Number(newPlayer.number) || 0,
      position: (newPlayer.position as any) || 'SG',
      positionNameUk: newPlayer.positionNameUk || 'Захисник',
      heightCm: Number(newPlayer.heightCm) || undefined,
      birthYear: Number(newPlayer.birthYear) || undefined,
      stats: newPlayer.stats || { games: 0, points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0 },
    };
    addPlayer(playerToAdd);
    setIsAddingPlayer(false);
    showNotification('Гравця успішно додано!');
  };

  const handleSaveEditPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlayer) return;
    updatePlayer(editingPlayer);
    setEditingPlayer(null);
    showNotification('Дані гравця оновлено!');
  };

  // ----------------------------------------------------
  // MATCHES EDIT STATE (UPCOMING & SCORES)
  // ----------------------------------------------------
  const [isAddingMatch, setIsAddingMatch] = useState(false);
  const [editingUpcomingMatch, setEditingUpcomingMatch] = useState<Match | null>(null);
  const [editingScoreMatch, setEditingScoreMatch] = useState<Match | null>(null);
  const [matchAdminFilter, setMatchAdminFilter] = useState<'all' | 'upcoming' | 'completed'>('all');

  const getTeamHomeArena = (teamId?: string): string => {
    const found = teams.find((t) => t.id === teamId);
    return found?.homeArena || 'Спорткомплекс НУВГП, м. Рівне';
  };

  const [newMatch, setNewMatch] = useState<Partial<Match>>({
    round: 1,
    homeTeamId: 'kozyri',
    awayTeamId: 'shpaniv',
    homeBadge: 'Вдома',
    awayBadge: 'На виїзді',
    date: '2026-11-20',
    time: '14:00',
    venue: 'Спорткомплекс НУВГП, м. Рівне',
    status: 'upcoming',
  });

  const handleSaveNewMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMatch.homeTeamId || !newMatch.awayTeamId) return;
    if (newMatch.homeTeamId === newMatch.awayTeamId) {
      alert('Господар і гість не можуть бути однією командою');
      return;
    }
    const matchToAdd: Match = {
      id: `m_${Date.now()}`,
      round: Number(newMatch.round) || 1,
      homeTeamId: newMatch.homeTeamId,
      awayTeamId: newMatch.awayTeamId,
      homeBadge: newMatch.homeBadge !== undefined ? newMatch.homeBadge : 'Вдома',
      awayBadge: newMatch.awayBadge !== undefined ? newMatch.awayBadge : 'На виїзді',
      date: newMatch.date || '2026-11-20',
      time: newMatch.time || '14:00',
      venue: newMatch.venue || getTeamHomeArena(newMatch.homeTeamId),
      status: 'upcoming',
    };
    addMatch(matchToAdd);
    setIsAddingMatch(false);
    showNotification('Новий матч успішно заплановано!');
  };

  const handleSaveUpcomingMatchEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUpcomingMatch) return;
    updateMatch(editingUpcomingMatch);
    setEditingUpcomingMatch(null);
    showNotification('Параметри матчу оновлено!');
  };

  const handleSaveScoreMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScoreMatch) return;
    const { quarters: _omitQuarters, ...matchWithoutQuarters } = editingScoreMatch;
    updateMatch(matchWithoutQuarters);
    setEditingScoreMatch(null);
    showNotification('Результат поєдинку успішно внесено, таблиця автоматично перерахована!');
  };

  // ----------------------------------------------------
  // TOP MVP ТУРУ EDIT STATE
  // ----------------------------------------------------
  const [isAddingMvp, setIsAddingMvp] = useState(false);
  const [editingMvp, setEditingMvp] = useState<RoundMvpAward | null>(null);
  const [newMvp, setNewMvp] = useState<Partial<RoundMvpAward>>({
    round: 1,
    playerName: '',
    teamId: 'kozyri',
    matchInfo: '',
    points: 20,
    rebounds: 8,
    assists: 5,
    steals: 2,
    blocks: 1,
    efficiency: 25,
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  const handleSaveNewMvp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMvp.playerName || !newMvp.teamId) {
      alert('Будь ласка, вкажіть ім\'я гравця та команду');
      return;
    }
    const award: RoundMvpAward = {
      id: `mvp_${Date.now()}`,
      round: Number(newMvp.round) || 1,
      playerName: newMvp.playerName,
      teamId: newMvp.teamId,
      matchInfo: newMvp.matchInfo || '',
      points: Number(newMvp.points) || 0,
      rebounds: Number(newMvp.rebounds) || 0,
      assists: Number(newMvp.assists) || 0,
      steals: Number(newMvp.steals) || 0,
      blocks: Number(newMvp.blocks) || 0,
      efficiency: Number(newMvp.efficiency) || 0,
      description: newMvp.description || '',
      date: newMvp.date || new Date().toISOString().split('T')[0],
    };
    addMvpAward(award);
    setIsAddingMvp(false);
    setNewMvp({
      round: (Number(newMvp.round) || 1) + 1,
      playerName: '',
      teamId: 'kozyri',
      matchInfo: '',
      points: 20,
      rebounds: 8,
      assists: 5,
      steals: 2,
      blocks: 1,
      efficiency: 25,
      description: '',
      date: new Date().toISOString().split('T')[0],
    });
    showNotification('Нагороду MVP туру успішно додано!');
  };

  const handleSaveEditMvp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMvp) return;
    updateMvpAward(editingMvp);
    setEditingMvp(null);
    showNotification('Дані MVP туру оновлено!');
  };

  // ----------------------------------------------------
  // NEWS EDIT STATE
  // ----------------------------------------------------
  const [isAddingNews, setIsAddingNews] = useState(false);
  const [editingNews, setEditingNews] = useState<NewsItem | null>(null);
  const [newNews, setNewNews] = useState<Partial<NewsItem>>({
    title: '',
    category: 'Новини',
    excerpt: '',
    content: '',
    imageUrl: '/logos/abl_league.png',
    galleryImages: [],
    publishedAt: new Date().toISOString().split('T')[0],
    author: 'Редакція порталу',
    featured: false,
  });

  const handleNewsCoverUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'new' | 'edit'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1200, 0.8, 180000);
      if (target === 'new') {
        setNewNews((prev) => ({ ...prev, imageUrl: dataUrl }));
      } else {
        setEditingNews((prev) => (prev ? { ...prev, imageUrl: dataUrl } : prev));
      }
      showNotification('Фото обкладинки завантажено!');
    } catch {
      showError('Не вдалося завантажити зображення. Спробуйте інший файл.');
    } finally {
      e.target.value = '';
    }
  };

  const handleNewsGalleryUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'new' | 'edit'
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const currentCount =
      target === 'new'
        ? (newNews.galleryImages || []).length
        : (editingNews?.galleryImages || []).length;
    const remainingSlots = Math.max(0, 4 - currentCount);

    if (remainingSlots === 0) {
      showError('Максимум 4 додаткових фото для однієї статті.');
      e.target.value = '';
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    try {
      const uploaded = await Promise.all(
        filesToProcess.map((f) => compressImageToDataUrl(f, 1000, 0.76, 140000))
      );
      if (target === 'new') {
        setNewNews((prev) => ({
          ...prev,
          galleryImages: [...(prev.galleryImages || []), ...uploaded].slice(0, 4),
        }));
      } else {
        setEditingNews((prev) =>
          prev
            ? {
                ...prev,
                galleryImages: [...(prev.galleryImages || []), ...uploaded].slice(0, 4),
              }
            : prev
        );
      }
      if (files.length > remainingSlots) {
        showNotification(`Додано ${uploaded.length} фото (ліміт — 4 фото на статтю).`);
      } else {
        showNotification(`Додано фото до статті: ${uploaded.length}`);
      }
    } catch {
      showError('Помилка під час завантаження фото.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveNewNews = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNews.title || !newNews.content) return;
    const itemToAdd: NewsItem = {
      id: `news_${Date.now()}`,
      title: newNews.title,
      slug: `news-${Date.now()}`,
      category: newNews.category || 'Новини',
      excerpt: newNews.excerpt || newNews.content.slice(0, 140),
      content: newNews.content,
      imageUrl: newNews.imageUrl || '/logos/abl_league.png',
      galleryImages: newNews.galleryImages || [],
      publishedAt: newNews.publishedAt || new Date().toISOString().split('T')[0],
      author: newNews.author || 'Редакція порталу',
      featured: Boolean(newNews.featured),
    };
    addNews(itemToAdd);
    setIsAddingNews(false);
    setNewNews({
      title: '',
      category: 'Новини',
      excerpt: '',
      content: '',
      imageUrl: '/logos/abl_league.png',
      galleryImages: [],
      publishedAt: new Date().toISOString().split('T')[0],
      author: 'Редакція порталу',
      featured: false,
    });
    showNotification('Новину успішно опубліковано!');
  };

  const handleSaveEditNews = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNews) return;
    updateNews(editingNews);
    setEditingNews(null);
    showNotification('Новину оновлено!');
  };

  // ----------------------------------------------------
  // FINAL FOUR MANAGEMENT
  // ----------------------------------------------------
  const [ffConfig, setFfConfig] = useState<FinalFourConfig>(() => ({ ...finalFour }));

  useEffect(() => {
    setFfConfig({ ...finalFour });
  }, [finalFour]);

  useEffect(() => {
    setFfConfig({ ...finalFour });
  }, [finalFour]);

  const handleAutoPickTop4 = () => {
    const top4 = standings.filter((s) => !s.isWithdrawn).slice(0, 4).map((s) => s.teamId);
    if (top4.length < 4) {
      alert('Недостатньо активних команд у турнірній таблиці.');
      return;
    }
    const updated: FinalFourConfig = {
      ...ffConfig,
      qualifiedTeamIds: top4,
      semiFinal1: {
        ...ffConfig.semiFinal1,
        homeTeamId: top4[0],
        awayTeamId: top4[3],
      },
      semiFinal2: {
        ...ffConfig.semiFinal2,
        homeTeamId: top4[1],
        awayTeamId: top4[2],
      },
    };
    setFfConfig(updated);
    updateFinalFour(updated);
    showNotification('Топ-4 команди успішно підтягнуто з турнірної таблиці!');
  };

  const handleSaveFinalFour = () => {
    updateFinalFour(ffConfig);
    showNotification('Налаштування Фіналу чотирьох збережено!');
  };

  // ----------------------------------------------------
  // DATABASE BACKUP & RESTORE
  // ----------------------------------------------------
  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(exportDatabaseJson());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `abl_rivne_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showNotification('Резервну копію успішно завантажено!');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const res = await importDatabaseJson(content);
      if (res.success) {
        showNotification('Базу даних Firestore успішно відновлено з файлу!');
      } else {
        showError(res.error || 'Помилка імпорту');
      }
      input.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Toast Notifications */}
      {saveMessage && (
        <div className="fixed top-24 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-2xl animate-bounce">
          <CheckCircle2 className="w-4 h-4" />
          <span>{saveMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="fixed top-24 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-rose-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-2xl">
          <AlertTriangle className="w-4 h-4" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Admin Panel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="w-6 h-6 text-orange-500 animate-spin-slow" />
            <h2 className="font-athletic text-3xl font-extrabold uppercase text-white tracking-wide">
              ПАНЕЛЬ КЕРУВАННЯ АБЛ
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Повне автономне керування командами, складами, матчами, MVP туру та турнірною таблицею
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={populateDemoResults}
            className="px-3 py-1.5 bg-orange-600/20 text-orange-400 hover:bg-orange-600/30 border border-orange-500/30 rounded-lg text-xs font-bold uppercase transition-colors"
          >
            + Демо 1 тур
          </button>
          <button
            onClick={clearAllResults}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold uppercase transition-colors"
          >
            Скинути до 0-0
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800">
        {[
          { id: 'overview', label: 'ОГЛЯД', icon: Trophy },
          { id: 'standings', label: 'ТУРНІРНА ТАБЛИЦЯ (РУЧНЕ)', icon: Trophy },
          { id: 'teams', label: 'КОМАНДИ (9)', icon: Shield },
          { id: 'players', label: 'СКЛАД ТА ГРАВЦІ', icon: Users },
          { id: 'matches', label: 'МАТЧІ ТА РОЗКЛАД', icon: Calendar },
          { id: 'mvp', label: 'TOP MVP ТУРУ', icon: Award },
          { id: 'news', label: 'НОВИНИ', icon: Newspaper },
          { id: 'finalfour', label: 'ФІНАЛ ЧОТИРЬОХ', icon: Flame },
          { id: 'database', label: 'БАЗА ДАНИХ ТА БЕКАП', icon: Database },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/30'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* 1. OVERVIEW */}
      {/* ========================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
              <div className="font-athletic text-3xl font-extrabold text-white">9</div>
              <div className="text-xs font-semibold text-slate-400 uppercase">КОМАНД У ЛІЗІ</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
              <div className="font-athletic text-3xl font-extrabold text-orange-400">{players.length}</div>
              <div className="text-xs font-semibold text-slate-400 uppercase">ГРАВЦІВ У БАЗІ</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
              <div className="font-athletic text-3xl font-extrabold text-white">{matches.length}</div>
              <div className="text-xs font-semibold text-slate-400 uppercase">МАТЧІВ У КАЛЕНДАРІ</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
              <div className="font-athletic text-3xl font-extrabold text-amber-400">{mvpAwards.length}</div>
              <div className="text-xs font-semibold text-slate-400 uppercase">НАГОРОД MVP ТУРУ</div>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#0f141e] border border-slate-800 space-y-4">
            <h3 className="font-athletic text-xl font-bold uppercase text-white tracking-wide flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-orange-500" />
              <span>МОЖЛИВОСТІ АДМІНІСТРАТОРА</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-300">
              <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-1">
                <strong className="text-white block font-bold">1. Турнірна таблиця (Переміщення):</strong>
                <p className="text-slate-400">
                  Ви можете перемикати між автоматичним підрахунком за матчами та ручним режимом зі стрілочками ▲ / ▼ для довільного переміщення команд та ручного коригування очок.
                </p>
              </div>
              <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-1">
                <strong className="text-white block font-bold">2. Склад команд та трансфери:</strong>
                <p className="text-slate-400">
                  Додавайте, редагуйте номери, позиції, зріст та переводьте гравців між командами ліги у вкладці «Склад та гравці».
                </p>
              </div>
              <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-1">
                <strong className="text-white block font-bold">3. Календар та найближчі матчі:</strong>
                <p className="text-slate-400">
                  Редагуйте дати, час, арени майбутніх поєдинків та вносьте фінальні рахунки матчів.
                </p>
              </div>
              <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-1">
                <strong className="text-white block font-bold">4. Вкладка Top MVP туру:</strong>
                <p className="text-slate-400">
                  Призначайте найцінніших гравців за кожен тур чемпіонату, система автоматично формує рейтинг за кількістю нагород MVP.
                </p>
              </div>
            </div>
          </div>

          {/* Firebase Auth & Cloud Firestore Status */}
          <div className="p-6 rounded-2xl bg-[#0f141e] border border-orange-500/30 space-y-5 shadow-lg">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-athletic text-xl font-bold uppercase text-white tracking-wide">
                    ЗАХИСТ FIREBASE ТА ХМАРНА СИНХРОНІЗАЦІЯ
                  </h3>
                  <p className="text-xs text-slate-400">
                    Дані зберігаються у хмарній базі Firestore та миттєво оновлюються для всіх відвідувачів сайту.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Firebase Live Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase block">
                  Авторизований адміністратор (Google Auth)
                </span>
                <span className="text-sm font-bold text-white break-all">
                  {adminEmail || 'Підтверджений акаунт Google'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase block">
                  Статус прав запису (Firestore Rules)
                </span>
                <span className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Повний доступ адміністратора підтверджено</span>
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 text-xs text-slate-400">
              <strong className="text-slate-200 block font-bold uppercase tracking-wider">
                Секретні способи відкрити вікно входу:
              </strong>
              <ul className="list-disc list-inside space-y-1 text-slate-400">
                <li><strong className="text-orange-400 font-semibold">Потрійний клік:</strong> Швидко натисніть 3 рази на емблему АБЛ у шапці сайту.</li>
                <li><strong className="text-orange-400 font-semibold">Гарячі клавіші:</strong> Натисніть <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono text-[10px]">Ctrl + Shift + A</kbd> або <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono text-[10px]">Alt + A</kbd> будь-де на сайті.</li>
                <li><strong className="text-orange-400 font-semibold">Адреса посилання:</strong> Додайте <code className="text-orange-300 font-mono">#admin</code> у кінець адреси сайту в браузері.</li>
                <li><strong className="text-orange-400 font-semibold">Прихований замок:</strong> Маленький непомітний значок замка біля знака © у самому низу сайту.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. STANDINGS MANUAL REORDER & OVERRIDES */}
      {/* ========================================================= */}
      {activeTab === 'standings' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#0f141e] border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-athletic text-2xl font-bold uppercase text-white tracking-wide">
                  РЕЖИМ ТУРНІРНОЇ ТАБЛИЦІ
                </h3>
                <p className="text-xs text-slate-400">
                  Оберіть: автоматичний підрахунок формулами за зіграними матчами або ручне переміщення та зміна показників.
                </p>
              </div>

              <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                <button
                  onClick={() => {
                    setStandingsMode('auto');
                    showNotification('Увімкнено автоматичний підрахунок за результатами матчів');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    standingsMode === 'auto'
                      ? 'bg-orange-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Авто-підрахунок (Матчі)
                </button>
                <button
                  onClick={() => {
                    setStandingsMode('manual');
                    showNotification('Увімкнено ручне налаштування та переміщення');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    standingsMode === 'manual'
                      ? 'bg-orange-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Ручний режим (Переміщення)
                </button>
              </div>
            </div>

            {standingsMode === 'manual' && (
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-amber-300">
                <span>
                  Ви можете переміщувати команди вгору/вниз кнопками ▲ / ▼ або редагувати кількість ігор, перемог та балів вручну.
                </span>
                <button
                  onClick={() => {
                    resetStandingsOverrides();
                    showNotification('Скинуто до автоматичного розрахунку!');
                  }}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-bold"
                >
                  Скинути до авто
                </button>
              </div>
            )}
          </div>

          {/* Standings Reorder Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0f141e]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="py-3 px-3 text-center w-24">МІСЦЕ / РУХ</th>
                  <th className="py-3 px-4">КОМАНДА</th>
                  <th className="py-3 px-3 text-center">ІГРИ (І)</th>
                  <th className="py-3 px-3 text-center">В</th>
                  <th className="py-3 px-3 text-center">П</th>
                  <th className="py-3 px-3 text-center">ОЗ</th>
                  <th className="py-3 px-3 text-center">ОП</th>
                  <th className="py-3 px-3 text-center text-orange-400 font-bold">БАЛИ</th>
                  <th className="py-3 px-3 text-right">ДІЇ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {standings.map((row, idx) => {
                  const isWithdrawn = Boolean(row.isWithdrawn);
                  return (
                    <tr
                      key={row.teamId}
                      className={`hover:bg-slate-800/40 transition-all ${
                        isWithdrawn ? 'opacity-50 hover:opacity-75 bg-rose-950/15' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <span className={`font-athletic text-base font-bold w-5 ${isWithdrawn ? 'text-rose-400/70 line-through' : 'text-slate-300'}`}>
                            #{row.rank}
                          </span>
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveTeamInStandings(row.teamId, 'up')}
                              className="p-1 rounded bg-slate-800 hover:bg-orange-600 disabled:opacity-20 text-white transition-colors"
                              title="Перемістити вище"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === standings.length - 1}
                              onClick={() => moveTeamInStandings(row.teamId, 'down')}
                              className="p-1 rounded bg-slate-800 hover:bg-orange-600 disabled:opacity-20 text-white transition-colors"
                              title="Перемістити нижче"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <img
                            src={row.team.logoUrl}
                            alt=""
                            className={`w-6 h-6 object-contain ${isWithdrawn ? 'grayscale opacity-75' : ''}`}
                          />
                          <span
                            className={`font-extrabold uppercase ${
                              isWithdrawn ? 'text-slate-300 line-through decoration-rose-400/90 decoration-2' : 'text-white'
                            }`}
                          >
                            {row.team.name}
                          </span>
                          {isWithdrawn && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-extrabold uppercase">
                              Знята
                            </span>
                          )}
                        </div>
                      </td>
                      <td className={`py-3 px-3 text-center font-mono ${isWithdrawn ? 'line-through decoration-slate-500/70' : ''}`}>{row.played}</td>
                      <td className={`py-3 px-3 text-center font-mono text-emerald-400 font-bold ${isWithdrawn ? 'line-through decoration-slate-500/70' : ''}`}>{row.wins}</td>
                      <td className={`py-3 px-3 text-center font-mono text-rose-400 font-bold ${isWithdrawn ? 'line-through decoration-slate-500/70' : ''}`}>{row.losses}</td>
                      <td className={`py-3 px-3 text-center font-mono text-slate-300 ${isWithdrawn ? 'line-through decoration-slate-500/70' : ''}`}>{row.pointsScored}</td>
                      <td className={`py-3 px-3 text-center font-mono text-slate-400 ${isWithdrawn ? 'line-through decoration-slate-500/70' : ''}`}>{row.pointsAllowed}</td>
                      <td className={`py-3 px-3 text-center font-athletic text-base font-extrabold text-orange-400 ${isWithdrawn ? 'line-through decoration-rose-400/80' : ''}`}>
                        {row.points}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              toggleTeamWithdrawn(row.teamId);
                              showNotification(
                                isWithdrawn
                                  ? `Команду ${row.team.name} повернуто до таблиці`
                                  : `Команду ${row.team.name} викреслено («Знята»)`
                              );
                            }}
                            className={`px-2.5 py-1 text-xs font-bold rounded inline-flex items-center gap-1 transition-colors ${
                              isWithdrawn
                                ? 'bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40'
                                : 'bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30'
                            }`}
                          >
                            {isWithdrawn ? <Undo2 className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                            <span>{isWithdrawn ? 'Повернути' : 'Викреслити'}</span>
                          </button>
                          <button
                            onClick={() => {
                              setEditingStandingsTeamId(row.teamId);
                              setStandingsOverrideForm({
                                played: row.played,
                                wins: row.wins,
                                losses: row.losses,
                                pointsScored: row.pointsScored,
                                pointsAllowed: row.pointsAllowed,
                                pointsDiff: row.pointsDiff,
                                points: row.points,
                              });
                            }}
                            className="px-2.5 py-1 bg-slate-800 hover:bg-orange-600 text-white text-xs font-bold rounded"
                          >
                            Редагувати показники
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Standings Override Modal */}
          {editingStandingsTeamId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateTeamStandingsOverride(editingStandingsTeamId, standingsOverrideForm);
                  setEditingStandingsTeamId(null);
                  showNotification('Показники рядка таблиці збережено!');
                }}
                className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  РУЧНЕ КОРИГУВАННЯ РЯДКА ТАБЛИЦІ
                </h3>
                <p className="text-xs text-orange-400 font-semibold uppercase">
                  {teams.find((t) => t.id === editingStandingsTeamId)?.name}
                </p>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="text-slate-400">Ігри (І)</label>
                    <input
                      type="number"
                      value={standingsOverrideForm.played ?? 0}
                      onChange={(e) => setStandingsOverrideForm({ ...standingsOverrideForm, played: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Перемоги (В)</label>
                    <input
                      type="number"
                      value={standingsOverrideForm.wins ?? 0}
                      onChange={(e) => setStandingsOverrideForm({ ...standingsOverrideForm, wins: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-emerald-400 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Поразки (П)</label>
                    <input
                      type="number"
                      value={standingsOverrideForm.losses ?? 0}
                      onChange={(e) => setStandingsOverrideForm({ ...standingsOverrideForm, losses: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-rose-400 font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="text-slate-400">Набрані (ОЗ)</label>
                    <input
                      type="number"
                      value={standingsOverrideForm.pointsScored ?? 0}
                      onChange={(e) => setStandingsOverrideForm({ ...standingsOverrideForm, pointsScored: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Пропущені (ОП)</label>
                    <input
                      type="number"
                      value={standingsOverrideForm.pointsAllowed ?? 0}
                      onChange={(e) => setStandingsOverrideForm({ ...standingsOverrideForm, pointsAllowed: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">БАЛИ</label>
                    <input
                      type="number"
                      value={standingsOverrideForm.points ?? 0}
                      onChange={(e) => setStandingsOverrideForm({ ...standingsOverrideForm, points: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-orange-400 font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingStandingsTeamId(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold"
                  >
                    Застосувати
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. TEAMS MANAGEMENT */}
      {/* ========================================================= */}
      {activeTab === 'teams' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-athletic text-xl font-bold uppercase text-white">
              СПИСОК 9 ЗАТВЕРДЖЕНИХ КОМАНД
            </h3>
            <span className="text-xs text-slate-400">
              * За правилами ліги назви відображаються виключно ВЕЛИКИМИ ЛІТЕРАМИ
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team) => (
              <div
                key={team.id}
                className={`p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between transition-opacity ${
                  team.isWithdrawn ? 'opacity-60' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-lg bg-slate-950 p-1 flex items-center justify-center shrink-0 border border-slate-800 ${team.isWithdrawn ? 'grayscale opacity-75' : ''}`}>
                    <img src={team.logoUrl} alt="" className="w-full h-full object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className={`font-extrabold text-sm uppercase truncate ${team.isWithdrawn ? 'text-slate-300 line-through decoration-rose-400/90' : 'text-white'}`}>
                        {team.name}
                      </h4>
                      {team.isWithdrawn && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[9px] font-extrabold uppercase">
                          Знята
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400 block truncate">{team.city}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-300 space-y-1 pt-2 border-t border-slate-800/80">
                  <div>Тренер: <strong>{team.coach || 'Не вказано'}</strong></div>
                  <div className="truncate">Арена: {team.homeArena || 'Не вказано'}</div>
                </div>

                <div className="flex items-center gap-2 mt-2">
                  <button
                    onClick={() => setEditingTeam({ ...team })}
                    className="flex-1 py-2 bg-slate-800 hover:bg-orange-600 hover:text-white text-slate-200 text-xs font-bold uppercase rounded-lg transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Редагувати</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleTeamWithdrawn(team.id);
                      showNotification(
                        team.isWithdrawn
                          ? `Команду ${team.name} повернуто`
                          : `Команду ${team.name} позначено як «Знята»`
                      );
                    }}
                    className={`px-3 py-2 text-xs font-bold uppercase rounded-lg transition-colors flex items-center justify-center gap-1 ${
                      team.isWithdrawn
                        ? 'bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40'
                        : 'bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30'
                    }`}
                    title={team.isWithdrawn ? 'Повернути команду' : 'Викреслити команду (Знята)'}
                  >
                    {team.isWithdrawn ? <Undo2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                    <span>{team.isWithdrawn ? 'Повернути' : 'Викреслити'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Edit Team Modal */}
          {editingTeam && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveTeam}
                className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  РЕДАГУВАННЯ КОМАНДИ: {editingTeam.name}
                </h3>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Назва команди (ВЕЛИКИМИ ЛІТЕРАМИ)</label>
                  <input
                    type="text"
                    value={editingTeam.name}
                    onChange={(e) => setEditingTeam({ ...editingTeam, name: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-bold"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Місто</label>
                    <input
                      type="text"
                      value={editingTeam.city}
                      onChange={(e) => setEditingTeam({ ...editingTeam, city: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Головний тренер</label>
                    <input
                      type="text"
                      value={editingTeam.coach}
                      onChange={(e) => setEditingTeam({ ...editingTeam, coach: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Домашній майданчик / Арена</label>
                  <input
                    type="text"
                    value={editingTeam.homeArena}
                    onChange={(e) => setEditingTeam({ ...editingTeam, homeArena: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Опис команди</label>
                  <textarea
                    rows={3}
                    value={editingTeam.description}
                    onChange={(e) => setEditingTeam({ ...editingTeam, description: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Історія клубу</label>
                  <textarea
                    rows={3}
                    value={editingTeam.history}
                    onChange={(e) => setEditingTeam({ ...editingTeam, history: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingTeam(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold"
                  >
                    Зберегти зміни
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. PLAYERS ROSTER & TRANSFERS */}
      {/* ========================================================= */}
      {activeTab === 'players' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-400 uppercase">Команда:</span>
              <select
                value={playerTeamFilter}
                onChange={(e) => setPlayerTeamFilter(e.target.value)}
                className="bg-slate-900 border border-slate-800 text-white text-xs rounded-lg px-3 py-2 font-bold"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => {
                setNewPlayer((prev) => ({ ...prev, teamId: playerTeamFilter }));
                setIsAddingPlayer(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold uppercase transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Додати нового гравця</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0f141e]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="py-3 px-3 text-center">№</th>
                  <th className="py-3 px-4">ПІБ ГРАВЦЯ</th>
                  <th className="py-3 px-3">ПОЗИЦІЯ</th>
                  <th className="py-3 px-3 text-center">ЗРІСТ</th>
                  <th className="py-3 px-3 text-center">РІК</th>
                  <th className="py-3 px-3 text-center">ОЧКИ</th>
                  <th className="py-3 px-3 text-center">ПІДБ.</th>
                  <th className="py-3 px-3 text-center">ПЕРЕД.</th>
                  <th className="py-3 px-3 text-right">ДІЇ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {players.filter((p) => p.teamId === playerTeamFilter).length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400 text-xs">
                      Склад цієї команди наразі порожній (склади відмінено). Ви можете додати гравців кнопкою «Додати нового гравця».
                    </td>
                  </tr>
                ) : (
                  players.filter((p) => p.teamId === playerTeamFilter).map((player) => (
                    <tr key={player.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-3 text-center font-athletic text-base font-bold text-orange-400">
                        #{player.number}
                      </td>
                    <td className="py-3 px-4 font-bold text-white">
                      {player.name}
                    </td>
                    <td className="py-3 px-3 text-slate-300 text-xs">
                      {player.positionNameUk}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-400 font-mono">
                      {player.heightCm ? `${player.heightCm} см` : '—'}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-400 font-mono">
                      {player.birthYear || '—'}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-white font-mono">
                      {player.stats.points}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-300 font-mono">
                      {player.stats.rebounds}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-300 font-mono">
                      {player.stats.assists}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditingPlayer({ ...player })}
                          className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                          title="Редагувати / Перевести в іншу команду"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Видалити гравця ${player.name}?`)) {
                              deletePlayer(player.id);
                              showNotification('Гравця видалено');
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded hover:bg-slate-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )))
              }
              </tbody>
            </table>
          </div>

          {/* Add Player Modal */}
          {isAddingPlayer && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveNewPlayer}
                className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  ДОДАТИ ГРАВЦЯ
                </h3>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">ПІБ гравця</label>
                  <input
                    type="text"
                    value={newPlayer.name || ''}
                    onChange={(e) => setNewPlayer({ ...newPlayer, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-bold"
                    placeholder="Ім'я та Прізвище"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Команда (Клуб)</label>
                  <select
                    value={newPlayer.teamId}
                    onChange={(e) => setNewPlayer({ ...newPlayer, teamId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Ігровий номер (#)</label>
                    <input
                      type="number"
                      value={newPlayer.number || ''}
                      onChange={(e) => setNewPlayer({ ...newPlayer, number: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Позиція</label>
                    <select
                      value={newPlayer.positionNameUk}
                      onChange={(e) => setNewPlayer({ ...newPlayer, positionNameUk: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      <option value="Розігруючий захисник">Розігруючий захисник</option>
                      <option value="Атакуючий захисник">Атакуючий захисник</option>
                      <option value="Легкий форвард">Легкий форвард</option>
                      <option value="Важкий форвард">Важкий форвард</option>
                      <option value="Центровий">Центровий</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsAddingPlayer(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold"
                  >
                    Зберегти
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Edit Player & Transfer Modal */}
          {editingPlayer && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveEditPlayer}
                className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  РЕДАГУВАННЯ ГРАВЦЯ ТА ТРАНСФЕР
                </h3>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">ПІБ гравця</label>
                  <input
                    type="text"
                    value={editingPlayer.name}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-bold"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Команда (Зміна команди / трансфер)</label>
                  <select
                    value={editingPlayer.teamId}
                    onChange={(e) => setEditingPlayer({ ...editingPlayer, teamId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-orange-400 font-bold"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Номер (#)</label>
                    <input
                      type="number"
                      value={editingPlayer.number}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, number: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Позиція</label>
                    <input
                      type="text"
                      value={editingPlayer.positionNameUk}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, positionNameUk: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                  <div>
                    <label className="text-[10px] text-slate-400">ОЧКИ</label>
                    <input
                      type="number"
                      value={editingPlayer.stats.points}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, stats: { ...editingPlayer.stats, points: parseInt(e.target.value) || 0 } })}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">ПІДБИРАННЯ</label>
                    <input
                      type="number"
                      value={editingPlayer.stats.rebounds}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, stats: { ...editingPlayer.stats, rebounds: parseInt(e.target.value) || 0 } })}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">ПЕРЕДАЧІ</label>
                    <input
                      type="number"
                      value={editingPlayer.stats.assists}
                      onChange={(e) => setEditingPlayer({ ...editingPlayer, stats: { ...editingPlayer.stats, assists: parseInt(e.target.value) || 0 } })}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingPlayer(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold"
                  >
                    Зберегти
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. MATCHES MANAGEMENT (UPCOMING & SCORES) */}
      {/* ========================================================= */}
      {activeTab === 'matches' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-athletic text-xl font-bold uppercase text-white">
                КАЛЕНДАР ТА РЕЗУЛЬТАТИ МАТЧІВ (ПО ТУРАХ)
              </h3>
              <p className="text-xs text-slate-400">
                Матчі згруповані за турами. При виборі команди арена підставляється автоматично.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center p-1 bg-slate-900 border border-slate-800 rounded-lg text-[11px] font-bold">
                {[
                  { id: 'all', label: 'Всі' },
                  { id: 'upcoming', label: 'Розклад' },
                  { id: 'completed', label: 'Результати' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setMatchAdminFilter(f.id as any)}
                    className={`px-2.5 py-1 rounded uppercase transition-colors ${
                      matchAdminFilter === f.id
                        ? 'bg-orange-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  const defaultHome = newMatch.homeTeamId || teams[0]?.id || 'kozyri';
                  setNewMatch((prev) => ({
                    ...prev,
                    homeTeamId: defaultHome,
                    venue: getTeamHomeArena(defaultHome),
                    homeBadge: prev.homeBadge !== undefined ? prev.homeBadge : 'Вдома',
                    awayBadge: prev.awayBadge !== undefined ? prev.awayBadge : 'На виїзді',
                  }));
                  setIsAddingMatch(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold uppercase transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Запланувати новий матч</span>
              </button>
            </div>
          </div>

          {(() => {
            const filtered = matches.filter((m) =>
              matchAdminFilter === 'all' ? true : m.status === matchAdminFilter
            );
            const roundMap = new Map<number, Match[]>();
            filtered.forEach((m) => {
              const list = roundMap.get(m.round) || [];
              list.push(m);
              roundMap.set(m.round, list);
            });
            const grouped = Array.from(roundMap.entries()).sort((a, b) => a[0] - b[0]);

            if (grouped.length === 0) {
              return (
                <div className="p-8 text-center rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400">
                  У цьому фільтрі матчів поки немає.
                </div>
              );
            }

            return (
              <div className="space-y-6">
                {grouped.map(([roundNum, roundMatches]) => (
                  <div key={roundNum} className="space-y-3">
                    <div className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 border-l-4 border-l-orange-500">
                      <span className="font-athletic text-lg font-extrabold text-white uppercase tracking-wider">
                        ТУР {roundNum}
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">
                        Матчів: {roundMatches.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {roundMatches.map((m) => {
                        const home = teams.find((t) => t.id === m.homeTeamId);
                        const away = teams.find((t) => t.id === m.awayTeamId);
                        const homeBadge = m.homeBadge !== undefined ? m.homeBadge : 'Вдома';
                        const awayBadge = m.awayBadge !== undefined ? m.awayBadge : 'На виїзді';

                        return (
                          <div
                            key={m.id}
                            className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3"
                          >
                            <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
                              <span className="font-bold text-orange-400">ТУР {m.round}</span>
                              <span className="text-slate-400">{m.date} • {m.time}</span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <div className="flex flex-col items-center gap-0.5 shrink-0">
                                  <img src={home?.logoUrl} alt="" className="w-7 h-7 object-contain" />
                                  <VenueStatusBadge badge={homeBadge} compact />
                                </div>
                                <span className="font-extrabold text-white text-xs truncate uppercase">{home?.name}</span>
                              </div>

                              <div className="px-2 text-center shrink-0">
                                {m.status === 'completed' ? (
                                  <span className="font-athletic text-xl font-extrabold text-orange-400">
                                    {m.homeScore} : {m.awayScore}
                                  </span>
                                ) : (
                                  <span className="font-athletic text-sm font-bold text-slate-500">VS</span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 flex-1 justify-end min-w-0">
                                <span className="font-extrabold text-white text-xs truncate uppercase text-right">{away?.name}</span>
                                <div className="flex flex-col items-center gap-0.5 shrink-0">
                                  <img src={away?.logoUrl} alt="" className="w-7 h-7 object-contain" />
                                  <VenueStatusBadge badge={awayBadge} compact />
                                </div>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                              <span className="text-slate-400 text-[11px] truncate max-w-[48%]">{m.venue}</span>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() =>
                                    setEditingUpcomingMatch({
                                      ...m,
                                      homeBadge: m.homeBadge !== undefined ? m.homeBadge : 'Вдома',
                                      awayBadge: m.awayBadge !== undefined ? m.awayBadge : 'На виїзді',
                                    })
                                  }
                                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded text-[11px]"
                                  title="Змінити дату, час, арену, команди та плашки"
                                >
                                  Розклад
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingScoreMatch({
                                      ...m,
                                      homeScore: m.homeScore ?? 80,
                                      awayScore: m.awayScore ?? 75,
                                      status: 'completed',
                                    });
                                  }}
                                  className="px-2.5 py-1 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded text-[11px]"
                                >
                                  {m.status === 'completed' ? 'Змінити рахунок' : 'Внести рахунок'}
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm('Видалити цей матч із календаря?')) {
                                      deleteMatch(m.id);
                                      showNotification('Матч видалено');
                                    }
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* Edit Match Schedule Modal */}
          {editingUpcomingMatch && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveUpcomingMatchEdit}
                className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  РЕДАГУВАННЯ РОЗКЛАДУ МАТЧУ
                </h3>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Тур</label>
                  <input
                    type="number"
                    value={editingUpcomingMatch.round}
                    onChange={(e) => setEditingUpcomingMatch({ ...editingUpcomingMatch, round: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase">Команда 1 (Господарі)</label>
                    <select
                      value={editingUpcomingMatch.homeTeamId}
                      onChange={(e) => {
                        const teamId = e.target.value;
                        setEditingUpcomingMatch({
                          ...editingUpcomingMatch,
                          homeTeamId: teamId,
                          venue: getTeamHomeArena(teamId),
                        });
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs"
                    >
                      {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Плашка під іконкою:</span>
                      <div className="grid grid-cols-4 gap-1">
                        {(['Вдома', 'На виїзді', 'Нейтрал.', ''] as VenueBadge[]).map((b) => (
                          <button
                            key={b || 'none'}
                            type="button"
                            onClick={() => setEditingUpcomingMatch({ ...editingUpcomingMatch, homeBadge: b })}
                            className={`px-1.5 py-1 rounded text-[10px] font-bold border transition-colors ${
                              (editingUpcomingMatch.homeBadge ?? 'Вдома') === b
                                ? 'bg-orange-600 text-white border-orange-500'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            {b || 'Без'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase">Команда 2 (Гості)</label>
                    <select
                      value={editingUpcomingMatch.awayTeamId}
                      onChange={(e) => setEditingUpcomingMatch({ ...editingUpcomingMatch, awayTeamId: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs"
                    >
                      {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Плашка під іконкою:</span>
                      <div className="grid grid-cols-4 gap-1">
                        {(['Вдома', 'На виїзді', 'Нейтрал.', ''] as VenueBadge[]).map((b) => (
                          <button
                            key={b || 'none'}
                            type="button"
                            onClick={() => setEditingUpcomingMatch({ ...editingUpcomingMatch, awayBadge: b })}
                            className={`px-1.5 py-1 rounded text-[10px] font-bold border transition-colors ${
                              (editingUpcomingMatch.awayBadge ?? 'На виїзді') === b
                                ? 'bg-orange-600 text-white border-orange-500'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            {b || 'Без'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingUpcomingMatch({ ...editingUpcomingMatch, homeBadge: 'Вдома', awayBadge: 'На виїзді' })}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold"
                  >
                    Стандарт: Вдома / На виїзді
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingUpcomingMatch({ ...editingUpcomingMatch, homeBadge: 'Нейтрал.', awayBadge: 'Нейтрал.' })}
                    className="px-2.5 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-bold"
                  >
                    Обом: Нейтрал.
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-300 uppercase">Дата</label>
                    <input
                      type="date"
                      value={editingUpcomingMatch.date}
                      onChange={(e) => setEditingUpcomingMatch({ ...editingUpcomingMatch, date: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-300 uppercase">Час</label>
                    <input
                      type="time"
                      value={editingUpcomingMatch.time}
                      onChange={(e) => setEditingUpcomingMatch({ ...editingUpcomingMatch, time: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-300 uppercase">Арена / Місце (авто з команди)</label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingUpcomingMatch({ ...editingUpcomingMatch, venue: getTeamHomeArena(editingUpcomingMatch.homeTeamId) })}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-orange-400"
                      >
                        Арена 1-ї
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingUpcomingMatch({ ...editingUpcomingMatch, venue: getTeamHomeArena(editingUpcomingMatch.awayTeamId) })}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-sky-400"
                      >
                        Арена 2-ї
                      </button>
                    </div>
                  </div>
                  <select
                    value={teams.some((t) => t.homeArena === editingUpcomingMatch.venue) ? editingUpcomingMatch.venue : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setEditingUpcomingMatch({ ...editingUpcomingMatch, venue: e.target.value });
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.homeArena}>
                        {t.shortName} — {t.homeArena}
                      </option>
                    ))}
                    <option value="__custom__">Інша арена (ввести вручну нижче)</option>
                  </select>
                  <input
                    type="text"
                    value={editingUpcomingMatch.venue}
                    onChange={(e) => setEditingUpcomingMatch({ ...editingUpcomingMatch, venue: e.target.value })}
                    placeholder="Назва арени або спортзалу"
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs"
                    required
                  />
                </div>
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingUpcomingMatch(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded text-xs font-bold"
                  >
                    Зберегти розклад
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Enter Match Score Modal */}
          {editingScoreMatch && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveScoreMatch}
                className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  ВНЕСЕННЯ РЕЗУЛЬТАТУ МАТЧУ
                </h3>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-center font-bold text-white text-sm">
                  {teams.find((t) => t.id === editingScoreMatch.homeTeamId)?.name} VS {teams.find((t) => t.id === editingScoreMatch.awayTeamId)?.name}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Очки господарів</label>
                    <input
                      type="number"
                      value={editingScoreMatch.homeScore ?? ''}
                      onChange={(e) => setEditingScoreMatch({ ...editingScoreMatch, homeScore: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xl font-athletic font-bold text-orange-400"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Очки гостей</label>
                    <input
                      type="number"
                      value={editingScoreMatch.awayScore ?? ''}
                      onChange={(e) => setEditingScoreMatch({ ...editingScoreMatch, awayScore: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xl font-athletic font-bold text-orange-400"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingScoreMatch(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold"
                  >
                    Зберегти результат
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Add Match Modal */}
          {isAddingMatch && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveNewMatch}
                className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  ЗАПЛАНУВАТИ МАТЧ
                </h3>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Номер туру</label>
                  <input
                    type="number"
                    value={newMatch.round || 1}
                    onChange={(e) => setNewMatch({ ...newMatch, round: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase">Команда 1 (Господарі)</label>
                    <select
                      value={newMatch.homeTeamId}
                      onChange={(e) => {
                        const teamId = e.target.value;
                        setNewMatch({
                          ...newMatch,
                          homeTeamId: teamId,
                          venue: getTeamHomeArena(teamId),
                        });
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-white"
                    >
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Плашка під іконкою:</span>
                      <div className="grid grid-cols-4 gap-1">
                        {(['Вдома', 'На виїзді', 'Нейтрал.', ''] as VenueBadge[]).map((b) => (
                          <button
                            key={b || 'none'}
                            type="button"
                            onClick={() => setNewMatch({ ...newMatch, homeBadge: b })}
                            className={`px-1.5 py-1 rounded text-[10px] font-bold border transition-colors ${
                              (newMatch.homeBadge ?? 'Вдома') === b
                                ? 'bg-orange-600 text-white border-orange-500'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            {b || 'Без'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase">Команда 2 (Гості)</label>
                    <select
                      value={newMatch.awayTeamId}
                      onChange={(e) => setNewMatch({ ...newMatch, awayTeamId: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-white"
                    >
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Плашка під іконкою:</span>
                      <div className="grid grid-cols-4 gap-1">
                        {(['Вдома', 'На виїзді', 'Нейтрал.', ''] as VenueBadge[]).map((b) => (
                          <button
                            key={b || 'none'}
                            type="button"
                            onClick={() => setNewMatch({ ...newMatch, awayBadge: b })}
                            className={`px-1.5 py-1 rounded text-[10px] font-bold border transition-colors ${
                              (newMatch.awayBadge ?? 'На виїзді') === b
                                ? 'bg-orange-600 text-white border-orange-500'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            {b || 'Без'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNewMatch({ ...newMatch, homeBadge: 'Вдома', awayBadge: 'На виїзді' })}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold"
                  >
                    Стандарт: Вдома / На виїзді
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewMatch({ ...newMatch, homeBadge: 'Нейтрал.', awayBadge: 'Нейтрал.' })}
                    className="px-2.5 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-bold"
                  >
                    Обом: Нейтрал.
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Дата</label>
                    <input
                      type="date"
                      value={newMatch.date}
                      onChange={(e) => setNewMatch({ ...newMatch, date: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Час</label>
                    <input
                      type="time"
                      value={newMatch.time}
                      onChange={(e) => setNewMatch({ ...newMatch, time: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-300 uppercase">Місце проведення (авто з команди)</label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setNewMatch({ ...newMatch, venue: getTeamHomeArena(newMatch.homeTeamId) })}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-orange-400"
                      >
                        Арена 1-ї
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewMatch({ ...newMatch, venue: getTeamHomeArena(newMatch.awayTeamId) })}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-sky-400"
                      >
                        Арена 2-ї
                      </button>
                    </div>
                  </div>
                  <select
                    value={teams.some((t) => t.homeArena === newMatch.venue) ? newMatch.venue : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setNewMatch({ ...newMatch, venue: e.target.value });
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.homeArena}>
                        {t.shortName} — {t.homeArena}
                      </option>
                    ))}
                    <option value="__custom__">Інша арена (ввести вручну нижче)</option>
                  </select>
                  <input
                    type="text"
                    value={newMatch.venue}
                    onChange={(e) => setNewMatch({ ...newMatch, venue: e.target.value })}
                    placeholder="Назва арени або спортзалу"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    required
                  />
                </div>
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsAddingMatch(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold"
                  >
                    Запланувати
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. TOP MVP ТУРУ MANAGEMENT */}
      {/* ========================================================= */}
      {activeTab === 'mvp' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-athletic text-xl font-bold uppercase text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-orange-500" />
                <span>НАГОРОДИ «TOP MVP ТУРУ»</span>
              </h3>
              <p className="text-xs text-slate-400">
                Додавайте та змінюйте визнання MVP за кожен тур. Рейтинг формується автоматично.
              </p>
            </div>

            <button
              onClick={() => setIsAddingMvp(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold uppercase transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Призначити MVP туру</span>
            </button>
          </div>

          {/* Table of MVP awards */}
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0f141e]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="py-3 px-3 text-center">ТУР</th>
                  <th className="py-3 px-4">ГРАВЕЦЬ</th>
                  <th className="py-3 px-3">КОМАНДА</th>
                  <th className="py-3 px-3 text-center">ОЧКИ</th>
                  <th className="py-3 px-3 text-center">ПІДБ.</th>
                  <th className="py-3 px-3 text-center">ПЕРЕД.</th>
                  <th className="py-3 px-3 text-center">РЕЙТИНГ</th>
                  <th className="py-3 px-4">МАТЧ / ОПИС</th>
                  <th className="py-3 px-3 text-right">ДІЇ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {mvpAwards.map((award) => {
                  const team = teams.find((t) => t.id === award.teamId);
                  return (
                    <tr key={award.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-3 text-center font-athletic text-base font-bold text-orange-400">
                        Тур {award.round}
                      </td>
                      <td className="py-3 px-4 font-bold text-white">
                        {award.playerName}
                      </td>
                      <td className="py-3 px-3 text-slate-300 text-xs uppercase font-semibold">
                        {team?.name}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-orange-400">
                        {award.points}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-slate-300">
                        {award.rebounds}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-slate-300">
                        {award.assists}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-emerald-400 font-bold">
                        +{award.efficiency || 0}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-400 truncate max-w-xs">
                        {award.matchInfo || award.description || '—'}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditingMvp({ ...award })}
                            className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                            title="Редагувати"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Видалити нагороду MVP ${award.round}-го туру для ${award.playerName}?`)) {
                                deleteMvpAward(award.id);
                                showNotification('Нагороду видалено');
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-400 rounded hover:bg-slate-800"
                            title="Видалити"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Add MVP Award Modal */}
          {isAddingMvp && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveNewMvp}
                className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  ПРИЗНАЧИТИ MVP ТУРУ
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Номер туру</label>
                    <input
                      type="number"
                      value={newMvp.round || 1}
                      onChange={(e) => setNewMvp({ ...newMvp, round: parseInt(e.target.value) || 1 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs font-bold"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Команда гравця</label>
                    <select
                      value={newMvp.teamId}
                      onChange={(e) => setNewMvp({ ...newMvp, teamId: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs"
                    >
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">ПІБ гравця</label>
                  <input
                    type="text"
                    value={newMvp.playerName || ''}
                    onChange={(e) => setNewMvp({ ...newMvp, playerName: e.target.value })}
                    placeholder="Наприклад: Владислав Захарчук"
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-white font-bold"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Матч туру</label>
                  <input
                    type="text"
                    value={newMvp.matchInfo || ''}
                    onChange={(e) => setNewMvp({ ...newMvp, matchInfo: e.target.value })}
                    placeholder="Наприклад: БК «КОЗИРІ» — БК «ШПАНІВ» (78:71)"
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs text-white"
                  />
                </div>

                {/* Stats in that match */}
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <label className="text-slate-400">Очки</label>
                    <input
                      type="number"
                      value={newMvp.points || 0}
                      onChange={(e) => setNewMvp({ ...newMvp, points: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Підбирання</label>
                    <input
                      type="number"
                      value={newMvp.rebounds || 0}
                      onChange={(e) => setNewMvp({ ...newMvp, rebounds: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Передачі</label>
                    <input
                      type="number"
                      value={newMvp.assists || 0}
                      onChange={(e) => setNewMvp({ ...newMvp, assists: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Рейтинг</label>
                    <input
                      type="number"
                      value={newMvp.efficiency || 0}
                      onChange={(e) => setNewMvp({ ...newMvp, efficiency: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-emerald-400 font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Опис виступу</label>
                  <textarea
                    rows={3}
                    value={newMvp.description || ''}
                    onChange={(e) => setNewMvp({ ...newMvp, description: e.target.value })}
                    placeholder="Завдяки чому гравець здобув нагороду MVP..."
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsAddingMvp(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded text-xs font-bold"
                  >
                    Призначити
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Edit MVP Modal */}
          {editingMvp && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveEditMvp}
                className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  РЕДАГУВАННЯ MVP ТУРУ
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Номер туру</label>
                    <input
                      type="number"
                      value={editingMvp.round}
                      onChange={(e) => setEditingMvp({ ...editingMvp, round: parseInt(e.target.value) || 1 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs font-bold"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Команда гравця</label>
                    <select
                      value={editingMvp.teamId}
                      onChange={(e) => setEditingMvp({ ...editingMvp, teamId: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-white text-xs"
                    >
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">ПІБ гравця</label>
                  <input
                    type="text"
                    value={editingMvp.playerName}
                    onChange={(e) => setEditingMvp({ ...editingMvp, playerName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-white font-bold"
                    required
                  />
                </div>

                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <label className="text-slate-400">Очки</label>
                    <input
                      type="number"
                      value={editingMvp.points}
                      onChange={(e) => setEditingMvp({ ...editingMvp, points: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Підбирання</label>
                    <input
                      type="number"
                      value={editingMvp.rebounds}
                      onChange={(e) => setEditingMvp({ ...editingMvp, rebounds: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Передачі</label>
                    <input
                      type="number"
                      value={editingMvp.assists}
                      onChange={(e) => setEditingMvp({ ...editingMvp, assists: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400">Рейтинг</label>
                    <input
                      type="number"
                      value={editingMvp.efficiency || 0}
                      onChange={(e) => setEditingMvp({ ...editingMvp, efficiency: parseInt(e.target.value) || 0 })}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-emerald-400 font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Опис виступу</label>
                  <textarea
                    rows={3}
                    value={editingMvp.description || ''}
                    onChange={(e) => setEditingMvp({ ...editingMvp, description: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingMvp(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded text-xs font-bold"
                  >
                    Зберегти зміни
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. NEWS MANAGEMENT */}
      {/* ========================================================= */}
      {activeTab === 'news' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-athletic text-xl font-bold uppercase text-white">
              НОВИНИ ТА ПУБЛІКАЦІЇ
            </h3>
            <button
              onClick={() => setIsAddingNews(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold uppercase transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Опублікувати статтю</span>
            </button>
          </div>

          <div className="space-y-3">
            {[...news]
              .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))
              .map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-12 rounded-lg bg-slate-950 overflow-hidden flex items-center justify-center shrink-0 border border-slate-800">
                    <img
                      src={item.imageUrl || '/logos/abl_league.png'}
                      alt=""
                      className={
                        item.imageUrl && !item.imageUrl.startsWith('/logos/')
                          ? 'w-full h-full object-cover'
                          : 'w-full h-full object-contain p-1'
                      }
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-white text-sm truncate">{item.title}</h4>
                    <span className="text-xs text-slate-400">
                      {item.publishedAt} • {item.category}
                      {item.galleryImages && item.galleryImages.length > 0
                        ? ` • ${item.galleryImages.length} додаткових фото`
                        : ''}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setEditingNews({ ...item, galleryImages: item.galleryImages || [] })}
                    className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('Видалити цю новину?')) {
                        deleteNews(item.id);
                        showNotification('Новину видалено');
                      }
                    }}
                    className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add News Modal */}
          {isAddingNews && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveNewNews}
                className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  НОВА ПУБЛІКАЦІЯ
                </h3>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Заголовок новини</label>
                  <input
                    type="text"
                    value={newNews.title || ''}
                    onChange={(e) => setNewNews({ ...newNews, title: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-bold"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Категорія</label>
                    <input
                      type="text"
                      value={newNews.category || ''}
                      onChange={(e) => setNewNews({ ...newNews, category: e.target.value })}
                      placeholder="Новини / Огляд туру / Анонс"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Дата публікації</label>
                    <input
                      type="date"
                      value={newNews.publishedAt || ''}
                      onChange={(e) => setNewNews({ ...newNews, publishedAt: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Автор</label>
                    <input
                      type="text"
                      value={newNews.author || ''}
                      onChange={(e) => setNewNews({ ...newNews, author: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Короткий опис (анонс)</label>
                  <input
                    type="text"
                    value={newNews.excerpt || ''}
                    onChange={(e) => setNewNews({ ...newNews, excerpt: e.target.value })}
                    placeholder="Короткий вступ для картки новини"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>

                {/* Main Article Photo Upload */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-orange-400" />
                      <span>Головне фото статті</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Завантажити фото</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleNewsCoverUpload(e, 'new')}
                          className="hidden"
                        />
                      </label>
                      {newNews.imageUrl && newNews.imageUrl !== '/logos/abl_league.png' && (
                        <button
                          type="button"
                          onClick={() => setNewNews({ ...newNews, imageUrl: '/logos/abl_league.png' })}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                        >
                          Скинути
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-24 h-16 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                      <img
                        src={newNews.imageUrl || '/logos/abl_league.png'}
                        alt="Превʼю"
                        className={
                          newNews.imageUrl && !newNews.imageUrl.startsWith('/logos/')
                            ? 'w-full h-full object-cover'
                            : 'max-h-full max-w-full object-contain p-1'
                        }
                      />
                    </div>
                    <input
                      type="text"
                      value={newNews.imageUrl || ''}
                      onChange={(e) => setNewNews({ ...newNews, imageUrl: e.target.value })}
                      placeholder="Або вставте посилання на фото (URL)"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Additional Gallery Photos */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-200 uppercase">
                      Додаткові фото всередину статті ({(newNews.galleryImages || []).length}/4)
                    </label>
                    <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-orange-400 text-xs font-bold flex items-center gap-1.5 transition-colors">
                      <Plus className="w-3.5 h-3.5" />
                      <span>Додати фото</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleNewsGalleryUpload(e, 'new')}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {(newNews.galleryImages || []).length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {(newNews.galleryImages || []).map((imgSrc, idx) => (
                        <div key={idx} className="relative group h-20 rounded-lg overflow-hidden border border-slate-800">
                          <img src={imgSrc} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setNewNews({
                                ...newNews,
                                galleryImages: (newNews.galleryImages || []).filter((_, i) => i !== idx),
                              })
                            }
                            className="absolute top-1 right-1 p-1 rounded bg-black/75 text-white hover:bg-rose-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Повний текст статті</label>
                  <textarea
                    rows={6}
                    value={newNews.content || ''}
                    onChange={(e) => setNewNews({ ...newNews, content: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    required
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(newNews.featured)}
                    onChange={(e) => setNewNews({ ...newNews, featured: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-950 text-orange-600"
                  />
                  <span>Закріпити як головну новину</span>
                </label>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsAddingNews(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold"
                  >
                    Опублікувати
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Edit News Modal */}
          {editingNews && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
              <form
                onSubmit={handleSaveEditNews}
                className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-athletic text-2xl font-bold uppercase text-white">
                  РЕДАГУВАННЯ СТАТТІ
                </h3>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Заголовок</label>
                  <input
                    type="text"
                    value={editingNews.title}
                    onChange={(e) => setEditingNews({ ...editingNews, title: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-bold"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Категорія</label>
                    <input
                      type="text"
                      value={editingNews.category}
                      onChange={(e) => setEditingNews({ ...editingNews, category: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Дата публікації</label>
                    <input
                      type="date"
                      value={editingNews.publishedAt || ''}
                      onChange={(e) => setEditingNews({ ...editingNews, publishedAt: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 uppercase">Автор</label>
                    <input
                      type="text"
                      value={editingNews.author}
                      onChange={(e) => setEditingNews({ ...editingNews, author: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Короткий опис (анонс)</label>
                  <input
                    type="text"
                    value={editingNews.excerpt}
                    onChange={(e) => setEditingNews({ ...editingNews, excerpt: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>

                {/* Main Article Photo Upload */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-orange-400" />
                      <span>Головне фото статті</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Завантажити нове фото</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleNewsCoverUpload(e, 'edit')}
                          className="hidden"
                        />
                      </label>
                      {editingNews.imageUrl !== '/logos/abl_league.png' && (
                        <button
                          type="button"
                          onClick={() => setEditingNews({ ...editingNews, imageUrl: '/logos/abl_league.png' })}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                        >
                          Скинути
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-24 h-16 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                      <img
                        src={editingNews.imageUrl || '/logos/abl_league.png'}
                        alt="Превʼю"
                        className={
                          editingNews.imageUrl && !editingNews.imageUrl.startsWith('/logos/')
                            ? 'w-full h-full object-cover'
                            : 'max-h-full max-w-full object-contain p-1'
                        }
                      />
                    </div>
                    <input
                      type="text"
                      value={editingNews.imageUrl}
                      onChange={(e) => setEditingNews({ ...editingNews, imageUrl: e.target.value })}
                      placeholder="Або вставте посилання на фото (URL)"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Additional Gallery Photos */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-200 uppercase">
                      Додаткові фото всередину статті ({(editingNews.galleryImages || []).length}/4)
                    </label>
                    <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-orange-400 text-xs font-bold flex items-center gap-1.5 transition-colors">
                      <Plus className="w-3.5 h-3.5" />
                      <span>Додати фото</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleNewsGalleryUpload(e, 'edit')}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {(editingNews.galleryImages || []).length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {(editingNews.galleryImages || []).map((imgSrc, idx) => (
                        <div key={idx} className="relative group h-20 rounded-lg overflow-hidden border border-slate-800">
                          <img src={imgSrc} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setEditingNews({
                                ...editingNews,
                                galleryImages: (editingNews.galleryImages || []).filter((_, i) => i !== idx),
                              })
                            }
                            className="absolute top-1 right-1 p-1 rounded bg-black/75 text-white hover:bg-rose-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 uppercase">Повний текст статті</label>
                  <textarea
                    rows={8}
                    value={editingNews.content}
                    onChange={(e) => setEditingNews({ ...editingNews, content: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    required
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingNews.featured)}
                    onChange={(e) => setEditingNews({ ...editingNews, featured: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-950 text-orange-600"
                  />
                  <span>Закріпити як головну новину</span>
                </label>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingNews(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold"
                  >
                    Зберегти зміни
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 8. FINAL FOUR MANAGEMENT */}
      {/* ========================================================= */}
      {activeTab === 'finalfour' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#0f141e] border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-athletic text-2xl font-bold uppercase text-white tracking-wide flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-500" />
                  <span>СТАТУС РОЗДІЛУ «ФІНАЛ ЧОТИРЬОХ»</span>
                </h3>
                <p className="text-xs text-slate-400">
                  За замовчуванням вимкнений. Ви можете активувати його після завершення регулярного чемпіонату.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className={`text-xs font-bold uppercase ${ffConfig.isActive ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {ffConfig.isActive ? 'АКТИВОВАНО' : 'НЕАКТИВНИЙ (СКОРО)'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...ffConfig, isActive: !ffConfig.isActive };
                    setFfConfig(updated);
                    updateFinalFour(updated);
                    showNotification(updated.isActive ? 'Фінал чотирьох активовано!' : 'Фінал чотирьох деактивовано!');
                  }}
                  className={`w-14 h-8 rounded-full p-1 transition-colors ${ffConfig.isActive ? 'bg-emerald-600' : 'bg-slate-800'}`}
                >
                  <div className={`w-6 h-6 rounded-full bg-white transition-transform ${ffConfig.isActive ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAutoPickTop4}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2"
              >
                <Trophy className="w-4 h-4" />
                <span>Автоматично обрати 4 найкращі команди за таблицею</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Semi Final 1 */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h4 className="font-athletic text-lg font-bold uppercase text-orange-400">ПІВФІНАЛ 1</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-slate-400">Команда 1</label>
                  <select
                    value={ffConfig.semiFinal1.homeTeamId || ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, semiFinal1: { ...ffConfig.semiFinal1, homeTeamId: e.target.value } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white"
                  >
                    <option value="">Оберіть команду</option>
                    {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400">Команда 2</label>
                  <select
                    value={ffConfig.semiFinal1.awayTeamId || ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, semiFinal1: { ...ffConfig.semiFinal1, awayTeamId: e.target.value } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white"
                  >
                    <option value="">Оберіть команду</option>
                    {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-slate-400">Рахунок 1</label>
                  <input
                    type="number"
                    value={ffConfig.semiFinal1.homeScore ?? ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, semiFinal1: { ...ffConfig.semiFinal1, homeScore: parseInt(e.target.value) || undefined } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-400">Рахунок 2</label>
                  <input
                    type="number"
                    value={ffConfig.semiFinal1.awayScore ?? ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, semiFinal1: { ...ffConfig.semiFinal1, awayScore: parseInt(e.target.value) || undefined } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Semi Final 2 */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h4 className="font-athletic text-lg font-bold uppercase text-orange-400">ПІВФІНАЛ 2</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-slate-400">Команда 1</label>
                  <select
                    value={ffConfig.semiFinal2.homeTeamId || ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, semiFinal2: { ...ffConfig.semiFinal2, homeTeamId: e.target.value } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white"
                  >
                    <option value="">Оберіть команду</option>
                    {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400">Команда 2</label>
                  <select
                    value={ffConfig.semiFinal2.awayTeamId || ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, semiFinal2: { ...ffConfig.semiFinal2, awayTeamId: e.target.value } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white"
                  >
                    <option value="">Оберіть команду</option>
                    {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-slate-400">Рахунок 1</label>
                  <input
                    type="number"
                    value={ffConfig.semiFinal2.homeScore ?? ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, semiFinal2: { ...ffConfig.semiFinal2, homeScore: parseInt(e.target.value) || undefined } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-400">Рахунок 2</label>
                  <input
                    type="number"
                    value={ffConfig.semiFinal2.awayScore ?? ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, semiFinal2: { ...ffConfig.semiFinal2, awayScore: parseInt(e.target.value) || undefined } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Grand Final */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/50 space-y-3">
              <h4 className="font-athletic text-lg font-bold uppercase text-amber-400">ГРАНД ФІНАЛ</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-slate-400">Фіналіст 1</label>
                  <select
                    value={ffConfig.finalMatch.homeTeamId || ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, finalMatch: { ...ffConfig.finalMatch, homeTeamId: e.target.value } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white"
                  >
                    <option value="">Оберіть команду</option>
                    {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400">Фіналіст 2</label>
                  <select
                    value={ffConfig.finalMatch.awayTeamId || ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, finalMatch: { ...ffConfig.finalMatch, awayTeamId: e.target.value } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white"
                  >
                    <option value="">Оберіть команду</option>
                    {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-slate-400">Рахунок 1</label>
                  <input
                    type="number"
                    value={ffConfig.finalMatch.homeScore ?? ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, finalMatch: { ...ffConfig.finalMatch, homeScore: parseInt(e.target.value) || undefined } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-400">Рахунок 2</label>
                  <input
                    type="number"
                    value={ffConfig.finalMatch.awayScore ?? ''}
                    onChange={(e) => setFfConfig({ ...ffConfig, finalMatch: { ...ffConfig.finalMatch, awayScore: parseInt(e.target.value) || undefined } })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Champion Selector */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/50 space-y-3">
              <h4 className="font-athletic text-lg font-bold uppercase text-amber-400">ЧЕМПІОН ТА MVP</h4>
              <div className="space-y-1 text-xs">
                <label className="text-slate-300 font-bold uppercase">Чемпіон АБЛ</label>
                <select
                  value={ffConfig.championTeamId || ''}
                  onChange={(e) => setFfConfig({ ...ffConfig, championTeamId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-sm text-amber-400 font-bold"
                >
                  <option value="">Ще не визначено</option>
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="space-y-1 text-xs">
                <label className="text-slate-300 font-bold uppercase">MVP турніру</label>
                <input
                  type="text"
                  placeholder="ПІБ найціннішого гравця"
                  value={ffConfig.mvpPlayerName || ''}
                  onChange={(e) => setFfConfig({ ...ffConfig, mvpPlayerName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs text-white"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="button"
              onClick={handleSaveFinalFour}
              className="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-orange-600/30 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Зберегти налаштування Фіналу чотирьох</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 9. DATABASE & BACKUP */}
      {/* ========================================================= */}
      {activeTab === 'database' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#0f141e] border border-slate-800 space-y-4">
            <h3 className="font-athletic text-xl font-bold uppercase text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-orange-500" />
              <span>РЕЗЕРВНЕ КОПІЮВАННЯ ТА ВІДНОВЛЕННЯ БАЗИ ДАНИХ</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Ви можете зберегти повну копію сезону (усі 9 команд, заявки гравців, результати матчів, протоколи, новини та нагороди MVP) 
              у вигляді файлу JSON або завантажити його для відновлення на будь-якому пристрої.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-5 py-2.5 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg"
              >
                <Download className="w-4 h-4" />
                <span>Експорт бази даних у JSON</span>
              </button>

              <label className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors border border-slate-700">
                <Upload className="w-4 h-4 text-orange-400" />
                <span>Імпорт бази даних з JSON</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  if (confirm('УВАГА: Скинути всю базу даних до початкового стану сезону 2026–2027 (0-0 результати)?')) {
                    resetDatabase();
                    showNotification('Базу даних скинуто до початкового стану сезону!');
                  }
                }}
                className="px-4 py-2.5 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors border border-rose-500/30"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Скинути все до початку сезону</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
