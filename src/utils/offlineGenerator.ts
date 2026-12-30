import { BIBLE_VERSES } from '../data/bibleSearch';
import { COMMENTARY_ENTRIES } from '../data/commentaries';
import {
  CommentaryEntry,
  DoctrineCategory,
  DoctrineStudy,
  EbdClassLevel,
  EbdLesson,
  KnowledgeModule,
  SermonOutline,
  SermonTheme,
} from '../types';
import {
  lookupOfflineBibleReference,
  searchKnowledgeModules,
  searchOfflineBibleFullText,
} from './offlineDb';

export interface GenerationRequestParams {
  theme: SermonTheme;
  subtheme: string;
  verse: string;
  occasion: string;
  durationMinutes: number;
  pastorNotes: string;
  doctrineCategory: DoctrineCategory;
  ebdClassLevel: EbdClassLevel;
  selectedModuleIds: string[];
  sermons: SermonOutline[];
  studies: DoctrineStudy[];
  offlineCommentaries: CommentaryEntry[];
  knowledgeModules: KnowledgeModule[];
}

export interface GroundingContextResult {
  promptContext: string;
  matchedSourcesCount: number;
  sourceLabels: string[];
  resolvedVerseText: string;
  resolvedVerseRef: string;
  matchedRefs: string[];
  matchedModuleSnippets: { title: string; moduleTitle: string; content: string; refs: string[] }[];
  matchedCommentaries: CommentaryEntry[];
}

function scoreMatch(haystack: string, tokens: string[]): number {
  const lower = haystack.toLowerCase();
  return tokens.reduce((acc, tk) => (lower.includes(tk) ? acc + 1 : acc), 0);
}

/**
 * Builds rich grounding context from ALL offline data sources:
 * 1) 100% Offline Bible (IndexedDB) + built-in verses
 * 2) User-imported PDF Knowledge Modules (IndexedDB)
 * 3) Built-in + Synced Offline Commentaries
 * 4) Existing Sermons & Doctrine Studies
 */
export async function buildUnifiedOfflineContext(
  params: GenerationRequestParams
): Promise<GroundingContextResult> {
  const combinedQuery = `${params.theme} ${params.subtheme} ${params.verse} ${params.pastorNotes}`.trim();
  const tokens = combinedQuery
    .toLowerCase()
    .split(/[\s,;.:-]+/)
    .filter((w) => w.length >= 3);

  const lines: string[] = [];
  const sourceLabels: string[] = [];
  const matchedRefs = new Set<string>();

  // 1. Direct verse lookup in 100% Offline Bible
  let resolvedVerseText = '';
  let resolvedVerseRef = params.verse.trim();

  if (params.verse.trim()) {
    const exactBible = await lookupOfflineBibleReference(params.verse.trim());
    if (exactBible) {
      resolvedVerseText = exactBible.text;
      resolvedVerseRef = exactBible.reference;
      matchedRefs.add(exactBible.reference);
      lines.push(
        `[Bíblia Offline (${exactBible.versionName}) — ${exactBible.reference}]: "${exactBible.text}"`
      );
      sourceLabels.push(`Bíblia Offline (${exactBible.reference})`);
    }
  }

  // Full-text offline Bible hits by theme/subtheme
  const bibleTextQuery = params.subtheme.trim() || params.theme;
  const offlineBibleHits = await searchOfflineBibleFullText(bibleTextQuery, { limit: 6 });
  for (const hit of offlineBibleHits.slice(0, 4)) {
    matchedRefs.add(hit.reference);
    lines.push(`[Versículo da Bíblia Offline: ${hit.reference}]: "${hit.text}"`);
    if (!resolvedVerseText) {
      resolvedVerseText = hit.text;
      resolvedVerseRef = hit.reference;
    }
  }
  if (offlineBibleHits.length > 0) {
    sourceLabels.push(`Bíblia Offline (${offlineBibleHits.length} versículos)`);
  }

  // Fallback to built-in curated verses
  const matchedCuratedVerses = [...BIBLE_VERSES]
    .map((v) => ({
      item: v,
      score: scoreMatch(
        `${v.reference} ${v.book} ${v.text} ${v.themes.join(' ')} ${v.doctrines.join(' ')}`,
        tokens
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  for (const { item } of matchedCuratedVerses) {
    matchedRefs.add(item.reference);
    lines.push(`[Versículo Indexado: ${item.reference}] "${item.text}" — Nota: ${item.ministerialNote}`);
    if (!resolvedVerseText) {
      resolvedVerseText = item.text;
      resolvedVerseRef = item.reference;
    }
  }

  // 2. Imported PDF Knowledge Modules (prioritized!)
  const moduleHits = await searchKnowledgeModules(combinedQuery, {
    moduleIds: params.selectedModuleIds.length > 0 ? params.selectedModuleIds : undefined,
    limit: 5,
  });

  const matchedModuleSnippets: GroundingContextResult['matchedModuleSnippets'] = [];
  for (const hit of moduleHits) {
    for (const ref of hit.section.biblicalRefs.slice(0, 4)) {
      matchedRefs.add(ref);
    }
    const cleanExcerpt = hit.section.content.slice(0, 1200).replace(/\s+/g, ' ').trim();
    matchedModuleSnippets.push({
      title: hit.section.title,
      moduleTitle: hit.moduleTitle,
      content: cleanExcerpt,
      refs: hit.section.biblicalRefs,
    });
    lines.push(
      `[Módulo PDF Importado: "${hit.moduleTitle}" (${hit.moduleAuthor}) — ${hit.section.title}]: ${cleanExcerpt}`
    );
  }
  if (moduleHits.length > 0) {
    const uniqueModNames = Array.from(new Set(moduleHits.map((h) => h.moduleTitle)));
    for (const name of uniqueModNames) {
      sourceLabels.push(`Módulo PDF: ${name}`);
    }
  }

  // 3. Built-in + Synced Offline Commentaries
  const allCommentaries = [...params.offlineCommentaries, ...COMMENTARY_ENTRIES];
  const matchedCommentaries = allCommentaries
    .map((c) => ({
      item: c,
      score: scoreMatch(
        `${c.passage} ${c.book} ${c.theme} ${c.title} ${c.expositoryAnalysis} ${c.homileticInsight}`,
        tokens
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item);

  for (const com of matchedCommentaries) {
    matchedRefs.add(com.passage);
    for (const cr of com.crossReferences.slice(0, 3)) matchedRefs.add(cr);
    lines.push(
      `[Comentário Offline: ${com.passage} — ${com.title}] Análise: ${com.expositoryAnalysis} | Homilética: ${com.homileticInsight}`
    );
    sourceLabels.push(`Comentário: ${com.passage}`);
  }

  // 4. Existing Sermons & Studies
  const matchedSermons = [...params.sermons]
    .map((s) => ({
      item: s,
      score: scoreMatch(`${s.theme} ${s.title} ${s.baseText} ${s.keyVerse} ${s.supportCommentary}`, tokens),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  for (const { item } of matchedSermons) {
    lines.push(
      `[Esboço do Acervo: "${item.title}" (${item.baseText})]: ${item.supportCommentary}`
    );
  }

  const matchedStudies = [...params.studies]
    .map((st) => ({
      item: st,
      score: scoreMatch(`${st.category} ${st.title} ${st.objective} ${st.goldenText}`, tokens),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  for (const { item } of matchedStudies) {
    lines.push(
      `[Estudo Doutrinário do Acervo: "${item.title}" (${item.category})]: ${item.objective}`
    );
  }

  return {
    promptContext: lines.join('\n').slice(0, 11800),
    matchedSourcesCount: lines.length,
    sourceLabels: Array.from(new Set(sourceLabels)),
    resolvedVerseText:
      resolvedVerseText ||
      'Lâmpada para os meus pés é tua palavra e luz, para o meu caminho.',
    resolvedVerseRef: resolvedVerseRef || 'Sl 119.105',
    matchedRefs: Array.from(matchedRefs).slice(0, 10),
    matchedModuleSnippets,
    matchedCommentaries,
  };
}

/**
 * 100% Offline Deterministic Synthesis for Sermons (works completely without internet!)
 */
export function synthesizeOfflineSermon(
  params: GenerationRequestParams,
  ctx: GroundingContextResult,
  targetCollectionId?: string
): SermonOutline {
  const focusTitle = params.subtheme.trim()
    ? `${params.theme}: ${params.subtheme.trim()}`
    : `${params.theme} à Luz das Escrituras`;

  const refs = ctx.matchedRefs.length > 0 ? ctx.matchedRefs : [ctx.resolvedVerseRef, 'Rm 10.17', '2 Tm 3.16'];
  const mod1 = ctx.matchedModuleSnippets[0];
  const mod2 = ctx.matchedModuleSnippets[1];
  const com1 = ctx.matchedCommentaries[0];

  const topics = [
    {
      title: `1. O Fundamento Bíblico de ${params.theme}`,
      content: com1
        ? `${com1.historicalContext} ${com1.expositoryAnalysis}`
        : `A passagem de ${ctx.resolvedVerseRef} revela o propósito eterno de Deus para a Igreja em relação ao tema "${params.theme}", firmando nossa confiança diretamente na autoridade das Escrituras.`,
      subpoints: [
        `Compreender o contexto espiritual de ${ctx.resolvedVerseRef} para o povo de Deus.`,
        `Reconhecer que a verdade bíblica permanece firme em todas as gerações.`,
        params.pastorNotes.trim()
          ? `Ênfase pastoral: ${params.pastorNotes.trim().slice(0, 140)}`
          : `Aplicar o ensino da Palavra ao cotidiano da família e da igreja local.`,
      ],
      verses: refs.slice(0, 3),
    },
    {
      title: mod1
        ? `2. Aprofundamento Expositivo — ${mod1.title}`
        : `2. O Desenvolvimento Espiritual na Prática Cristã`,
      content: mod1
        ? `Com base no módulo offline "${mod1.moduleTitle}": ${mod1.content.slice(0, 480)}...`
        : `Quando o crente medita e obedece à Palavra, o Espírito Santo produz maturidade, discernimento e frutificação constante no serviço ao Reino de Deus.`,
      subpoints: [
        `Alinhar o coração e a mente ao ensino fiel das Escrituras.`,
        `Superar obstáculos espirituais mediante oração, vigilância e comunhão.`,
        `Viver o testemunho cristão com integridade diante da igreja e da sociedade.`,
      ],
      verses: mod1?.refs.slice(0, 3).length ? mod1.refs.slice(0, 3) : refs.slice(2, 5),
    },
    {
      title: mod2
        ? `3. Chamado à Resposta — ${mod2.title}`
        : `3. Frutos Duradouros e Compromisso com o Senhor`,
      content: mod2
        ? `Síntese do acervo "${mod2.moduleTitle}": ${mod2.content.slice(0, 440)}...`
        : com1?.homileticInsight ||
          `Toda exposição fiel das Escrituras conduz a uma resposta prática de fé, quebrantamento e serviço fiel ao Senhor no poder do Espírito Santo.`,
      subpoints: [
        `Responder ao chamado de Deus com obediência imediata e coração rendido.`,
        `Compartilhar a graça recebida no discipulado e no cuidado mútuo.`,
        `Perseverar com esperança viva aguardando a vinda gloriosa de Cristo.`,
      ],
      verses: refs.slice(4, 7).length > 0 ? refs.slice(4, 7) : [ctx.resolvedVerseRef],
    },
  ];

  const sourceListText =
    ctx.sourceLabels.length > 0
      ? `Sintetizado 100% offline a partir da base local: ${ctx.sourceLabels.join(' · ')}.`
      : 'Sintetizado 100% offline com apoio do acervo bíblico e doutrinário local da plataforma.';

  return {
    id: `gen-serm-${Date.now()}`,
    title: focusTitle,
    theme: params.theme,
    baseText: ctx.resolvedVerseRef,
    keyVerse: ctx.resolvedVerseText,
    keyVerseRef: ctx.resolvedVerseRef,
    introduction: `Em ${params.occasion}, voltamo-nos para ${ctx.resolvedVerseRef} para meditar sobre ${focusTitle}. A Palavra de Deus ilumina o entendimento, fortalece a fé e orienta nossa caminhada cristã com segurança e esperança.`,
    topics,
    practicalApplication:
      com1?.pastoralApplication ||
      `Durante esta semana, medite diariamente em ${ctx.resolvedVerseRef} e transforme os princípios de "${params.theme}" em passos concretos de oração, santidade e serviço na igreja local.`,
    conclusion: `O Senhor que inspirou Sua Palavra continua fiel para cumprir cada promessa em nossa vida. Convidemos a igreja a responder em oração, consagrando o coração ao Senhor Jesus Cristo.`,
    biblicalReferences: refs,
    supportCommentary: com1
      ? `${com1.homileticInsight} (Base offline consultada: ${ctx.matchedSourcesCount} registro(s)).`
      : `Mensagem estruturada localmente utilizando ${ctx.matchedSourcesCount} registro(s) da base offline (Bíblia, Comentários e Módulos PDF).`,
    bibliographicSource: sourceListText,
    estimatedMinutes: params.durationMinutes,
    isCustom: true,
    sourceType: 'generated',
    collectionId: targetCollectionId || undefined,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * 100% Offline Deterministic Synthesis for Doctrine Studies
 */
export function synthesizeOfflineStudy(
  params: GenerationRequestParams,
  ctx: GroundingContextResult
): DoctrineStudy {
  const title = params.subtheme.trim()
    ? `Estudo Bíblico: ${params.subtheme.trim()} (${params.theme})`
    : `Estudo Doutrinário sobre ${params.theme}`;
  const refs = ctx.matchedRefs.length > 0 ? ctx.matchedRefs : [ctx.resolvedVerseRef, '2 Tm 2.15', '2 Tm 3.16'];
  const com1 = ctx.matchedCommentaries[0];
  const mod1 = ctx.matchedModuleSnippets[0];

  return {
    id: `gen-study-${Date.now()}`,
    title,
    category: params.doctrineCategory,
    goldenText: ctx.resolvedVerseText,
    goldenTextRef: ctx.resolvedVerseRef,
    objective: `Compreender biblicamente o tema "${params.theme}" dentro da área de ${params.doctrineCategory}, aplicando seus fundamentos à vida cristã e ao serviço na igreja local.`,
    sections: [
      {
        heading: '1. Fundamentação Bíblica e Contexto',
        body: com1
          ? `${com1.historicalContext}\n\n${com1.expositoryAnalysis}`
          : `O texto de ${ctx.resolvedVerseRef} estabelece bases sólidas para entendermos ${params.theme} segundo a revelação coerente de toda a Escritura.`,
        scriptures: refs.slice(0, 3),
      },
      {
        heading: mod1 ? `2. Síntese do Acervo Local — ${mod1.title}` : '2. Desenvolvimento Doutrinário',
        body: mod1
          ? `A partir do módulo importado "${mod1.moduleTitle}": ${mod1.content.slice(0, 700)}`
          : `Na teologia bíblica pentecostal, a sã doutrina une fidelidade ao texto sagrado, dependência do Espírito Santo e frutos visíveis de santidade e amor cristão.`,
        scriptures: refs.slice(2, 5),
      },
      {
        heading: '3. Aplicação Prática para a Igreja',
        body:
          com1?.pastoralApplication ||
          `A verdade doutrinária jamais termina no intelecto: ela molda o caráter do discípulo, fortalece a unidade do Corpo de Cristo e capacita para o testemunho fiel.${params.pastorNotes ? ` Nota ministerial: ${params.pastorNotes}` : ''}`,
        scriptures: refs.slice(4, 7).length > 0 ? refs.slice(4, 7) : [ctx.resolvedVerseRef],
      },
    ],
    keyTerms: [
      {
        term: params.theme,
        definition: `Princípio bíblico central desenvolvido a partir de ${ctx.resolvedVerseRef} e harmonizado com toda a revelação das Escrituras.`,
      },
      {
        term: 'Sã Doutrina',
        definition: 'Ensino bíblico saudável e fiel que conduz o crente à maturidade em Cristo e à prática das boas obras (Tt 2.1).',
      },
    ],
    reviewQuestions: [
      `Qual é o ensino principal de ${ctx.resolvedVerseRef} para a igreja hoje?`,
      `Como o tema "${params.theme}" impacta nossa vida devocional e familiar durante a semana?`,
      `Que atitudes práticas demonstram fidelidade a esta doutrina no dia a dia?`,
    ],
    references: [
      ...refs,
      ...(ctx.sourceLabels.length > 0 ? [`Fontes offline: ${ctx.sourceLabels.join(' · ')}`] : []),
    ],
    estimatedReadMinutes: Math.max(8, Math.round(params.durationMinutes / 3)),
    isCustom: true,
    sourceType: 'generated',
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * 100% Offline Deterministic Synthesis for EBD Lessons
 */
export function synthesizeOfflineEbdLesson(
  params: GenerationRequestParams,
  ctx: GroundingContextResult
): EbdLesson {
  const title = params.subtheme.trim()
    ? `${params.theme}: ${params.subtheme.trim()}`
    : `Vivendo os Princípios de ${params.theme}`;
  const refs = ctx.matchedRefs.length > 0 ? ctx.matchedRefs : [ctx.resolvedVerseRef, 'Sl 119.105', 'Rm 10.17', '2 Tm 3.16', 'Tg 1.22', 'Hb 11.1'];
  const com1 = ctx.matchedCommentaries[0];
  const mod1 = ctx.matchedModuleSnippets[0];

  const introMin = Math.max(5, Math.round(params.durationMinutes * 0.15));
  const bodyMin = Math.max(15, Math.round(params.durationMinutes * 0.55));
  const appMin = Math.max(10, params.durationMinutes - introMin - bodyMin);

  return {
    id: `gen-ebd-${Date.now()}`,
    quarterTitle: `Série Temática EBD — ${params.theme}`,
    lessonNumber: 1,
    title,
    classLevel: params.ebdClassLevel,
    goldenText: ctx.resolvedVerseText,
    goldenTextRef: ctx.resolvedVerseRef,
    practicalTruth: `A Palavra de Deus em ${ctx.resolvedVerseRef} ensina a classe de ${params.ebdClassLevel} a praticar ${params.theme} com fidelidade e dependência do Espírito Santo.`,
    dailyReadings: [
      { day: 'Segunda', ref: refs[0] || ctx.resolvedVerseRef, theme: 'Texto-chave e fundamento da semana' },
      { day: 'Terça', ref: refs[1] || 'Sl 119.105', theme: 'A luz das Escrituras na caminhada diária' },
      { day: 'Quarta', ref: refs[2] || 'Rm 10.17', theme: 'Fé que nasce ao ouvir a Palavra' },
      { day: 'Quinta', ref: refs[3] || '2 Tm 3.16-17', theme: 'Suficiência da Bíblia para o ensino' },
      { day: 'Sexta', ref: refs[4] || 'Tg 1.22', theme: 'Praticantes e não apenas ouvintes' },
      { day: 'Sábado', ref: refs[5] || 'At 1.8', theme: 'Testemunho cristão no poder do Espírito' },
    ],
    objectives: [
      `Apresentar o contexto e a mensagem central de ${ctx.resolvedVerseRef}.`,
      `Relacionar o tema "${params.theme}" aos desafios atuais da classe de ${params.ebdClassLevel}.`,
      'Desafiar cada aluno a aplicar um passo prático da lição ao longo da semana.',
    ],
    durationMinutes: params.durationMinutes,
    teachingScript: [
      {
        stage: '1. Abertura e Conexão com a Classe',
        minutes: introMin,
        guidance: `Faça a leitura alternada de ${ctx.resolvedVerseRef} e introduza uma pergunta aberta sobre como o tema "${params.theme}" aparece no cotidiano dos alunos.`,
        points: [
          `Ler em conjunto o Texto Áureo (${ctx.resolvedVerseRef}).`,
          'Contextualizar o tema ligando a lição à realidade da congregação.',
        ],
      },
      {
        stage: '2. Exposição Bíblica e Diálogo',
        minutes: bodyMin,
        guidance: com1
          ? com1.expositoryAnalysis
          : mod1
            ? `Utilize os subsídios do módulo "${mod1.moduleTitle}": ${mod1.content.slice(0, 420)}...`
            : `Desenvolva a explicação versículo por versículo de ${ctx.resolvedVerseRef}, permitindo participação ordenada da turma.`,
        points: [
          `Explicar o sentido original da passagem (${ctx.resolvedVerseRef}).`,
          mod1 ? `Trazer destaque do acervo offline: ${mod1.title}.` : 'Relacionar com referências paralelas do Novo e Antigo Testamento.',
          params.pastorNotes.trim() ? `Ênfase do professor: ${params.pastorNotes.trim()}` : 'Esclarecer dúvidas doutrinárias mantendo foco na edificação.',
        ],
      },
      {
        stage: '3. Aplicação Prática, Revisão e Oração',
        minutes: appMin,
        guidance: 'Revise o questionário com a classe e conduza uma oração final de compromisso.',
        points: [
          'Responder em conjunto às perguntas de fixação.',
          'Convidar a turma a praticar o desafio semanal em família e na igreja.',
        ],
      },
    ],
    questionnaire: [
      {
        question: `Qual verdade central o texto de ${ctx.resolvedVerseRef} revela sobre ${params.theme}?`,
        answer: `Revela que nossa vida espiritual deve ser firmada na fidelidade de Deus e na obediência prática à Sua Palavra.`,
        reference: ctx.resolvedVerseRef,
      },
      {
        question: 'Como podemos evitar que o conhecimento bíblico permaneça apenas na teoria?',
        answer: 'Unindo estudo diligente das Escrituras, vida de oração e obediência concreta no cotidiano.',
        reference: 'Tg 1.22',
      },
      {
        question: 'Qual o papel do Espírito Santo no ensino e na prática desta lição?',
        answer: 'Iluminar o entendimento da Palavra e capacitar o crente a viver e testemunhar o Evangelho.',
        reference: 'Jo 14.26',
      },
    ],
    practicalApplications: [
      'Reserve 15 minutos diários para acompanhar o roteiro de leitura semanal com oração.',
      `Compartilhe com um irmão ou familiar uma verdade aprendida hoje sobre ${params.theme}.`,
    ],
    biblicalReferences: refs,
    complementaryMaterial: {
      summary:
        ctx.sourceLabels.length > 0
          ? `Plano de aula estruturado 100% offline com apoio de: ${ctx.sourceLabels.join(' · ')}.`
          : 'Plano de aula estruturado 100% offline a partir do acervo bíblico e doutrinário local.',
      recommendedReading: ctx.sourceLabels.slice(0, 4),
      visualTip:
        'Anote no quadro o Texto Áureo e os três pilares da lição para facilitar a memorização e participação dos alunos.',
    },
    isCustom: true,
    sourceType: 'generated',
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

// ============================================================
// PREACHER WORKSHOP: REFERENCE EXTRACTION & DRAFT ENRICHMENT
// ============================================================

const BIBLE_BOOK_PATTERN =
  '(?:[1-3]\\s*(?:Samuel|Sm|Reis|Rs|Crônicas|Cronicas|Cr|Coríntios|Corintios|Co|Tessalonicenses|Ts|Timóteo|Timoteo|Tm|Pedro|Pe|João|Joao|Jo)|Gênesis|Genesis|Gn|Êxodo|Exodo|Êx|Ex|Levítico|Levitico|Lv|Números|Numeros|Nm|Deuteronômio|Deuteronomio|Dt|Josué|Josue|Js|Juízes|Juizes|Jz|Rute|Rt|Esdras|Ed|Neemias|Ne|Ester|Et|Jó|Salmos|Salmo|Sl|Provérbios|Proverbios|Pv|Eclesiastes|Ec|Cantares|Ct|Isaías|Isaias|Is|Jeremias|Jr|Lamentações|Lamentacoes|Lm|Ezequiel|Ez|Daniel|Dn|Oséias|Oseias|Os|Joel|Jl|Amós|Amos|Am|Obadias|Ob|Jonas|Jn|Miqueias|Miquéias|Mq|Naum|Na|Habacuque|Hc|Sofonias|Sf|Ageu|Ag|Zacarias|Zc|Malaquias|Ml|Mateus|Mt|Marcos|Mc|Lucas|Lc|João|Joao|Jo|Atos(?:\\s+dos\\s+Apóstolos)?|At|Romanos|Rm|Gálatas|Galatas|Gl|Efésios|Efesios|Ef|Filipenses|Fp|Colossenses|Cl|Tito|Tt|Filemom|Fm|Hebreus|Hb|Tiago|Tg|Judas|Jd|Apocalipse|Ap)';

const DRAFT_REF_REGEX = new RegExp(
  `\\b(${BIBLE_BOOK_PATTERN})\\.?\\s+(\\d{1,3})(?:\\s*[:.,]\\s*(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?)?`,
  'gi'
);

/**
 * Automatically extracts all Portuguese biblical references typed inside a preacher's draft.
 */
export function extractBiblicalReferencesFromText(text: string): string[] {
  if (!text.trim()) return [];
  const found = new Map<string, string>();
  let match: RegExpExecArray | null;
  DRAFT_REF_REGEX.lastIndex = 0;

  while ((match = DRAFT_REF_REGEX.exec(text)) !== null) {
    const rawBook = match[1].replace(/\s+/g, ' ').trim();
    const chapter = match[2];
    const verseStart = match[3];
    const verseEnd = match[4];

    // Guard against accidental 2-letter false positives without a verse number (e.g. "em 10")
    if (!verseStart && rawBook.length <= 2) continue;

    const formatted = verseStart
      ? verseEnd
        ? `${rawBook} ${chapter}.${verseStart}-${verseEnd}`
        : `${rawBook} ${chapter}.${verseStart}`
      : `${rawBook} ${chapter}`;

    const key = formatted.toLowerCase();
    if (!found.has(key)) {
      found.set(key, formatted);
    }
    if (found.size >= 24) break;
  }

  return Array.from(found.values());
}

export type DraftEnrichmentLevel = 'polir' | 'enriquecer' | 'aprofundar';

export interface DraftWorkshopParams {
  draftText: string;
  theme: SermonTheme;
  subtheme: string;
  occasion: string;
  durationMinutes: number;
  enrichmentLevel: DraftEnrichmentLevel;
  selectedModuleIds: string[];
  sermons: SermonOutline[];
  studies: DoctrineStudy[];
  offlineCommentaries: CommentaryEntry[];
  knowledgeModules: KnowledgeModule[];
}

export interface DraftEnrichmentReport {
  preservedReferences: string[];
  addedReferences: string[];
  improvementsSummary: string[];
  structureRationale: string;
  consultedSources: string[];
}

export interface DraftEnrichmentContextResult extends GroundingContextResult {
  citedReferences: string[];
  resolvedCitedVerses: { ref: string; text: string }[];
  additionalDatabaseRefs: string[];
}

const STOPWORDS_PT = new Set([
  'para', 'como', 'mais', 'muito', 'sobre', 'pelo', 'pela', 'isso', 'este', 'esta',
  'esse', 'essa', 'aquele', 'aquela', 'quando', 'onde', 'porque', 'porém', 'então',
  'assim', 'também', 'ainda', 'mesmo', 'nosso', 'nossa', 'seus', 'suas', 'toda',
  'todo', 'todos', 'todas', 'pode', 'podem', 'fazer', 'seja', 'estão', 'estar',
  'foram', 'entre', 'depois', 'antes', 'sempre', 'nunca', 'cada', 'outro', 'outra',
]);

function extractDraftKeywords(text: string, theme: string, subtheme: string): string[] {
  const counts = new Map<string, number>();
  const seed = `${theme} ${subtheme} ${text}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !STOPWORDS_PT.has(w) && !/^\d+$/.test(w));

  for (const w of seed) {
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([w]) => w);
}

/**
 * Queries ALL local offline databases (IndexedDB Bible, PDF Knowledge Modules,
 * Commentaries, Sermons & Studies) to validate cited verses and pull extra references
 * and theological insights matching the preacher's draft + theme.
 */
export async function buildDraftEnrichmentContext(
  params: DraftWorkshopParams
): Promise<DraftEnrichmentContextResult> {
  const citedReferences = extractBiblicalReferencesFromText(params.draftText);
  const keywords = extractDraftKeywords(params.draftText, params.theme, params.subtheme);

  const lines: string[] = [];
  const sourceLabels: string[] = [];
  const resolvedCitedVerses: { ref: string; text: string }[] = [];
  const additionalRefSet = new Set<string>();
  const citedLower = new Set(citedReferences.map((r) => r.toLowerCase()));

  // 1. Resolve every reference cited by the preacher directly from the 100% Offline Bible
  for (const ref of citedReferences.slice(0, 10)) {
    const exact = await lookupOfflineBibleReference(ref);
    if (exact) {
      resolvedCitedVerses.push({ ref: exact.reference, text: exact.text });
      lines.push(
        `[Referência citada pelo pregador confirmada na Bíblia Offline (${exact.versionName}) — ${exact.reference}]: "${exact.text}"`
      );
      sourceLabels.push(`Bíblia Offline (${exact.reference})`);
    }
  }

  // 2. Search additional supporting verses from 100% Offline Bible using theme + top draft keywords
  const primaryQuery = params.subtheme.trim() || params.theme;
  const bibleHits = await searchOfflineBibleFullText(primaryQuery, { limit: 6 });
  for (const hit of bibleHits.slice(0, 5)) {
    if (!citedLower.has(hit.reference.toLowerCase())) {
      additionalRefSet.add(hit.reference);
    }
    lines.push(`[Referência complementar da Bíblia Offline: ${hit.reference}]: "${hit.text}"`);
  }
  if (bibleHits.length > 0) {
    sourceLabels.push(`Bíblia Offline (${bibleHits.length} versículos de apoio)`);
  }

  // 3. Curated built-in verses matching draft keywords + theme
  const curatedHits = [...BIBLE_VERSES]
    .map((v) => ({
      item: v,
      score: scoreMatch(
        `${v.reference} ${v.book} ${v.text} ${v.themes.join(' ')} ${v.doctrines.join(' ')} ${v.ministerialNote}`,
        keywords
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  for (const { item } of curatedHits) {
    if (!citedLower.has(item.reference.toLowerCase())) {
      additionalRefSet.add(item.reference);
    }
    lines.push(
      `[Versículo Complementar da Base: ${item.reference}] "${item.text}" — Nota ministerial: ${item.ministerialNote}`
    );
  }

  // 4. Imported PDF Knowledge Modules (Wiersbe & user PDFs)
  const moduleQuery = `${params.theme} ${params.subtheme} ${citedReferences.slice(0, 4).join(' ')} ${keywords.slice(0, 6).join(' ')}`.trim();
  const moduleHits = await searchKnowledgeModules(moduleQuery, {
    moduleIds: params.selectedModuleIds.length > 0 ? params.selectedModuleIds : undefined,
    limit: 5,
  });

  const matchedModuleSnippets: GroundingContextResult['matchedModuleSnippets'] = [];
  for (const hit of moduleHits) {
    for (const ref of hit.section.biblicalRefs.slice(0, 4)) {
      if (!citedLower.has(ref.toLowerCase())) additionalRefSet.add(ref);
    }
    const cleanExcerpt = hit.section.content.slice(0, 1250).replace(/\s+/g, ' ').trim();
    matchedModuleSnippets.push({
      title: hit.section.title,
      moduleTitle: hit.moduleTitle,
      content: cleanExcerpt,
      refs: hit.section.biblicalRefs,
    });
    lines.push(
      `[Módulo PDF Local: "${hit.moduleTitle}" (${hit.moduleAuthor}) — ${hit.section.title}]: ${cleanExcerpt}`
    );
  }
  if (moduleHits.length > 0) {
    for (const name of Array.from(new Set(moduleHits.map((h) => h.moduleTitle)))) {
      sourceLabels.push(`Módulo PDF: ${name}`);
    }
  }

  // 5. Built-in + Synced Offline Commentaries
  const allCommentaries = [...params.offlineCommentaries, ...COMMENTARY_ENTRIES];
  const matchedCommentaries = allCommentaries
    .map((c) => ({
      item: c,
      score: scoreMatch(
        `${c.passage} ${c.book} ${c.theme} ${c.title} ${c.expositoryAnalysis} ${c.homileticInsight}`,
        [...keywords, ...citedReferences.map((r) => r.toLowerCase())]
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item);

  for (const com of matchedCommentaries) {
    if (!citedLower.has(com.passage.toLowerCase())) additionalRefSet.add(com.passage);
    for (const cr of com.crossReferences.slice(0, 3)) {
      if (!citedLower.has(cr.toLowerCase())) additionalRefSet.add(cr);
    }
    lines.push(
      `[Comentário Expositivo Local: ${com.passage} — ${com.title}] Análise: ${com.expositoryAnalysis} | Homilética: ${com.homileticInsight}`
    );
    sourceLabels.push(`Comentário: ${com.passage}`);
  }

  // 6. Existing Sermons & Doctrine Studies
  const matchedStudies = [...params.studies]
    .map((st) => ({
      item: st,
      score: scoreMatch(`${st.category} ${st.title} ${st.objective} ${st.goldenText}`, keywords),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  for (const { item } of matchedStudies) {
    for (const r of item.references.slice(0, 2)) {
      if (!citedLower.has(r.toLowerCase())) additionalRefSet.add(r);
    }
    lines.push(
      `[Estudo Doutrinário do Acervo: "${item.title}" (${item.category})]: ${item.objective}`
    );
    sourceLabels.push(`Estudo: ${item.title}`);
  }

  const primaryVerse =
    resolvedCitedVerses[0] ||
    (bibleHits[0] ? { ref: bibleHits[0].reference, text: bibleHits[0].text } : null) ||
    (curatedHits[0]
      ? { ref: curatedHits[0].item.reference, text: curatedHits[0].item.text }
      : null);

  const additionalDatabaseRefs = Array.from(additionalRefSet).slice(0, 8);
  const allRefs = Array.from(new Set([...citedReferences, ...additionalDatabaseRefs])).slice(0, 12);

  return {
    promptContext: lines.join('\n').slice(0, 13600),
    matchedSourcesCount: lines.length,
    sourceLabels: Array.from(new Set(sourceLabels)),
    resolvedVerseText:
      primaryVerse?.text ||
      'Lâmpada para os meus pés é tua palavra e luz, para o meu caminho.',
    resolvedVerseRef: primaryVerse?.ref || citedReferences[0] || 'Sl 119.105',
    matchedRefs: allRefs,
    matchedModuleSnippets,
    matchedCommentaries,
    citedReferences,
    resolvedCitedVerses,
    additionalDatabaseRefs,
  };
}

/**
 * 100% Offline Deterministic Organizer & Enricher for Preacher Drafts
 * Classifies paragraphs into Introdução, Tópicos, Aplicação Prática and Conclusão,
 * preserves every cited reference, and enriches with local database references/commentaries.
 */
export function organizeDraftOffline(
  params: DraftWorkshopParams,
  ctx: DraftEnrichmentContextResult
): { sermon: SermonOutline; report: DraftEnrichmentReport } {
  const rawBlocks = params.draftText
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const sentences =
    rawBlocks.length >= 3
      ? rawBlocks
      : params.draftText
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 10);

  const safeBlocks = sentences.length > 0 ? sentences : [params.draftText.trim()];

  const introRaw = safeBlocks[0] || params.draftText.trim();
  const conclusionRaw =
    safeBlocks.length >= 4 ? safeBlocks[safeBlocks.length - 1] : '';
  const applicationRaw =
    safeBlocks.length >= 5 ? safeBlocks[safeBlocks.length - 2] : '';

  const middleEnd =
    safeBlocks.length >= 5
      ? safeBlocks.length - 2
      : safeBlocks.length >= 4
        ? safeBlocks.length - 1
        : safeBlocks.length;
  const middleBlocks = safeBlocks.slice(safeBlocks.length > 1 ? 1 : 0, middleEnd);

  const extraRefs = ctx.additionalDatabaseRefs;
  const mod1 = ctx.matchedModuleSnippets[0];
  const com1 = ctx.matchedCommentaries[0];

  // Build 3 structured homiletic topics combining the preacher's draft + local enrichment
  const chunkCount = Math.min(4, Math.max(2, middleBlocks.length || 2));
  const perChunk = Math.max(1, Math.ceil(middleBlocks.length / chunkCount));
  const topics: SermonOutline['topics'] = [];

  for (let i = 0; i < chunkCount; i++) {
    const slice = middleBlocks.slice(i * perChunk, (i + 1) * perChunk);
    const bodyText =
      slice.join(' ') ||
      (i === 0 && com1
        ? `${com1.historicalContext} ${com1.expositoryAnalysis}`
        : `Desenvolvimento do tema "${params.theme}" a partir das anotações do pregador e do testemunho coerente das Escrituras.`);
    const localRefs = extractBiblicalReferencesFromText(bodyText);
    const enrichedRef = extraRefs[i] ? [extraRefs[i]] : [];
    const topicVerses = Array.from(new Set([...localRefs, ...enrichedRef, ctx.resolvedVerseRef])).slice(
      0,
      4
    );

    const headingPrefix =
      i === 0
        ? `1. Fundamento Bíblico — ${params.subtheme.trim() || params.theme}`
        : i === 1
          ? `2. Desenvolvimento Expositivo e Ensino Central`
          : i === 2
            ? `3. Aprofundamento na Palavra e Testemunho`
            : `4. Resposta Espiritual da Igreja`;

    const subpoints = [
      slice[0]
        ? `Ênfase do pregador: ${slice[0].slice(0, 140)}${slice[0].length > 140 ? '...' : ''}`
        : `Firmar a exposição na autoridade de ${topicVerses[0] || ctx.resolvedVerseRef}.`,
      i === 1 && mod1
        ? `Subsídio da base local (${mod1.moduleTitle}): ${mod1.title}.`
        : `Relacionar o texto com as referências complementares (${topicVerses.join(', ')}).`,
      `Conduzir os ouvintes à obediência prática dentro do tema "${params.theme}".`,
    ];

    topics.push({
      title: headingPrefix,
      content: bodyText,
      subpoints,
      verses: topicVerses,
    });
  }

  if (mod1 && topics.length < 4 && params.enrichmentLevel !== 'polir') {
    topics.push({
      title: `${topics.length + 1}. Enriquecimento Expositivo — ${mod1.title}`,
      content: `Apoio extraído do módulo offline "${mod1.moduleTitle}": ${mod1.content.slice(0, 440)}...`,
      subpoints: [
        `Conectar a síntese teológica ao rascunho original sobre ${params.theme}.`,
        'Fortalecer a clareza doutrinária da ministração com base nas Escrituras.',
      ],
      verses: mod1.refs.slice(0, 3).length > 0 ? mod1.refs.slice(0, 3) : extraRefs.slice(0, 3),
    });
  }

  const title = params.subtheme.trim()
    ? `${params.theme}: ${params.subtheme.trim()}`
    : `${params.theme} — Ministração Organizada`;

  const introduction = `Em ${params.occasion}, reunimo-nos em torno de ${ctx.resolvedVerseRef} para meditar sobre ${title}. ${introRaw}`;

  const practicalApplication = applicationRaw
    ? `${applicationRaw} ${com1 ? com1.pastoralApplication : `Aplique os princípios de "${params.theme}" durante esta semana em oração, família e serviço cristão.`}`
    : com1?.pastoralApplication ||
      `Transforme esta mensagem sobre ${params.theme} em atitudes práticas de fé, santidade e comunhão com Deus durante toda a semana, meditando em ${ctx.resolvedVerseRef}.`;

  const conclusion = conclusionRaw
    ? `${conclusionRaw} Encerramos convidando a igreja a orar e entregar sua vida sob a autoridade da Palavra de Deus.`
    : `Que o Senhor confirme esta Palavra em cada coração, renovando nossa fé e compromisso com Cristo. Convidemos a congregação a responder em oração.`;

  const allConsolidatedRefs = Array.from(
    new Set([...ctx.citedReferences, ...extraRefs, ctx.resolvedVerseRef])
  ).slice(0, 12);

  const sermon: SermonOutline = {
    id: `ofc-serm-${Date.now()}`,
    title,
    theme: params.theme,
    baseText: ctx.citedReferences[0] || ctx.resolvedVerseRef,
    keyVerse: ctx.resolvedVerseText,
    keyVerseRef: ctx.resolvedVerseRef,
    introduction,
    topics,
    practicalApplication,
    conclusion,
    biblicalReferences: allConsolidatedRefs,
    supportCommentary: com1
      ? `${com1.homileticInsight} (Base offline consultada: ${ctx.matchedSourcesCount} registro(s)).`
      : `Texto do pregador organizado localmente em estrutura homilética completa com apoio de ${ctx.matchedSourcesCount} registro(s) da base offline.`,
    bibliographicSource:
      ctx.sourceLabels.length > 0
        ? `Organizado a partir do rascunho do pregador + base local: ${ctx.sourceLabels.join(' · ')}.`
        : 'Organizado a partir do rascunho do pregador com apoio do acervo bíblico local.',
    estimatedMinutes: params.durationMinutes,
    isCustom: true,
    sourceType: 'generated',
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  const report: DraftEnrichmentReport = {
    preservedReferences: ctx.citedReferences,
    addedReferences: extraRefs.slice(0, 6),
    improvementsSummary: [
      `Rascunho original segmentado em Introdução, ${topics.length} Tópicos numerados, Aplicação Prática e Conclusão.`,
      ctx.citedReferences.length > 0
        ? `${ctx.citedReferences.length} referência(s) citada(s) no seu texto foram preservadas e integradas ao esboço.`
        : `Texto base (${ctx.resolvedVerseRef}) definido automaticamente conforme a temática "${params.theme}".`,
      extraRefs.length > 0
        ? `${Math.min(6, extraRefs.length)} nova(s) referência(s) bíblica(s) foram acrescentadas a partir da base offline.`
        : 'Estrutura homilética pronta para edição, leitura no Modo Púlpito e exportação em PDF.',
    ],
    structureRationale:
      'Modo 100% Offline: o conteúdo digitado foi distribuído nos blocos homiléticos clássicos e enriquecido com versículos, comentários e módulos PDF da sua base local.',
    consultedSources: ctx.sourceLabels,
  };

  return { sermon, report };
}

