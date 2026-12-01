import { useCallback, useEffect, useState } from 'react';
import { loadActiveTimer, saveActiveTimer } from '../lib/db';
import { createId, toLocalDateKey } from '../lib/format';
import { ActiveTimerState, StudySession } from '../types/study';

function computeElapsed(state: ActiveTimerState | null, now = Date.now()): number {
  if (!state) return 0;
  if (!state.isRunning || !state.startedAt) {
    return state.accumulatedSeconds;
  }
  const delta = Math.max(0, Math.floor((now - state.startedAt) / 1000));
  return state.accumulatedSeconds + delta;
}

export function useStudyTimer(onCommitSession: (session: StudySession) => void) {
  const [timer, setTimer] = useState<ActiveTimerState | null>(() => loadActiveTimer());
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() => computeElapsed(loadActiveTimer()));

  useEffect(() => {
    saveActiveTimer(timer);
    setElapsedSeconds(computeElapsed(timer));
  }, [timer]);

  useEffect(() => {
    if (!timer?.isRunning) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds(computeElapsed(timer));
    }, 250);
    return () => window.clearInterval(interval);
  }, [timer]);

  const selectTopic = useCallback((skillId: string, topicId: string) => {
    setTimer((prev) => {
      if (prev && prev.topicId === topicId) return prev;
      // If switching while paused with 0 seconds or no timer, replace cleanly
      if (!prev || (!prev.isRunning && prev.accumulatedSeconds === 0)) {
        return {
          topicId,
          skillId,
          mode: prev?.mode ?? 'stopwatch',
          pomodoroMinutes: prev?.pomodoroMinutes ?? 25,
          isRunning: false,
          startedAt: null,
          accumulatedSeconds: 0,
        };
      }
      return prev;
    });
  }, []);

  const startOrResume = useCallback((skillId: string, topicId: string) => {
    const now = Date.now();
    setTimer((prev) => {
      if (prev && prev.topicId === topicId) {
        if (prev.isRunning) return prev;
        return {
          ...prev,
          isRunning: true,
          startedAt: now,
        };
      }
      return {
        topicId,
        skillId,
        mode: prev?.mode ?? 'stopwatch',
        pomodoroMinutes: prev?.pomodoroMinutes ?? 25,
        isRunning: true,
        startedAt: now,
        accumulatedSeconds: 0,
      };
    });
  }, []);

  const pause = useCallback(() => {
    const now = Date.now();
    setTimer((prev) => {
      if (!prev || !prev.isRunning) return prev;
      const elapsed = computeElapsed(prev, now);
      return {
        ...prev,
        isRunning: false,
        startedAt: null,
        accumulatedSeconds: elapsed,
      };
    });
  }, []);

  const reset = useCallback(() => {
    setTimer((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        isRunning: false,
        startedAt: null,
        accumulatedSeconds: 0,
      };
    });
  }, []);

  const setMode = useCallback((mode: 'stopwatch' | 'pomodoro', pomodoroMinutes = 25) => {
    setTimer((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        mode,
        pomodoroMinutes,
      };
    });
  }, []);

  const finishAndSave = useCallback(
    (note?: string): StudySession | null => {
      if (!timer) return null;
      const now = Date.now();
      const total = computeElapsed(timer, now);
      if (total < 1) {
        setTimer((prev) =>
          prev
            ? {
                ...prev,
                isRunning: false,
                startedAt: null,
                accumulatedSeconds: 0,
              }
            : null
        );
        return null;
      }

      const session: StudySession = {
        id: createId('sess'),
        skillId: timer.skillId,
        topicId: timer.topicId,
        startedAt: now - total * 1000,
        endedAt: now,
        durationSeconds: total,
        dateKey: toLocalDateKey(now),
        note: note?.trim() ? note.trim() : undefined,
      };

      onCommitSession(session);
      setTimer((prev) =>
        prev
          ? {
              ...prev,
              isRunning: false,
              startedAt: null,
              accumulatedSeconds: 0,
            }
          : null
      );
      return session;
    },
    [timer, onCommitSession]
  );

  return {
    timer,
    elapsedSeconds,
    selectTopic,
    startOrResume,
    pause,
    reset,
    setMode,
    finishAndSave,
  };
}
