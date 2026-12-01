import React, { useMemo, useState } from 'react';
import { ChevronRight, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { formatDurationHuman, TOPIC_STATUS_LABELS } from '../lib/format';
import {
  ActiveTimerState,
  ChallengeDifficulty,
  Material,
  Skill,
  Topic,
  TopicStatus,
  WorkspaceData,
} from '../types/study';
import { TopicDetailPanel } from './TopicDetailPanel';

interface HabilidadesViewProps {
  data: WorkspaceData;
  selectedSkillId: string | null;
  selectedTopicId: string | null;
  timer: ActiveTimerState | null;
  elapsedSeconds: number;
  onSelectSkill: (skillId: string) => void;
  onSelectTopic: (topicId: string | null) => void;
  onOpenNewSkillModal: () => void;
  onEditSkillModal: (skill: Skill) => void;
  onDeleteSkill: (skillId: string) => void;
  onOpenNewTopicModal: (skillId?: string) => void;
  onUpdateTopic: (topicId: string, patch: Partial<Topic>) => void;
  onDeleteTopic: (topicId: string) => void;
  onStartTimer: (skillId: string, topicId: string) => void;
  onPauseTimer: () => void;
  onSaveTimerSession: (note?: string) => void;
  onAddManualSession: (skillId: string, topicId: string, minutes: number, note?: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onAddPdfMaterial: (skillId: string, topicId: string, file: File, title?: string) => Promise<void>;
  onAddYouTubeMaterial: (skillId: string, topicId: string, title: string, url: string, youtubeId: string, note?: string) => void;
  onAddLinkOrNoteMaterial: (skillId: string, topicId: string, type: 'link' | 'nota', title: string, url?: string, content?: string) => void;
  onToggleMaterial: (materialId: string) => void;
  onDeleteMaterial: (materialId: string) => void;
  onOpenMaterial: (material: Material) => void;
  onAddChallenge: (skillId: string, topicId: string, title: string, description: string, difficulty: ChallengeDifficulty) => void;
  onToggleChallenge: (challengeId: string) => void;
  onDeleteChallenge: (challengeId: string) => void;
}

export const HabilidadesView: React.FC<HabilidadesViewProps> = ({
  data,
  selectedSkillId,
  selectedTopicId,
  timer,
  elapsedSeconds,
  onSelectSkill,
  onSelectTopic,
  onOpenNewSkillModal,
  onEditSkillModal,
  onDeleteSkill,
  onOpenNewTopicModal,
  onUpdateTopic,
  onDeleteTopic,
  onStartTimer,
  onPauseTimer,
  onSaveTimerSession,
  onAddManualSession,
  onDeleteSession,
  onAddPdfMaterial,
  onAddYouTubeMaterial,
  onAddLinkOrNoteMaterial,
  onToggleMaterial,
  onDeleteMaterial,
  onOpenMaterial,
  onAddChallenge,
  onToggleChallenge,
  onDeleteChallenge,
}) => {
  const [statusFilter, setStatusFilter] = useState<'todos' | TopicStatus>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteSkillId, setConfirmDeleteSkillId] = useState<string | null>(null);

  const activeSkill = useMemo(
    () => data.skills.find((s) => s.id === selectedSkillId) ?? data.skills[0] ?? null,
    [data.skills, selectedSkillId]
  );

  const skillTopics = useMemo(() => {
    if (!activeSkill) return [];
    return data.topics
      .filter((t) => t.skillId === activeSkill.id)
      .filter((t) => (statusFilter === 'todos' ? true : t.status === statusFilter))
      .filter((t) =>
        searchQuery.trim()
          ? t.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
          : true
      )
      .sort((a, b) => a.order - b.order);
  }, [data.topics, activeSkill, statusFilter, searchQuery]);

  const activeTopic = useMemo(() => {
    if (!activeSkill) return null;
    if (selectedTopicId) {
      const exact = data.topics.find((t) => t.id === selectedTopicId && t.skillId === activeSkill.id);
      if (exact) return exact;
    }
    return skillTopics[0] ?? null;
  }, [activeSkill, data.topics, selectedTopicId, skillTopics]);

  const skillTotalSeconds = useMemo(() => {
    if (!activeSkill) return 0;
    return data.topics
      .filter((t) => t.skillId === activeSkill.id)
      .reduce((acc, t) => acc + t.totalSeconds, 0);
  }, [data.topics, activeSkill]);

  const skillChallenges = useMemo(() => {
    if (!activeSkill) return [];
    return data.challenges.filter((c) => c.skillId === activeSkill.id);
  }, [data.challenges, activeSkill]);

  // On mobile (< lg), drill down when selectedTopicId is explicitly picked
  const showMobileDetail = Boolean(selectedTopicId && activeTopic);

  if (data.skills.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Nenhuma habilidade cadastrada ainda
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Crie uma habilidade para organizar seus temas de estudo, definir desafios práticos e anexar PDFs e vídeos do YouTube.
        </p>
        <button
          type="button"
          onClick={onOpenNewSkillModal}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Criar Primeira Habilidade</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Skill Selector Strip */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            {data.skills.map((sk) => {
              const isSelected = activeSkill?.id === sk.id;
              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => {
                    onSelectSkill(sk.id);
                    onSelectTopic(null);
                  }}
                  className={`min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {sk.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenNewSkillModal}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Habilidade</span>
          </button>
        </div>

        {activeSkill && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeSkill.category} · Meta: <span className="font-mono tabular-nums">{activeSkill.targetHours}h</span> · Estudado: <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200 font-medium">{formatDurationHuman(skillTotalSeconds)}</span> · Desafios: <span className="font-mono tabular-nums">{skillChallenges.filter((c) => c.completed).length}/{skillChallenges.length}</span>
              </p>
              {activeSkill.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {activeSkill.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onEditSkillModal(activeSkill)}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editar</span>
              </button>

              {confirmDeleteSkillId !== activeSkill.id ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteSkillId(activeSkill.id)}
                  aria-label="Excluir habilidade"
                  className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteSkill(activeSkill.id);
                      setConfirmDeleteSkillId(null);
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg bg-rose-600 text-white text-xs font-medium cursor-pointer"
                  >
                    Excluir
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSkillId(null)}
                    className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Topics Master-Detail Grid */}
      {activeSkill && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Topics List Column */}
          <div
            className={`lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 ${
              showMobileDetail ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Temas de estudo
              </h2>
              <button
                type="button"
                onClick={() => onOpenNewTopicModal(activeSkill.id)}
                className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Tópico</span>
              </button>
            </div>

            {/* Search & Filter */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar tópico..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-x-auto">
                {(['todos', 'pendente', 'em_progresso', 'concluido'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === st
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {st === 'todos' ? 'Todos' : TOPIC_STATUS_LABELS[st]}
                  </button>
                ))}
              </div>
            </div>

            {skillTopics.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Nenhum tópico encontrado para este filtro.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenNewTopicModal(activeSkill.id)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar Tópico</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {skillTopics.map((topic) => {
                  const isActive = activeTopic?.id === topic.id;
                  const mats = data.materials.filter((m) => m.topicId === topic.id).length;
                  const chals = data.challenges.filter((c) => c.topicId === topic.id);
                  const chalsDone = chals.filter((c) => c.completed).length;

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => onSelectTopic(topic.id)}
                      className={`w-full py-3.5 px-3 -mx-1 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-blue-50/80 dark:bg-blue-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {topic.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {TOPIC_STATUS_LABELS[topic.status]} · <span className="font-mono tabular-nums">{formatDurationHuman(topic.totalSeconds)}</span> · {mats} mat. · {chalsDone}/{chals.length} des.
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Topic Workspace Column */}
          <div className={`lg:col-span-7 ${showMobileDetail ? 'block' : 'hidden lg:block'}`}>
            {activeTopic ? (
              <TopicDetailPanel
                skill={activeSkill}
                topic={activeTopic}
                materials={data.materials.filter((m) => m.topicId === activeTopic.id)}
                challenges={data.challenges.filter((c) => c.topicId === activeTopic.id)}
                sessions={data.sessions
                  .filter((s) => s.topicId === activeTopic.id)
                  .sort((a, b) => b.endedAt - a.endedAt)}
                timer={timer}
                elapsedSeconds={elapsedSeconds}
                onBackMobile={() => onSelectTopic(null)}
                onUpdateTopic={onUpdateTopic}
                onDeleteTopic={onDeleteTopic}
                onStartTimer={onStartTimer}
                onPauseTimer={onPauseTimer}
                onSaveTimerSession={onSaveTimerSession}
                onAddManualSession={onAddManualSession}
                onDeleteSession={onDeleteSession}
                onAddPdfMaterial={onAddPdfMaterial}
                onAddYouTubeMaterial={onAddYouTubeMaterial}
                onAddLinkOrNoteMaterial={onAddLinkOrNoteMaterial}
                onToggleMaterial={onToggleMaterial}
                onDeleteMaterial={onDeleteMaterial}
                onOpenMaterial={onOpenMaterial}
                onAddChallenge={onAddChallenge}
                onToggleChallenge={onToggleChallenge}
                onDeleteChallenge={onDeleteChallenge}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Selecione ou crie um tópico ao lado para carregar PDFs, links do YouTube, desafios e cronometrar seus estudos.
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
