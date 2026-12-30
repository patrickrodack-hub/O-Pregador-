import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  CommentaryEntry,
  KnowledgeModule,
  KnowledgeModuleCategory,
  KnowledgeSection,
} from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfParseProgress {
  phase: 'reading' | 'segmenting' | 'indexing' | 'done';
  currentPage: number;
  totalPages: number;
  percent: number;
  message: string;
}

const PT_BIBLE_BOOKS_FOR_DETECTION = [
  'Gênesis', 'Êxodo', 'Levítico', 'Números', 'Deuteronômio', 'Josué', 'Juízes', 'Rute',
  '1 Samuel', '2 Samuel', '1 Reis', '2 Reis', '1 Crônicas', '2 Crônicas', 'Esdras',
  'Neemias', 'Ester', 'Jó', 'Salmos', 'Provérbios', 'Eclesiastes', 'Cantares',
  'Isaías', 'Jeremias', 'Lamentações', 'Ezequiel', 'Daniel', 'Oséias', 'Joel',
  'Amós', 'Obadias', 'Jonas', 'Miqueias', 'Naum', 'Habacuque', 'Sofonias',
  'Ageu', 'Zacarias', 'Malaquias',
  'Mateus', 'Marcos', 'Lucas', 'João', 'Atos dos Apóstolos', 'Atos', 'Romanos',
  '1 Coríntios', '2 Coríntios', 'Gálatas', 'Efésios', 'Filipenses', 'Colossenses',
  '1 Tessalonicenses', '2 Tessalonicenses', '1 Timóteo', '2 Timóteo', 'Tito',
  'Filemom', 'Hebreus', 'Tiago', '1 Pedro', '2 Pedro', '1 João', '2 João', '3 João',
  'Judas', 'Apocalipse',
];

const PT_BIBLE_REF_REGEX =
  /\b(?:(?:1|2|3)\s?(?:Samuel|Sm|Reis|Rs|Crônicas|Cronicas|Cr|Coríntios|Corintios|Co|Tessalonicenses|Ts|Timóteo|Timoteo|Tm|Pedro|Pe|João|Joao|Jo)|Gênesis|Genesis|Gn|Êxodo|Exodo|Êx|Ex|Levítico|Levitico|Lv|Números|Numeros|Nm|Deuteronômio|Deuteronomio|Dt|Josué|Josue|Js|Juízes|Juizes|Jz|Rute|Rt|Esdras|Ed|Neemias|Ne|Ester|Et|Jó|Salmos|Salmo|Sl|Provérbios|Proverbios|Pv|Eclesiastes|Ec|Cantares|Ct|Isaías|Isaias|Is|Jeremias|Jr|Lamentações|Lamentacoes|Lm|Ezequiel|Ez|Daniel|Dn|Oséias|Oseias|Os|Joel|Jl|Amós|Amos|Am|Obadias|Ob|Jonas|Jn|Miqueias|Mq|Naum|Na|Habacuque|Hc|Sofonias|Sf|Ageu|Ag|Zacarias|Zc|Malaquias|Ml|Mateus|Mt|Marcos|Mc|Lucas|Lc|João|Joao|Jo|Atos|At|Romanos|Rm|Gálatas|Galatas|Gl|Efésios|Efesios|Ef|Filipenses|Fp|Colossenses|Cl|Tito|Tt|Filemom|Fm|Hebreus|Hb|Tiago|Tg|Judas|Jd|Apocalipse|Ap)\s+\d{1,3}[.:]\d{1,3}(?:[-–]\d{1,3})?\b/gi;

const STOPWORDS_PT = new Set([
  'para', 'como', 'mais', 'pelo', 'pela', 'pelos', 'pelas', 'sobre', 'entre', 'quando',
  'onde', 'porque', 'porém', 'assim', 'também', 'muito', 'todos', 'todas', 'tudo', 'nada',
  'cada', 'outro', 'outra', 'outros', 'outras', 'mesmo', 'mesma', 'ainda', 'depois', 'antes',
  'agora', 'sempre', 'nunca', 'então', 'pois', 'qual', 'quais', 'quem', 'este', 'esta',
  'estes', 'estas', 'esse', 'essa', 'esses', 'essas', 'aquele', 'aquela', 'disse', 'dizer',
  'fazer', 'pode', 'podem', 'foram', 'eram', 'está', 'estão', 'estava', 'tinha', 'foram',
  'seja', 'sejam', 'seus', 'suas', 'nosso', 'nossa', 'nossos', 'nossas', 'deles', 'delas',
  'capítulo', 'capitulo', 'versículo', 'versiculo', 'livro', 'texto', 'página', 'pagina',
  'contra', 'através', 'atraves', 'diante', 'dentro', 'desde', 'enquanto', 'portanto',
]);

export function extractBiblicalReferences(text: string, max = 25): string[] {
  const found = new Set<string>();
  const matches = text.match(PT_BIBLE_REF_REGEX);
  if (matches) {
    for (const m of matches) {
      const normalized = m.replace(/\s+/g, ' ').replace(':', '.').trim();
      found.add(normalized);
      if (found.size >= max) break;
    }
  }
  return Array.from(found);
}

export function extractTopKeywords(text: string, max = 10): string[] {
  const counts = new Map<string, number>();
  const words = text
    .toLowerCase()
    .replace(/[^a-záàâãéêíóôõúç\s]/g, ' ')
    .split(/\s+/);

  for (const w of words) {
    if (w.length < 4 || STOPWORDS_PT.has(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([word]) => word);
}

function cleanPageText(raw: string): string {
  return raw
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function detectHeadingInPage(pageText: string): string | null {
  const lines = pageText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 3 && l.length <= 95);

  const topLines = lines.slice(0, 6);

  for (const line of topLines) {
    // 1. Explicit chapter / lesson / module markers
    if (/^(cap[íi]tulo|li[çc][ãa]o|estudo|m[óo]dulo|parte|se[çc][ãa]o|serm[ãa]o|esbo[çc]o)\s+[\dIVXLCDM]+/i.test(line)) {
      return line;
    }
    // 2. Exact Bible book heading (e.g. "MATEUS", "1 CORÍNTIOS", "Evangelho de João")
    const stripped = line.replace(/^(evangelho segundo|ep[íi]stola aos|carta aos|livro de)\s+/i, '').trim();
    const bookMatch = PT_BIBLE_BOOKS_FOR_DETECTION.find(
      (b) => b.toLowerCase() === stripped.toLowerCase()
    );
    if (bookMatch) {
      return line;
    }
  }

  return null;
}

function makeExcerpt(content: string): string {
  const singleLine = content.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= 240) return singleLine;
  return `${singleLine.slice(0, 237).trim()}…`;
}

function buildSectionsFromPages(
  pages: { pageNum: number; text: string }[],
  docTitle: string
): KnowledgeSection[] {
  const nonEmptyPages = pages.filter((p) => p.text.trim().length > 25);
  if (nonEmptyPages.length === 0) return [];

  const rawBuckets: { title: string; pageStart: number; pageEnd: number; texts: string[] }[] = [];

  // Heuristic segmentation: split when a clear chapter/book heading appears OR bucket exceeds ~12 pages / 14k chars
  let current: { title: string; pageStart: number; pageEnd: number; texts: string[]; charLen: number } | null =
    null;

  for (const page of nonEmptyPages) {
    const detectedHeading = detectHeadingInPage(page.text);
    const shouldSplitForHeading =
      Boolean(detectedHeading) &&
      current !== null &&
      current.charLen > 800 &&
      detectedHeading!.toLowerCase() !== current.title.toLowerCase();

    const shouldSplitForSize =
      current !== null && (current.charLen > 14000 || page.pageNum - current.pageStart >= 12);

    if (!current || shouldSplitForHeading || shouldSplitForSize) {
      if (current) {
        rawBuckets.push({
          title: current.title,
          pageStart: current.pageStart,
          pageEnd: current.pageEnd,
          texts: current.texts,
        });
      }
      const nextIndex = rawBuckets.length + 1;
      current = {
        title:
          detectedHeading ||
          (nextIndex === 1
            ? `Introdução e Visão Geral — ${docTitle}`
            : `Módulo ${nextIndex} (Págs. ${page.pageNum}+)`),
        pageStart: page.pageNum,
        pageEnd: page.pageNum,
        texts: [page.text],
        charLen: page.text.length,
      };
    } else {
      current.texts.push(page.text);
      current.pageEnd = page.pageNum;
      current.charLen += page.text.length;
    }
  }

  if (current) {
    rawBuckets.push({
      title: current.title,
      pageStart: current.pageStart,
      pageEnd: current.pageEnd,
      texts: current.texts,
    });
  }

  return rawBuckets.map((bucket, idx) => {
    const content = bucket.texts.join('\n\n').trim();
    const refs = extractBiblicalReferences(content, 18);
    const keywords = extractTopKeywords(content, 8);
    const cleanTitle =
      bucket.title.includes('(Págs.') && bucket.pageStart !== bucket.pageEnd
        ? `Módulo ${idx + 1} — Páginas ${bucket.pageStart} a ${bucket.pageEnd}`
        : bucket.title;

    return {
      id: `sec-${idx + 1}`,
      index: idx + 1,
      title: cleanTitle,
      pageStart: bucket.pageStart,
      pageEnd: bucket.pageEnd,
      content,
      excerpt: makeExcerpt(content),
      biblicalRefs: refs,
      keywords,
    };
  });
}

function buildSectionsFromPlainText(rawText: string, docTitle: string): KnowledgeSection[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Try splitting by markdown headers or chapter lines
  const lines = normalized.split('\n');
  const sections: { title: string; lines: string[]; charLen: number }[] = [];
  let current: { title: string; lines: string[]; charLen: number } | null = null;

  for (const line of lines) {
    const t = line.trim();
    const isHeading =
      /^#{1,3}\s+.+/.test(t) ||
      /^(cap[íi]tulo|li[çc][ãa]o|estudo|m[óo]dulo|parte|serm[ãa]o|esbo[çc]o)\s+[\dIVXLCDM]+/i.test(t);

    if (!current || (isHeading && current.charLen > 300) || current.charLen > 10000) {
      if (current) sections.push(current);
      const headingClean = isHeading ? t.replace(/^#{1,3}\s+/, '').trim() : '';
      current = {
        title: headingClean || `${docTitle} — Parte ${sections.length + 1}`,
        lines: isHeading ? [] : [line],
        charLen: isHeading ? 0 : line.length,
      };
    } else {
      current.lines.push(line);
      current.charLen += line.length;
    }
  }
  if (current) sections.push(current);

  return sections.map((sec, idx) => {
    const content = sec.lines.join('\n').trim() || sec.title;
    return {
      id: `sec-${idx + 1}`,
      index: idx + 1,
      title: sec.title,
      content,
      excerpt: makeExcerpt(content),
      biblicalRefs: extractBiblicalReferences(content, 18),
      keywords: extractTopKeywords(content, 8),
    };
  });
}

export async function parsePdfBufferIntoKnowledgeModule(params: {
  data: ArrayBuffer;
  fileName: string;
  title: string;
  author: string;
  category: KnowledgeModuleCategory;
  sourceType: 'pdf' | 'builtin-pdf';
  fixedId?: string;
  onProgress?: (progress: PdfParseProgress) => void;
}): Promise<KnowledgeModule> {
  const { data, fileName, title, author, category, sourceType, fixedId, onProgress } = params;

  onProgress?.({
    phase: 'reading',
    currentPage: 0,
    totalPages: 0,
    percent: 2,
    message: 'Abrindo documento PDF no navegador (100% local)...',
  });

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(data) });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;

  const pages: { pageNum: number; text: string }[] = [];

  for (let p = 1; p <= totalPages; p++) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();

    let lastY: number | null = null;
    const chunks: string[] = [];

    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
        chunks.push('\n');
      } else if (chunks.length > 0 && !chunks[chunks.length - 1].endsWith('\n')) {
        chunks.push(' ');
      }
      chunks.push(str);
      lastY = y;
    }

    pages.push({
      pageNum: p,
      text: cleanPageText(chunks.join('')),
    });

    if (p === 1 || p % 5 === 0 || p === totalPages) {
      const pct = Math.min(82, Math.round((p / totalPages) * 80) + 2);
      onProgress?.({
        phase: 'reading',
        currentPage: p,
        totalPages,
        percent: pct,
        message: `Extraindo texto da página ${p} de ${totalPages}...`,
      });
      // Yield to UI thread so progress bar updates smoothly
      await new Promise((r) => window.setTimeout(r, 0));
    }
  }

  onProgress?.({
    phase: 'segmenting',
    currentPage: totalPages,
    totalPages,
    percent: 88,
    message: 'Gerando módulos estruturados e mapeando referências bíblicas...',
  });

  const sections = buildSectionsFromPages(pages, title);
  if (sections.length === 0) {
    throw new Error(
      'Este PDF não contém camada de texto selecionável (pode ser apenas imagem escaneada). Para fotos/scans, utilize a aba "Importar & Coletânea" com OCR.'
    );
  }

  const allText = sections.map((s) => s.content).join(' ');
  const totalWords = allText.split(/\s+/).filter(Boolean).length;
  const allRefs = Array.from(new Set(sections.flatMap((s) => s.biblicalRefs))).slice(0, 40);

  const summary =
    sections[0]?.excerpt ||
    `Material importado em ${sections.length} módulos de consulta offline (${totalPages} páginas).`;

  onProgress?.({
    phase: 'indexing',
    currentPage: totalPages,
    totalPages,
    percent: 96,
    message: `Indexando ${sections.length} módulos no banco offline...`,
  });

  const mod: KnowledgeModule = {
    id: fixedId || `kmod-${Date.now()}`,
    title: title.trim() || fileName.replace(/\.pdf$/i, ''),
    author: author.trim() || 'Acervo Importado pelo Ministro',
    category,
    sourceFileName: fileName,
    sourceType,
    createdAt: new Date().toISOString().slice(0, 10),
    totalPages,
    totalSections: sections.length,
    totalWords,
    summary,
    biblicalRefs: allRefs,
    sections,
  };

  onProgress?.({
    phase: 'done',
    currentPage: totalPages,
    totalPages,
    percent: 100,
    message: `${sections.length} módulos gerados e salvos 100% offline!`,
  });

  return mod;
}

export function parsePlainTextIntoKnowledgeModule(params: {
  text: string;
  fileName: string;
  title: string;
  author: string;
  category: KnowledgeModuleCategory;
  sourceType: 'txt' | 'md';
}): KnowledgeModule {
  const { text, fileName, title, author, category, sourceType } = params;
  const sections = buildSectionsFromPlainText(text, title || fileName);
  const totalWords = text.split(/\s+/).filter(Boolean).length;
  const allRefs = Array.from(new Set(sections.flatMap((s) => s.biblicalRefs))).slice(0, 40);

  return {
    id: `kmod-${Date.now()}`,
    title: title.trim() || fileName.replace(/\.(txt|md)$/i, ''),
    author: author.trim() || 'Acervo Importado pelo Ministro',
    category,
    sourceFileName: fileName,
    sourceType,
    createdAt: new Date().toISOString().slice(0, 10),
    totalPages: Math.max(1, Math.ceil(totalWords / 350)),
    totalSections: sections.length,
    totalWords,
    summary: sections[0]?.excerpt || 'Documento importado para consulta offline.',
    biblicalRefs: allRefs,
    sections,
  };
}

/**
 * Optionally extracts commentary-ready entries from a KnowledgeModule whose category is "Comentário Bíblico"
 * so they seamlessly appear inside the Commentaries module as well.
 */
export function buildCommentariesFromKnowledgeModule(mod: KnowledgeModule): CommentaryEntry[] {
  if (mod.category !== 'Comentário Bíblico') return [];

  const ntBooks = new Set([
    'Mateus', 'Marcos', 'Lucas', 'João', 'Atos', 'Atos dos Apóstolos', 'Romanos',
    '1 Coríntios', '2 Coríntios', 'Gálatas', 'Efésios', 'Filipenses', 'Colossenses',
    '1 Tessalonicenses', '2 Tessalonicenses', '1 Timóteo', '2 Timóteo', 'Tito',
    'Filemom', 'Hebreus', 'Tiago', '1 Pedro', '2 Pedro', '1 João', '2 João', '3 João',
    'Judas', 'Apocalipse',
  ]);

  return mod.sections.slice(0, 40).map((sec, idx) => {
    const detectedBook =
      PT_BIBLE_BOOKS_FOR_DETECTION.find(
        (b) =>
          sec.title.toLowerCase().includes(b.toLowerCase()) ||
          (sec.biblicalRefs[0] ?? '').toLowerCase().startsWith(b.toLowerCase())
      ) || 'Bíblia Sagrada';

    const testament: 'Antigo Testamento' | 'Novo Testamento' = ntBooks.has(detectedBook)
      ? 'Novo Testamento'
      : 'Antigo Testamento';

    const paragraphs = sec.content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter((p) => p.length > 40);

    return {
      id: `modcom-${mod.id}-${idx + 1}`,
      passage: sec.biblicalRefs[0] || sec.title,
      book: detectedBook,
      testament,
      title: `${sec.title} (${mod.title})`,
      theme: sec.keywords.slice(0, 3).join(', ') || 'Estudo Expositivo Importado',
      historicalContext:
        paragraphs[0]?.slice(0, 650) || sec.excerpt,
      expositoryAnalysis:
        paragraphs.slice(1, 4).join('\n\n').slice(0, 1800) || sec.content.slice(0, 1500),
      homileticInsight:
        `Módulo gerado a partir do acervo offline "${mod.title}"${sec.pageStart ? ` (págs. ${sec.pageStart}–${sec.pageEnd})` : ''}. Palavras-chave: ${sec.keywords.join(', ') || 'exposição bíblica'}.`,
      pastoralApplication:
        paragraphs[paragraphs.length - 1]?.slice(0, 500) ||
        'Aplique as verdades expositivas deste módulo ao discipulado, ensino na EBD e pregação bíblica.',
      consultedSources: [
        {
          work: 'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
          studyGuideNote: `Extraído do módulo local "${mod.title}" (${mod.author}) — ${sec.title}.`,
        },
      ],
      crossReferences: sec.biblicalRefs.slice(0, 8),
    };
  });
}
