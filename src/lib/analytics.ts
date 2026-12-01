import { toLocalDateKey } from './format';
import { ChallengeDifficulty, StudySession, WorkspaceData } from '../types/study';

export type StatsPeriod = '7d' | '30d' | 'all';

export interface DailyPoint {
  dateKey: string;
  label: string;
  seconds: number;
  sessionsCount: number;
}

export interface SkillStat {
  skillId: string;
  name: string;
  category: string;
  totalSeconds: number;
  targetHours: number;
  topicsTotal: number;
  topicsCompleted: number;
  challengesTotal: number;
  challengesCompleted: number;
  sharePercent: number;
}

export interface DifficultyStat {
  difficulty: ChallengeDifficulty;
  total: number;
  completed: number;
}

export function computeStreaks(sessions: StudySession[]): { currentStreak: number; longestStreak: number } {
  const uniqueDays = Array.from(new Set(sessions.filter((s) => s.durationSeconds > 0).map((s) => s.dateKey))).sort();
  if (uniqueDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const dayToEpochDay = (dateKey: string) => {
    const [y, m, d] = dateKey.split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  };

  const epochs = uniqueDays.map(dayToEpochDay);

  let longest = 1;
  let run = 1;
  for (let i = 1; i < epochs.length; i++) {
    if (epochs[i] === epochs[i - 1] + 1) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  const todayEpoch = dayToEpochDay(toLocalDateKey(Date.now()));
  const lastEpoch = epochs[epochs.length - 1];
  let current = 0;
  if (lastEpoch === todayEpoch || lastEpoch === todayEpoch - 1) {
    current = 1;
    for (let i = epochs.length - 2; i >= 0; i--) {
      if (epochs[i] === epochs[i + 1] - 1) {
        current += 1;
      } else {
        break;
      }
    }
  }

  return { currentStreak: current, longestStreak: longest };
}

export function computeAnalytics(
  data: WorkspaceData,
  period: StatsPeriod,
  skillFilterId: string | 'all'
) {
  const now = Date.now();
  const dayMs = 86400000;
  const cutoffMs =
    period === '7d' ? now - 6 * dayMs : period === '30d' ? now - 29 * dayMs : 0;
  const cutoffKey = cutoffMs > 0 ? toLocalDateKey(cutoffMs) : '';

  const filteredSessions = data.sessions.filter((s) => {
    if (skillFilterId !== 'all' && s.skillId !== skillFilterId) return false;
    if (cutoffKey && s.dateKey < cutoffKey) return false;
    return true;
  });

  const filteredTopics = data.topics.filter((t) =>
    skillFilterId === 'all' ? true : t.skillId === skillFilterId
  );

  const filteredChallenges = data.challenges.filter((c) =>
    skillFilterId === 'all' ? true : c.skillId === skillFilterId
  );

  const filteredMaterials = data.materials.filter((m) =>
    skillFilterId === 'all' ? true : m.skillId === skillFilterId
  );

  const totalSeconds = filteredSessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const todayKey = toLocalDateKey(now);
  const todaySeconds = data.sessions
    .filter((s) => s.dateKey === todayKey && (skillFilterId === 'all' || s.skillId === skillFilterId))
    .reduce((acc, s) => acc + s.durationSeconds, 0);

  const activeDaysCount = new Set(filteredSessions.map((s) => s.dateKey)).size;
  const avgDailySeconds = activeDaysCount > 0 ? Math.round(totalSeconds / activeDaysCount) : 0;
  const avgSessionSeconds =
    filteredSessions.length > 0 ? Math.round(totalSeconds / filteredSessions.length) : 0;

  const { currentStreak, longestStreak } = computeStreaks(
    skillFilterId === 'all'
      ? data.sessions
      : data.sessions.filter((s) => s.skillId === skillFilterId)
  );

  // Daily chart points
  const chartDays = period === '30d' ? 14 : 7;
  const dailyMap = new Map<string, { seconds: number; count: number }>();
  for (const s of filteredSessions) {
    const prev = dailyMap.get(s.dateKey) ?? { seconds: 0, count: 0 };
    dailyMap.set(s.dateKey, { seconds: prev.seconds + s.durationSeconds, count: prev.count + 1 });
  }

  const dailySeries: DailyPoint[] = [];
  for (let i = chartDays - 1; i >= 0; i--) {
    const ts = now - i * dayMs;
    const key = toLocalDateKey(ts);
    const entry = dailyMap.get(key) ?? { seconds: 0, count: 0 };
    const dateObj = new Date(ts);
    const label =
      chartDays <= 7
        ? new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(dateObj).replace('.', '')
        : new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(dateObj);
    dailySeries.push({
      dateKey: key,
      label,
      seconds: entry.seconds,
      sessionsCount: entry.count,
    });
  }

  // Skill stats
  const skillSecondsMap = new Map<string, number>();
  for (const s of filteredSessions) {
    skillSecondsMap.set(s.skillId, (skillSecondsMap.get(s.skillId) ?? 0) + s.durationSeconds);
  }

  const skillStats: SkillStat[] = data.skills
    .filter((sk) => (skillFilterId === 'all' ? true : sk.id === skillFilterId))
    .map((sk) => {
      const skTopics = data.topics.filter((t) => t.skillId === sk.id);
      const skChallenges = data.challenges.filter((c) => c.skillId === sk.id);
      const sec = skillSecondsMap.get(sk.id) ?? 0;
      return {
        skillId: sk.id,
        name: sk.name,
        category: sk.category,
        totalSeconds: sec,
        targetHours: sk.targetHours,
        topicsTotal: skTopics.length,
        topicsCompleted: skTopics.filter((t) => t.status === 'concluido').length,
        challengesTotal: skChallenges.length,
        challengesCompleted: skChallenges.filter((c) => c.completed).length,
        sharePercent: totalSeconds > 0 ? Math.round((sec / totalSeconds) * 100) : 0,
      };
    })
    .sort((a, b) => b.totalSeconds - a.totalSeconds);

  // Top topics by time in period
  const topicSecondsMap = new Map<string, number>();
  for (const s of filteredSessions) {
    topicSecondsMap.set(s.topicId, (topicSecondsMap.get(s.topicId) ?? 0) + s.durationSeconds);
  }

  const topicBreakdown = filteredTopics
    .map((t) => ({
      topic: t,
      skillName: data.skills.find((s) => s.id === t.skillId)?.name ?? 'Habilidade',
      periodSeconds: period === 'all' ? t.totalSeconds : topicSecondsMap.get(t.id) ?? 0,
      allTimeSeconds: t.totalSeconds,
    }))
    .sort((a, b) => b.periodSeconds - a.periodSeconds || b.allTimeSeconds - a.allTimeSeconds);

  const difficultyStats: DifficultyStat[] = (['leve', 'medio', 'intenso'] as ChallengeDifficulty[]).map(
    (diff) => {
      const list = filteredChallenges.filter((c) => c.difficulty === diff);
      return {
        difficulty: diff,
        total: list.length,
        completed: list.filter((c) => c.completed).length,
      };
    }
  );

  return {
    totalSeconds,
    todaySeconds,
    sessionsCount: filteredSessions.length,
    activeDaysCount,
    avgDailySeconds,
    avgSessionSeconds,
    currentStreak,
    longestStreak,
    topicsTotal: filteredTopics.length,
    topicsCompleted: filteredTopics.filter((t) => t.status === 'concluido').length,
    challengesTotal: filteredChallenges.length,
    challengesCompleted: filteredChallenges.filter((c) => c.completed).length,
    materialsTotal: filteredMaterials.length,
    materialsCompleted: filteredMaterials.filter((m) => m.completed).length,
    dailySeries,
    skillStats,
    topicBreakdown,
    difficultyStats,
    recentSessions: [...filteredSessions].sort((a, b) => b.endedAt - a.endedAt),
  };
}
