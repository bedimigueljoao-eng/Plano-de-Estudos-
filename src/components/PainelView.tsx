import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Play, Pause, RotateCcw, Save } from 'lucide-react';
import { computeAnalytics } from '../lib/analytics';
import { DIFFICULTY_LABELS, formatDurationClock, formatDurationHuman, TOPIC_STATUS_LABELS } from '../lib/format';
import { ActiveTimerState, Topic, WorkspaceData } from '../types/study';

interface PainelViewProps {
  data: WorkspaceData;
  timer: ActiveTimerState | null;
  elapsedSeconds: number;
  onSelectTimerTopic: (skillId: string, topicId: string) => void;
  onStartTimer: (skillId: string, topicId: string) => void;
  onPauseTimer: () => void;
  onResetTimer: () => void;
  onSetTimerMode: (mode: 'stopwatch' | 'pomodoro', minutes?: number) => void;
  onSaveSession: (note?: string) => void;
  onToggleChallenge: (challengeId: string) => void;
  onOpenTopic: (skillId: string, topicId: string) => void;
  onGoToSkills: () => void;
}

export const PainelView: React.FC<PainelViewProps> = ({
  data,
  timer,
  elapsedSeconds,
  onSelectTimerTopic,
  onStartTimer,
  onPauseTimer,
  onResetTimer,
  onSetTimerMode,
  onSaveSession,
  onToggleChallenge,
  onOpenTopic,
  onGoToSkills,
}) => {
  const [sessionNote, setSessionNote] = useState('');

  const analytics = useMemo(() => computeAnalytics(data, 'all', 'all'), [data]);

  const activeTopic: Topic | undefined = useMemo(() => {
    if (timer?.topicId) {
      const found = data.topics.find((t) => t.id === timer.topicId);
      if (found) return found;
    }
    return (
      data.topics.find((t) => t.status === 'em_progresso') ??
      data.topics.find((t) => t.status === 'pendente') ??
      data.topics[0]
    );
  }, [data.topics, timer?.topicId]);

  const activeSkill = activeTopic
    ? data.skills.find((s) => s.id === activeTopic.skillId)
    : undefined;

  const currentTimerMatchesTopic = timer?.topicId === activeTopic?.id;
  const displayElapsed = currentTimerMatchesTopic ? elapsedSeconds : 0;
  const isRunningHere = Boolean(currentTimerMatchesTopic && timer?.isRunning);

  const mode = timer?.mode ?? 'stopwatch';
  const pomodoroTargetSec = (timer?.pomodoroMinutes ?? 25) * 60;
  const displayClock =
    mode === 'pomodoro'
      ? formatDurationClock(Math.max(0, pomodoroTargetSec - displayElapsed))
      : formatDurationClock(displayElapsed);

  const priorityTopics = useMemo(() => {
    return [...data.topics]
      .filter((t) => t.status !== 'concluido')
      .sort((a, b) => {
        if (a.status === 'em_progresso' && b.status !== 'em_progresso') return -1;
        if (b.status === 'em_progresso' && a.status !== 'em_progresso') return 1;
        return a.order - b.order;
      })
      .slice(0, 5);
  }, [data.topics]);

  const openChallenges = useMemo(() => {
    return data.challenges.filter((c) => !c.completed).slice(0, 5);
  }, [data.challenges]);

  const handleSave = () => {
    onSaveSession(sessionNote);
    setSessionNote('');
  };

  return (
    <div className="space-y-8">
      {/* Hero Focus Timer */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {activeSkill ? `${activeSkill.name} · ${activeSkill.category}` : 'Sessão de estudo'}
                </p>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => onSetTimerMode('stopwatch', 25)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'stopwatch'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    Cronômetro livre
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTimerMode('pomodoro', 25)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'pomodoro'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    Foco 25 min
                  </button>
                </div>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                {activeTopic ? activeTopic.title : 'Adicione sua primeira habilidade e tópico'}
              </h1>

              {activeTopic && (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Acumulado no tópico: <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-200">{formatDurationHuman(activeTopic.totalSeconds)}</span> de meta {activeTopic.targetMinutes}min · {TOPIC_STATUS_LABELS[activeTopic.status]}
                </p>
              )}
            </div>

            {activeTopic ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline gap-4">
                  <div className="font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
                    {displayClock}
                  </div>
                  {mode === 'pomodoro' && displayElapsed > pomodoroTargetSec && (
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Meta de 25 min atingida (+{formatDurationHuman(displayElapsed - pomodoroTargetSec)})
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {!isRunningHere ? (
                    <button
                      type="button"
                      onClick={() => onStartTimer(activeTopic.skillId, activeTopic.id)}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      <span>{displayElapsed > 0 ? 'Retomar' : 'Iniciar Estudo'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onPauseTimer}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                    >
                      <Pause className="w-4 h-4" />
                      <span>Pausar</span>
                    </button>
                  )}

                  {displayElapsed > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={handleSave}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>Registrar Sessão</span>
                      </button>

                      <button
                        type="button"
                        onClick={onResetTimer}
                        aria-label="Zerar cronômetro"
                        className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>

                {displayElapsed > 0 && (
                  <input
                    type="text"
                    value={sessionNote}
                    onChange={(e) => setSessionNote(e.target.value)}
                    placeholder="Nota rápida desta sessão (opcional, ex.: cap. 3 e exercícios)"
                    className="w-full max-w-md min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                )}
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={onGoToSkills}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
                >
                  <span>Criar Primeira Habilidade</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right column: Quick topic switcher */}
          <div className="lg:col-span-5 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-6 lg:pt-0 lg:pl-8 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Trocar tópico ativo
              </h2>
              <button
                type="button"
                onClick={onGoToSkills}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
              >
                Ver todos
              </button>
            </div>

            {data.topics.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Nenhum tópico cadastrado ainda.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.topics.slice(0, 4).map((topic) => {
                  const sk = data.skills.find((s) => s.id === topic.skillId);
                  const isSelected = activeTopic?.id === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => onSelectTimerTopic(topic.skillId, topic.id)}
                      className={`w-full py-3 px-2 -mx-2 rounded-lg text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-100 dark:bg-slate-800/80'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {topic.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {sk?.name} · {formatDurationHuman(topic.totalSeconds)}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-blue-600 dark:text-blue-400 shrink-0">
                        {isSelected ? 'Selecionado' : 'Focar'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Estudado hoje</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatDurationHuman(analytics.todaySeconds)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Média diária {formatDurationHuman(analytics.avgDailySeconds)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tempo acumulado</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatDurationHuman(analytics.totalSeconds)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {analytics.sessionsCount} sessões registradas
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Desafios vencidos</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {analytics.challengesCompleted} / {analytics.challengesTotal}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {analytics.topicsCompleted} de {analytics.topicsTotal} tópicos concluídos
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Sequência atual</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {analytics.currentStreak} {analytics.currentStreak === 1 ? 'dia' : 'dias'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Recorde: {analytics.longestStreak} {analytics.longestStreak === 1 ? 'dia' : 'dias'}
          </p>
        </div>
      </section>

      {/* Priority Topics & Open Challenges */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Temas em andamento
            </h2>
            <button
              type="button"
              onClick={onGoToSkills}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Gerenciar trilha
            </button>
          </div>

          {priorityTopics.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              Todos os tópicos foram concluídos ou nenhum tópico foi adicionado ainda.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {priorityTopics.map((topic) => {
                const skill = data.skills.find((s) => s.id === topic.skillId);
                const targetSec = Math.max(1, topic.targetMinutes * 60);
                const pct = Math.min(100, Math.round((topic.totalSeconds / targetSec) * 100));
                const matsCount = data.materials.filter((m) => m.topicId === topic.id).length;

                return (
                  <div key={topic.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                    <div className="flex items-start justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => onOpenTopic(topic.skillId, topic.id)}
                        className="min-w-0 text-left group cursor-pointer"
                      >
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {topic.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {skill?.name} · {TOPIC_STATUS_LABELS[topic.status]} · {matsCount} {matsCount === 1 ? 'material' : 'materiais'}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => onStartTimer(topic.skillId, topic.id)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Cronometrar</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-blue-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {formatDurationHuman(topic.totalSeconds)} / {topic.targetMinutes}min ({pct}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Desafios abertos
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {openChallenges.length} pendentes
            </span>
          </div>

          {openChallenges.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              Nenhum desafio pendente no momento. Defina novos desafios práticos dentro dos seus tópicos.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {openChallenges.map((chal) => {
                const skill = data.skills.find((s) => s.id === chal.skillId);
                return (
                  <div key={chal.id} className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleChallenge(chal.id)}
                      aria-label={`Marcar desafio "${chal.title}" como concluído`}
                      className="mt-0.5 min-h-[44px] min-w-[44px] -m-2.5 flex items-center justify-center text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 shrink-0 cursor-pointer"
                    >
                      {chal.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {chal.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {skill?.name} · Intensidade: {DIFFICULTY_LABELS[chal.difficulty]}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
