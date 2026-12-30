import { SermonOutline, SermonTheme, SermonTopic } from '../types';
import { extractBiblicalReferencesFromText } from './offlineGenerator';

const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'DIV',
  'H1',
  'H2',
  'H3',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'STRIKE',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'HR',
  'SPAN',
  'FONT',
]);

const ALLOWED_STYLE_PROPS = new Set([
  'color',
  'background-color',
  'text-align',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'text-decoration',
]);

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeStyleValue(prop: string, value: string): string | null {
  const clean = value.trim();
  if (!clean || /url\s*\(|expression\s*\(|javascript:/i.test(clean)) return null;
  if (prop === 'text-align' && !/^(left|center|right|justify)$/i.test(clean)) return null;
  return clean;
}

/**
 * Strictly sanitizes HTML for safe rendering inside the Word-like rich text canvas.
 */
export function sanitizeEditorHtml(dirtyHtml: string): string {
  if (!dirtyHtml.trim()) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return escapeHtml(dirtyHtml);
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(dirtyHtml, 'text/html');

  const cleanNode = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT') {
      return null;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      const frag = document.createDocumentFragment();
      el.childNodes.forEach((child) => {
        const cleaned = cleanNode(child);
        if (cleaned) frag.appendChild(cleaned);
      });
      return frag;
    }

    const outTag = tag === 'FONT' ? 'span' : tag.toLowerCase();
    const cleanEl = document.createElement(outTag);

    // Map legacy <font color="..." face="..."> produced by execCommand cleanly into styles
    const styles: string[] = [];
    if (tag === 'FONT') {
      const colorAttr = el.getAttribute('color');
      const faceAttr = el.getAttribute('face');
      if (colorAttr) {
        const valid = sanitizeStyleValue('color', colorAttr);
        if (valid) styles.push(`color: ${valid}`);
      }
      if (faceAttr) {
        const valid = sanitizeStyleValue('font-family', faceAttr);
        if (valid) styles.push(`font-family: ${valid}`);
      }
    }

    const rawStyle = el.getAttribute('style');
    if (rawStyle) {
      for (const decl of rawStyle.split(';')) {
        const colonIdx = decl.indexOf(':');
        if (colonIdx === -1) continue;
        const prop = decl.slice(0, colonIdx).trim().toLowerCase();
        const val = decl.slice(colonIdx + 1).trim();
        if (!ALLOWED_STYLE_PROPS.has(prop)) continue;
        const safeVal = sanitizeStyleValue(prop, val);
        if (safeVal) styles.push(`${prop}: ${safeVal}`);
      }
    }

    const alignAttr = el.getAttribute('align');
    if (alignAttr) {
      const safeAlign = sanitizeStyleValue('text-align', alignAttr);
      if (safeAlign) styles.push(`text-align: ${safeAlign}`);
    }

    if (styles.length > 0) {
      cleanEl.setAttribute('style', styles.join('; '));
    }

    el.childNodes.forEach((child) => {
      const cleaned = cleanNode(child);
      if (cleaned) cleanEl.appendChild(cleaned);
    });

    return cleanEl;
  };

  const wrapper = document.createElement('div');
  doc.body.childNodes.forEach((child) => {
    const cleaned = cleanNode(child);
    if (cleaned) wrapper.appendChild(cleaned);
  });

  return wrapper.innerHTML;
}

/**
 * Extracts clean plain text with preserved paragraph breaks from rich HTML.
 */
export function editorHtmlToPlainText(html: string): string {
  if (!html.trim()) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks: string[] = [];

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt) blocks.push(txt);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();
    if (tag === 'BR') {
      blocks.push('\n');
      return;
    }
    if (tag === 'LI') {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) blocks.push(`- ${text}`);
      return;
    }
    if (['P', 'DIV', 'H1', 'H2', 'H3', 'BLOCKQUOTE'].includes(tag)) {
      const hasBlockChildren = Array.from(el.children).some((c) =>
        ['P', 'DIV', 'H1', 'H2', 'H3', 'UL', 'OL', 'BLOCKQUOTE'].includes(c.tagName.toUpperCase())
      );
      if (hasBlockChildren) {
        el.childNodes.forEach(walk);
      } else {
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (text) blocks.push(text);
      }
      return;
    }
    el.childNodes.forEach(walk);
  };

  doc.body.childNodes.forEach(walk);
  return blocks
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function paragraphize(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

/**
 * Converts an organized/enriched SermonOutline into clean Word-ready HTML
 * so it can be delivered directly inside the same Word document sheet!
 */
export function sermonOutlineToEditorHtml(sermon: SermonOutline): string {
  const parts: string[] = [];

  parts.push(`<h1>${escapeHtml(sermon.title)}</h1>`);
  parts.push(
    `<p><strong>Tema:</strong> ${escapeHtml(sermon.theme)} &nbsp;·&nbsp; <strong>Texto Base:</strong> ${escapeHtml(sermon.baseText)} &nbsp;·&nbsp; <strong>Duração estimada:</strong> ${sermon.estimatedMinutes} min</p>`
  );

  if (sermon.keyVerse.trim()) {
    parts.push(
      `<blockquote><p><em>“${escapeHtml(sermon.keyVerse.trim())}”</em></p><p><strong>— ${escapeHtml(sermon.keyVerseRef || sermon.baseText)}</strong></p></blockquote>`
    );
  }

  parts.push('<hr>');

  if (sermon.introduction.trim()) {
    parts.push('<h2>Introdução</h2>');
    parts.push(paragraphize(sermon.introduction));
  }

  sermon.topics.forEach((topic, idx) => {
    const cleanTitle = /^\d+[.)\s-]/.test(topic.title.trim())
      ? topic.title.trim()
      : `${idx + 1}. ${topic.title.trim()}`;
    parts.push(`<h2>${escapeHtml(cleanTitle)}</h2>`);
    if (topic.content.trim()) {
      parts.push(paragraphize(topic.content));
    }
    const validSubpoints = topic.subpoints.filter((s) => s.trim().length > 0);
    if (validSubpoints.length > 0) {
      parts.push(
        `<ul>${validSubpoints.map((sp) => `<li>${escapeHtml(sp.trim())}</li>`).join('')}</ul>`
      );
    }
    const validVerses = topic.verses.filter((v) => v.trim().length > 0);
    if (validVerses.length > 0) {
      parts.push(
        `<p><em><strong>Referências bíblicas:</strong> ${escapeHtml(validVerses.join(' · '))}</em></p>`
      );
    }
  });

  if (sermon.practicalApplication.trim()) {
    parts.push('<h2>Aplicação Prática</h2>');
    parts.push(paragraphize(sermon.practicalApplication));
  }

  if (sermon.conclusion.trim()) {
    parts.push('<h2>Conclusão e Apelo</h2>');
    parts.push(paragraphize(sermon.conclusion));
  }

  if (sermon.supportCommentary.trim() || sermon.biblicalReferences.length > 0) {
    parts.push('<hr>');
    parts.push('<h3>Nota Expositiva de Apoio</h3>');
    if (sermon.supportCommentary.trim()) {
      parts.push(paragraphize(sermon.supportCommentary));
    }
    if (sermon.biblicalReferences.length > 0) {
      parts.push(
        `<p><strong>Referências Consolidadas:</strong> ${escapeHtml(sermon.biblicalReferences.join(' · '))}</p>`
      );
    }
  }

  return parts.join('');
}

/**
 * Parses the preacher's live edited Word HTML back into a structured SermonOutline
 * so any manual edits made inside the document sheet are preserved when saving offline,
 * opening in Pulpit Mode, or exporting to High-Quality PDF!
 */
export function extractSermonFromEditorHtml(
  html: string,
  baseSermon: SermonOutline | null,
  meta: {
    documentTitle: string;
    theme: SermonTheme;
    durationMinutes: number;
    collectionId?: string;
  }
): SermonOutline {
  const plainText = editorHtmlToPlainText(html);
  const allDetectedRefs = extractBiblicalReferencesFromText(plainText);

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return (
      baseSermon || {
        id: `ofc-serm-${Date.now()}`,
        title: meta.documentTitle.trim() || `Ministração — ${meta.theme}`,
        theme: meta.theme,
        baseText: allDetectedRefs[0] || 'Sl 119.105',
        keyVerse: '',
        keyVerseRef: allDetectedRefs[0] || 'Sl 119.105',
        introduction: plainText,
        topics: [],
        practicalApplication: '',
        conclusion: '',
        biblicalReferences: allDetectedRefs,
        supportCommentary: '',
        bibliographicSource: 'Redigido na Oficina do Pregador · Púlpito & Palavra',
        estimatedMinutes: meta.durationMinutes,
        isCustom: true,
        sourceType: 'generated',
        collectionId: meta.collectionId || undefined,
        updatedAt: new Date().toISOString().slice(0, 10),
      }
    );
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  let parsedTitle = meta.documentTitle.trim();
  let keyVerse = baseSermon?.keyVerse || '';
  let keyVerseRef = baseSermon?.keyVerseRef || '';
  let baseText = baseSermon?.baseText || '';

  type SectionBucket = {
    heading: string;
    paragraphs: string[];
    bullets: string[];
    verses: string[];
  };

  const buckets: SectionBucket[] = [];
  let current: SectionBucket | null = null;
  const preambleParagraphs: string[] = [];

  const ensureCurrent = (defaultHeading: string) => {
    if (!current) {
      current = { heading: defaultHeading, paragraphs: [], bullets: [], verses: [] };
      buckets.push(current);
    }
    return current;
  };

  Array.from(doc.body.children).forEach((el) => {
    const tag = el.tagName.toUpperCase();
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text && tag !== 'HR') return;

    if (tag === 'H1') {
      if (!parsedTitle) parsedTitle = text;
      else parsedTitle = text;
      return;
    }

    if (tag === 'BLOCKQUOTE') {
      const cleaned = text.replace(/^[“"]|[”"]$/g, '').trim();
      const dashSplit = cleaned.split(/\s+[—–-]\s+/);
      if (dashSplit.length >= 2) {
        keyVerse = dashSplit.slice(0, -1).join(' — ').replace(/[“”"]/g, '').trim();
        keyVerseRef = dashSplit[dashSplit.length - 1].trim();
      } else if (cleaned) {
        keyVerse = cleaned.replace(/[“”"]/g, '').trim();
      }
      return;
    }

    if (tag === 'H2' || tag === 'H3') {
      current = { heading: text, paragraphs: [], bullets: [], verses: [] };
      buckets.push(current);
      return;
    }

    if (tag === 'UL' || tag === 'OL') {
      const target = ensureCurrent('Desenvolvimento');
      Array.from(el.querySelectorAll('li')).forEach((li) => {
        const liText = (li.textContent || '').replace(/\s+/g, ' ').trim();
        if (liText) target.bullets.push(liText);
      });
      return;
    }

    if (tag === 'P' || tag === 'DIV') {
      // Skip metadata header line generated by sermonOutlineToEditorHtml
      if (/^Tema:\s*/i.test(text) && /Texto Base:/i.test(text)) {
        const baseMatch = text.match(/Texto Base:\s*([^·]+)/i);
        if (baseMatch && baseMatch[1].trim()) {
          baseText = baseMatch[1].trim();
        }
        return;
      }

      if (/^Refer[eê]ncias\s+b[ií]blicas:/i.test(text) && current) {
        const afterColon = text.replace(/^Refer[eê]ncias\s+b[ií]blicas:\s*/i, '').trim();
        const refs = afterColon
          .split(/\s*[·;,]\s*/)
          .map((r) => r.trim())
          .filter(Boolean);
        current.verses.push(...refs);
        return;
      }

      if (/^Refer[eê]ncias\s+Consolidadas:/i.test(text)) {
        return;
      }

      if (!current) {
        preambleParagraphs.push(text);
      } else {
        current.paragraphs.push(text);
      }
    }
  });

  let introduction = '';
  let practicalApplication = '';
  let conclusion = '';
  let supportCommentary = '';
  const topics: SermonTopic[] = [];

  for (const b of buckets) {
    const lower = b.heading.toLowerCase();
    const combinedText = [
      ...b.paragraphs,
      ...(b.bullets.length > 0 && /introdu|aplica|conclus|nota/i.test(lower)
        ? b.bullets.map((x) => `• ${x}`)
        : []),
    ].join('\n\n');

    if (/^introdu/i.test(lower)) {
      introduction = combinedText;
    } else if (/aplica[çc][aã]o/i.test(lower)) {
      practicalApplication = combinedText;
    } else if (/conclus[aã]o|apelo/i.test(lower)) {
      conclusion = combinedText;
    } else if (/nota\s+expositiva|coment[aá]rio\s+de\s+apoio|apoio/i.test(lower)) {
      supportCommentary = combinedText;
    } else {
      const inferredVerses =
        b.verses.length > 0
          ? b.verses
          : extractBiblicalReferencesFromText(`${b.heading} ${b.paragraphs.join(' ')} ${b.bullets.join(' ')}`);
      topics.push({
        title: b.heading,
        content: b.paragraphs.join('\n\n'),
        subpoints: b.bullets,
        verses: Array.from(new Set(inferredVerses)),
      });
    }
  }

  if (!introduction && preambleParagraphs.length > 0) {
    introduction = preambleParagraphs.join('\n\n');
  }

  // If the user wrote a free-form draft with no headings yet, keep it clean as Intro + 1 topic
  if (topics.length === 0 && !introduction && plainText) {
    introduction = plainText;
  }

  const mergedRefs = Array.from(
    new Set([
      ...allDetectedRefs,
      ...(baseSermon?.biblicalReferences || []),
    ])
  ).slice(0, 16);

  return {
    id: baseSermon?.id || `ofc-serm-${Date.now()}`,
    title: parsedTitle || baseSermon?.title || `Ministração — ${meta.theme}`,
    theme: meta.theme,
    baseText: baseText || keyVerseRef || mergedRefs[0] || baseSermon?.baseText || 'Sl 119.105',
    keyVerse: keyVerse || baseSermon?.keyVerse || '',
    keyVerseRef: keyVerseRef || baseText || mergedRefs[0] || baseSermon?.keyVerseRef || '',
    introduction: introduction || baseSermon?.introduction || '',
    topics: topics.length > 0 ? topics : baseSermon?.topics || [],
    practicalApplication: practicalApplication || baseSermon?.practicalApplication || '',
    conclusion: conclusion || baseSermon?.conclusion || '',
    biblicalReferences: mergedRefs,
    supportCommentary: supportCommentary || baseSermon?.supportCommentary || '',
    bibliographicSource:
      baseSermon?.bibliographicSource ||
      'Redigido e editado na Oficina do Pregador · Púlpito & Palavra',
    estimatedMinutes: meta.durationMinutes,
    isCustom: true,
    sourceType: 'generated',
    collectionId: meta.collectionId || baseSermon?.collectionId,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}
