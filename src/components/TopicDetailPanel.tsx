import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  FileUp,
  Link2,
  Pause,
  Play,
  Plus,
  Save,
  StickyNote,
  Trash2,
  Video,
} from 'lucide-react';
import {
  DIFFICULTY_LABELS,
  formatDateTime,
  formatDurationClock,
  formatDurationHuman,
  formatFileSize,
  TOPIC_STATUS_LABELS,
} from '../lib/format';
import { extractYouTubeId } from '../lib/youtube';
import {
  ActiveTimerState,
  Challenge,
  ChallengeDifficulty,
  Material,
  Skill,
  StudySession,
  Topic,
  TopicStatus,
} from '../types/study';

interface TopicDetailPanelProps {
  skill: Skill;
  topic: Topic;
  materials: Material[];
  challenges: Challenge[];
  sessions: StudySession[];
  timer: ActiveTimerState | null;
  elapsedSeconds: number;
  onBackMobile: () => void;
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

export const TopicDetailPanel: React.FC<TopicDetailPanelProps> = ({
  skill,
  topic,
  materials,
  challenges,
  sessions,
  timer,
  elapsedSeconds,
  onBackMobile,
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
  const [innerTab, setInnerTab] = useState<'materiais' | 'desafios' | 'sessoes'>('materiais');
  const [addMaterialMode, setAddMaterialMode] = useState<'none' | 'youtube' | 'link' | 'nota'>('none');
  const [matTitle, setMatTitle] = useState('');
  const [matUrl, setMatUrl] = useState('');
  const [matContent, setMatContent] = useState('');
  const [matError, setMatError] = useState<string | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const [showChallengeForm, setShowChallengeForm] = useState(false);
  const [chalTitle, setChalTitle] = useState('');
  const [chalDesc, setChalDesc] = useState('');
  const [chalDiff, setChalDiff] = useState<ChallengeDifficulty>('medio');

  const [showManualTime, setShowManualTime] = useState(false);
  const [manualMinutes, setManualMinutes] = useState('30');
  const [manualNote, setManualNote] = useState('');

  const [confirmDeleteTopic, setConfirmDeleteTopic] = useState(false);

  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const isTimerOnThisTopic = timer?.topicId === topic.id;
  const isRunningHere = Boolean(isTimerOnThisTopic && timer?.isRunning);
  const topicElapsed = isTimerOnThisTopic ? elapsedSeconds : 0;

  const targetSeconds = Math.max(60, topic.targetMinutes * 60);
  const progressPct = Math.min(100, Math.round((topic.totalSeconds / targetSeconds) * 100));

  const handlePdfSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMatError(null);
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setMatError('Selecione um arquivo no formato PDF.');
      e.target.value = '';
      return;
    }
    setUploadingPdf(true);
    try {
      await onAddPdfMaterial(skill.id, topic.id, file);
    } catch {
      setMatError('Não foi possível salvar o arquivo PDF localmente.');
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  const handleSaveYouTube = (e: React.FormEvent) => {
    e.preventDefault();
    setMatError(null);
    const videoId = extractYouTubeId(matUrl);
    if (!videoId) {
      setMatError('Informe um link válido do YouTube (ex.: youtube.com/watch?v=... ou youtu.be/...).');
      return;
    }
    const title = matTitle.trim() || 'Vídeo de apoio (YouTube)';
    onAddYouTubeMaterial(skill.id, topic.id, title, matUrl.trim(), videoId, matContent.trim() || undefined);
    setMatTitle('');
    setMatUrl('');
    setMatContent('');
    setAddMaterialMode('none');
  };

  const handleSaveLinkOrNote = (e: React.FormEvent) => {
    e.preventDefault();
    setMatError(null);
    if (!matTitle.trim()) {
      setMatError('Informe um título para o material.');
      return;
    }
    if (addMaterialMode === 'link') {
      if (!matUrl.trim()) {
        setMatError('Informe a URL do material de apoio.');
        return;
      }
      const normalizedUrl = /^https?:\/\//i.test(matUrl.trim()) ? matUrl.trim() : `https://${matUrl.trim()}`;
      onAddLinkOrNoteMaterial(skill.id, topic.id, 'link', matTitle.trim(), normalizedUrl, matContent.trim() || undefined);
    } else if (addMaterialMode === 'nota') {
      onAddLinkOrNoteMaterial(skill.id, topic.id, 'nota', matTitle.trim(), undefined, matContent.trim());
    }
    setMatTitle('');
    setMatUrl('');
    setMatContent('');
    setAddMaterialMode('none');
  };

  const handleCreateChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chalTitle.trim()) return;
    onAddChallenge(skill.id, topic.id, chalTitle.trim(), chalDesc.trim(), chalDiff);
    setChalTitle('');
    setChalDesc('');
    setChalDiff('medio');
    setShowChallengeForm(false);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseInt(manualMinutes, 10);
    if (!Number.isFinite(mins) || mins <= 0) return;
    onAddManualSession(skill.id, topic.id, mins, manualNote.trim() || undefined);
    setManualMinutes('30');
    setManualNote('');
    setShowManualTime(false);
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6">
      {/* Mobile Back + Breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackMobile}
          className="lg:hidden inline-flex items-center gap-1.5 min-h-[40px] px-2 -ml-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Tópicos</span>
        </button>

        <p className="hidden lg:block text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
          {skill.name} · {skill.category}
        </p>

        <div className="flex items-center gap-2 shrink-0">
          {!confirmDeleteTopic ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteTopic(true)}
              aria-label="Excluir tópico"
              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDeleteTopic(topic.id)}
                className="min-h-[36px] px-3 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 cursor-pointer"
              >
                Confirmar exclusão
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteTopic(false)}
                className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Topic Header + Status + Progress */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 flex-1 min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              {topic.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tempo estudado: <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-200">{formatDurationHuman(topic.totalSeconds)}</span> · Meta: {topic.targetMinutes}min ({progressPct}%)
            </p>
          </div>

          {/* Interactive Status Selector */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0 self-start">
            {(['pendente', 'em_progresso', 'concluido'] as TopicStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onUpdateTopic(topic.id, { status: st })}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  topic.status === st
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {TOPIC_STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all ${
              topic.status === 'concluido' ? 'bg-emerald-600' : 'bg-blue-600 dark:bg-blue-500'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Inline Topic Timer Strip */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Cronômetro deste tópico</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {formatDurationClock(topicElapsed)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isRunningHere ? (
              <button
                type="button"
                onClick={() => onStartTimer(skill.id, topic.id)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{topicElapsed > 0 ? 'Retomar' : 'Iniciar'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPauseTimer}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Pausar</span>
              </button>
            )}

            {topicElapsed > 0 && (
              <button
                type="button"
                onClick={() => onSaveTimerSession()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Salvar Sessão</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowManualTime((v) => !v)}
              className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tempo manual</span>
            </button>
          </div>
        </div>

        {showManualTime && (
          <form
            onSubmit={handleManualSubmit}
            className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-3 items-end"
          >
            <div className="w-full sm:w-32">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Minutos
              </label>
              <input
                type="number"
                min={1}
                max={720}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
              />
            </div>
            <div className="flex-1 w-full">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Observação (opcional)
              </label>
              <input
                type="text"
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                placeholder="Ex.: Leitura de livro físico"
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[40px] px-4 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              Adicionar
            </button>
          </form>
        )}

        {/* Topic Notes */}
        <div>
          <label
            htmlFor={`notes-${topic.id}`}
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
          >
            Resumo e anotações do tópico
          </label>
          <textarea
            id={`notes-${topic.id}`}
            rows={2}
            value={topic.notes}
            onChange={(e) => onUpdateTopic(topic.id, { notes: e.target.value })}
            placeholder="Anote objetivos, pontos-chave ou dúvidas sobre este tema..."
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Inner Segmented Tabs: Materiais | Desafios | Sessões */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setInnerTab('materiais')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                innerTab === 'materiais'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Materiais ({materials.length})
            </button>
            <button
              type="button"
              onClick={() => setInnerTab('desafios')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                innerTab === 'desafios'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Desafios ({challenges.length})
            </button>
            <button
              type="button"
              onClick={() => setInnerTab('sessoes')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                innerTab === 'sessoes'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Sessões ({sessions.length})
            </button>
          </div>
        </div>

        {/* TAB 1: MATERIAIS */}
        {innerTab === 'materiais' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePdfSelect}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPdf}
                onClick={() => pdfInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <FileUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>{uploadingPdf ? 'Carregando PDF...' : 'Carregar PDF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMatError(null);
                  setAddMaterialMode(addMaterialMode === 'youtube' ? 'none' : 'youtube');
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Video className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>Link do YouTube</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMatError(null);
                  setAddMaterialMode(addMaterialMode === 'link' ? 'none' : 'link');
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Link2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Link de Apoio</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMatError(null);
                  setAddMaterialMode(addMaterialMode === 'nota' ? 'none' : 'nota');
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <StickyNote className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Nota / Resumo</span>
              </button>
            </div>

            {matError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{matError}</p>
            )}

            {addMaterialMode === 'youtube' && (
              <form
                onSubmit={handleSaveYouTube}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Adicionar vídeo do YouTube
                </p>
                <input
                  type="url"
                  required
                  value={matUrl}
                  onChange={(e) => setMatUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <input
                  type="text"
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="Título da aula ou palestra"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <textarea
                  rows={2}
                  value={matContent}
                  onChange={(e) => setMatContent(e.target.value)}
                  placeholder="Minutagem ou observações (opcional)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
                  >
                    Salvar Vídeo
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddMaterialMode('none')}
                    className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {(addMaterialMode === 'link' || addMaterialMode === 'nota') && (
              <form
                onSubmit={handleSaveLinkOrNote}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {addMaterialMode === 'link' ? 'Adicionar link de apoio' : 'Adicionar nota de estudo'}
                </p>
                <input
                  type="text"
                  required
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="Título do material"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                {addMaterialMode === 'link' && (
                  <input
                    type="text"
                    required
                    value={matUrl}
                    onChange={(e) => setMatUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                )}
                <textarea
                  rows={3}
                  value={matContent}
                  onChange={(e) => setMatContent(e.target.value)}
                  placeholder={addMaterialMode === 'link' ? 'Descrição curta (opcional)' : 'Escreva o resumo, comandos ou referências...'}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
                  >
                    Salvar Material
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddMaterialMode('none')}
                    className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {materials.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                Nenhum material anexado ainda. Carregue um PDF, adicione um vídeo do YouTube ou salve links de apoio.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {materials.map((mat) => (
                  <div key={mat.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleMaterial(mat.id)}
                        aria-label={`Marcar material "${mat.title}" como estudado`}
                        className="mt-0.5 min-h-[44px] min-w-[44px] -m-2.5 flex items-center justify-center text-slate-400 hover:text-blue-600 shrink-0 cursor-pointer"
                      >
                        {mat.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            mat.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {mat.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {mat.type === 'pdf' && `PDF · ${formatFileSize(mat.pdfFileSize)}`}
                          {mat.type === 'youtube' && 'YouTube'}
                          {mat.type === 'link' && 'Link externo'}
                          {mat.type === 'nota' && 'Nota de apoio'}
                          {mat.completed ? ' · Revisado' : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {mat.type === 'link' && mat.url ? (
                        <a
                          href={mat.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Abrir</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenMaterial(mat)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {mat.type === 'pdf' && <FileText className="w-3.5 h-3.5" />}
                          {mat.type === 'youtube' && <Video className="w-3.5 h-3.5" />}
                          {mat.type === 'nota' && <StickyNote className="w-3.5 h-3.5" />}
                          <span>{mat.type === 'youtube' ? 'Assistir' : 'Abrir'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteMaterial(mat.id)}
                        aria-label={`Remover ${mat.title}`}
                        className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: DESAFIOS */}
        {innerTab === 'desafios' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Defina desafios práticos para validar o domínio deste tópico.
              </p>
              <button
                type="button"
                onClick={() => setShowChallengeForm((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Desafio</span>
              </button>
            </div>

            {showChallengeForm && (
              <form
                onSubmit={handleCreateChallenge}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3"
              >
                <input
                  type="text"
                  required
                  value={chalTitle}
                  onChange={(e) => setChalTitle(e.target.value)}
                  placeholder="Título do desafio prático"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <textarea
                  rows={2}
                  value={chalDesc}
                  onChange={(e) => setChalDesc(e.target.value)}
                  placeholder="Critério de conclusão ou instruções"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
                    {(['leve', 'medio', 'intenso'] as ChallengeDifficulty[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setChalDiff(d)}
                        className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                          chalDiff === d
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {DIFFICULTY_LABELS[d]}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="min-h-[40px] px-4 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
                    >
                      Criar Desafio
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowChallengeForm(false)}
                      className="min-h-[40px] px-3 text-xs font-medium text-slate-500 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </form>
            )}

            {challenges.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                Nenhum desafio definido para este tópico ainda.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {challenges.map((chal) => (
                  <div key={chal.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleChallenge(chal.id)}
                        aria-label={`Marcar desafio "${chal.title}"`}
                        className="mt-0.5 min-h-[44px] min-w-[44px] -m-2.5 flex items-center justify-center text-slate-400 hover:text-blue-600 shrink-0 cursor-pointer"
                      >
                        {chal.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            chal.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {chal.title}
                        </p>
                        {chal.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                            {chal.description}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Intensidade: {DIFFICULTY_LABELS[chal.difficulty]}
                          {chal.completed && chal.completedAt
                            ? ` · Concluído em ${formatDateTime(chal.completedAt)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteChallenge(chal.id)}
                      aria-label={`Excluir desafio ${chal.title}`}
                      className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SESSÕES */}
        {innerTab === 'sessoes' && (
          <div className="space-y-3">
            {sessions.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                Nenhuma sessão cronometrada registrada para este tópico ainda.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {sessions.map((sess) => (
                  <div key={sess.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-medium tabular-nums text-slate-900 dark:text-slate-100">
                        {formatDurationHuman(sess.durationSeconds)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {formatDateTime(sess.endedAt)}
                        {sess.note ? ` · ${sess.note}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(sess.id)}
                      aria-label="Excluir sessão"
                      className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
