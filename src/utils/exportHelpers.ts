import { DoctrineStudy, EbdLesson, LiturgyGuide, SermonOutline } from '../types';

export function formatSermonPlainText(sermon: SermonOutline): string {
  const authorLine = sermon.authorName
    ? `Preletor / Autoria: ${sermon.authorName}${sermon.authorRole ? ` (${sermon.authorRole})` : ''}${sermon.authorChurch ? ` • ${sermon.authorChurch}` : ''}`
    : '';
  const lines = [
    `ESBOÇO BÍBLICO — ${sermon.title.toUpperCase()}`,
    ...(authorLine ? [authorLine] : []),
    `Tema: ${sermon.theme} | Texto Base: ${sermon.baseText} | Tempo estimado: ${sermon.estimatedMinutes} min`,
    '',
    `VERSÍCULO-CHAVE (${sermon.keyVerseRef}):`,
    `"${sermon.keyVerse}"`,
    '',
    'INTRODUÇÃO:',
    sermon.introduction,
    '',
    'DESENVOLVIMENTO:',
    ...sermon.topics.flatMap((t) => [
      `${t.title}`,
      t.content,
      ...t.subpoints.map((sp) => `  • ${sp}`),
      t.verses.length > 0 ? `  Referências: ${t.verses.join('; ')}` : '',
      '',
    ]),
    'APLICAÇÃO PRÁTICA:',
    sermon.practicalApplication,
    '',
    'CONCLUSÃO:',
    sermon.conclusion,
    '',
    `REFERÊNCIAS BÍBLICAS: ${sermon.biblicalReferences.join('; ')}`,
    `COMENTÁRIO DE APOIO: ${sermon.supportCommentary}`,
    sermon.bibliographicSource,
  ];
  return lines.join('\n');
}

export function formatStudyPlainText(study: DoctrineStudy): string {
  const authorLine = study.authorName
    ? `Preletor / Autoria: ${study.authorName}${study.authorRole ? ` (${study.authorRole})` : ''}${study.authorChurch ? ` • ${study.authorChurch}` : ''}`
    : '';
  return [
    `ESTUDO DOUTRINÁRIO — ${study.title.toUpperCase()}`,
    ...(authorLine ? [authorLine] : []),
    study.subtitle ? study.subtitle : '',
    `Categoria: ${study.category}${study.level ? ` | Nível: ${study.level}` : ''}`,
    `Texto Áureo (${study.goldenTextRef}): "${study.goldenText}"`,
    `Objetivo: ${study.objective}`,
    ...(study.centralHighlights && study.centralHighlights.length > 0
      ? ['', 'PONTOS EM DESTAQUE:', ...study.centralHighlights.map((h) => `• ${h}`)]
      : []),
    ...(study.introduction ? ['', 'INTRODUÇÃO:', study.introduction] : []),
    '',
    ...study.sections.flatMap((s) => [
      s.heading,
      s.body,
      ...(s.subpoints && s.subpoints.length > 0
        ? s.subpoints.map((sp) => `  • ${sp.title}${sp.ref ? ` (${sp.ref})` : ''}: ${sp.detail}`)
        : []),
      s.keyPoint ? `  [Destaque]: ${s.keyPoint}` : '',
      `Referências: ${s.scriptures.join('; ')}`,
      '',
    ]),
    ...(study.commonErrors && study.commonErrors.length > 0
      ? [
          'ATENÇÃO DOUTRINÁRIA (ERROS COMUNS E REFUTAÇÃO):',
          ...study.commonErrors.map((e) => `• Erro: ${e.error}\n  Resposta (${e.ref}): ${e.biblicalRefutation}`),
          '',
        ]
      : []),
    ...(study.pastoralApplication && study.pastoralApplication.length > 0
      ? ['APLICAÇÃO PASTORAL:', ...study.pastoralApplication.map((a) => `• ${a}`), '']
      : []),
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}

export function formatEbdPlainText(lesson: EbdLesson): string {
  const authorLine = lesson.authorName
    ? `Preletor / Professor: ${lesson.authorName}${lesson.authorRole ? ` (${lesson.authorRole})` : ''}${lesson.authorChurch ? ` • ${lesson.authorChurch}` : ''}`
    : '';
  return [
    `ESCOLA BÍBLICA DOMINICAL — Lição ${lesson.lessonNumber}: ${lesson.title}`,
    ...(authorLine ? [authorLine] : []),
    `Classe: ${lesson.classLevel} | Trimestre: ${lesson.quarterTitle}`,
    `Texto Áureo (${lesson.goldenTextRef}): "${lesson.goldenText}"`,
    `Verdade Prática: ${lesson.practicalTruth}`,
    '',
    'ROTEIRO DE ENSINO:',
    ...lesson.teachingScript.flatMap((st) => [
      `${st.stage} (${st.minutes} min): ${st.guidance}`,
      ...st.points.map((p) => `  • ${p}`),
      '',
    ]),
    'APLICAÇÕES PRÁTICAS:',
    ...lesson.practicalApplications.map((a) => `  • ${a}`),
  ].join('\n');
}

export function formatLiturgyPlainText(liturgy: LiturgyGuide): string {
  return [
    `LITURGIA — ${liturgy.title}`,
    liturgy.subtitle,
    '',
    'LEITURAS BÍBLICAS:',
    ...liturgy.primaryScriptures.map((s) => `${s.ref}: "${s.text}"`),
    '',
    'ORDEM DA CERIMÔNIA:',
    ...liturgy.ceremonyOrder.map((o) => `${o.step}. ${o.title} — ${o.details}`),
    '',
    'ORAÇÕES SUGERIDAS:',
    ...liturgy.suggestedPrayers.map((p) => `${p.occasion}: ${p.text}`),
  ].join('\n');
}

export async function shareOrCopyText(title: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch {
      // Fall back to clipboard if user cancels or browser blocks share in iframe
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
  return 'failed';
}

export function triggerPdfExport(): void {
  window.print();
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
