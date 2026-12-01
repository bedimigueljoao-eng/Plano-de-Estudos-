import React from 'react';
import { Check, Pause, Play } from 'lucide-react';
import { formatDurationClock } from '../lib/format';
import { ActiveTimerState, Skill, Topic } from '../types/study';

interface ActiveTimerBarProps {
  timer: ActiveTimerState | null;
  elapsedSeconds: number;
  topic?: Topic;
  skill?: Skill;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
  onOpenTopic: () => void;
}

export const ActiveTimerBar: React.FC<ActiveTimerBarProps> = ({
  timer,
  elapsedSeconds,
  topic,
  skill,
  onPause,
  onResume,
  onFinish,
  onOpenTopic,
}) => {
  if (!timer || (!timer.isRunning && elapsedSeconds === 0) || !topic) {
    return null;
  }

  return (
    <div className="border-b border-blue-200 dark:border-blue-900/60 bg-blue-50/90 dark:bg-blue-950/40">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onOpenTopic}
          className="min-w-0 text-left flex items-center gap-2.5 cursor-pointer group"
        >
          {timer.isRunning && (
            <span
              aria-label="Cronômetro ativo"
              className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 animate-pulse shrink-0"
            />
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate group-hover:underline">
              {topic.title}
            </p>
            {skill && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {skill.name}
              </p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100 mr-1">
            {formatDurationClock(elapsedSeconds)}
          </span>
          {timer.isRunning ? (
            <button
              type="button"
              onClick={onPause}
              aria-label="Pausar cronômetro"
              className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] px-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onResume}
              aria-label="Retomar cronômetro"
              className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] px-2.5 rounded-md bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onFinish}
            className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Salvar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
