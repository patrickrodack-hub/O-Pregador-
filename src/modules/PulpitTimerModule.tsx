import React, { useEffect, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Vibrate,
} from 'lucide-react';
import {
  formatTimerSeconds,
  TimerAlertLevel,
} from '../hooks/usePulpitTimer';
import { SermonOutline } from '../types';

interface PulpitTimerModuleProps {
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  vibrateEnabled: boolean;
  discreetMode: boolean;
  linkedTitle: string | null;
  alertLevel: TimerAlertLevel;
  alertLabel: string;
  onSetMinutes: (minutes: number, title?: string | null) => void;
  onAdjustMinutes: (delta: number) => void;
  onToggleRunning: () => void;
  onReset: () => void;
  onSetVibrate: (val: boolean) => void;
  onSetDiscreetMode: (val: boolean) => void;
  sermons: SermonOutline[];
  onOpenSermon: (sermon: SermonOutline) => void;
}

const PRESETS = [15, 20, 30, 40, 45, 60];

const ALERT_STYLES: Record<
  TimerAlertLevel,
  {
    text: string;
    bar: string;
    surface: string;
    discreetText: string;
  }
> = {
  normal: {
    text: 'text-stone-900 dark:text-stone-100',
    bar: 'bg-[#1E3A5F] dark:bg-[#D4A359]',
    surface: 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22]',
    discreetText: 'text-stone-100',
  },
  yellow: {
    text: 'text-amber-700 dark:text-amber-400',
    bar: 'bg-amber-500',
    surface: 'border-amber-400/70 dark:border-amber-500/50 bg-amber-50/70 dark:bg-amber-950/25',
    discreetText: 'text-amber-400',
  },
  orange: {
    text: 'text-orange-700 dark:text-orange-400',
    bar: 'bg-orange-500',
    surface: 'border-orange-400/80 dark:border-orange-500/60 bg-orange-50/80 dark:bg-orange-950/30',
    discreetText: 'text-orange-400',
  },
  red: {
    text: 'text-red-700 dark:text-red-400',
    bar: 'bg-red-600',
    surface: 'border-red-500/80 dark:border-red-500/70 bg-red-50/80 dark:bg-red-950/35',
    discreetText: 'text-red-500',
  },
  overtime: {
    text: 'text-red-700 dark:text-red-400',
    bar: 'bg-red-700',
    surface: 'border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/45',
    discreetText: 'text-red-500',
  },
};

export const PulpitTimerModule: React.FC<PulpitTimerModuleProps> = ({
  totalSeconds,
  remainingSeconds,
  isRunning,
  vibrateEnabled,
  discreetMode,
  linkedTitle,
  alertLevel,
  alertLabel,
  onSetMinutes,
  onAdjustMinutes,
  onToggleRunning,
  onReset,
  onSetVibrate,
  onSetDiscreetMode,
  sermons,
  onOpenSermon,
}) => {
  const [customMinutes, setCustomMinutes] = useState(String(Math.round(totalSeconds / 60)));
  const [keepScreenAwake, setKeepScreenAwake] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const styles = ALERT_STYLES[alertLevel];

  // Resilient Screen Wake Lock (Melhoria 7 — Tela Sempre Acesa no Púlpito)
  useEffect(() => {
    if (!keepScreenAwake) {
      setWakeLockActive(false);
      return;
    }

    let wakeLockSentinel: { release: () => Promise<void> } | null = null;
    let cancelled = false;

    const acquireWakeLock = async () => {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (!nav.wakeLock || cancelled) return;
      try {
        wakeLockSentinel = await nav.wakeLock.request('screen');
        if (!cancelled) setWakeLockActive(true);
      } catch {
        if (!cancelled) setWakeLockActive(false);
      }
    };

    acquireWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && keepScreenAwake) {
        acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLockSentinel) {
        wakeLockSentinel.release().catch(() => {});
      }
    };
  }, [keepScreenAwake]);

  const progressPct =
    totalSeconds > 0 ? Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100)) : 0;

  // Fullscreen Discreet Pulpit Mode (high-contrast pure black to avoid lighting up the preacher's face)
  if (discreetMode) {
    return (
      <div className="fixed inset-0 z-50 bg-[#08090B] text-stone-100 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs text-stone-400 truncate max-w-md">
              {linkedTitle ? linkedTitle : 'Modo Discreto de Púlpito'}
            </span>
            <button
              type="button"
              onClick={() => setKeepScreenAwake((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                keepScreenAwake
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                  : 'border-stone-800 bg-stone-900 text-stone-400'
              }`}
            >
              <Sun className="w-3 h-3" />
              <span>{keepScreenAwake ? 'Tela Acesa Ativa' : 'Tela Acesa Pausada'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => onSetDiscreetMode(false)}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-800 bg-stone-900 px-3.5 py-2 text-xs font-medium text-stone-200 hover:bg-stone-800 whitespace-nowrap"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            Sair do modo discreto
          </button>
        </div>

        <div className="flex flex-col items-center justify-center text-center my-auto space-y-6">
          <div
            className={`font-mono font-semibold tabular-nums tracking-tight select-none text-[clamp(4.5rem,18vw,11rem)] leading-none ${styles.discreetText}`}
          >
            {formatTimerSeconds(remainingSeconds)}
          </div>

          <div className="text-sm sm:text-base font-medium text-stone-300">
            {alertLabel}
          </div>

          <div className="w-full max-w-xl h-2 rounded-full bg-stone-900 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${styles.bar}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onAdjustMinutes(-5)}
            className="rounded-lg border border-stone-800 bg-stone-900 px-3.5 py-2.5 text-xs font-mono text-stone-300 hover:bg-stone-800 whitespace-nowrap"
          >
            -5 min
          </button>
          <button
            type="button"
            onClick={() => onAdjustMinutes(-1)}
            className="rounded-lg border border-stone-800 bg-stone-900 px-3.5 py-2.5 text-xs font-mono text-stone-300 hover:bg-stone-800 whitespace-nowrap"
          >
            -1 min
          </button>

          <button
            type="button"
            onClick={onToggleRunning}
            className="inline-flex items-center gap-2 rounded-lg bg-stone-100 text-stone-950 px-6 py-2.5 text-sm font-semibold hover:bg-white whitespace-nowrap"
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isRunning ? 'Pausar' : 'Iniciar'}
          </button>

          <button
            type="button"
            onClick={() => onAdjustMinutes(1)}
            className="rounded-lg border border-stone-800 bg-stone-900 px-3.5 py-2.5 text-xs font-mono text-stone-300 hover:bg-stone-800 whitespace-nowrap"
          >
            +1 min
          </button>
          <button
            type="button"
            onClick={() => onAdjustMinutes(5)}
            className="rounded-lg border border-stone-800 bg-stone-900 px-3.5 py-2.5 text-xs font-mono text-stone-300 hover:bg-stone-800 whitespace-nowrap"
          >
            +5 min
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-stone-800 bg-stone-900 p-2.5 text-stone-300 hover:bg-stone-800"
            aria-label="Reiniciar cronômetro"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 dark:text-stone-100">
            Cronômetro para Ministração
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
            Controle preciso do tempo no púlpito com avisos progressivos, ajuste ao vivo e modo discreto.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSetDiscreetMode(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-sm font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap shrink-0"
        >
          <Maximize2 className="w-4 h-4" />
          Modo Discreto para Púlpito
        </button>
      </div>

      {/* Main Timer Display Card */}
      <div className={`rounded-2xl border p-6 sm:p-10 transition-colors ${styles.surface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500 dark:text-stone-400">
          <span>
            {linkedTitle ? `Ministração vinculada: ${linkedTitle}` : 'Contagem regressiva livre'}
          </span>
          <span className={`font-medium ${styles.text}`}>{alertLabel}</span>
        </div>

        <div className="my-8 text-center">
          <div
            className={`font-mono font-semibold tabular-nums tracking-tight text-[clamp(3.75rem,12vw,7rem)] leading-none ${styles.text}`}
          >
            {formatTimerSeconds(remainingSeconds)}
          </div>
          <p className="mt-3 text-xs font-mono text-stone-500 dark:text-stone-400 tabular-nums">
            Tempo programado: {formatTimerSeconds(totalSeconds)}
          </p>
        </div>

        {/* Visual Progress Bar */}
        <div className="w-full h-2 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${styles.bar}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Primary Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onToggleRunning}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-7 py-3 text-sm font-semibold text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isRunning ? 'Pausar contagem' : 'Iniciar contagem'}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-4 py-3 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reiniciar
          </button>

          <button
            type="button"
            onClick={() => onSetVibrate(!vibrateEnabled)}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
              vibrateEnabled
                ? 'border-[#1E3A5F]/40 dark:border-[#D4A359]/50 bg-[#1E3A5F]/10 dark:bg-[#D4A359]/15 text-[#1E3A5F] dark:text-[#E5C287]'
                : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] text-stone-600 dark:text-stone-400'
            }`}
          >
            <Vibrate className="w-4 h-4" />
            {vibrateEnabled ? 'Vibração ativa' : 'Vibração desativada'}
          </button>

          <button
            type="button"
            onClick={() => setKeepScreenAwake((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
              keepScreenAwake
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] text-stone-600 dark:text-stone-400'
            }`}
            title="Impede que a tela do celular ou tablet apague sozinha durante a ministração"
          >
            <Sun className="w-4 h-4" />
            {keepScreenAwake
              ? wakeLockActive
                ? 'Tela Sempre Acesa (Ativa)'
                : 'Tela Sempre Acesa (Protegida)'
              : 'Bloqueio de Tela Padrão'}
          </button>
        </div>

        {/* Live Adjustments During Preaching */}
        <div className="mt-6 pt-6 border-t border-stone-200/80 dark:border-stone-800 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-stone-500 dark:text-stone-400 mr-2">
            Ajustar durante a ministração:
          </span>
          {[-5, -1, 1, 5].map((delta) => (
            <button
              key={delta}
              type="button"
              onClick={() => onAdjustMinutes(delta)}
              className="inline-flex items-center gap-1 rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-xs font-mono font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              {delta > 0 ? <Plus className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
              {Math.abs(delta)} min
            </button>
          ))}
        </div>
      </div>

      {/* Presets & Manual Setup + Visual Alert Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-4">
          <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
            Definir Duração da Mensagem
          </h2>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => {
                  setCustomMinutes(String(min));
                  onSetMinutes(min);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-colors tabular-nums ${
                  Math.round(totalSeconds / 60) === min && !isRunning
                    ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                }`}
              >
                {min} min
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(customMinutes);
              if (parsed >= 1 && parsed <= 240) {
                onSetMinutes(parsed);
              }
            }}
            className="flex items-center gap-2 pt-2"
          >
            <input
              type="number"
              min={1}
              max={240}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              aria-label="Minutos personalizados"
              className="w-28 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm font-mono tabular-nums text-stone-900 dark:text-stone-100"
            />
            <span className="text-xs text-stone-500 dark:text-stone-400">minutos</span>
            <button
              type="submit"
              className="ml-auto px-4 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              Aplicar tempo
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-3">
          <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
            Escala de Avisos Visuais
          </h2>
          <dl className="divide-y divide-stone-100 dark:divide-stone-800 text-xs sm:text-sm">
            <div className="py-2.5 flex items-center justify-between gap-3">
              <dt className="font-medium text-amber-700 dark:text-amber-400">Amarelo · 10 min restantes</dt>
              <dd className="text-stone-500 dark:text-stone-400">Inicie a transição para aplicação</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <dt className="font-medium text-orange-700 dark:text-orange-400">Laranja · 5 min restantes</dt>
              <dd className="text-stone-500 dark:text-stone-400">Encaminhe conclusão e apelo</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <dt className="font-medium text-red-700 dark:text-red-400">Vermelho · 1 min restante</dt>
              <dd className="text-stone-500 dark:text-stone-400">Oração final e entrega do púlpito</dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Quick Link to Preach With an Outline */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
          Vincular a um Esboço da Biblioteca
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sermons.slice(0, 6).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onSetMinutes(s.estimatedMinutes, s.title);
                onOpenSermon(s);
              }}
              className="text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 hover:border-[#1E3A5F]/40 dark:hover:border-[#D4A359]/40 transition-colors"
            >
              <div className="text-xs text-stone-500 dark:text-stone-400 font-mono tabular-nums">
                {s.estimatedMinutes} min · {s.baseText}
              </div>
              <div className="mt-1 text-sm font-semibold text-stone-900 dark:text-stone-100 line-clamp-1">
                {s.title}
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
