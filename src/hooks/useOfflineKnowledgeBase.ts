import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CommentaryEntry,
  KnowledgeModule,
  KnowledgeModuleCategory,
  OfflineBibleBook,
  OfflineDatabaseMeta,
} from '../types';
import {
  clearOfflineBible,
  DEFAULT_OFFLINE_META,
  deleteKnowledgeModule,
  deleteOfflineCommentariesByPrefix,
  estimateOfflineStorageMB,
  getAllKnowledgeModules,
  getAllOfflineBibleBooks,
  getAllOfflineCommentaries,
  getOfflineMeta,
  saveFullOfflineBible,
  saveKnowledgeModule,
  saveOfflineCommentaries,
  saveOfflineMeta,
} from '../utils/offlineDb';
import {
  buildCommentariesFromKnowledgeModule,
  parsePdfBufferIntoKnowledgeModule,
  parsePlainTextIntoKnowledgeModule,
  PdfParseProgress,
} from '../utils/pdfModuleParser';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

export const WIERSBE_BUILTIN_PDF_URL =
  '/assets/aistudio/Comentario-Biblico-Wiersbe-Novo-Testamento-Conciso_64ec5a1a.pdf';
export const WIERSBE_MODULE_ID = 'kmod-wiersbe-nt-conciso';

export interface SyncStatusState {
  syncingBible: boolean;
  syncingCommentaries: boolean;
  importingPdf: boolean;
  pdfProgress: PdfParseProgress | null;
  error: string | null;
}

export function useOfflineKnowledgeBase(isOnline: boolean, onNotify?: (msg: string) => void) {
  const [meta, setMeta] = useState<OfflineDatabaseMeta>(DEFAULT_OFFLINE_META);
  const [bibleBooks, setBibleBooks] = useState<OfflineBibleBook[]>([]);
  const [knowledgeModules, setKnowledgeModules] = useState<KnowledgeModule[]>([]);
  const [offlineCommentaries, setOfflineCommentaries] = useState<CommentaryEntry[]>([]);
  const [storageMB, setStorageMB] = useState<number>(0);
  const [ready, setReady] = useState(false);

  const [status, setStatus] = useState<SyncStatusState>({
    syncingBible: false,
    syncingCommentaries: false,
    importingPdf: false,
    pdfProgress: null,
    error: null,
  });

  const autoSyncTriggeredRef = useRef(false);

  const refreshAll = useCallback(async () => {
    const [m, books, mods, coms, mb] = await Promise.all([
      getOfflineMeta(),
      getAllOfflineBibleBooks(),
      getAllKnowledgeModules(),
      getAllOfflineCommentaries(),
      estimateOfflineStorageMB(),
    ]);
    setMeta(m);
    setBibleBooks(books);
    setKnowledgeModules(mods);
    setOfflineCommentaries(coms);
    setStorageMB(mb);
    setReady(true);
    return { meta: m, books, mods, coms };
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const downloadFullBibleOnline = useCallback(
    async (version: 'acf' | 'aa' = 'acf', silent = false) => {
      setStatus((prev) => ({ ...prev, syncingBible: true, error: null }));
      try {
        const res = await fetch(`/api/offline-sync/bible?version=${version}`);
        const data = await parseJsonResponseSafe<{
          error?: string;
          books?: OfflineBibleBook[];
          version?: string;
          versionName?: string;
          totalBooks?: number;
          totalVerses?: number;
        }>(res, 'Falha ao baixar a Bíblia completa.');
        if (!res.ok || !Array.isArray(data.books)) {
          throw new Error(data.error || 'Falha ao baixar a Bíblia completa.');
        }

        const resolvedVersion = data.version || version.toUpperCase();
        const resolvedVersionName = data.versionName || resolvedVersion;
        const nextMeta = await saveFullOfflineBible(
          data.books,
          resolvedVersion,
          resolvedVersionName
        );
        setMeta(nextMeta);
        setBibleBooks(data.books);
        setStorageMB(await estimateOfflineStorageMB());
        if (!silent) {
          const totalBooks = data.totalBooks ?? data.books.length;
          const totalVerses = data.totalVerses ?? 0;
          onNotify?.(
            `Bíblia ${resolvedVersionName} salva 100% offline (${totalBooks} livros · ${totalVerses.toLocaleString('pt-BR')} versículos).`
          );
        }
        return true;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Não foi possível baixar a Bíblia offline agora.';
        if (!silent) {
          setStatus((prev) => ({ ...prev, error: msg }));
        }
        return false;
      } finally {
        setStatus((prev) => ({ ...prev, syncingBible: false }));
      }
    },
    [onNotify]
  );

  const downloadCommentariesOnline = useCallback(
    async (silent = false) => {
      setStatus((prev) => ({ ...prev, syncingCommentaries: true, error: null }));
      try {
        const res = await fetch('/api/offline-sync/commentaries');
        const data = await parseJsonResponseSafe<{
          error?: string;
          entries?: CommentaryEntry[];
        }>(res, 'Falha ao baixar o pacote de comentários offline.');
        if (!res.ok) {
          throw new Error(data.error || 'Falha ao baixar o pacote de comentários offline.');
        }
        const entries = (data.entries ?? []) as CommentaryEntry[];
        const nextMeta = await saveOfflineCommentaries(entries, false);
        setMeta(nextMeta);
        setOfflineCommentaries(await getAllOfflineCommentaries());
        setStorageMB(await estimateOfflineStorageMB());
        if (!silent) {
          onNotify?.(`${entries.length} comentários expositivos sincronizados 100% offline.`);
        }
        return true;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Não foi possível sincronizar os comentários.';
        if (!silent) {
          setStatus((prev) => ({ ...prev, error: msg }));
        }
        return false;
      } finally {
        setStatus((prev) => ({ ...prev, syncingCommentaries: false }));
      }
    },
    [onNotify]
  );

  const syncAllOnlineBase = useCallback(
    async (version: 'acf' | 'aa' = 'acf') => {
      const okBible = await downloadFullBibleOnline(version, true);
      const okCom = await downloadCommentariesOnline(true);
      if (okBible && okCom) {
        onNotify?.('Base completa (Bíblia 66 livros + Comentários) baixada e salva 100% offline.');
      } else if (okBible) {
        onNotify?.('Bíblia completa salva offline. Alguns comentários não puderam ser baixados.');
      } else if (okCom) {
        onNotify?.('Comentários salvos offline. Verifique a conexão para baixar a Bíblia.');
      }
    },
    [downloadFullBibleOnline, downloadCommentariesOnline, onNotify]
  );

  // Automatic silent offline download on first online load if enabled and not yet downloaded
  useEffect(() => {
    if (!ready || !isOnline || autoSyncTriggeredRef.current) return;
    if (!meta.autoSyncEnabled) return;

    const needsBible = meta.bibleTotalBooks < 66;
    const needsCommentaries = !meta.commentaryPackSyncedAt;

    if (needsBible || needsCommentaries) {
      autoSyncTriggeredRef.current = true;
      (async () => {
        if (needsBible) {
          await downloadFullBibleOnline('acf', true);
        }
        if (needsCommentaries) {
          await downloadCommentariesOnline(true);
        }
      })();
    }
  }, [
    ready,
    isOnline,
    meta.autoSyncEnabled,
    meta.bibleTotalBooks,
    meta.commentaryPackSyncedAt,
    downloadFullBibleOnline,
    downloadCommentariesOnline,
  ]);

  const setAutoSyncEnabled = useCallback(async (enabled: boolean) => {
    const next = await saveOfflineMeta({ autoSyncEnabled: enabled });
    setMeta(next);
  }, []);

  const removeOfflineBible = useCallback(async () => {
    const next = await clearOfflineBible();
    setMeta(next);
    setBibleBooks([]);
    setStorageMB(await estimateOfflineStorageMB());
    onNotify?.('Texto offline da Bíblia removido do dispositivo.');
  }, [onNotify]);

  const importLocalFileAsModule = useCallback(
    async (params: {
      file: File;
      title: string;
      author: string;
      category: KnowledgeModuleCategory;
    }) => {
      setStatus((prev) => ({ ...prev, importingPdf: true, error: null, pdfProgress: null }));
      try {
        const { file, title, author, category } = params;
        const lowerName = file.name.toLowerCase();
        let created: KnowledgeModule;

        if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
          const buffer = await file.arrayBuffer();
          created = await parsePdfBufferIntoKnowledgeModule({
            data: buffer,
            fileName: file.name,
            title,
            author,
            category,
            sourceType: 'pdf',
            onProgress: (p) => setStatus((prev) => ({ ...prev, pdfProgress: p })),
          });
        } else {
          const text = await file.text();
          created = parsePlainTextIntoKnowledgeModule({
            text,
            fileName: file.name,
            title,
            author,
            category,
            sourceType: lowerName.endsWith('.md') ? 'md' : 'txt',
          });
        }

        await saveKnowledgeModule(created);

        // If category is Comentário Bíblico, also publish structured entries into Commentaries
        if (created.category === 'Comentário Bíblico') {
          const comEntries = buildCommentariesFromKnowledgeModule(created);
          if (comEntries.length > 0) {
            await saveOfflineCommentaries(comEntries, false);
          }
        }

        await refreshAll();
        onNotify?.(
          `Módulo "${created.title}" criado offline com ${created.totalSections} seções pesquisáveis.`
        );
        return created;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Não foi possível processar o arquivo selecionado.';
        setStatus((prev) => ({ ...prev, error: msg }));
        return null;
      } finally {
        setStatus((prev) => ({ ...prev, importingPdf: false, pdfProgress: null }));
      }
    },
    [refreshAll, onNotify]
  );

  const indexBuiltInWiersbePdf = useCallback(async () => {
    setStatus((prev) => ({ ...prev, importingPdf: true, error: null, pdfProgress: null }));
    try {
      const resp = await fetch(WIERSBE_BUILTIN_PDF_URL);
      if (!resp.ok) {
        throw new Error('Arquivo PDF de Wiersbe não encontrado na pasta local da plataforma.');
      }
      const buffer = await resp.arrayBuffer();
      const created = await parsePdfBufferIntoKnowledgeModule({
        data: buffer,
        fileName: 'Comentario-Biblico-Wiersbe-Novo-Testamento-Conciso.pdf',
        title: 'Comentário Bíblico Wiersbe — Novo Testamento Conciso',
        author: 'Warren W. Wiersbe',
        category: 'Comentário Bíblico',
        sourceType: 'builtin-pdf',
        fixedId: WIERSBE_MODULE_ID,
        onProgress: (p) => setStatus((prev) => ({ ...prev, pdfProgress: p })),
      });

      await saveKnowledgeModule(created);
      const comEntries = buildCommentariesFromKnowledgeModule(created);
      if (comEntries.length > 0) {
        await saveOfflineCommentaries(comEntries, false);
      }
      await saveOfflineMeta({ wiersbeIndexed: true });
      await refreshAll();
      onNotify?.(
        `Wiersbe (NT Conciso) indexado 100% offline com ${created.totalSections} módulos de consulta.`
      );
      return created;
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Falha ao indexar o PDF de Wiersbe localmente.';
      setStatus((prev) => ({ ...prev, error: msg }));
      return null;
    } finally {
      setStatus((prev) => ({ ...prev, importingPdf: false, pdfProgress: null }));
    }
  }, [refreshAll, onNotify]);

  const removeKnowledgeModule = useCallback(
    async (moduleId: string) => {
      await deleteKnowledgeModule(moduleId);
      await deleteOfflineCommentariesByPrefix(`modcom-${moduleId}-`);
      if (moduleId === WIERSBE_MODULE_ID) {
        await saveOfflineMeta({ wiersbeIndexed: false });
      }
      await refreshAll();
      onNotify?.('Módulo removido da base offline.');
    },
    [refreshAll, onNotify]
  );

  return {
    ready,
    meta,
    bibleBooks,
    knowledgeModules,
    offlineCommentaries,
    storageMB,
    status,
    downloadFullBibleOnline,
    downloadCommentariesOnline,
    syncAllOnlineBase,
    setAutoSyncEnabled,
    removeOfflineBible,
    importLocalFileAsModule,
    indexBuiltInWiersbePdf,
    removeKnowledgeModule,
    refreshAll,
  };
}
