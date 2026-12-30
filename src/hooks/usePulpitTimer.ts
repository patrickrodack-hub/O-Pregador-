import { useCallback, useEffect, useRef, useState } from 'react';

export type TimerAlertLevel = 'normal' | 'yellow' | 'orange' | 'red' | 'overtime';

export interface PulpitTimerState {
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  vibrateEnabled: boolean;
  discreetMode: boolean;
  linkedTitle: string | null;
  alertLevel: TimerAlertLevel;
  alertLabel: string;
}

export function formatTimerSeconds(seconds: number): string {
  const isNegative = seconds < 0;
  const abs = Math.abs(seconds);
  const hrs = Math.floor(abs / 3600);
  const mins = Math.floor((abs % 3600) / 60);
  const secs = abs % 60;
  const prefix = isNegative ? '-' : '';
  if (hrs > 0) {
    return `${prefix}${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${prefix}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getTimerAlertInfo(remainingSeconds: number): {
  level: TimerAlertLevel;
  label: string;
} {
  if (remainingSeconds <= 0) {
    return { level: 'overtime', label: 'Tempo encerrado' };
  }
  if (remainingSeconds <= 60) {
    return { level: 'red', label: 'Minuto final (1 min ou menos)' };
  }
  if (remainingSeconds <= 300) {
    return { level: 'orange', label: 'Encerramento próximo (5 min ou menos)' };
  }
  if (remainingSeconds <= 600) {
    return { level: 'yellow', label: 'Atenção: 10 minutos ou menos' };
  }
  return { level: 'normal', label: 'Tempo regular' };
}

export function usePulpitTimer() {
  const [totalSeconds, setTotalSeconds] = useState(40 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(40 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [vibrateEnabled, setVibrateEnabled] = useState(true);
  const [discreetMode, setDiscreetMode] = useState(false);
  const [linkedTitle, setLinkedTitle] = useState<string | null>(null);
  const lastCrossedRef = useRef<number | null>(null);

  const triggerVibration = useCallback(
    (pattern: number | number[]) => {
      if (vibrateEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(pattern);
        } catch {
          // Ignore unsupported browser errors
        }
      }
    },
    [vibrateEnabled]
  );

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        const next = prev - 1;
        if (next === 600 && lastCrossedRef.current !== 600) {
          lastCrossedRef.current = 600;
          triggerVibration([180, 100, 180]);
        } else if (next === 300 && lastCrossedRef.current !== 300) {
          lastCrossedRef.current = 300;
          triggerVibration([240, 100, 240]);
        } else if (next === 60 && lastCrossedRef.current !== 60) {
          lastCrossedRef.current = 60;
          triggerVibration([350, 120, 350, 120, 350]);
        } else if (next === 0 && lastCrossedRef.current !== 0) {
          lastCrossedRef.current = 0;
          triggerVibration([500, 150, 500]);
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning, triggerVibration]);

  const setMinutes = useCallback((minutes: number, title?: string | null) => {
    const safeMinutes = Math.max(1, Math.min(240, Math.round(minutes)));
    const secs = safeMinutes * 60;
    setTotalSeconds(secs);
    setRemainingSeconds(secs);
    setIsRunning(false);
    lastCrossedRef.current = null;
    if (title !== undefined) {
      setLinkedTitle(title);
    }
  }, []);

  const startWithSermon = useCallback((minutes: number, title: string) => {
    const safeMinutes = Math.max(1, Math.min(240, Math.round(minutes)));
    const secs = safeMinutes * 60;
    setTotalSeconds(secs);
    setRemainingSeconds(secs);
    setLinkedTitle(title);
    lastCrossedRef.current = null;
    setIsRunning(true);
  }, []);

  const adjustMinutes = useCallback((deltaMinutes: number) => {
    const deltaSeconds = deltaMinutes * 60;
    setRemainingSeconds((prev) => prev + deltaSeconds);
    setTotalSeconds((prev) => Math.max(60, prev + deltaSeconds));
  }, []);

  const toggleRunning = useCallback(() => {
    setIsRunning((prev) => !prev);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setRemainingSeconds(totalSeconds);
    lastCrossedRef.current = null;
  }, [totalSeconds]);

  const alertInfo = getTimerAlertInfo(remainingSeconds);

  return {
    totalSeconds,
    remainingSeconds,
    isRunning,
    vibrateEnabled,
    discreetMode,
    linkedTitle,
    alertLevel: alertInfo.level,
    alertLabel: alertInfo.label,
    setMinutes,
    startWithSermon,
    adjustMinutes,
    toggleRunning,
    reset,
    setVibrateEnabled,
    setDiscreetMode,
    setLinkedTitle,
  };
}
