import {
  CommentaryEntry,
  DoctrineStudy,
  EbdLesson,
  KnowledgeModule,
  KnowledgeSection,
  LiturgyGuide,
  MinisterialAppointment,
  SermonOutline,
} from '../types';
import { buildPrepPlanForAppointment, formatDateBr } from './agendaPrepEngine';

export type PrintPaperSize = 'A4' | 'A5' | 'Letter';
export type PrintOrientation = 'portrait' | 'landscape';
export type PrintMarginScale = 'compact' | 'standard' | 'wide';
export type PrintFontScale = 'sm' | 'md' | 'lg' | 'xl';
export type PrintThemeId = 'institucional' | 'economico' | 'pulpito';
export type PrintPresetId = 'institucional-a4' | 'pulpito-2col' | 'caderno-a5' | 'apostila-pb';

export interface PrintEngineConfig {
  institutionName: string;
  departmentName: string;
  ministerName: string;
  locationLabel: string;
  footerMotto: string;
  paperSize: PrintPaperSize;
  orientation: PrintOrientation;
  margins: PrintMarginScale;
  columns: 1 | 2;
  fontSize: PrintFontScale;
  theme: PrintThemeId;
  showHeader: boolean;
  showMetadataGrid: boolean;
  showKeyQuote: boolean;
  showTables: boolean;
  showReferences: boolean;
  showSupportNotes: boolean;
  showRuledNotesArea: boolean;
  showSignatureBlock: boolean;
  showPageNumbers: boolean;
}

export interface PrintableMetadataItem {
  label: string;
  value: string;
}

export interface PrintableSection {
  indexLabel?: string;
  heading: string;
  metaRight?: string;
  paragraphs: string[];
  bullets?: string[];
  references?: string[];
  callout?: { label: string; text: string };
}

export interface PrintableTable {
  title: string;
  columns: string[];
  rows: string[][];
}

export interface PrintableDocument {
  id: string;
  code: string;
  kindLabel: string;
  title: string;
  subtitle?: string;
  issuedAt: string;
  metadata: PrintableMetadataItem[];
  keyQuote?: {
    label: string;
    text: string;
    reference: string;
  };
  sections: PrintableSection[];
  tables?: PrintableTable[];
  references?: string[];
  supportNotes?: { label: string; text: string }[];
  bibliographicFooter?: string;
}

const PRINT_CONFIG_STORAGE_KEY = 'pulpito_palavra_print_engine_config_v1';

export const DEFAULT_PRINT_CONFIG: PrintEngineConfig = {
  institutionName: 'Púlpito & Palavra',
  departmentName: 'Coordenação Ministerial e Ensino Bíblico',
  ministerName: '',
  locationLabel: '',
  footerMotto: 'Documento ministerial emitido offline · Púlpito & Palavra',
  paperSize: 'A4',
  orientation: 'portrait',
  margins: 'standard',
  columns: 1,
  fontSize: 'md',
  theme: 'institucional',
  showHeader: true,
  showMetadataGrid: true,
  showKeyQuote: true,
  showTables: true,
  showReferences: true,
  showSupportNotes: true,
  showRuledNotesArea: false,
  showSignatureBlock: false,
  showPageNumbers: true,
};

export const PRINT_PRESETS: {
  id: PrintPresetId;
  label: string;
  description: string;
  patch: Partial<PrintEngineConfig>;
}[] = [
  {
    id: 'institucional-a4',
    label: 'Institucional A4',
    description: 'Padrão executivo com cabeçalho repetível e grade técnica',
    patch: {
      paperSize: 'A4',
      orientation: 'portrait',
      margins: 'standard',
      columns: 1,
      fontSize: 'md',
      theme: 'institucional',
      showHeader: true,
      showMetadataGrid: true,
      showRuledNotesArea: false,
    },
  },
  {
    id: 'pulpito-2col',
    label: 'Púlpito (2 Col.)',
    description: 'A4 em duas colunas ideal para dobrar dentro da Bíblia',
    patch: {
      paperSize: 'A4',
      orientation: 'portrait',
      margins: 'compact',
      columns: 2,
      fontSize: 'lg',
      theme: 'pulpito',
      showHeader: true,
      showMetadataGrid: true,
      showRuledNotesArea: false,
    },
  },
  {
    id: 'caderno-a5',
    label: 'Bíblia / A5',
    description: 'Formato meia folha A5 com leitura ampliada',
    patch: {
      paperSize: 'A5',
      orientation: 'portrait',
      margins: 'compact',
      columns: 1,
      fontSize: 'md',
      theme: 'pulpito',
      showHeader: true,
      showMetadataGrid: false,
      showRuledNotesArea: false,
    },
  },
  {
    id: 'apostila-pb',
    label: 'Apostila P&B',
    description: 'Econômico preto e branco com linhas para anotações',
    patch: {
      paperSize: 'A4',
      orientation: 'portrait',
      margins: 'standard',
      columns: 1,
      fontSize: 'sm',
      theme: 'economico',
      showHeader: true,
      showMetadataGrid: true,
      showRuledNotesArea: true,
    },
  },
];

export function loadPrintEngineConfig(): PrintEngineConfig {
  try {
    const raw = localStorage.getItem(PRINT_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PRINT_CONFIG };
    const parsed = JSON.parse(raw) as Partial<PrintEngineConfig>;
    return { ...DEFAULT_PRINT_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_PRINT_CONFIG };
  }
}

export function savePrintEngineConfig(config: PrintEngineConfig): void {
  try {
    localStorage.setItem(PRINT_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

function formatIssuedAt(): string {
  return new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildDocumentCode(prefix: string, id: string): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const cleanSuffix = id.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || '0001';
  return `PP-${prefix}-${datePart}-${cleanSuffix}`;
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

// ============================================================
// DOCUMENT MAPPERS (ALL 6 MINISTERIAL MODULE TYPES)
// ============================================================

export function buildSermonPrintDoc(sermon: SermonOutline): PrintableDocument {
  const sections: PrintableSection[] = [];

  if (sermon.introduction.trim()) {
    sections.push({
      indexLabel: '00',
      heading: 'Introdução',
      paragraphs: splitParagraphs(sermon.introduction),
    });
  }

  sermon.topics.forEach((topic, idx) => {
    sections.push({
      indexLabel: String(idx + 1).padStart(2, '0'),
      heading: topic.title,
      paragraphs: splitParagraphs(topic.content),
      bullets: topic.subpoints.filter((sp) => sp.trim().length > 0),
      references: topic.verses.filter((v) => v.trim().length > 0),
    });
  });

  if (sermon.practicalApplication.trim()) {
    sections.push({
      indexLabel: 'AP',
      heading: 'Aplicação Prática',
      paragraphs: splitParagraphs(sermon.practicalApplication),
    });
  }

  if (sermon.conclusion.trim()) {
    sections.push({
      indexLabel: 'CN',
      heading: 'Conclusão e Apelo',
      paragraphs: splitParagraphs(sermon.conclusion),
    });
  }

  const supportNotes: { label: string; text: string }[] = [];
  if (sermon.supportCommentary.trim()) {
    supportNotes.push({
      label: 'Comentário Expositivo de Apoio',
      text: sermon.supportCommentary,
    });
  }

  const preacherCitation = sermon.authorName
    ? [sermon.authorName, sermon.authorRole, sermon.authorChurch].filter(Boolean).join(' • ')
    : undefined;

  return {
    id: sermon.id,
    code: buildDocumentCode('ESB', sermon.id),
    kindLabel: 'Esboço Bíblico · Ministração',
    title: sermon.title,
    subtitle: `${sermon.theme} · Texto Base: ${sermon.baseText}${
      sermon.authorName ? ` · Preletor: ${sermon.authorName}` : ''
    }`,
    issuedAt: formatIssuedAt(),
    metadata: [
      ...(sermon.authorName
        ? [
            {
              label: 'Preletor / Autoria',
              value: sermon.authorRole
                ? `${sermon.authorName} (${sermon.authorRole})`
                : sermon.authorName,
            },
          ]
        : []),
      { label: 'Tema Ministerial', value: sermon.theme },
      { label: 'Texto Base', value: sermon.baseText },
      { label: 'Duração Estimada', value: `${sermon.estimatedMinutes} minutos` },
    ],
    keyQuote: sermon.keyVerse
      ? {
          label: 'Versículo-Chave',
          text: sermon.keyVerse,
          reference: sermon.keyVerseRef || sermon.baseText,
        }
      : undefined,
    sections,
    references: sermon.biblicalReferences,
    supportNotes,
    bibliographicFooter:
      [
        preacherCitation ? `Autoria / Ministração: ${preacherCitation}` : '',
        sermon.bibliographicSource || '',
      ]
        .filter(Boolean)
        .join(' · ') || undefined,
  };
}

export function buildStudyPrintDoc(study: DoctrineStudy): PrintableDocument {
  const sections: PrintableSection[] = [];

  if (study.objective.trim()) {
    sections.push({
      indexLabel: 'OBJ',
      heading: 'Objetivo do Estudo',
      paragraphs: splitParagraphs(study.objective),
    });
  }

  if (study.centralHighlights && study.centralHighlights.length > 0) {
    sections.push({
      indexLabel: 'DST',
      heading: 'Pontos em Destaque (Pilares Doutrinários)',
      paragraphs: [],
      bullets: study.centralHighlights,
    });
  }

  if (study.introduction && study.introduction.trim()) {
    sections.push({
      indexLabel: 'INT',
      heading: 'Introdução Contextual',
      paragraphs: splitParagraphs(study.introduction),
    });
  }

  study.sections.forEach((sec, idx) => {
    const paragraphs = splitParagraphs(sec.body);
    if (sec.keyPoint && sec.keyPoint.trim()) {
      paragraphs.push(`Ponto-Chave: ${sec.keyPoint}`);
    }
    const bullets = sec.subpoints?.map((sp) =>
      sp.ref ? `${sp.title} (${sp.ref}): ${sp.detail}` : `${sp.title}: ${sp.detail}`
    );
    sections.push({
      indexLabel: String(idx + 1).padStart(2, '0'),
      heading: sec.heading,
      paragraphs,
      bullets: bullets && bullets.length > 0 ? bullets : undefined,
      references: sec.scriptures,
    });
  });

  if (study.pastoralApplication && study.pastoralApplication.length > 0) {
    sections.push({
      indexLabel: 'APL',
      heading: 'Aplicação Pastoral e Prática',
      paragraphs: [],
      bullets: study.pastoralApplication,
    });
  }

  if (study.reviewQuestions.length > 0) {
    sections.push({
      indexLabel: 'REV',
      heading: 'Questões para Reflexão e Debate',
      paragraphs: [],
      bullets: study.reviewQuestions,
    });
  }

  const tables: PrintableTable[] = [];
  if (study.comparativeTable && study.comparativeTable.rows.length > 0) {
    tables.push({
      title: study.comparativeTable.title,
      columns: study.comparativeTable.columns,
      rows: study.comparativeTable.rows,
    });
  }
  if (study.commonErrors && study.commonErrors.length > 0) {
    tables.push({
      title: 'Atenção Doutrinária — Erros Comuns e Refutação Bíblica',
      columns: ['Erro / Equívoco Doutrinário', 'Resposta Bíblica Fundamentada', 'Referência'],
      rows: study.commonErrors.map((err) => [err.error, err.biblicalRefutation, err.ref]),
    });
  }
  if (study.keyTerms.length > 0) {
    tables.push({
      title: 'Glossário Teológico e Termos-Chave',
      columns: ['Termo', 'Original / Origem', 'Definição Bíblica'],
      rows: study.keyTerms.map((kt) => [kt.term, kt.original || '—', kt.definition]),
    });
  }
  if (study.studyChecks && study.studyChecks.length > 0) {
    tables.push({
      title: 'Autoavaliação com Gabarito Bíblico',
      columns: ['Pergunta', 'Resposta Esperada', 'Base Bíblica'],
      rows: study.studyChecks.map((sc) => [sc.question, sc.expectedAnswer, sc.ref]),
    });
  }

  const studyPreacherCitation = study.authorName
    ? [study.authorName, study.authorRole, study.authorChurch].filter(Boolean).join(' • ')
    : undefined;

  return {
    id: study.id,
    code: buildDocumentCode('EST', study.id),
    kindLabel: 'Estudo Doutrinário',
    title: study.title,
    subtitle:
      study.subtitle ||
      `${study.category}${study.level ? ` · Nível ${study.level}` : ''} · Texto Áureo: ${study.goldenTextRef}`,
    issuedAt: formatIssuedAt(),
    metadata: [
      ...(study.authorName
        ? [
            {
              label: 'Preletor / Autor',
              value: study.authorRole
                ? `${study.authorName} (${study.authorRole})`
                : study.authorName,
            },
          ]
        : []),
      { label: 'Categoria Doutrinária', value: study.category },
      { label: 'Nível Teológico', value: study.level || 'Geral' },
      { label: 'Texto Áureo', value: study.goldenTextRef },
    ],
    keyQuote: study.goldenText
      ? {
          label: 'Texto Áureo',
          text: study.goldenText,
          reference: study.goldenTextRef,
        }
      : undefined,
    sections,
    tables,
    references: study.references,
    bibliographicFooter: studyPreacherCitation
      ? `Autoria / Ministração Doutrinária: ${studyPreacherCitation}`
      : undefined,
  };
}

export function buildEbdPrintDoc(lesson: EbdLesson): PrintableDocument {
  const sections: PrintableSection[] = [];

  if (lesson.classReadingVerses && lesson.classReadingVerses.length > 0) {
    sections.push({
      indexLabel: 'LBC',
      heading: `Leitura Bíblica em Classe (${lesson.classReadingRef || lesson.goldenTextRef})`,
      paragraphs: [],
      bullets: lesson.classReadingVerses.map((v) => `${v.ref} — “${v.text}”`),
    });
  }

  if (lesson.objectives.length > 0) {
    sections.push({
      indexLabel: 'OBJ',
      heading: 'Objetivos Pedagógicos da Aula',
      paragraphs: [],
      bullets: lesson.objectives,
    });
  }

  if (lesson.introduction?.trim()) {
    sections.push({
      indexLabel: 'INT',
      heading: 'Introdução da Lição',
      paragraphs: splitParagraphs(lesson.introduction),
    });
  }

  if (lesson.commentaryTopics && lesson.commentaryTopics.length > 0) {
    lesson.commentaryTopics.forEach((topic) => {
      const paragraphs: string[] = [];
      if (topic.synopsis) paragraphs.push(`Sinopse: ${topic.synopsis}`);
      topic.subtopics.forEach((st) => {
        paragraphs.push(`${st.number}. ${st.title} — ${st.content}`);
      });
      if (topic.teacherTip) {
        paragraphs.push(`Dica do Professor: ${topic.teacherTip}`);
      }
      const topicRefs = Array.from(
        new Set(topic.subtopics.flatMap((st) => st.references).filter(Boolean))
      );
      sections.push({
        indexLabel: topic.numeral,
        heading: topic.title,
        paragraphs,
        references: topicRefs,
      });
    });
  }

  if (lesson.conclusion?.trim()) {
    sections.push({
      indexLabel: 'CON',
      heading: 'Conclusão da Lição',
      paragraphs: splitParagraphs(lesson.conclusion),
    });
  }

  lesson.teachingScript.forEach((stage, idx) => {
    sections.push({
      indexLabel: `R${String(idx + 1).padStart(2, '0')}`,
      heading: stage.stage,
      metaRight: `${stage.minutes} min`,
      paragraphs: splitParagraphs(stage.guidance),
      bullets: stage.points,
    });
  });

  if (lesson.classroomDynamic) {
    sections.push({
      indexLabel: 'DIN',
      heading: `Dinâmica em Sala — ${lesson.classroomDynamic.title}`,
      metaRight: `${lesson.classroomDynamic.durationMinutes} min`,
      paragraphs: [
        `Objetivo: ${lesson.classroomDynamic.objective}`,
        `Pergunta de reflexão: ${lesson.classroomDynamic.reflectionQuestion}`,
      ],
      bullets: lesson.classroomDynamic.steps,
    });
  }

  if (lesson.practicalApplications.length > 0) {
    sections.push({
      indexLabel: 'AP',
      heading: 'Aplicações Práticas para a Classe',
      paragraphs: [],
      bullets: lesson.practicalApplications,
    });
  }

  const tables: PrintableTable[] = [];

  if (lesson.dailyReadings.length > 0) {
    tables.push({
      title: 'Leitura Bíblica Diária',
      columns: ['Dia', 'Referência', 'Tema Devocional'],
      rows: lesson.dailyReadings.map((d) => [d.day, d.ref, d.theme]),
    });
  }

  if (lesson.glossaryTerms && lesson.glossaryTerms.length > 0) {
    tables.push({
      title: 'Vocabulário Bíblico & Termos Originais',
      columns: ['Termo', 'Original', 'Significado'],
      rows: lesson.glossaryTerms.map((g) => [g.term, g.original || '—', g.meaning]),
    });
  }

  if (lesson.questionnaire.length > 0) {
    tables.push({
      title: 'Hora da Revisão — Questionário e Gabarito do Professor',
      columns: ['Pergunta', 'Resposta Esperada', 'Base Bíblica'],
      rows: lesson.questionnaire.map((q) => [q.question, q.answer, q.reference]),
    });
  }

  const supportNotes: { label: string; text: string }[] = [];
  if (lesson.theologicalSubsidy) {
    supportNotes.push({
      label: lesson.theologicalSubsidy.title,
      text: `${lesson.theologicalSubsidy.content} (${lesson.theologicalSubsidy.sourceNote})`,
    });
  }
  if (lesson.complementaryMaterial.summary) {
    supportNotes.push({
      label: 'Subsídio Complementar ao Professor',
      text: lesson.complementaryMaterial.summary,
    });
  }
  if (lesson.complementaryMaterial.visualTip) {
    supportNotes.push({
      label: 'Recurso Didático / Visual',
      text: lesson.complementaryMaterial.visualTip,
    });
  }

  const ebdPreacherCitation = lesson.authorName
    ? [lesson.authorName, lesson.authorRole, lesson.authorChurch].filter(Boolean).join(' • ')
    : undefined;

  return {
    id: lesson.id,
    code: buildDocumentCode('EBD', lesson.id),
    kindLabel: lesson.editionTag || 'Escola Bíblica Dominical · Revista & Plano de Aula',
    title: `Lição ${lesson.lessonNumber} — ${lesson.title}`,
    subtitle: `${lesson.quarterTitle} · Classe ${lesson.classLevel}`,
    issuedAt: formatIssuedAt(),
    metadata: [
      ...(lesson.authorName
        ? [
            {
              label: 'Preletor / Professor',
              value: lesson.authorRole
                ? `${lesson.authorName} (${lesson.authorRole})`
                : lesson.authorName,
            },
          ]
        : []),
      { label: 'Trimestre', value: lesson.quarterTitle },
      { label: 'Classe', value: lesson.classLevel },
      { label: 'Texto Áureo', value: lesson.goldenTextRef },
    ],
    keyQuote: lesson.goldenText
      ? {
          label: 'Texto Áureo · Verdade Prática',
          text: `${lesson.goldenText} — Verdade Prática: ${lesson.practicalTruth}`,
          reference: lesson.goldenTextRef,
        }
      : undefined,
    sections,
    tables,
    references: lesson.biblicalReferences,
    supportNotes,
    bibliographicFooter:
      [
        ebdPreacherCitation ? `Preletor / Professor: ${ebdPreacherCitation}` : '',
        lesson.complementaryMaterial.recommendedReading.length > 0
          ? `Leitura recomendada: ${lesson.complementaryMaterial.recommendedReading.join(' · ')}`
          : '',
      ]
        .filter(Boolean)
        .join(' · ') || undefined,
  };
}

export function buildAppointmentPrintDoc(
  appt: MinisterialAppointment,
  sermon?: SermonOutline
): PrintableDocument {
  const statusLabel: Record<MinisterialAppointment['status'], string> = {
    pendente: 'Aguardando Confirmação',
    confirmado: 'Confirmado',
    realizado: 'Realizado',
    cancelado: 'Cancelado',
  };

  const preacherName = appt.authorName || sermon?.authorName;

  const sections: PrintableSection[] = [
    {
      indexLabel: '01',
      heading: 'Dados da Igreja e Liderança',
      paragraphs: [],
      bullets: [
        ...(preacherName ? [`Preletor Convidado: ${preacherName}`] : []),
        `Igreja / Congregação: ${appt.churchName}`,
        ...(appt.churchAddress ? [`Endereço: ${appt.churchAddress}`] : []),
        ...(appt.churchPhone ? [`Telefone / Contato da Igreja: ${appt.churchPhone}`] : []),
        `Pastor Presidente: ${appt.seniorPastorName}${appt.seniorPastorPhone ? ` · Contato: ${appt.seniorPastorPhone}` : ''}`,
        `Líder de Ministério: ${appt.ministryLeaderName}${appt.ministryLeaderRole ? ` (${appt.ministryLeaderRole})` : ''}${appt.ministryLeaderPhone ? ` · Contato: ${appt.ministryLeaderPhone}` : ''}`,
      ],
    },
    {
      indexLabel: '02',
      heading: 'Informações do Evento e Pregação',
      paragraphs: [],
      bullets: [
        `Evento: ${appt.eventName}`,
        `Tema Central: ${appt.eventTheme}`,
        ...(appt.eventBaseVerse ? [`Divisa / Versículo do Evento: ${appt.eventBaseVerse}`] : []),
        ...(appt.expectedAudience ? [`Público / Departamento: ${appt.expectedAudience}`] : []),
        `Tempo previsto para a Palavra: ${appt.preachingDurationMinutes || 45} minutos`,
      ],
    },
  ];

  if (sermon) {
    sections.push({
      indexLabel: '03',
      heading: `Ministração Anexada: ${sermon.title}`,
      paragraphs: [
        `Tema: ${sermon.theme} · Texto Base: ${sermon.baseText} · Tempo estimado: ${sermon.estimatedMinutes} min.`,
        ...(sermon.introduction ? [sermon.introduction] : []),
      ],
      bullets: sermon.topics.map((t, i) => `Tópico ${i + 1}: ${t.title} — ${t.content}`),
      references: sermon.biblicalReferences,
    });
  }

  if (appt.observations.trim()) {
    sections.push({
      indexLabel: 'OBS',
      heading: 'Observações e Logística do Evento',
      paragraphs: splitParagraphs(appt.observations),
    });
  }

  const tables: PrintableTable[] = [];
  if (appt.dailyPrepEnabled) {
    const plan = buildPrepPlanForAppointment(appt, sermon);
    tables.push({
      title: `Cronograma de Conexão Diária (${appt.prepDaysBefore} dias antes · ${appt.prepReminderTime})`,
      columns: ['Data', 'Etapa', 'Foco da Ministração', 'Referências'],
      rows: plan.map((item) => [
        formatDateBr(item.dateIso),
        item.focusLabel,
        item.headline,
        item.scriptureRefs.join('; ') || '—',
      ]),
    });
  }

  return {
    id: appt.id,
    code: buildDocumentCode('AGD', appt.id),
    kindLabel: 'Ficha de Agendamento Ministerial',
    title: appt.eventName,
    subtitle: `${appt.churchName} · ${formatDateBr(appt.date)} às ${appt.time}`,
    issuedAt: formatIssuedAt(),
    metadata: [
      ...(preacherName ? [{ label: 'Preletor', value: preacherName }] : []),
      { label: 'Data e Horário', value: `${formatDateBr(appt.date)} às ${appt.time}` },
      { label: 'Situação', value: statusLabel[appt.status] },
      { label: 'Pastor Presidente', value: appt.seniorPastorName || 'Não informado' },
    ],
    keyQuote: sermon?.keyVerse
      ? {
          label: `Versículo-Chave da Ministração (${sermon.title})`,
          text: sermon.keyVerse,
          reference: sermon.keyVerseRef,
        }
      : appt.eventBaseVerse
        ? {
            label: 'Divisa do Evento',
            text: appt.eventTheme,
            reference: appt.eventBaseVerse,
          }
        : undefined,
    sections,
    tables,
    references: sermon
      ? sermon.biblicalReferences
      : appt.eventBaseVerse
        ? [appt.eventBaseVerse]
        : [],
    bibliographicFooter: preacherName
      ? `Ficha ministerial emitida para ${preacherName}`
      : undefined,
  };
}

export function buildLiturgyPrintDoc(liturgy: LiturgyGuide): PrintableDocument {
  const sections: PrintableSection[] = [];

  if (liturgy.guidelines.length > 0) {
    sections.push({
      indexLabel: '01',
      heading: 'Orientações Pastorais e Preparo',
      paragraphs: [],
      bullets: liturgy.guidelines,
    });
  }

  if (liturgy.ministerialDeclarations && liturgy.ministerialDeclarations.length > 0) {
    sections.push({
      indexLabel: '02',
      heading: 'Palavras Oficiais e Declarações da Cerimônia',
      paragraphs: [],
      bullets: liturgy.ministerialDeclarations,
    });
  }

  if (liturgy.suggestedPrayers.length > 0) {
    liturgy.suggestedPrayers.forEach((prayer, idx) => {
      sections.push({
        indexLabel: `OR${idx + 1}`,
        heading: `Oração Sugerida — ${prayer.occasion}`,
        paragraphs: splitParagraphs(prayer.text),
      });
    });
  }

  const tables: PrintableTable[] = [];

  if (liturgy.primaryScriptures.length > 0) {
    tables.push({
      title: 'Leituras Bíblicas Oficiais',
      columns: ['Referência', 'Texto Bíblico'],
      rows: liturgy.primaryScriptures.map((s) => [s.ref, `“${s.text}”`]),
    });
  }

  if (liturgy.ceremonyOrder.length > 0) {
    tables.push({
      title: 'Ordem Litúrgica da Cerimônia',
      columns: ['Etapa', 'Momento', 'Orientações de Condução'],
      rows: liturgy.ceremonyOrder.map((step) => [
        String(step.step).padStart(2, '0'),
        step.title,
        step.details,
      ]),
    });
  }

  return {
    id: liturgy.id,
    code: buildDocumentCode('LIT', liturgy.id),
    kindLabel: 'Liturgia e Cerimônia Oficial',
    title: liturgy.title,
    subtitle: liturgy.subtitle,
    issuedAt: formatIssuedAt(),
    metadata: [
      { label: 'Cerimônia', value: liturgy.category },
      { label: 'Duração Média', value: `${liturgy.estimatedMinutes} minutos` },
      { label: 'Etapas Oficiais', value: `${liturgy.ceremonyOrder.length} momentos` },
      { label: 'Leituras Base', value: liturgy.primaryScriptures.map((s) => s.ref).join('; ') },
    ],
    sections,
    tables,
    references: liturgy.primaryScriptures.map((s) => s.ref),
    supportNotes:
      liturgy.consolationNotes && liturgy.consolationNotes.length > 0
        ? [
            {
              label: 'Notas Pastorais e Consolação',
              text: liturgy.consolationNotes.join(' · '),
            },
          ]
        : undefined,
  };
}

export function buildCommentaryPrintDoc(entry: CommentaryEntry): PrintableDocument {
  const sections: PrintableSection[] = [
    {
      indexLabel: '01',
      heading: 'Contexto Histórico e Literário',
      paragraphs: splitParagraphs(entry.historicalContext),
    },
    {
      indexLabel: '02',
      heading: 'Análise Expositiva',
      paragraphs: splitParagraphs(entry.expositoryAnalysis),
    },
    {
      indexLabel: '03',
      heading: 'Enfoque Homilético (para o Púlpito)',
      paragraphs: splitParagraphs(entry.homileticInsight),
    },
    {
      indexLabel: '04',
      heading: 'Aplicação Pastoral',
      paragraphs: splitParagraphs(entry.pastoralApplication),
    },
  ];

  const tables: PrintableTable[] = [];
  if (entry.consultedSources.length > 0) {
    tables.push({
      title: 'Roteiro Bibliográfico e Fontes de Referência',
      columns: ['Obra / Fonte', 'Nota de Consulta'],
      rows: entry.consultedSources.map((s) => [s.work, s.studyGuideNote]),
    });
  }

  return {
    id: entry.id,
    code: buildDocumentCode('COM', entry.id),
    kindLabel: 'Comentário Bíblico Expositivo',
    title: entry.title,
    subtitle: `${entry.passage} · ${entry.book} · ${entry.theme}`,
    issuedAt: formatIssuedAt(),
    metadata: [
      { label: 'Passagem', value: entry.passage },
      { label: 'Livro Bíblico', value: entry.book },
      { label: 'Tema', value: entry.theme },
      { label: 'Fontes', value: `${entry.consultedSources.length} obra(s)` },
    ],
    sections,
    tables,
    references: entry.crossReferences,
  };
}

export function buildKnowledgeSectionPrintDoc(
  mod: KnowledgeModule,
  section: KnowledgeSection
): PrintableDocument {
  const pageSpan =
    section.pageStart && section.pageEnd
      ? `Pág. ${section.pageStart}–${section.pageEnd} · `
      : '';
  return {
    id: `${mod.id}-${section.id}`,
    code: buildDocumentCode('MOD', section.id),
    kindLabel: `Módulo Offline · ${mod.category}`,
    title: section.title,
    subtitle: `${mod.title} — ${mod.author}`,
    issuedAt: formatIssuedAt(),
    metadata: [
      { label: 'Obra / Arquivo', value: mod.title },
      { label: 'Autor', value: mod.author },
      { label: 'Categoria', value: mod.category },
      {
        label: 'Páginas / Seção',
        value: `${pageSpan}Seção ${section.index} de ${mod.totalSections}`,
      },
    ],
    sections: [
      {
        indexLabel: String(section.index).padStart(2, '0'),
        heading: section.title,
        paragraphs: splitParagraphs(section.content),
        references: section.biblicalRefs,
      },
    ],
    references: section.biblicalRefs,
    bibliographicFooter: `Fonte offline importada: ${mod.sourceFileName} (${mod.totalPages} páginas)`,
  };
}

// ============================================================
// HTML ESCAPING & CSS ENGINE (GIPP INSTITUTIONAL PRINT STANDARD)
// ============================================================

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const MARGIN_MM: Record<PrintMarginScale, string> = {
  compact: '10mm',
  standard: '15mm',
  wide: '21mm',
};

const FONT_PT: Record<PrintFontScale, { body: string; title: string; h2: string; meta: string }> = {
  sm: { body: '9.5pt', title: '17pt', h2: '11.5pt', meta: '8pt' },
  md: { body: '10.5pt', title: '19pt', h2: '12.5pt', meta: '8.5pt' },
  lg: { body: '12pt', title: '21pt', h2: '14pt', meta: '9pt' },
  xl: { body: '13.5pt', title: '23pt', h2: '15.5pt', meta: '9.5pt' },
};

interface ThemeTokens {
  primary: string;
  accent: string;
  ink: string;
  muted: string;
  border: string;
  surface: string;
  tableHeaderBg: string;
  tableHeaderText: string;
  quoteBg: string;
}

const THEME_TOKENS: Record<PrintThemeId, ThemeTokens> = {
  institucional: {
    primary: '#1E3A5F',
    accent: '#854D0E',
    ink: '#1C1917',
    muted: '#57534E',
    border: '#D6D3D1',
    surface: '#F7F5F0',
    tableHeaderBg: '#1E3A5F',
    tableHeaderText: '#FFFFFF',
    quoteBg: '#F4F0E8',
  },
  economico: {
    primary: '#111111',
    accent: '#222222',
    ink: '#000000',
    muted: '#444444',
    border: '#888888',
    surface: '#FFFFFF',
    tableHeaderBg: '#EDEDED',
    tableHeaderText: '#000000',
    quoteBg: '#FAFAFA',
  },
  pulpito: {
    primary: '#0F172A',
    accent: '#78350F',
    ink: '#0A0A0A',
    muted: '#3F3F46',
    border: '#A1A1AA',
    surface: '#F8FAFC',
    tableHeaderBg: '#0F172A',
    tableHeaderText: '#FFFFFF',
    quoteBg: '#FEFCE8',
  },
};

export function renderPrintableDocumentHtml(
  doc: PrintableDocument,
  config: PrintEngineConfig
): string {
  const margin = MARGIN_MM[config.margins];
  const scale = FONT_PT[config.fontSize];
  const palette = THEME_TOKENS[config.theme];

  const institution = config.institutionName.trim() || 'Púlpito & Palavra';
  const department = config.departmentName.trim();
  const minister = config.ministerName.trim();
  const location = config.locationLabel.trim();

  const headerSubline = [department, location].filter(Boolean).join(' · ');

  const metadataGridHtml =
    config.showMetadataGrid && doc.metadata.length > 0
      ? `
        <div class="meta-grid">
          ${doc.metadata
            .map(
              (m) => `
                <div class="meta-cell">
                  <div class="meta-label">${escapeHtml(m.label)}</div>
                  <div class="meta-value">${escapeHtml(m.value)}</div>
                </div>
              `
            )
            .join('')}
        </div>
      `
      : '';

  const keyQuoteHtml =
    config.showKeyQuote && doc.keyQuote
      ? `
        <blockquote class="key-quote">
          <div class="quote-label">${escapeHtml(doc.keyQuote.label)}</div>
          <p class="quote-text">“${escapeHtml(doc.keyQuote.text)}”</p>
          <footer class="quote-ref">${escapeHtml(doc.keyQuote.reference)}</footer>
        </blockquote>
      `
      : '';

  const sectionsHtml = doc.sections
    .map((sec) => {
      const paragraphs = sec.paragraphs
        .map((p) => `<p class="body-p">${escapeHtml(p)}</p>`)
        .join('');
      const bullets =
        sec.bullets && sec.bullets.length > 0
          ? `<ul class="bullet-list">${sec.bullets
              .map((b) => `<li>${escapeHtml(b)}</li>`)
              .join('')}</ul>`
          : '';
      const refs =
        config.showReferences && sec.references && sec.references.length > 0
          ? `<div class="inline-refs"><strong>Referências:</strong> ${escapeHtml(
              sec.references.join(' · ')
            )}</div>`
          : '';
      return `
        <section class="doc-section">
          <div class="section-head">
            <div class="section-title-row">
              ${
                sec.indexLabel
                  ? `<span class="section-index">${escapeHtml(sec.indexLabel)}</span>`
                  : ''
              }
              <h2>${escapeHtml(sec.heading)}</h2>
            </div>
            ${
              sec.metaRight
                ? `<span class="section-meta-right">${escapeHtml(sec.metaRight)}</span>`
                : ''
            }
          </div>
          ${paragraphs}
          ${bullets}
          ${refs}
        </section>
      `;
    })
    .join('');

  const tablesHtml =
    config.showTables && doc.tables && doc.tables.length > 0
      ? doc.tables
          .map(
            (tbl) => `
              <section class="doc-table-wrap">
                <h3 class="table-title">${escapeHtml(tbl.title)}</h3>
                <table class="data-table">
                  <thead>
                    <tr>
                      ${tbl.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}
                    </tr>
                  </thead>
                  <tbody>
                    ${tbl.rows
                      .map(
                        (row) => `
                          <tr>
                            ${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}
                          </tr>
                        `
                      )
                      .join('')}
                  </tbody>
                </table>
              </section>
            `
          )
          .join('')
      : '';

  const referencesHtml =
    config.showReferences && doc.references && doc.references.length > 0
      ? `
        <section class="refs-box">
          <div class="box-label">Referências Bíblicas Consolidadas</div>
          <p class="refs-text">${escapeHtml(doc.references.join(' · '))}</p>
        </section>
      `
      : '';

  const supportNotesHtml =
    config.showSupportNotes && doc.supportNotes && doc.supportNotes.length > 0
      ? doc.supportNotes
          .map(
            (n) => `
              <section class="support-box">
                <div class="box-label">${escapeHtml(n.label)}</div>
                <p class="body-p">${escapeHtml(n.text)}</p>
              </section>
            `
          )
          .join('')
      : '';

  const ruledNotesHtml = config.showRuledNotesArea
    ? `
      <section class="notes-area">
        <div class="box-label">Anotações do Ministro / Participante</div>
        <div class="ruled-line"></div>
        <div class="ruled-line"></div>
        <div class="ruled-line"></div>
        <div class="ruled-line"></div>
        <div class="ruled-line"></div>
        <div class="ruled-line"></div>
      </section>
    `
    : '';

  const signatureHtml = config.showSignatureBlock
    ? `
      <section class="signature-grid">
        <div class="sig-slot">
          <div class="sig-line"></div>
          <div class="sig-caption">${escapeHtml(minister || 'Ministro / Pregador Responsável')}</div>
        </div>
        <div class="sig-slot">
          <div class="sig-line"></div>
          <div class="sig-caption">${escapeHtml(department || 'Coordenação Ministerial')}</div>
        </div>
      </section>
    `
    : '';

  const repeatingHeaderHtml = config.showHeader
    ? `
      <thead class="running-thead">
        <tr>
          <td>
            <div class="inst-header">
              <div class="inst-brand">
                <div class="inst-name">${escapeHtml(institution)}</div>
                ${headerSubline ? `<div class="inst-sub">${escapeHtml(headerSubline)}</div>` : ''}
              </div>
              <div class="inst-doc-meta">
                <div class="inst-code">${escapeHtml(doc.code)}</div>
                <div class="inst-date">Emitido em ${escapeHtml(doc.issuedAt)}</div>
                ${minister ? `<div class="inst-minister">Resp.: ${escapeHtml(minister)}</div>` : ''}
              </div>
            </div>
          </td>
        </tr>
      </thead>
    `
    : '';

  const footerText = [
    config.footerMotto.trim() || 'Púlpito & Palavra',
    doc.bibliographicFooter || '',
  ]
    .filter(Boolean)
    .join(' · ');

  const repeatingFooterHtml = `
    <tfoot class="running-tfoot">
      <tr>
        <td>
          <div class="inst-footer">
            <span>${escapeHtml(footerText)}</span>
            <span class="footer-code">${escapeHtml(doc.code)}</span>
          </div>
        </td>
      </tr>
    </tfoot>
  `;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(doc.title)} — ${escapeHtml(institution)}</title>
  <style>
    @page {
      size: ${config.paperSize} ${config.orientation};
      margin: ${margin};
      ${
        config.showPageNumbers
          ? `
      @bottom-right {
        content: "Pág. " counter(page) " / " counter(pages);
        font-family: "JetBrains Mono", ui-monospace, monospace;
        font-size: 7.5pt;
        color: ${palette.muted};
      }
      `
          : ''
      }
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
      color: ${palette.ink};
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: ${scale.body};
      line-height: ${config.theme === 'pulpito' ? '1.68' : '1.56'};
    }

    table.print-shell {
      width: 100%;
      border-collapse: collapse;
    }

    table.print-shell > thead { display: table-header-group; }
    table.print-shell > tfoot { display: table-footer-group; }

    .inst-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 14px;
      padding-bottom: 8px;
      margin-bottom: 14px;
      border-bottom: 2px solid ${palette.primary};
    }

    .inst-name {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 13pt;
      font-weight: 700;
      color: ${palette.primary};
      letter-spacing: -0.01em;
    }

    .inst-sub {
      font-size: ${scale.meta};
      color: ${palette.muted};
      margin-top: 2px;
    }

    .inst-doc-meta {
      text-align: right;
      font-size: ${scale.meta};
      color: ${palette.muted};
      line-height: 1.35;
      flex-shrink: 0;
    }

    .inst-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-weight: 700;
      color: ${palette.primary};
      font-variant-numeric: tabular-nums;
    }

    .inst-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-top: 14px;
      padding-top: 7px;
      border-top: 1px solid ${palette.border};
      font-size: 7.5pt;
      color: ${palette.muted};
    }

    .footer-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }

    .doc-title-block {
      margin-bottom: 14px;
    }

    .doc-kind {
      font-size: ${scale.meta};
      font-weight: 700;
      color: ${palette.accent};
      letter-spacing: 0.04em;
      margin-bottom: 4px;
    }

    h1.doc-title {
      font-family: Georgia, "Times New Roman", serif;
      font-size: ${scale.title};
      line-height: 1.18;
      font-weight: 700;
      color: ${palette.ink};
      margin: 0;
    }

    .doc-subtitle {
      font-size: ${scale.meta};
      color: ${palette.muted};
      margin-top: 5px;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border: 1px solid ${palette.border};
      border-radius: 4px;
      overflow: hidden;
      margin-bottom: 14px;
      background: ${palette.surface};
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .meta-cell {
      padding: 6px 9px;
      border-right: 1px solid ${palette.border};
    }

    .meta-cell:last-child {
      border-right: none;
    }

    .meta-label {
      font-size: 7.5pt;
      color: ${palette.muted};
      font-weight: 600;
      margin-bottom: 2px;
    }

    .meta-value {
      font-size: ${scale.meta};
      color: ${palette.ink};
      font-weight: 600;
    }

    .key-quote {
      margin: 0 0 16px 0;
      padding: 10px 14px;
      background: ${palette.quoteBg};
      border-top: 1px solid ${palette.border};
      border-bottom: 1px solid ${palette.border};
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .quote-label {
      font-size: 7.5pt;
      font-weight: 700;
      color: ${palette.accent};
      margin-bottom: 4px;
    }

    .quote-text {
      font-family: Georgia, "Times New Roman", serif;
      font-style: italic;
      font-size: 1.08em;
      margin: 0;
      color: ${palette.ink};
    }

    .quote-ref {
      margin-top: 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: ${scale.meta};
      color: ${palette.muted};
    }

    .content-flow {
      ${
        config.columns === 2
          ? `
      column-count: 2;
      column-gap: 18px;
      column-rule: 1px solid ${palette.border};
      `
          : ''
      }
    }

    .doc-section {
      margin-bottom: 13px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      padding-bottom: 4px;
      margin-bottom: 6px;
      border-bottom: 1px solid ${palette.border};
      break-after: avoid;
      page-break-after: avoid;
    }

    .section-title-row {
      display: flex;
      align-items: baseline;
      gap: 7px;
    }

    .section-index {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 8.5pt;
      font-weight: 700;
      color: ${palette.primary};
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }

    .doc-section h2 {
      font-family: Georgia, "Times New Roman", serif;
      font-size: ${scale.h2};
      font-weight: 700;
      color: ${palette.primary};
      margin: 0;
      line-height: 1.25;
    }

    .section-meta-right {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 8pt;
      color: ${palette.muted};
      white-space: nowrap;
    }

    .body-p {
      margin: 0 0 6px 0;
      text-align: left;
    }

    .body-p:last-child {
      margin-bottom: 0;
    }

    .bullet-list {
      margin: 5px 0 6px 0;
      padding-left: 18px;
    }

    .bullet-list li {
      margin-bottom: 3.5px;
    }

    .inline-refs {
      margin-top: 6px;
      font-size: ${scale.meta};
      color: ${palette.muted};
    }

    .doc-table-wrap {
      margin: 14px 0;
      break-inside: avoid;
      page-break-inside: avoid;
      column-span: all;
    }

    .table-title {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 11pt;
      font-weight: 700;
      color: ${palette.primary};
      margin: 0 0 6px 0;
    }

    table.data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9pt;
    }

    table.data-table th {
      background: ${palette.tableHeaderBg};
      color: ${palette.tableHeaderText};
      text-align: left;
      padding: 5px 8px;
      font-weight: 600;
      border: 1px solid ${palette.border};
    }

    table.data-table td {
      padding: 5px 8px;
      border: 1px solid ${palette.border};
      vertical-align: top;
    }

    table.data-table tr:nth-child(even) td {
      background: ${config.theme === 'economico' ? '#FFFFFF' : palette.surface};
    }

    .refs-box,
    .support-box,
    .notes-area {
      margin-top: 12px;
      padding: 9px 12px;
      border: 1px solid ${palette.border};
      border-radius: 4px;
      background: ${palette.surface};
      break-inside: avoid;
      page-break-inside: avoid;
      column-span: all;
    }

    .notes-area {
      background: #FFFFFF;
    }

    .box-label {
      font-size: 8pt;
      font-weight: 700;
      color: ${palette.primary};
      margin-bottom: 4px;
    }

    .refs-text {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: ${scale.meta};
      color: ${palette.ink};
      line-height: 1.5;
    }

    .ruled-line {
      height: 22px;
      border-bottom: 1px solid ${palette.border};
    }

    .signature-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 32px;
      margin-top: 26px;
      break-inside: avoid;
      page-break-inside: avoid;
      column-span: all;
    }

    .sig-slot {
      text-align: center;
    }

    .sig-line {
      height: 26px;
      border-bottom: 1px solid ${palette.ink};
      margin-bottom: 5px;
    }

    .sig-caption {
      font-size: 8pt;
      color: ${palette.muted};
    }

    @media (max-width: 600px) {
      .meta-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  </style>
</head>
<body>
  <table class="print-shell">
    ${repeatingHeaderHtml}
    <tbody>
      <tr>
        <td>
          <div class="doc-title-block">
            <div class="doc-kind">${escapeHtml(doc.kindLabel)}</div>
            <h1 class="doc-title">${escapeHtml(doc.title)}</h1>
            ${doc.subtitle ? `<div class="doc-subtitle">${escapeHtml(doc.subtitle)}</div>` : ''}
          </div>
          ${metadataGridHtml}
          ${keyQuoteHtml}
          <div class="content-flow">
            ${sectionsHtml}
            ${tablesHtml}
            ${referencesHtml}
            ${supportNotesHtml}
            ${ruledNotesHtml}
            ${signatureHtml}
          </div>
        </td>
      </tr>
    </tbody>
    ${repeatingFooterHtml}
  </table>
</body>
</html>`;
}

// ============================================================
// ISOLATED HIDDEN IFRAME PRINT EXECUTION ENGINE
// ============================================================

export function executeIsolatedPrint(
  doc: PrintableDocument,
  config: PrintEngineConfig
): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const html = renderPrintableDocumentHtml(doc, config);

      // Remove any stale print iframe
      const existing = document.getElementById('pulpito-isolated-print-frame');
      if (existing) existing.remove();

      const iframe = document.createElement('iframe');
      iframe.id = 'pulpito-isolated-print-frame';
      iframe.title = `Impressão — ${doc.title}`;
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        window.setTimeout(() => {
          iframe.remove();
        }, 1200);
      };

      iframe.onload = () => {
        const win = iframe.contentWindow;
        if (!win) {
          cleanup();
          resolve(false);
          return;
        }
        win.addEventListener('afterprint', cleanup);
        window.setTimeout(() => {
          try {
            win.focus();
            win.print();
            resolve(true);
          } catch {
            cleanup();
            resolve(false);
          }
        }, 140);
      };

      document.body.appendChild(iframe);
      iframe.srcdoc = html;

      // Safety cleanup if user cancels without triggering afterprint
      window.setTimeout(cleanup, 60000);
    } catch {
      resolve(false);
    }
  });
}

export function downloadPrintableHtml(
  doc: PrintableDocument,
  config: PrintEngineConfig
): void {
  const html = renderPrintableDocumentHtml(doc, config);
  const slug = doc.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
  const filename = `${doc.code.toLowerCase()}-${slug || 'documento'}.html`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
