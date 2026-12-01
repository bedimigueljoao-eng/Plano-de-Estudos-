import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { computeAnalytics, StatsPeriod } from '../lib/analytics';
import { DIFFICULTY_LABELS, formatDateTime, formatDurationHuman, TOPIC_STATUS_LABELS } from '../lib/format';
import { WorkspaceData } from '../types/study';

interface EstatisticasViewProps {
  data: WorkspaceData;
  onDeleteSession: (sessionId: string) => void;
}

export const EstatisticasView: React.FC<EstatisticasViewProps> = ({ data, onDeleteSession }) => {
  const [period, setPeriod] = useState<StatsPeriod>('7d');
  const [skillFilter, setSkillFilter] = useState<string>('all');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const stats = useMemo(
    () => computeAnalytics(data, period, skillFilter),
    [data, period, skillFilter]
  );

  const maxDailySec = useMemo(() => {
    const m = Math.max(...stats.dailySeries.map((d) => d.seconds), 60);
    return m;
  }, [stats.dailySeries]);

  const activePoint = hoveredDay
    ? stats.dailySeries.find((d) => d.dateKey === hoveredDay)
    : stats.dailySeries[stats.dailySeries.length - 1];

  return (
    <div className="space-y-6">
      {/* Filters Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Estatísticas de Aprendizado
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Acompanhe horas investidas, constância diária e evolução por habilidade.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filtrar por habilidade"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="all">Todas as habilidades</option>
            {data.skills.map((sk) => (
              <option key={sk.id} value={sk.id}>
                {sk.name}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(
              [
                { id: '7d', label: '7 dias' },
                { id: '30d', label: '30 dias' },
                { id: 'all', label: 'Tudo' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                  period === opt.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Detailed KPI Grid */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tempo no período</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatDurationHuman(stats.totalSeconds)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Média / dia ativo</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatDurationHuman(stats.avgDailySeconds)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Média / sessão</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatDurationHuman(stats.avgSessionSeconds)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Sequência</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {stats.currentStreak}d <span className="text-xs font-normal text-slate-500">(máx {stats.longestStreak}d)</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tópicos concluídos</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {stats.topicsCompleted} / {stats.topicsTotal}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Materiais revisados</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {stats.materialsCompleted} / {stats.materialsTotal}
          </p>
        </div>
      </section>

      {/* Daily Study Chart + Challenge Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Ritmo diário de estudo
            </h2>
            {activePoint && (
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                {activePoint.dateKey}: <span className="font-semibold text-slate-900 dark:text-slate-100">{formatDurationHuman(activePoint.seconds)}</span> ({activePoint.sessionsCount} {activePoint.sessionsCount === 1 ? 'sessão' : 'sessões'})
              </p>
            )}
          </div>

          <div className="h-52 flex items-end gap-2 sm:gap-3 pt-4">
            {stats.dailySeries.map((pt) => {
              const heightPct = pt.seconds > 0 ? Math.max(8, Math.round((pt.seconds / maxDailySec) * 100)) : 2;
              const isSelected = activePoint?.dateKey === pt.dateKey;
              return (
                <button
                  key={pt.dateKey}
                  type="button"
                  onMouseEnter={() => setHoveredDay(pt.dateKey)}
                  onFocus={() => setHoveredDay(pt.dateKey)}
                  onClick={() => setHoveredDay(pt.dateKey)}
                  className="flex-1 h-full flex flex-col justify-end items-center gap-2 group cursor-pointer"
                >
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[40px] rounded-t-md transition-all ${
                        pt.seconds === 0
                          ? 'bg-slate-100 dark:bg-slate-800'
                          : isSelected
                          ? 'bg-blue-600 dark:bg-blue-500'
                          : 'bg-blue-500/75 dark:bg-blue-600/70 group-hover:bg-blue-600'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {pt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Challenge Completion Breakdown */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Desafios por intensidade
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Taxa geral: {stats.challengesTotal > 0 ? Math.round((stats.challengesCompleted / stats.challengesTotal) * 100) : 0}% concluídos
            </p>
          </div>

          <div className="space-y-4">
            {stats.difficultyStats.map((d) => {
              const pct = d.total > 0 ? Math.round((d.completed / d.total) * 100) : 0;
              return (
                <div key={d.difficulty} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {DIFFICULTY_LABELS[d.difficulty]}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {d.completed} / {d.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Skill Breakdown & Top Topics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Progresso por habilidade
          </h2>

          {stats.skillStats.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Sem habilidades cadastradas.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {stats.skillStats.map((sk) => {
                const targetSec = Math.max(3600, sk.targetHours * 3600);
                const goalPct = Math.min(100, Math.round((sk.totalSeconds / targetSec) * 100));
                return (
                  <div key={sk.skillId} className="py-3.5 first:pt-1 last:pb-1 space-y-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {sk.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sk.topicsCompleted}/{sk.topicsTotal} tópicos · {sk.challengesCompleted}/{sk.challengesTotal} desafios
                        </p>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                        {formatDurationHuman(sk.totalSeconds)} / {sk.targetHours}h ({sk.sharePercent}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-500"
                        style={{ width: `${goalPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Tempo por tópico
          </h2>

          {stats.topicBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Sem tópicos cadastrados.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {stats.topicBreakdown.slice(0, 8).map((row) => (
                <div key={row.topic.id} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {row.topic.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {row.skillName} · {TOPIC_STATUS_LABELS[row.topic.status]}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                    {formatDurationHuman(row.periodSeconds)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Session History Table */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Registro de sessões
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {stats.recentSessions.length} registros
          </span>
        </div>

        {stats.recentSessions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            Nenhuma sessão registrada neste período.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Data</th>
                  <th className="py-2.5 pr-4">Tópico</th>
                  <th className="py-2.5 pr-4 hidden sm:table-cell">Habilidade</th>
                  <th className="py-2.5 pr-4 text-right">Duração</th>
                  <th className="py-2.5 text-right w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {stats.recentSessions.slice(0, 20).map((sess) => {
                  const topic = data.topics.find((t) => t.id === sess.topicId);
                  const skill = data.skills.find((s) => s.id === sess.skillId);
                  return (
                    <tr key={sess.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDateTime(sess.endedAt)}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {topic?.title ?? 'Tópico removido'}
                        </p>
                        {sess.note && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">{sess.note}</p>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                        {skill?.name ?? '—'}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatDurationHuman(sess.durationSeconds)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteSession(sess.id)}
                          aria-label="Excluir sessão"
                          className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
