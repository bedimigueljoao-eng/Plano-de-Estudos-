export type TopicStatus = 'pendente' | 'em_progresso' | 'concluido';

export type ChallengeDifficulty = 'leve' | 'medio' | 'intenso';

export type MaterialType = 'pdf' | 'youtube' | 'link' | 'nota';

export interface Skill {
  id: string;
  name: string;
  category: string;
  description: string;
  targetHours: number;
  createdAt: number;
}

export interface Topic {
  id: string;
  skillId: string;
  title: string;
  notes: string;
  status: TopicStatus;
  targetMinutes: number;
  totalSeconds: number;
  order: number;
  createdAt: number;
}

export interface Challenge {
  id: string;
  skillId: string;
  topicId?: string;
  title: string;
  description: string;
  difficulty: ChallengeDifficulty;
  completed: boolean;
  completedAt?: number;
  createdAt: number;
}

export interface Material {
  id: string;
  skillId: string;
  topicId: string;
  type: MaterialType;
  title: string;
  url?: string;
  youtubeId?: string;
  content?: string;
  pdfBlobId?: string;
  pdfFileName?: string;
  pdfFileSize?: number;
  completed: boolean;
  createdAt: number;
}

export interface StudySession {
  id: string;
  skillId: string;
  topicId: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  dateKey: string; // YYYY-MM-DD in local time
  note?: string;
}

export interface WorkspaceData {
  version: number;
  skills: Skill[];
  topics: Topic[];
  challenges: Challenge[];
  materials: Material[];
  sessions: StudySession[];
}

export interface ActiveTimerState {
  topicId: string;
  skillId: string;
  mode: 'stopwatch' | 'pomodoro';
  pomodoroMinutes: number;
  isRunning: boolean;
  startedAt: number | null;
  accumulatedSeconds: number;
}

export type AppTab = 'painel' | 'habilidades' | 'estatisticas' | 'backup';
