import { MinisterialAppointment, SermonOutline } from '../types';

export interface DailyPrepMessage {
  appointmentId: string;
  dateIso: string;
  daysRemaining: number;
  dayIndexInPlan: number;
  totalPlanDays: number;
  scheduledTime: string;
  eventDateIso: string;
  eventTime: string;
  eventName: string;
  eventTheme: string;
  churchName: string;
  seniorPastorName: string;
  ministryLeaderName: string;
  attachedSermonId?: string;
  attachedSermonTitle?: string;
  focusLabel: string;
  headline: string;
  messageBody: string;
  scriptureRefs: string[];
  prayerPrompt: string;
  acknowledged: boolean;
}

const DISPATCH_STAMP_KEY = 'pulpito_agenda_daily_dispatches_v1';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function addDaysIso(iso: string, delta: number): string {
  const dt = parseIsoDateLocal(iso);
  dt.setDate(dt.getDate() + delta);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetweenIso(fromIso: string, toIso: string): number {
  const a = parseIsoDateLocal(fromIso);
  const b = parseIsoDateLocal(toIso);
  const diffMs = b.getTime() - a.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function formatDateBr(iso: string): string {
  if (!iso || !iso.includes('-')) return iso;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatDateLongBr(iso: string): string {
  const dt = parseIsoDateLocal(iso);
  return dt.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function describeCountdown(daysRemaining: number): string {
  if (daysRemaining === 0) return 'Hoje · Dia da Ministração';
  if (daysRemaining === 1) return 'Amanhã · Véspera da Ministração';
  if (daysRemaining > 1) return `Faltam ${daysRemaining} dias`;
  const past = Math.abs(daysRemaining);
  return past === 1 ? 'Há 1 dia' : `Há ${past} dias`;
}

function buildSermonBlocks(
  appt: MinisterialAppointment,
  sermon?: SermonOutline
): {
  focusLabel: string;
  headline: string;
  messageBody: string;
  scriptureRefs: string[];
  prayerPrompt: string;
}[] {
  const leadershipLine = [
    appt.seniorPastorName ? `Pr. Presidente ${appt.seniorPastorName}` : '',
    appt.ministryLeaderName ? `liderança de ${appt.ministryLeaderName}` : '',
  ]
    .filter(Boolean)
    .join(' e ');

  const churchPrayerBase = leadershipLine
    ? `Ore hoje por ${appt.churchName}, por ${leadershipLine}, e por cada vida que ouvirá a Palavra em "${appt.eventName}".`
    : `Ore hoje por ${appt.churchName} e por cada pessoa que participará de "${appt.eventName}".`;

  if (!sermon) {
    return [
      {
        focusLabel: 'Tema e Divisa do Evento',
        headline: `Mergulhe no tema: "${appt.eventTheme}"`,
        messageBody: `Inicie sua conexão espiritual meditando no propósito de "${appt.eventName}" em ${appt.churchName}. Releia a divisa do evento${appt.eventBaseVerse ? ` (${appt.eventBaseVerse})` : ''} e anexe sua ministração a este agendamento para receber trechos diários do seu esboço.`,
        scriptureRefs: appt.eventBaseVerse ? [appt.eventBaseVerse] : [],
        prayerPrompt: churchPrayerBase,
      },
      {
        focusLabel: 'Estudo e Estrutura da Mensagem',
        headline: 'Organize os tópicos centrais da Palavra',
        messageBody: `Revise os pontos principais que Deus tem colocado em seu coração para o tema "${appt.eventTheme}". Verifique o público esperado (${appt.expectedAudience || 'Igreja Geral'}) e o tempo de ministração (${appt.preachingDurationMinutes || 45} min).`,
        scriptureRefs: appt.eventBaseVerse ? [appt.eventBaseVerse] : [],
        prayerPrompt: `Peça discernimento ao Espírito Santo para falar exatamente à necessidade espiritual de ${appt.churchName}.`,
      },
      {
        focusLabel: 'Intercessão pela Igreja e Liderança',
        headline: `Clamor por ${appt.churchName}`,
        messageBody: `Separe um momento de intercessão específica pelo ambiente espiritual do culto e pelas famílias que estarão presentes. Revise também as observações logísticas registradas na ficha do evento.`,
        scriptureRefs: appt.eventBaseVerse ? [appt.eventBaseVerse] : ['Efésios 6:19'],
        prayerPrompt: churchPrayerBase,
      },
      {
        focusLabel: 'Consagração Final para o Púlpito',
        headline: 'Coração pronto, Palavra viva no espírito',
        messageBody: `Relaxe na graça de Deus, releia suas referências bíblicas principais e entre no púlpito em total dependência do Espírito Santo. A Palavra do Senhor não volta vazia.`,
        scriptureRefs: appt.eventBaseVerse ? [appt.eventBaseVerse, 'Isaías 55:11'] : ['Isaías 55:11'],
        prayerPrompt: `Consagre sua boca, sua mente e sua família antes de ministrar em ${appt.churchName}.`,
      },
    ];
  }

  const blocks: {
    focusLabel: string;
    headline: string;
    messageBody: string;
    scriptureRefs: string[];
    prayerPrompt: string;
  }[] = [];

  // Block 1: Base Text & Key Verse
  blocks.push({
    focusLabel: 'Texto Base & Versículo-Chave',
    headline: `Medite na base da ministração: ${sermon.baseText}`,
    messageBody: `“${sermon.keyVerse}” (${sermon.keyVerseRef}). Leia o capítulo completo de ${sermon.baseText} em voz alta hoje, deixando o texto da ministração "${sermon.title}" arder primeiro no seu próprio coração.`,
    scriptureRefs: Array.from(new Set([sermon.baseText, sermon.keyVerseRef, ...(appt.eventBaseVerse ? [appt.eventBaseVerse] : [])])).filter(Boolean),
    prayerPrompt: churchPrayerBase,
  });

  // Block 2: Introduction
  if (sermon.introduction) {
    blocks.push({
      focusLabel: 'Abertura & Propósito da Mensagem',
      headline: `Conexão com a Introdução de "${sermon.title}"`,
      messageBody: `${sermon.introduction} — Reflita sobre como abrir a mensagem conectando imediatamente o coração de ${appt.churchName} ao tema "${appt.eventTheme}".`,
      scriptureRefs: Array.from(new Set([sermon.baseText, ...sermon.biblicalReferences.slice(0, 2)])).filter(Boolean),
      prayerPrompt: `Peça ao Senhor graça e clareza logo nos primeiros minutos da ministração para conquistar a atenção dos ouvintes.`,
    });
  }

  // Blocks for each Sermon Topic
  sermon.topics.forEach((topic, idx) => {
    const subSummary =
      topic.subpoints && topic.subpoints.length > 0
        ? ` Subpontos: ${topic.subpoints.slice(0, 3).join(' · ')}.`
        : '';
    blocks.push({
      focusLabel: `Tópico ${idx + 1} da Ministração`,
      headline: topic.title,
      messageBody: `${topic.content}${subSummary}`,
      scriptureRefs:
        topic.verses && topic.verses.length > 0
          ? topic.verses
          : [sermon.baseText].filter(Boolean),
      prayerPrompt: `Ore para que a verdade de "${topic.title}" produza quebrantamento e edificação real em ${appt.churchName}.`,
    });
  });

  // Support Commentary & References
  if (sermon.supportCommentary || sermon.biblicalReferences.length > 0) {
    blocks.push({
      focusLabel: 'Aprofundamento & Base Bíblica',
      headline: 'Revise as referências e o comentário de apoio',
      messageBody:
        sermon.supportCommentary ||
        `Releia as referências complementares da ministração "${sermon.title}" e confira a sequência lógica entre os textos bíblicos.`,
      scriptureRefs: sermon.biblicalReferences.slice(0, 6),
      prayerPrompt: `Peça unção de ensino e fidelidade exegética ao manejar a Palavra em "${appt.eventName}".`,
    });
  }

  // Practical Application
  if (sermon.practicalApplication) {
    blocks.push({
      focusLabel: 'Aplicação Prática na Igreja',
      headline: 'Do púlpito para a vida cotidiana da igreja',
      messageBody: sermon.practicalApplication,
      scriptureRefs: [sermon.keyVerseRef, sermon.baseText].filter(Boolean),
      prayerPrompt: `Interceda pelas famílias e ${appt.expectedAudience || 'membros'} de ${appt.churchName}, para que pratiquem a Palavra ouvida.`,
    });
  }

  // Final Event Day: Conclusion & Pulpit Consecration (always kept as last block)
  blocks.push({
    focusLabel: 'Conclusão & Consagração do Púlpito',
    headline: `Palavra final e apelo: "${sermon.title}"`,
    messageBody: `${sermon.conclusion || 'Conclua conduzindo a igreja à resposta de fé e consagração diante de Deus.'} · Revisão rápida do texto-chave: ${sermon.keyVerseRef}.`,
    scriptureRefs: Array.from(new Set([sermon.keyVerseRef, sermon.baseText])).filter(Boolean),
    prayerPrompt: `Dia da ministração! Consagre sua vida, ore por ${appt.seniorPastorName || 'o pastor presidente'} e ${appt.ministryLeaderName || 'a liderança'}, e ministre no poder do Espírito Santo.`,
  });

  return blocks;
}

/**
 * Builds the complete daily preparation plan from (eventDate - prepDaysBefore) up to eventDate (inclusive).
 */
export function buildPrepPlanForAppointment(
  appt: MinisterialAppointment,
  sermon?: SermonOutline
): DailyPrepMessage[] {
  const daysBefore = Math.max(1, Math.min(30, Math.round(appt.prepDaysBefore || 7)));
  const totalPlanDays = daysBefore + 1; // Includes event day (D-0)
  const blocks = buildSermonBlocks(appt, sermon);
  const ackSet = new Set(appt.acknowledgedPrepDates ?? []);

  const plan: DailyPrepMessage[] = [];
  for (let offset = daysBefore; offset >= 0; offset--) {
    const dateIso = addDaysIso(appt.date, -offset);
    const dayIndex = daysBefore - offset; // 0 .. daysBefore
    // Always map final day (offset === 0) to the final Consecration/Conclusion block
    const block =
      offset === 0
        ? blocks[blocks.length - 1]
        : blocks[dayIndex % Math.max(1, blocks.length - 1)];

    plan.push({
      appointmentId: appt.id,
      dateIso,
      daysRemaining: offset,
      dayIndexInPlan: dayIndex + 1,
      totalPlanDays,
      scheduledTime: appt.prepReminderTime || '07:30',
      eventDateIso: appt.date,
      eventTime: appt.time,
      eventName: appt.eventName,
      eventTheme: appt.eventTheme,
      churchName: appt.churchName,
      seniorPastorName: appt.seniorPastorName,
      ministryLeaderName: appt.ministryLeaderName,
      attachedSermonId: sermon?.id,
      attachedSermonTitle: sermon?.title,
      focusLabel: block.focusLabel,
      headline: block.headline,
      messageBody: block.messageBody,
      scriptureRefs: block.scriptureRefs,
      prayerPrompt: block.prayerPrompt,
      acknowledged: ackSet.has(dateIso),
    });
  }

  return plan;
}

/**
 * Returns all daily preparation messages scheduled for TODAY across active appointments.
 */
export function getActiveDailyPrepMessages(
  appointments: MinisterialAppointment[],
  sermons: SermonOutline[],
  todayIso: string = getTodayIso()
): DailyPrepMessage[] {
  const active: DailyPrepMessage[] = [];

  for (const appt of appointments) {
    if (!appt.dailyPrepEnabled) continue;
    if (appt.status === 'cancelado' || appt.status === 'realizado') continue;

    const daysUntil = daysBetweenIso(todayIso, appt.date);
    const windowDays = Math.max(1, Math.min(30, Math.round(appt.prepDaysBefore || 7)));
    if (daysUntil < 0 || daysUntil > windowDays) continue;

    const sermon = appt.attachedSermonId
      ? sermons.find((s) => s.id === appt.attachedSermonId)
      : undefined;

    const plan = buildPrepPlanForAppointment(appt, sermon);
    const todaysMsg = plan.find((m) => m.dateIso === todayIso);
    if (todaysMsg) {
      active.push(todaysMsg);
    }
  }

  return active.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

/**
 * Checks if a browser notification for (appointmentId + dateIso) has already been dispatched today.
 */
export function hasDispatchedToday(appointmentId: string, dateIso: string): boolean {
  try {
    const raw = localStorage.getItem(DISPATCH_STAMP_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[appointmentId] === dateIso;
  } catch {
    return false;
  }
}

export function markDispatchedToday(appointmentId: string, dateIso: string): void {
  try {
    const raw = localStorage.getItem(DISPATCH_STAMP_KEY);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    map[appointmentId] = dateIso;
    localStorage.setItem(DISPATCH_STAMP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function canUseBrowserNotifications(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestBrowserNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (!canUseBrowserNotifications()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    const perm = await Notification.requestPermission();
    return perm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export function fireBrowserNotification(msg: DailyPrepMessage): boolean {
  if (!canUseBrowserNotifications() || Notification.permission !== 'granted') return false;
  try {
    const title = `Conexão Ministerial · ${describeCountdown(msg.daysRemaining)}`;
    const body = `${msg.focusLabel}: ${msg.headline}\n${msg.churchName} (${formatDateBr(msg.eventDateIso)} às ${msg.eventTime})`;
    new Notification(title, {
      body,
      tag: `pulpito-prep-${msg.appointmentId}-${msg.dateIso}`,
    });
    markDispatchedToday(msg.appointmentId, msg.dateIso);
    return true;
  } catch {
    return false;
  }
}
