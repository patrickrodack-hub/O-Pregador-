import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  FileCode,
  FileDown,
  FilePlus,
  FileText,
  FolderOpen,
  Loader2,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { VerseRefButton } from '../components/VerseRefButton';
import { WordSermonEditor } from '../components/WordSermonEditor';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  CommentaryEntry,
  DoctrineStudy,
  formatPreacherDisplayName,
  formatPreacherFullCitation,
  KnowledgeModule,
  PreacherUserProfile,
  SERMON_THEMES,
  SermonCollection,
  SermonOutline,
  SermonTheme,
} from '../types';
import {
  buildDraftEnrichmentContext,
  DraftEnrichmentLevel,
  DraftEnrichmentReport,
  extractBiblicalReferencesFromText,
  organizeDraftOffline,
} from '../utils/offlineGenerator';
import { buildSermonPrintDoc, PrintableDocument } from '../utils/printEngine';
import {
  editorHtmlToPlainText,
  extractSermonFromEditorHtml,
  sermonOutlineToEditorHtml,
} from '../utils/sermonRichText';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

interface PreacherWorkshopModuleProps {
  sermons: SermonOutline[];
  studies: DoctrineStudy[];
  collections: SermonCollection[];
  offlineCommentaries: CommentaryEntry[];
  knowledgeModules: KnowledgeModule[];
  offlineBibleVersesCount: number;
  activeUser?: PreacherUserProfile | null;
  onSaveSermon: (sermon: SermonOutline) => void;
  onOpenSermon: (sermon: SermonOutline) => void;
  onEditSermon: (sermon: SermonOutline) => void;
  onOpenPersonalGenerated: () => void;
  onOpenOfflineBase: () => void;
  onPrintDocument: (doc: PrintableDocument) => void;
  onOpenVerse: (reference: string) => void;
  onNotify: (msg: string) => void;
}

const DRAFT_STORAGE_KEY = 'pulpito_palavra_oficina_word_draft_v1';

const OCCASIONS = [
  'Culto de Ensino / Doutrina',
  'Culto de Domingo à Noite',
  'Culto de Oração e Busca',
  'Culto de Missões e Evangelismo',
  'Culto da Família',
  'Culto de Jovens',
  'Reunião de Obreiros',
  'Santa Ceia',
];

const EXAMPLE_DRAFT_HTML = `<h1>Permanecendo Firmes nas Tempestades da Vida</h1>
<p>Quero falar hoje para a igreja sobre permanecer firme na fé quando as tempestades da vida parecem não terminar. Muitos irmãos começam bem, mas quando surgem tribulações no trabalho, na família ou na saúde, o coração desanima.</p>
<p>Lembrei de <strong>Hebreus 11.1</strong> que diz que a fé é a certeza das coisas que se esperam. Também pensei em <strong>Romanos 8.28</strong>, porque todas as coisas cooperam para o bem daqueles que amam a Deus. Quando Pedro olhou para as ondas em <strong>Mateus 14.30</strong> ele começou a afundar, mas quando clamou a Jesus o Senhor estendeu a mão imediatamente.</p>
<p>Precisamos ensinar que a fé não é negar a dor, mas confiar no caráter fiel de Deus. A oração constante (<strong>Filipenses 4.6-7</strong>) guarda a nossa mente e o nosso coração. E a comunhão com a igreja fortalece quem está cansado.</p>
<p>No final quero desafiar cada irmão a tirar os olhos do medo, renovar sua aliança de oração nesta semana e entregar as ansiedades nas mãos de Cristo.</p>`;

const BLANK_STRUCTURE_HTML = `<h1>Título da Ministração</h1>
<blockquote><p><em>“Digite aqui o versículo-chave da mensagem...”</em></p><p><strong>— Referência (ex.: Hebreus 11.1)</strong></p></blockquote>
<h2>Introdução</h2>
<p>Apresente o contexto do texto bíblico e o propósito da mensagem para a congregação...</p>
<h2>1. Primeiro Tópico</h2>
<p>Desenvolva o primeiro ponto expositivo com referências bíblicas...</p>
<ul><li>Subtópico prático 1</li><li>Subtópico prático 2</li></ul>
<h2>2. Segundo Tópico</h2>
<p>Desenvolva o segundo ponto principal...</p>
<h2>Aplicação Prática</h2>
<p>Mostre como a igreja pode viver essa verdade durante a semana...</p>
<h2>Conclusão e Apelo</h2>
<p>Encerre com uma palavra de esperança e convite à oração...</p>`;

const EXPOSITORY_STRUCTURE_HTML = `<h1>Título da Exposição Bíblica</h1>
<blockquote><p><em>“Texto bíblico base da exposição...”</em></p><p><strong>— Referência Principal (ex.: Romanos 8.28-31)</strong></p></blockquote>
<h2>Contexto Histórico e Literário</h2>
<p>Descreva o autor, os destinatários originais, o cenário histórico e o propósito do capítulo...</p>
<h2>I. Exegese e Análise do Texto</h2>
<p>Explique os termos-chave do texto e os versículos paralelos...</p>
<ul><li>Versículo e termo-chave 1</li><li>Referência paralela de apoio</li></ul>
<h2>II. Verdade Doutrinária Central</h2>
<p>Apresente o ensino teológico fundamental extraído da passagem...</p>
<h2>III. Aplicação Pastoral para a Igreja Hoje</h2>
<p>Traga exortação, consolo e direção prática para a vida cristã...</p>
<h2>Conclusão e Oração Final</h2>
<p>Síntese da mensagem e chamada à resposta espiritual...</p>`;

type NewDocTemplateType = 'blank' | 'homiletic' | 'expository';
type SaveAsFileFormat = 'doc' | 'html' | 'txt';

interface SavedDraftSnapshot {
  documentTitle: string;
  editorHtml: string;
  theme: SermonTheme;
  subtheme: string;
  occasion: string;
  durationMinutes: number;
}

function getDraftStorageKey(userId?: string): string {
  return userId
    ? `pulpito_palavra_oficina_word_draft_v2_${userId}`
    : DRAFT_STORAGE_KEY;
}

function loadSavedDraft(userId?: string): SavedDraftSnapshot | null {
  try {
    const raw = localStorage.getItem(getDraftStorageKey(userId));
    if (!raw) return null;
    return JSON.parse(raw) as SavedDraftSnapshot;
  } catch {
    return null;
  }
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '_');
  return cleaned || `Ministracao_${new Date().toISOString().slice(0, 10)}`;
}

export const PreacherWorkshopModule: React.FC<PreacherWorkshopModuleProps> = ({
  sermons,
  studies,
  collections,
  offlineCommentaries,
  knowledgeModules,
  offlineBibleVersesCount,
  activeUser,
  onSaveSermon,
  onOpenSermon,
  onOpenPersonalGenerated,
  onOpenOfflineBase,
  onPrintDocument,
  onOpenVerse,
  onNotify,
}) => {
  const isOnline = useOnlineStatus();
  const initialDraft = useMemo(() => loadSavedDraft(activeUser?.id), [activeUser?.id]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [documentTitle, setDocumentTitle] = useState(initialDraft?.documentTitle || '');
  const [editorHtml, setEditorHtml] = useState(initialDraft?.editorHtml || '');
  const [documentRevision, setDocumentRevision] = useState<number>(1);
  const [theme, setTheme] = useState<SermonTheme>(initialDraft?.theme || 'Fé');
  const [subtheme, setSubtheme] = useState(initialDraft?.subtheme || '');
  const [occasion, setOccasion] = useState(initialDraft?.occasion || OCCASIONS[0]);
  const [durationMinutes, setDurationMinutes] = useState(initialDraft?.durationMinutes || 40);
  const [enrichmentLevel, setEnrichmentLevel] = useState<DraftEnrichmentLevel>('enriquecer');
  const [generationMode, setGenerationMode] = useState<'ai' | 'offline'>('ai');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const [selectedModuleIds, setSelectedModuleIds] = useState<string[]>([]);

  const [showAdvancedBar, setShowAdvancedBar] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Professional Modals for "Novo" and "Salvar Como..."
  const [showNewDocModal, setShowNewDocModal] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocTemplate, setNewDocTemplate] = useState<NewDocTemplateType>('blank');
  const [newDocTheme, setNewDocTheme] = useState<SermonTheme>('Fé');
  const [newDocOccasion, setNewDocOccasion] = useState<string>(OCCASIONS[0]);
  const [saveCurrentBeforeNew, setSaveCurrentBeforeNew] = useState(true);

  const [showSaveAsModal, setShowSaveAsModal] = useState(false);
  const [saveAsFileName, setSaveAsFileName] = useState('');
  const [saveAsTitle, setSaveAsTitle] = useState('');
  const [saveAsFormat, setSaveAsFormat] = useState<SaveAsFileFormat>('doc');
  const [saveAsAlsoLibrary, setSaveAsAlsoLibrary] = useState(true);

  // In-place transformation state & 1-click revert snapshot
  const [previousDraftHtml, setPreviousDraftHtml] = useState<string | null>(null);
  const [baseSermonMeta, setBaseSermonMeta] = useState<SermonOutline | null>(null);
  const [enrichmentReport, setEnrichmentReport] = useState<DraftEnrichmentReport | null>(null);
  const [lastModeUsed, setLastModeUsed] = useState<'ai' | 'offline' | null>(null);
  const [showReportDrawer, setShowReportDrawer] = useState(true);
  const [savedOfflineId, setSavedOfflineId] = useState<string | null>(null);

  // Persist draft automatically offline scoped to logged-in preacher
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const snap: SavedDraftSnapshot = {
          documentTitle,
          editorHtml,
          theme,
          subtheme,
          occasion,
          durationMinutes,
        };
        localStorage.setItem(getDraftStorageKey(activeUser?.id), JSON.stringify(snap));
      } catch {
        // Ignore storage quota errors
      }
    }, 450);
    return () => window.clearTimeout(id);
  }, [documentTitle, editorHtml, theme, subtheme, occasion, durationMinutes, activeUser?.id]);

  // Escape exits fullscreen mode cleanly
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const plainText = useMemo(() => editorHtmlToPlainText(editorHtml), [editorHtml]);
  const detectedRefs = useMemo(() => extractBiblicalReferencesFromText(plainText), [plainText]);
  const wordCount = useMemo(() => {
    const t = plainText.trim();
    return t ? t.split(/\s+/).length : 0;
  }, [plainText]);
  const estimatedReadMin = Math.max(1, Math.round(wordCount / 130));

  const toggleModuleSelection = (moduleId: string) => {
    setSelectedModuleIds((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId]
    );
  };

  const buildLiveSermon = (): SermonOutline => {
    return extractSermonFromEditorHtml(editorHtml, baseSermonMeta, {
      documentTitle: documentTitle.trim(),
      theme,
      durationMinutes,
      collectionId: selectedCollectionId || undefined,
    });
  };

  const handleOrganizeInPlace = async () => {
    if (plainText.trim().length < 25) {
      setErrorMsg(
        'Escreva ou cole pelo menos 25 caracteres na folha do documento antes de organizar e enriquecer.'
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    // Keep a snapshot of the preacher's draft so they can revert with 1 click
    setPreviousDraftHtml(editorHtml);

    try {
      const workshopParams = {
        draftText: plainText.trim(),
        theme,
        subtheme: subtheme.trim() || documentTitle.trim(),
        occasion,
        durationMinutes,
        enrichmentLevel,
        selectedModuleIds,
        sermons,
        studies,
        offlineCommentaries,
        knowledgeModules,
      };

      const ctx = await buildDraftEnrichmentContext(workshopParams);
      const useOffline = generationMode === 'offline' || !isOnline;

      if (useOffline) {
        const offlineOut = organizeDraftOffline(workshopParams, ctx);
        const finalSermon: SermonOutline = {
          ...offlineOut.sermon,
          collectionId: selectedCollectionId || undefined,
        };
        const formattedHtml = sermonOutlineToEditorHtml(finalSermon);
        setEditorHtml(formattedHtml);
        setDocumentTitle(finalSermon.title);
        setBaseSermonMeta(finalSermon);
        setEnrichmentReport(offlineOut.report);
        setLastModeUsed('offline');
        setShowReportDrawer(true);
        setSavedOfflineId(null);
        onNotify('Ministração organizada e enriquecida 100% offline diretamente no editor.');
        return;
      }

      const response = await fetch('/api/organize-sermon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draftText: plainText.trim(),
          theme,
          subtheme: subtheme.trim() || documentTitle.trim(),
          occasion,
          durationMinutes,
          enrichmentLevel,
          citedReferences: ctx.citedReferences,
          libraryContext: ctx.promptContext,
        }),
      });

      const data = await parseJsonResponseSafe<{
        error?: string;
        sermon?: Omit<SermonOutline, 'id' | 'updatedAt'>;
        enrichmentReport?: Partial<DraftEnrichmentReport>;
      }>(response, 'Não foi possível organizar a ministração neste momento.');
      if (!response.ok || !data?.sermon) {
        throw new Error(data?.error || 'Não foi possível organizar a ministração neste momento.');
      }

      const rawSermon = data.sermon as Omit<SermonOutline, 'id' | 'updatedAt'>;
      const organizedSermon: SermonOutline = {
        ...rawSermon,
        id: baseSermonMeta?.id || `ofc-serm-${Date.now()}`,
        theme: rawSermon.theme || theme,
        estimatedMinutes: durationMinutes,
        isCustom: true,
        sourceType: 'generated',
        collectionId: selectedCollectionId || undefined,
        updatedAt: new Date().toISOString().slice(0, 10),
      };

      const apiReport = data.enrichmentReport || {};
      const report: DraftEnrichmentReport = {
        preservedReferences: Array.isArray(apiReport.preservedReferences)
          ? apiReport.preservedReferences
          : ctx.citedReferences,
        addedReferences: Array.isArray(apiReport.addedReferences)
          ? apiReport.addedReferences
          : ctx.additionalDatabaseRefs,
        improvementsSummary: Array.isArray(apiReport.improvementsSummary)
          ? apiReport.improvementsSummary
          : [],
        structureRationale:
          typeof apiReport.structureRationale === 'string' ? apiReport.structureRationale : '',
        consultedSources: ctx.sourceLabels,
      };

      // Deliver the enriched & organized sermon DIRECTLY inside the exact same Word editor sheet!
      const formattedHtml = sermonOutlineToEditorHtml(organizedSermon);
      setEditorHtml(formattedHtml);
      setDocumentTitle(organizedSermon.title);
      setBaseSermonMeta(organizedSermon);
      setEnrichmentReport(report);
      setLastModeUsed('ai');
      setShowReportDrawer(true);
      setSavedOfflineId(null);
      onNotify(
        'Ministração organizada e enriquecida entregue no editor! Continue editando ou salve offline.'
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao organizar o texto. Você pode alternar para o modo 100% Offline.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRestorePreviousDraft = () => {
    if (previousDraftHtml === null) return;
    setEditorHtml(previousDraftHtml);
    setPreviousDraftHtml(null);
    setEnrichmentReport(null);
    setSavedOfflineId(null);
    onNotify('Rascunho anterior restaurado no editor.');
  };

  const handleSaveOffline = () => {
    if (plainText.trim().length < 10) {
      onNotify('Escreva o conteúdo da ministração antes de salvar.');
      return;
    }
    const sermonToSave = buildLiveSermon();
    onSaveSermon(sermonToSave);
    setBaseSermonMeta(sermonToSave);
    setSavedOfflineId(sermonToSave.id);
    onNotify('Ministração salva offline em "Ministrações Geradas" e nos seus Esboços.');
  };

  const handleOpenPulpit = () => {
    if (plainText.trim().length < 10) {
      onNotify('Escreva o conteúdo da ministração antes de abrir o Modo Púlpito.');
      return;
    }
    const sermon = buildLiveSermon();
    onOpenSermon(sermon);
  };

  const handleOpenPdfPrint = () => {
    if (plainText.trim().length < 10) {
      onNotify('Escreva o conteúdo da ministração antes de gerar o PDF.');
      return;
    }
    const sermon = buildLiveSermon();
    onPrintDocument(buildSermonPrintDoc(sermon));
  };

  const handleClearDocument = () => {
    setEditorHtml('');
    setDocumentTitle('');
    setPreviousDraftHtml(null);
    setEnrichmentReport(null);
    setBaseSermonMeta(null);
    setSavedOfflineId(null);
    setErrorMsg(null);
    setDocumentRevision((r) => r + 1);
  };

  const handleNewDocument = () => {
    setNewDocTitle('');
    setNewDocTemplate('blank');
    setNewDocTheme(theme);
    setNewDocOccasion(occasion);
    setSaveCurrentBeforeNew(plainText.trim().length >= 15 && !savedOfflineId);
    setShowNewDocModal(true);
  };

  const handleConfirmNewDocument = (e: React.FormEvent) => {
    e.preventDefault();

    // Optionally save the current draft to library before clearing
    if (saveCurrentBeforeNew && plainText.trim().length >= 10) {
      const currentSermon = buildLiveSermon();
      onSaveSermon(currentSermon);
    }

    const chosenTitle = newDocTitle.trim();
    let initialHtml = '';
    if (newDocTemplate === 'homiletic') {
      initialHtml = chosenTitle
        ? BLANK_STRUCTURE_HTML.replace('<h1>Título da Ministração</h1>', `<h1>${chosenTitle}</h1>`)
        : BLANK_STRUCTURE_HTML;
    } else if (newDocTemplate === 'expository') {
      initialHtml = chosenTitle
        ? EXPOSITORY_STRUCTURE_HTML.replace(
            '<h1>Título da Exposição Bíblica</h1>',
            `<h1>${chosenTitle}</h1>`
          )
        : EXPOSITORY_STRUCTURE_HTML;
    } else {
      initialHtml = chosenTitle ? `<h1>${chosenTitle}</h1><p><br></p>` : '';
    }

    setDocumentTitle(chosenTitle);
    setTheme(newDocTheme);
    setOccasion(newDocOccasion);
    setSubtheme('');
    setEditorHtml(initialHtml);
    setPreviousDraftHtml(null);
    setEnrichmentReport(null);
    setBaseSermonMeta(null);
    setSavedOfflineId(null);
    setErrorMsg(null);
    setDocumentRevision((r) => r + 1);
    setShowNewDocModal(false);

    onNotify(
      saveCurrentBeforeNew && plainText.trim().length >= 10
        ? 'Rascunho anterior salvo na biblioteca e novo documento aberto!'
        : 'Novo documento aberto na Oficina do Pregador!'
    );
  };

  const handleImportFileFromComputer = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const baseName = file.name.replace(/\.(doc|docx|html|htm|txt|md)$/i, '').replace(/_/g, ' ');
      let extractedHtml = '';

      if (/\.(html|htm|doc)$/i.test(file.name) || text.includes('<body') || text.includes('<p')) {
        const bodyMatch = text.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        extractedHtml = bodyMatch ? bodyMatch[1].trim() : text;
      } else {
        const paragraphs = text
          .split(/\r?\n\r?\n|\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => `<p>${line.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`)
          .join('');
        extractedHtml = paragraphs || `<p>${text}</p>`;
      }

      setDocumentTitle(baseName || 'Ministração Importada');
      setEditorHtml(extractedHtml);
      setPreviousDraftHtml(null);
      setEnrichmentReport(null);
      setBaseSermonMeta(null);
      setSavedOfflineId(null);
      setErrorMsg(null);
      setDocumentRevision((r) => r + 1);
      setShowNewDocModal(false);
      onNotify(`Arquivo "${file.name}" aberto no editor com sucesso!`);
    } catch {
      onNotify('Não foi possível ler o arquivo selecionado.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSaveAs = () => {
    const suggestedTitle = documentTitle.trim() || 'Nova Ministração';
    const suggestedFile = sanitizeFileName(
      documentTitle.trim() || `Ministracao_${new Date().toISOString().slice(0, 10)}`
    );
    setSaveAsTitle(suggestedTitle);
    setSaveAsFileName(suggestedFile);
    setSaveAsFormat('doc');
    setSaveAsAlsoLibrary(true);
    setShowSaveAsModal(true);
  };

  const handleConfirmSaveAs = (e: React.FormEvent) => {
    e.preventDefault();

    const finalTitle = saveAsTitle.trim() || documentTitle.trim() || 'Ministração Sem Título';
    if (finalTitle !== documentTitle) {
      setDocumentTitle(finalTitle);
    }

    const baseFileName = sanitizeFileName(saveAsFileName || finalTitle).replace(
      /\.(doc|html|txt)$/i,
      ''
    );
    const extension = saveAsFormat;
    const fullFileName = `${baseFileName}.${extension}`;
    const currentDateFormatted = new Date().toLocaleDateString('pt-BR');
    const bodyHtml =
      editorHtml && editorHtml.trim().length > 0
        ? editorHtml
        : `<h1>${finalTitle}</h1><p>${plainText || 'Documento criado na Oficina do Pregador.'}</p>`;

    let blob: Blob;

    if (saveAsFormat === 'doc') {
      // Microsoft Word compatible HTML-DOC with full A4 page settings & editorial typography
      const wordDocHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
xmlns:w="urn:schemas-microsoft-com:office:word"
xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8">
  <title>${finalTitle}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page {
      size: 21cm 29.7cm;
      margin: 2.5cm 2.5cm 2.5cm 2.5cm;
    }
    body {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 12pt;
      line-height: 1.65;
      color: #1C1917;
    }
    .doc-meta {
      font-family: Arial, sans-serif;
      font-size: 9.5pt;
      color: #57534E;
      border-bottom: 1px solid #D6D3CD;
      padding-bottom: 8pt;
      margin-bottom: 18pt;
    }
    h1 {
      font-size: 20pt;
      color: #1E3A5F;
      margin-top: 0;
      margin-bottom: 10pt;
    }
    h2 {
      font-size: 14pt;
      color: #1E3A5F;
      border-bottom: 1px solid #E5E0D8;
      padding-bottom: 4pt;
      margin-top: 18pt;
      margin-bottom: 8pt;
    }
    h3 {
      font-size: 12.5pt;
      color: #292524;
      margin-top: 14pt;
      margin-bottom: 6pt;
    }
    p {
      margin-top: 0;
      margin-bottom: 10pt;
      text-align: justify;
    }
    blockquote {
      margin: 14pt 0;
      padding: 10pt 14pt;
      background-color: #F7F5F0;
      border-left: 4px solid #1E3A5F;
      font-style: italic;
    }
    ul, ol {
      margin-bottom: 10pt;
    }
    li {
      margin-bottom: 4pt;
    }
  </style>
</head>
<body>
  <div class="doc-meta">
    <strong>PÚLPITO &amp; PALAVRA — OFICINA DO PREGADOR</strong><br/>
    <strong>Preletor / Autoria:</strong> ${formatPreacherFullCitation(activeUser)}<br/>
    Tema: ${theme}${subtheme ? ` (${subtheme})` : ''} &nbsp;|&nbsp; Ocasião: ${occasion} &nbsp;|&nbsp; Duração: ${durationMinutes} min &nbsp;|&nbsp; Data: ${currentDateFormatted}
  </div>
  ${bodyHtml.includes('<h1') ? '' : `<h1>${finalTitle}</h1>`}
  ${bodyHtml}
</body>
</html>`;
      blob = new Blob(['\ufeff', wordDocHtml], {
        type: 'application/msword;charset=utf-8',
      });
    } else if (saveAsFormat === 'html') {
      const standaloneHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${finalTitle}</title>
  <style>
    body {
      font-family: Georgia, "Times New Roman", serif;
      background: #F4F1EA;
      color: #1C1917;
      margin: 0;
      padding: 32px 16px;
      line-height: 1.75;
    }
    .page {
      max-width: 780px;
      margin: 0 auto;
      background: #FFFFFF;
      padding: 48px 56px;
      border: 1px solid #E2DDD3;
      box-shadow: 0 8px 28px rgba(0,0,0,0.06);
    }
    .meta {
      font-family: system-ui, sans-serif;
      font-size: 12px;
      color: #57534E;
      border-bottom: 1px solid #E5E0D8;
      padding-bottom: 12px;
      margin-bottom: 24px;
    }
    h1 { color: #1E3A5F; font-size: 28px; margin-top: 0; }
    h2 { color: #1E3A5F; font-size: 20px; border-bottom: 1px solid #E5E0D8; padding-bottom: 6px; margin-top: 28px; }
    blockquote { background: #F7F5F0; border-left: 4px solid #1E3A5F; margin: 20px 0; padding: 14px 18px; font-style: italic; }
  </style>
</head>
<body>
  <article class="page">
    <div class="meta">
      <strong>Púlpito &amp; Palavra · Oficina do Pregador</strong><br>
      <strong>Preletor / Autoria:</strong> ${formatPreacherFullCitation(activeUser)}<br>
      Tema: ${theme} · Ocasião: ${occasion} · Duração estimada: ${durationMinutes} min · Data: ${currentDateFormatted}
    </div>
    ${bodyHtml.includes('<h1') ? '' : `<h1>${finalTitle}</h1>`}
    ${bodyHtml}
  </article>
</body>
</html>`;
      blob = new Blob([standaloneHtml], { type: 'text/html;charset=utf-8' });
    } else {
      const plainBody = plainText.trim() || 'Documento sem conteúdo.';
      const txtContent = [
        '================================================================',
        `TÍTULO: ${finalTitle.toUpperCase()}`,
        '================================================================',
        `Preletor / Autoria: ${formatPreacherFullCitation(activeUser)}`,
        `Tema: ${theme}${subtheme ? ` (${subtheme})` : ''}`,
        `Ocasião: ${occasion}`,
        `Duração Estimada: ${durationMinutes} min`,
        `Data: ${currentDateFormatted}`,
        detectedRefs.length > 0 ? `Referências Bíblicas: ${detectedRefs.join(', ')}` : '',
        '----------------------------------------------------------------',
        '',
        plainBody,
        '',
        '----------------------------------------------------------------',
        `Autoria Ministerial: ${formatPreacherFullCitation(activeUser)} — Púlpito & Palavra`,
      ]
        .filter((line) => line !== undefined)
        .join('\r\n');
      blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
    }

    // Trigger direct browser file download to the user's computer
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fullFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    // Also save to the system library & cloud database if checked
    if (saveAsAlsoLibrary) {
      const sermonToSave = extractSermonFromEditorHtml(bodyHtml, baseSermonMeta, {
        documentTitle: finalTitle,
        theme,
        durationMinutes,
        collectionId: selectedCollectionId || undefined,
      });
      onSaveSermon(sermonToSave);
      setBaseSermonMeta(sermonToSave);
      setSavedOfflineId(sermonToSave.id);
    }

    setShowSaveAsModal(false);
    onNotify(
      saveAsAlsoLibrary
        ? `Arquivo "${fullFileName}" baixado no computador e salvo na sua Biblioteca!`
        : `Arquivo "${fullFileName}" salvo no computador com sucesso!`
    );
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-[#FAF8F5] dark:bg-[#121417] overflow-hidden'
          : 'space-y-4'
      }
    >
      {/* Hidden File Input for Opening Saved Documents from Computer */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".doc,.html,.htm,.txt,.md"
        onChange={handleImportFileFromComputer}
        className="hidden"
      />

      {/* TOP DOCUMENT COMMAND BAR (WORD STUDIO HEADER) */}
      <div
        className={`border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#16191E] p-4 space-y-3.5 ${
          isFullscreen ? 'shrink-0 rounded-none border-x-0 border-t-0' : 'rounded-xl'
        }`}
      >
        {/* Row 1: Editable Title + Primary Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <input
              type="text"
              value={documentTitle}
              onChange={(e) => {
                setDocumentTitle(e.target.value);
                if (savedOfflineId) setSavedOfflineId(null);
              }}
              placeholder="Título da Ministração (sem título)"
              aria-label="Título do documento da ministração"
              className="w-full font-editorial text-xl sm:text-2xl font-semibold text-stone-900 dark:text-stone-100 bg-transparent border-b border-transparent focus:border-[#1E3A5F] dark:focus:border-[#D4A359] focus:outline-none pb-0.5 placeholder:text-stone-400 dark:placeholder:text-stone-500"
            />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-500 dark:text-stone-400">
              {activeUser && (
                <>
                  <span className="font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                    Preletor / Autoria: {formatPreacherDisplayName(activeUser)}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>Oficina do Pregador</span>
              <span aria-hidden="true">·</span>
              <span>{theme}</span>
              <span aria-hidden="true">·</span>
              <span>{occasion}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{durationMinutes} min</span>
              <span aria-hidden="true">·</span>
              <span>
                Base: {offlineBibleVersesCount > 0 ? 'Bíblia 100% Offline' : 'Acervo Bíblico'},{' '}
                {offlineCommentaries.length} comentários, {knowledgeModules.length} PDF
                {knowledgeModules.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleNewDocument}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap shadow-2xs"
              title="Abrir um novo documento em branco ou com modelo homilético"
            >
              <FilePlus className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
              Novo
            </button>

            <button
              type="button"
              onClick={handleSaveAs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap shadow-2xs"
              title="Dar nome ao arquivo e salvar no computador (.doc, .html ou .txt)"
            >
              <Download className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
              Salvar Como...
            </button>

            <button
              type="button"
              onClick={handleOrganizeInPlace}
              disabled={loading || plainText.trim().length < 25}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Organizando...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Organizar e Enriquecer Ministração
                </>
              )}
            </button>

            {previousDraftHtml !== null && (
              <button
                type="button"
                onClick={handleRestorePreviousDraft}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
                title="Voltar para o rascunho exatamente como estava antes da organização"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar Rascunho
              </button>
            )}

            {savedOfflineId ? (
              <button
                type="button"
                onClick={onOpenPersonalGenerated}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Salvo Offline
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSaveOffline}
                disabled={plainText.trim().length < 10}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                Salvar Offline
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenPulpit}
              disabled={plainText.trim().length < 10}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Modo Púlpito
            </button>

            <button
              type="button"
              onClick={handleOpenPdfPrint}
              disabled={plainText.trim().length < 10}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A5F]/40 dark:border-[#D4A359]/50 bg-[#FAF8F5] dark:bg-[#121417] px-3 py-2 text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              PDF / Imprimir
            </button>
          </div>
        </div>

        {/* Row 2: Compact Ministerial Settings Strip (Theme, Level, Mode, Advanced) */}
        <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-end gap-3">
          <div className="w-40 sm:w-44">
            <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
              Temática Principal
            </label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as SermonTheme)}
              className="w-full h-8 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-2.5 text-xs text-stone-900 dark:text-stone-100"
            >
              {SERMON_THEMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[170px] max-w-xs">
            <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
              Enfoque / Subtema (opcional)
            </label>
            <input
              type="text"
              value={subtheme}
              onChange={(e) => setSubtheme(e.target.value)}
              placeholder="Ex.: Fé firme nas provações"
              className="w-full h-8 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-2.5 text-xs text-stone-900 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
              Nível de Enriquecimento
            </label>
            <div className="inline-flex h-8 items-center rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-[#FAF8F5] dark:bg-[#121417]">
              {(
                [
                  { id: 'polir', label: 'Polir' },
                  { id: 'enriquecer', label: 'Enriquecer' },
                  { id: 'aprofundar', label: 'Aprofundar' },
                ] as const
              ).map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setEnrichmentLevel(lvl.id)}
                  className={`h-full px-2.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    enrichmentLevel === lvl.id
                      ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
              Processamento
            </label>
            <div className="inline-flex h-8 items-center rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-[#FAF8F5] dark:bg-[#121417]">
              <button
                type="button"
                onClick={() => setGenerationMode('ai')}
                disabled={!isOnline}
                className={`h-full px-2.5 rounded text-xs font-medium whitespace-nowrap ${
                  generationMode === 'ai' && isOnline
                    ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                    : 'text-stone-600 dark:text-stone-400 disabled:opacity-40'
                }`}
              >
                IA + Base
              </button>
              <button
                type="button"
                onClick={() => setGenerationMode('offline')}
                className={`h-full px-2.5 rounded text-xs font-medium whitespace-nowrap ${
                  generationMode === 'offline' || !isOnline
                    ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                100% Offline
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setShowAdvancedBar((v) => !v)}
              className={`inline-flex items-center gap-1.5 h-8 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap ${
                showAdvancedBar
                  ? 'border-[#1E3A5F] dark:border-[#D4A359] text-[#1E3A5F] dark:text-[#D4A359] bg-[#FAF8F5] dark:bg-[#121417]'
                  : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Opções &amp; PDFs
              {showAdvancedBar ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {plainText.length > 0 && (
              <button
                type="button"
                onClick={handleClearDocument}
                className="inline-flex items-center gap-1 h-8 rounded-lg border border-stone-200 dark:border-stone-700 px-2.5 text-xs text-stone-500 hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap"
                title="Limpar folha do documento"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Advanced Options (Occasion, Duration, Collection, Local PDF Modules) */}
        {showAdvancedBar && (
          <div className="pt-3 border-t border-stone-200 dark:border-stone-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#FAF8F5] dark:bg-[#121417] -mx-4 px-4 pb-3 -mb-4 rounded-b-xl">
            <div>
              <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
                Ocasião do Culto
              </label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full h-8 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#16191E] px-2.5 text-xs text-stone-900 dark:text-stone-100"
              >
                {OCCASIONS.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
                Duração Estimada (min)
              </label>
              <input
                type="number"
                min={10}
                max={120}
                step={5}
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Math.max(10, Math.min(120, Number(e.target.value) || 40)))
                }
                className="w-full h-8 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#16191E] px-2.5 text-xs font-mono tabular-nums text-stone-900 dark:text-stone-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
                Salvar na Coletânea
              </label>
              <select
                value={selectedCollectionId}
                onChange={(e) => setSelectedCollectionId(e.target.value)}
                className="w-full h-8 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#16191E] px-2.5 text-xs text-stone-900 dark:text-stone-100"
              >
                <option value="">Sem coletânea</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                  Módulos PDF da Base Local
                </span>
                <button
                  type="button"
                  onClick={onOpenOfflineBase}
                  className="inline-flex items-center gap-1 text-[11px] text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                >
                  <Database className="w-3 h-3" />
                  Gerenciar
                </button>
              </div>
              {knowledgeModules.length === 0 ? (
                <div className="text-[11px] text-stone-500 dark:text-stone-400 py-1">
                  Nenhum PDF importado ainda.
                </div>
              ) : (
                <div className="max-h-20 overflow-y-auto rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#16191E] p-1.5 space-y-1">
                  {knowledgeModules.map((mod) => (
                    <label
                      key={mod.id}
                      className="flex items-center gap-1.5 text-[11px] text-stone-700 dark:text-stone-300 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedModuleIds.includes(mod.id)}
                        onChange={() => toggleModuleSelection(mod.id)}
                        className="h-3.5 w-3.5 rounded accent-[#1E3A5F] dark:accent-[#D4A359]"
                      />
                      <span className="truncate">{mod.title}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {!isOnline && (
          <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>
              Sem conexão: ao clicar em &ldquo;Organizar e Enriquecer Ministração&rdquo;, o motor
              100% Offline será utilizado automaticamente.
            </span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs text-red-700 dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}
      </div>

      {/* FULL-WIDTH MICROSOFT WORD-STYLE EDITOR CANVAS (IN-PLACE TRANSFORMATION) */}
      <WordSermonEditor
        html={editorHtml}
        documentRevision={documentRevision}
        onChangeHtml={(nextHtml) => {
          setEditorHtml(nextHtml);
          if (savedOfflineId) setSavedOfflineId(null);
          if (errorMsg) setErrorMsg(null);
        }}
        isProcessing={loading}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => setIsFullscreen((v) => !v)}
        onNewDocument={handleNewDocument}
        onSaveAs={handleSaveAs}
        onInsertQuickTemplate={() => {
          setEditorHtml(BLANK_STRUCTURE_HTML);
          if (!documentTitle.trim()) setDocumentTitle('Nova Ministração');
          setDocumentRevision((r) => r + 1);
          onNotify('Estrutura homilética inserida na folha do editor.');
        }}
        onLoadExample={() => {
          setEditorHtml(EXAMPLE_DRAFT_HTML);
          setDocumentTitle('Permanecendo Firmes nas Tempestades da Vida');
          setTheme('Fé');
          setSubtheme('Perseverança nas provações');
          setErrorMsg(null);
          setDocumentRevision((r) => r + 1);
          onNotify('Rascunho de exemplo carregado. Clique em "Organizar e Enriquecer Ministração".');
        }}
      />

      {/* WORD-STYLE STATUS BAR & LIVE CLICKABLE BIBLICAL REFERENCES */}
      <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#16191E] px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-[11px]">
            <span>
              {wordCount} {wordCount === 1 ? 'palavra' : 'palavras'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{plainText.length} caracteres</span>
            <span aria-hidden="true">·</span>
            <span>Leitura ~{estimatedReadMin} min</span>
            <span aria-hidden="true">·</span>
            <span>
              {detectedRefs.length}{' '}
              {detectedRefs.length === 1 ? 'referência bíblica' : 'referências bíblicas'}
            </span>
          </div>

          <div className="text-[11px] text-stone-500 dark:text-stone-400">
            Rascunho salvo automaticamente neste dispositivo
          </div>
        </div>

        {/* Clickable References Detected Live in the Word Sheet */}
        {detectedRefs.length > 0 && (
          <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">
              Referências no documento (clique para ler):
            </span>
            {detectedRefs.map((ref) => (
              <VerseRefButton
                key={ref}
                reference={ref}
                onOpenVerse={onOpenVerse}
                className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
              />
            ))}
          </div>
        )}
      </div>

      {/* COLLAPSIBLE ENRICHMENT REPORT (APPEARS BELOW EDITOR AFTER TRANSFORMATION) */}
      {enrichmentReport && (
        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F7F5F0] dark:bg-[#1A1D22] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowReportDrawer((v) => !v)}
            className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-stone-200/40 dark:hover:bg-stone-800/40 transition-colors"
          >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                Relatório do Enriquecimento ({lastModeUsed === 'ai' ? 'IA + Base Local' : '100% Offline'})
              </span>
              <span className="text-[11px] font-mono tabular-nums text-stone-500 dark:text-stone-400">
                {enrichmentReport.preservedReferences.length} preservadas ·{' '}
                {enrichmentReport.addedReferences.length} acrescentadas da base
              </span>
            </div>
            {showReportDrawer ? (
              <ChevronUp className="w-4 h-4 text-stone-500 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" />
            )}
          </button>

          {showReportDrawer && (
            <div className="px-5 pb-4 pt-1 border-t border-stone-200 dark:border-stone-700 space-y-3.5">
              {enrichmentReport.structureRationale && (
                <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                  {enrichmentReport.structureRationale}
                </p>
              )}

              {enrichmentReport.improvementsSummary.length > 0 && (
                <ul className="space-y-1 text-xs text-stone-700 dark:text-stone-300 list-disc pl-4">
                  {enrichmentReport.improvementsSummary.map((imp, idx) => (
                    <li key={idx}>{imp}</li>
                  ))}
                </ul>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-stone-200 dark:border-stone-700">
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                    Referências citadas preservadas
                  </div>
                  {enrichmentReport.preservedReferences.length > 0 ? (
                    <div className="flex flex-wrap gap-x-2.5 gap-y-1">
                      {enrichmentReport.preservedReferences.map((ref) => (
                        <VerseRefButton
                          key={ref}
                          reference={ref}
                          onOpenVerse={onOpenVerse}
                          className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-stone-500 dark:text-stone-400">
                      Definidas automaticamente conforme a temática.
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                    Novas referências acrescentadas da base local
                  </div>
                  {enrichmentReport.addedReferences.length > 0 ? (
                    <div className="flex flex-wrap gap-x-2.5 gap-y-1">
                      {enrichmentReport.addedReferences.map((ref) => (
                        <VerseRefButton
                          key={ref}
                          reference={ref}
                          onOpenVerse={onOpenVerse}
                          className="text-xs font-medium text-[#854D0E] dark:text-[#D4A359] hover:underline"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-stone-500 dark:text-stone-400">
                      Mantidas as referências originais.
                    </div>
                  )}
                </div>
              </div>

              {enrichmentReport.consultedSources.length > 0 && (
                <div className="pt-2 border-t border-stone-200 dark:border-stone-700 text-[11px] text-stone-500 dark:text-stone-400">
                  <strong className="text-stone-700 dark:text-stone-300">Fontes consultadas:</strong>{' '}
                  {enrichmentReport.consultedSources.join(' · ')}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* MODAL PROFISSIONAL: NOVO DOCUMENTO */}
      {showNewDocModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-new-doc-title"
        >
          <div className="w-full max-w-xl rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#16191E] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#1E3A5F]/10 dark:bg-[#D4A359]/15 flex items-center justify-center text-[#1E3A5F] dark:text-[#D4A359]">
                  <FilePlus className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="modal-new-doc-title"
                    className="font-editorial text-lg font-semibold text-stone-900 dark:text-stone-100"
                  >
                    Novo Documento na Oficina
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Escolha o formato inicial da folha ou abra um arquivo salvo do computador
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowNewDocModal(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
                aria-label="Fechar janela"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmNewDocument} className="p-6 space-y-5">
              {/* Template Selector Cards */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-2">
                  1. Escolha o Modelo da Folha
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'blank',
                        title: 'Folha em Branco',
                        desc: 'Folha A4 limpa para redigir livremente do zero.',
                      },
                      {
                        id: 'homiletic',
                        title: 'Estrutura Homilética',
                        desc: 'Com Introdução, Tópicos 1 e 2, Aplicação e Conclusão.',
                      },
                      {
                        id: 'expository',
                        title: 'Exposição Bíblica',
                        desc: 'Com Contexto Histórico, Exegese, Doutrina e Apelo.',
                      },
                    ] as const
                  ).map((tpl) => {
                    const active = newDocTemplate === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setNewDocTemplate(tpl.id)}
                        className={`text-left rounded-xl border p-3 transition-all ${
                          active
                            ? 'border-[#1E3A5F] dark:border-[#D4A359] bg-[#1E3A5F]/5 dark:bg-[#D4A359]/10 ring-1 ring-[#1E3A5F] dark:ring-[#D4A359]'
                            : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-[#FAF8F5]/60 dark:bg-[#121417]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                            {tpl.title}
                          </span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                          {tpl.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Document Title + Theme & Occasion */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    2. Título da Nova Ministração (opcional)
                  </label>
                  <input
                    type="text"
                    value={newDocTitle}
                    onChange={(e) => setNewDocTitle(e.target.value)}
                    placeholder="Ex.: O Poder da Oração em Tempos de Crise (ou deixe em branco)"
                    autoFocus
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] dark:focus:ring-[#D4A359]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-400 mb-1">
                      Temática Principal
                    </label>
                    <select
                      value={newDocTheme}
                      onChange={(e) => setNewDocTheme(e.target.value as SermonTheme)}
                      className="w-full h-9 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-2.5 text-xs text-stone-900 dark:text-stone-100"
                    >
                      {SERMON_THEMES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-400 mb-1">
                      Ocasião do Culto
                    </label>
                    <select
                      value={newDocOccasion}
                      onChange={(e) => setNewDocOccasion(e.target.value)}
                      className="w-full h-9 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-2.5 text-xs text-stone-900 dark:text-stone-100"
                    >
                      {OCCASIONS.map((occ) => (
                        <option key={occ} value={occ}>
                          {occ}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Safeguard if there is text in the current editor */}
              {plainText.trim().length >= 10 && (
                <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveCurrentBeforeNew}
                    onChange={(e) => setSaveCurrentBeforeNew(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[#1E3A5F] dark:accent-[#D4A359]"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-stone-900 dark:text-stone-100 block">
                      Salvar o documento atual na minha Biblioteca antes de abrir o novo
                    </span>
                    <span className="text-stone-600 dark:text-stone-400">
                      Garante que o texto atual ({wordCount} palavras) fique guardado em Meus
                      Esboços e na Nuvem.
                    </span>
                  </div>
                </label>
              )}

              {/* Option to Open an Existing File from Computer */}
              <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
                  Abrir Arquivo do Computador (.doc, .html, .txt)
                </button>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewDocModal(false)}
                    className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90"
                  >
                    <FilePlus className="w-3.5 h-3.5" />
                    Abrir Novo Documento
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PROFISSIONAL: SALVAR COMO (SALVAR NO COMPUTADOR E NA BIBLIOTECA) */}
      {showSaveAsModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-save-as-title"
        >
          <div className="w-full max-w-xl rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#16191E] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#1E3A5F]/10 dark:bg-[#D4A359]/15 flex items-center justify-center text-[#1E3A5F] dark:text-[#D4A359]">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="modal-save-as-title"
                    className="font-editorial text-lg font-semibold text-stone-900 dark:text-stone-100"
                  >
                    Salvar Como — Salvar no Computador
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Defina o nome do arquivo, escolha o formato e baixe diretamente no seu computador
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveAsModal(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
                aria-label="Fechar janela"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSaveAs} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Nome do Arquivo para Salvar no Computador *
                  </label>
                  <div className="flex items-center rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] overflow-hidden focus-within:ring-2 focus-within:ring-[#1E3A5F] dark:focus-within:ring-[#D4A359]">
                    <input
                      type="text"
                      required
                      value={saveAsFileName}
                      onChange={(e) => setSaveAsFileName(e.target.value)}
                      placeholder="Ex.: Ministracao_Domingo_Fe"
                      autoFocus
                      className="w-full bg-transparent px-3.5 py-2.5 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none"
                    />
                    <span className="px-3 py-2.5 bg-stone-200/70 dark:bg-stone-800 text-xs font-mono font-semibold text-stone-700 dark:text-stone-300 select-none">
                      .{saveAsFormat}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                    Arquivo final:{' '}
                    <strong className="font-mono text-stone-800 dark:text-stone-200">
                      {sanitizeFileName(saveAsFileName || saveAsTitle || 'Ministracao').replace(
                        /\.(doc|html|txt)$/i,
                        ''
                      )}
                      .{saveAsFormat}
                    </strong>
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Título Interno da Ministração
                  </label>
                  <input
                    type="text"
                    value={saveAsTitle}
                    onChange={(e) => setSaveAsTitle(e.target.value)}
                    placeholder="Título exibido no cabeçalho do documento"
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] dark:focus:ring-[#D4A359]"
                  />
                </div>
              </div>

              {/* File Format Selection */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-2">
                  Formato do Arquivo
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'doc',
                        title: 'Microsoft Word (.doc)',
                        desc: 'Abre direto no Word, LibreOffice e Google Docs com formatação A4.',
                        icon: FileText,
                      },
                      {
                        id: 'html',
                        title: 'Página Formatada (.html)',
                        desc: 'Documento web completo pronto para abrir em qualquer navegador.',
                        icon: FileCode,
                      },
                      {
                        id: 'txt',
                        title: 'Texto Puro (.txt)',
                        desc: 'Texto limpo estruturado para Bloco de Notas e leitores simples.',
                        icon: FileDown,
                      },
                    ] as const
                  ).map((fmt) => {
                    const active = saveAsFormat === fmt.id;
                    const Icon = fmt.icon;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setSaveAsFormat(fmt.id)}
                        className={`text-left rounded-xl border p-3 transition-all ${
                          active
                            ? 'border-[#1E3A5F] dark:border-[#D4A359] bg-[#1E3A5F]/5 dark:bg-[#D4A359]/10 ring-1 ring-[#1E3A5F] dark:ring-[#D4A359]'
                            : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-[#FAF8F5]/60 dark:bg-[#121417]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-900 dark:text-stone-100">
                            <Icon className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
                            {fmt.title}
                          </span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                          {fmt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Also Save to Library & Cloud Option */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-3.5 space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveAsAlsoLibrary}
                    onChange={(e) => setSaveAsAlsoLibrary(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[#1E3A5F] dark:accent-[#D4A359]"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-stone-900 dark:text-stone-100 block">
                      Salvar também na Biblioteca do Sistema e no Banco em Nuvem
                    </span>
                    <span className="text-stone-500 dark:text-stone-400">
                      Além de baixar o arquivo no seu computador, mantém a ministração salva em
                      &ldquo;Meus Esboços&rdquo; para usar no Modo Púlpito e na Agenda.
                    </span>
                  </div>
                </label>

                {saveAsAlsoLibrary && collections.length > 0 && (
                  <div className="pl-6">
                    <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-400 mb-1">
                      Vincular à Coletânea (opcional)
                    </label>
                    <select
                      value={selectedCollectionId}
                      onChange={(e) => setSelectedCollectionId(e.target.value)}
                      className="w-full h-8 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#16191E] px-2.5 text-xs text-stone-900 dark:text-stone-100"
                    >
                      <option value="">Sem coletânea específica</option>
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowSaveAsModal(false);
                    handleOpenPdfPrint();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
                  Gerar PDF / Imprimir
                </button>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setShowSaveAsModal(false)}
                    className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Salvar no Computador
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
