import { useCallback, useEffect, useState } from 'react';
import { ActiveTimerBar } from './components/ActiveTimerBar';
import { BackupView } from './components/BackupView';
import { EstatisticasView } from './components/EstatisticasView';
import { HabilidadesView } from './components/HabilidadesView';
import { MaterialViewerModal } from './components/MaterialViewerModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PainelView } from './components/PainelView';
import { SkillModal, TopicModal } from './components/QuickModals';
import { TopBar } from './components/TopBar';
import { useStudyTimer } from './hooks/useStudyTimer';
import {
  clearAllPdfs,
  deletePdfBlob,
  loadThemePreference,
  loadWorkspace,
  savePdfBlob,
  saveThemePreference,
  saveWorkspace,
} from './lib/db';
import { createId, formatDurationHuman, toLocalDateKey } from './lib/format';
import { createInitialWorkspace } from './lib/seed';
import {
  AppTab,
  ChallengeDifficulty,
  Material,
  Skill,
  StudySession,
  Topic,
  WorkspaceData,
} from './types/study';

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('painel');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [viewingMaterial, setViewingMaterial] = useState<Material | null>(null);

  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [topicModalSkillId, setTopicModalSkillId] = useState<string | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [toast, setToast] = useState<string | null>(null);

  // Sync dark class on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Load persisted workspace from IndexedDB
  useEffect(() => {
    let active = true;
    loadWorkspace().then((loaded) => {
      if (!active) return;
      const initial = loaded ?? createInitialWorkspace();
      if (!loaded) {
        saveWorkspace(initial);
      }
      setWorkspace(initial);
      if (initial.skills.length > 0) {
        setSelectedSkillId(initial.skills[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const updateWorkspace = useCallback((updater: (prev: WorkspaceData) => WorkspaceData) => {
    setWorkspace((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveWorkspace(next);
      return next;
    });
  }, []);

  const handleCommitSession = useCallback(
    (session: StudySession) => {
      updateWorkspace((prev) => ({
        ...prev,
        sessions: [...prev.sessions, session],
        topics: prev.topics.map((t) =>
          t.id === session.topicId
            ? {
                ...t,
                totalSeconds: t.totalSeconds + session.durationSeconds,
                status: t.status === 'pendente' ? 'em_progresso' : t.status,
              }
            : t
        ),
      }));
      showToast(`Sessão de ${formatDurationHuman(session.durationSeconds)} registrada.`);
    },
    [updateWorkspace, showToast]
  );

  const {
    timer,
    elapsedSeconds,
    selectTopic,
    startOrResume,
    pause,
    reset,
    setMode,
    finishAndSave,
  } = useStudyTimer(handleCommitSession);

  // Skills CRUD
  const handleSaveSkill = (
    payload: { name: string; category: string; description: string; targetHours: number },
    existingId?: string
  ) => {
    if (existingId) {
      updateWorkspace((prev) => ({
        ...prev,
        skills: prev.skills.map((s) => (s.id === existingId ? { ...s, ...payload } : s)),
      }));
      showToast('Habilidade atualizada.');
    } else {
      const newSkill: Skill = {
        id: createId('skill'),
        ...payload,
        createdAt: Date.now(),
      };
      updateWorkspace((prev) => ({
        ...prev,
        skills: [...prev.skills, newSkill],
      }));
      setSelectedSkillId(newSkill.id);
      setSelectedTopicId(null);
      setActiveTab('habilidades');
      showToast('Habilidade criada.');
    }
  };

  const handleDeleteSkill = async (skillId: string) => {
    if (!workspace) return;
    const pdfIds = workspace.materials
      .filter((m) => m.skillId === skillId && m.pdfBlobId)
      .map((m) => m.pdfBlobId as string);
    for (const blobId of pdfIds) {
      await deletePdfBlob(blobId).catch(() => {});
    }
    updateWorkspace((prev) => {
      const remainingSkills = prev.skills.filter((s) => s.id !== skillId);
      if (selectedSkillId === skillId) {
        setSelectedSkillId(remainingSkills[0]?.id ?? null);
        setSelectedTopicId(null);
      }
      return {
        ...prev,
        skills: remainingSkills,
        topics: prev.topics.filter((t) => t.skillId !== skillId),
        challenges: prev.challenges.filter((c) => c.skillId !== skillId),
        materials: prev.materials.filter((m) => m.skillId !== skillId),
        sessions: prev.sessions.filter((s) => s.skillId !== skillId),
      };
    });
    showToast('Habilidade removida.');
  };

  // Topics CRUD
  const handleCreateTopic = (payload: {
    skillId: string;
    title: string;
    notes: string;
    targetMinutes: number;
  }) => {
    const newTopic: Topic = {
      id: createId('topic'),
      skillId: payload.skillId,
      title: payload.title,
      notes: payload.notes,
      status: 'pendente',
      targetMinutes: payload.targetMinutes,
      totalSeconds: 0,
      order: (workspace?.topics.filter((t) => t.skillId === payload.skillId).length ?? 0) + 1,
      createdAt: Date.now(),
    };
    updateWorkspace((prev) => ({
      ...prev,
      topics: [...prev.topics, newTopic],
    }));
    setSelectedSkillId(payload.skillId);
    setSelectedTopicId(newTopic.id);
    setActiveTab('habilidades');
    showToast('Tópico adicionado.');
  };

  const handleUpdateTopic = (topicId: string, patch: Partial<Topic>) => {
    updateWorkspace((prev) => ({
      ...prev,
      topics: prev.topics.map((t) => (t.id === topicId ? { ...t, ...patch } : t)),
    }));
  };

  const handleDeleteTopic = async (topicId: string) => {
    if (!workspace) return;
    const pdfIds = workspace.materials
      .filter((m) => m.topicId === topicId && m.pdfBlobId)
      .map((m) => m.pdfBlobId as string);
    for (const blobId of pdfIds) {
      await deletePdfBlob(blobId).catch(() => {});
    }
    updateWorkspace((prev) => ({
      ...prev,
      topics: prev.topics.filter((t) => t.id !== topicId),
      challenges: prev.challenges.filter((c) => c.topicId !== topicId),
      materials: prev.materials.filter((m) => m.topicId !== topicId),
      sessions: prev.sessions.filter((s) => s.topicId !== topicId),
    }));
    if (selectedTopicId === topicId) {
      setSelectedTopicId(null);
    }
    showToast('Tópico excluído.');
  };

  // Manual Session & Delete Session
  const handleAddManualSession = (
    skillId: string,
    topicId: string,
    minutes: number,
    note?: string
  ) => {
    const now = Date.now();
    const durationSeconds = minutes * 60;
    const session: StudySession = {
      id: createId('sess'),
      skillId,
      topicId,
      startedAt: now - durationSeconds * 1000,
      endedAt: now,
      durationSeconds,
      dateKey: toLocalDateKey(now),
      note,
    };
    handleCommitSession(session);
  };

  const handleDeleteSession = (sessionId: string) => {
    updateWorkspace((prev) => {
      const target = prev.sessions.find((s) => s.id === sessionId);
      if (!target) return prev;
      return {
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== sessionId),
        topics: prev.topics.map((t) =>
          t.id === target.topicId
            ? { ...t, totalSeconds: Math.max(0, t.totalSeconds - target.durationSeconds) }
            : t
        ),
      };
    });
  };

  // Materials CRUD
  const handleAddPdfMaterial = async (
    skillId: string,
    topicId: string,
    file: File,
    title?: string
  ) => {
    const blobId = createId('pdf');
    await savePdfBlob(blobId, file);
    const mat: Material = {
      id: createId('mat'),
      skillId,
      topicId,
      type: 'pdf',
      title: title?.trim() || file.name.replace(/\.pdf$/i, ''),
      pdfBlobId: blobId,
      pdfFileName: file.name,
      pdfFileSize: file.size,
      completed: false,
      createdAt: Date.now(),
    };
    updateWorkspace((prev) => ({
      ...prev,
      materials: [mat, ...prev.materials],
    }));
    showToast('PDF salvo localmente.');
  };

  const handleAddYouTubeMaterial = (
    skillId: string,
    topicId: string,
    title: string,
    url: string,
    youtubeId: string,
    note?: string
  ) => {
    const mat: Material = {
      id: createId('mat'),
      skillId,
      topicId,
      type: 'youtube',
      title,
      url,
      youtubeId,
      content: note,
      completed: false,
      createdAt: Date.now(),
    };
    updateWorkspace((prev) => ({
      ...prev,
      materials: [mat, ...prev.materials],
    }));
    showToast('Vídeo do YouTube adicionado.');
  };

  const handleAddLinkOrNoteMaterial = (
    skillId: string,
    topicId: string,
    type: 'link' | 'nota',
    title: string,
    url?: string,
    content?: string
  ) => {
    const mat: Material = {
      id: createId('mat'),
      skillId,
      topicId,
      type,
      title,
      url,
      content,
      completed: false,
      createdAt: Date.now(),
    };
    updateWorkspace((prev) => ({
      ...prev,
      materials: [mat, ...prev.materials],
    }));
    showToast('Material adicionado.');
  };

  const handleToggleMaterial = (materialId: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === materialId ? { ...m, completed: !m.completed } : m
      ),
    }));
  };

  const handleDeleteMaterial = async (materialId: string) => {
    const mat = workspace?.materials.find((m) => m.id === materialId);
    if (mat?.pdfBlobId) {
      await deletePdfBlob(mat.pdfBlobId).catch(() => {});
    }
    updateWorkspace((prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.id !== materialId),
    }));
  };

  // Challenges CRUD
  const handleAddChallenge = (
    skillId: string,
    topicId: string,
    title: string,
    description: string,
    difficulty: ChallengeDifficulty
  ) => {
    const chal = {
      id: createId('chal'),
      skillId,
      topicId,
      title,
      description,
      difficulty,
      completed: false,
      createdAt: Date.now(),
    };
    updateWorkspace((prev) => ({
      ...prev,
      challenges: [chal, ...prev.challenges],
    }));
    showToast('Desafio criado.');
  };

  const handleToggleChallenge = (challengeId: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      challenges: prev.challenges.map((c) =>
        c.id === challengeId
          ? {
              ...c,
              completed: !c.completed,
              completedAt: !c.completed ? Date.now() : undefined,
            }
          : c
      ),
    }));
  };

  const handleDeleteChallenge = (challengeId: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      challenges: prev.challenges.filter((c) => c.id !== challengeId),
    }));
  };

  // Backup / Reset
  const handleImportWorkspace = (restored: WorkspaceData) => {
    setWorkspace(restored);
    setSelectedSkillId(restored.skills[0]?.id ?? null);
    setSelectedTopicId(null);
  };

  const handleResetToSample = async () => {
    await clearAllPdfs().catch(() => {});
    const sample = createInitialWorkspace();
    await saveWorkspace(sample);
    setWorkspace(sample);
    setSelectedSkillId(sample.skills[0]?.id ?? null);
    setSelectedTopicId(null);
    showToast('Dados de exemplo restaurados.');
  };

  const handleClearAll = async () => {
    await clearAllPdfs().catch(() => {});
    const empty: WorkspaceData = {
      version: 1,
      skills: [],
      topics: [],
      challenges: [],
      materials: [],
      sessions: [],
    };
    await saveWorkspace(empty);
    setWorkspace(empty);
    setSelectedSkillId(null);
    setSelectedTopicId(null);
  };

  const openTopicInSkills = (skillId: string, topicId: string) => {
    setSelectedSkillId(skillId);
    setSelectedTopicId(topicId);
    setActiveTab('habilidades');
  };

  if (!workspace) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">Carregando seus estudos...</p>
      </div>
    );
  }

  const timerTopic = timer ? workspace.topics.find((t) => t.id === timer.topicId) : undefined;
  const timerSkill = timer ? workspace.skills.find((s) => s.id === timer.skillId) : undefined;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onPrimaryAction={() => {
          setTopicModalSkillId(selectedSkillId ?? workspace.skills[0]?.id ?? null);
          setTopicModalOpen(true);
        }}
      />

      {activeTab !== 'painel' && (
        <ActiveTimerBar
          timer={timer}
          elapsedSeconds={elapsedSeconds}
          topic={timerTopic}
          skill={timerSkill}
          onPause={pause}
          onResume={() => timer && startOrResume(timer.skillId, timer.topicId)}
          onFinish={() => finishAndSave()}
          onOpenTopic={() => timerTopic && openTopicInSkills(timerTopic.skillId, timerTopic.id)}
        />
      )}

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'painel' && (
          <PainelView
            data={workspace}
            timer={timer}
            elapsedSeconds={elapsedSeconds}
            onSelectTimerTopic={selectTopic}
            onStartTimer={startOrResume}
            onPauseTimer={pause}
            onResetTimer={reset}
            onSetTimerMode={setMode}
            onSaveSession={(note) => finishAndSave(note)}
            onToggleChallenge={handleToggleChallenge}
            onOpenTopic={openTopicInSkills}
            onGoToSkills={() => setActiveTab('habilidades')}
          />
        )}

        {activeTab === 'habilidades' && (
          <HabilidadesView
            data={workspace}
            selectedSkillId={selectedSkillId}
            selectedTopicId={selectedTopicId}
            timer={timer}
            elapsedSeconds={elapsedSeconds}
            onSelectSkill={setSelectedSkillId}
            onSelectTopic={setSelectedTopicId}
            onOpenNewSkillModal={() => {
              setEditingSkill(null);
              setSkillModalOpen(true);
            }}
            onEditSkillModal={(sk) => {
              setEditingSkill(sk);
              setSkillModalOpen(true);
            }}
            onDeleteSkill={handleDeleteSkill}
            onOpenNewTopicModal={(skId) => {
              setTopicModalSkillId(skId ?? selectedSkillId ?? null);
              setTopicModalOpen(true);
            }}
            onUpdateTopic={handleUpdateTopic}
            onDeleteTopic={handleDeleteTopic}
            onStartTimer={startOrResume}
            onPauseTimer={pause}
            onSaveTimerSession={(note) => finishAndSave(note)}
            onAddManualSession={handleAddManualSession}
            onDeleteSession={handleDeleteSession}
            onAddPdfMaterial={handleAddPdfMaterial}
            onAddYouTubeMaterial={handleAddYouTubeMaterial}
            onAddLinkOrNoteMaterial={handleAddLinkOrNoteMaterial}
            onToggleMaterial={handleToggleMaterial}
            onDeleteMaterial={handleDeleteMaterial}
            onOpenMaterial={setViewingMaterial}
            onAddChallenge={handleAddChallenge}
            onToggleChallenge={handleToggleChallenge}
            onDeleteChallenge={handleDeleteChallenge}
          />
        )}

        {activeTab === 'estatisticas' && (
          <EstatisticasView data={workspace} onDeleteSession={handleDeleteSession} />
        )}

        {activeTab === 'backup' && (
          <BackupView
            data={workspace}
            theme={theme}
            onToggleTheme={setTheme}
            onImportWorkspace={handleImportWorkspace}
            onResetToSample={handleResetToSample}
            onClearAll={handleClearAll}
          />
        )}
      </main>

      <MaterialViewerModal
        material={viewingMaterial}
        onClose={() => setViewingMaterial(null)}
      />

      <SkillModal
        open={skillModalOpen}
        editingSkill={editingSkill}
        onClose={() => setSkillModalOpen(false)}
        onSave={handleSaveSkill}
      />

      <TopicModal
        open={topicModalOpen}
        skills={workspace.skills}
        defaultSkillId={topicModalSkillId}
        onClose={() => setTopicModalOpen(false)}
        onCreate={handleCreateTopic}
        onCreateSkillInstead={() => {
          setEditingSkill(null);
          setSkillModalOpen(true);
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
