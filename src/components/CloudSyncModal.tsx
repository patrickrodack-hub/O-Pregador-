import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  Archive,
  CheckCircle2,
  Clock,
  Cloud,
  Database,
  Download,
  FileSpreadsheet,
  HardDrive,
  History,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { auth, db, googleProvider } from '../services/firebaseService';
import {
  BackupSnapshotSummary,
  formatPreacherDisplayName,
  formatPreacherFullCitation,
  PreacherUserProfile,
} from '../types';
import { downloadTextFile } from '../utils/exportHelpers';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  lastSyncedAt: string;
  onExportBackup: () => string;
  onImportBackup: (raw: string, mode?: 'merge' | 'replace') => boolean;
  onNotify: (msg: string) => void;
  activeUser?: PreacherUserProfile | null;
  authToken?: string | null;
  counts?: {
    sermons: number;
    studies: number;
    ebdLessons: number;
    appointments: number;
    notes: number;
    highlights: number;
  };
}

type BackupModalTab = 'computador' | 'servidor' | 'nuvem' | 'sistema-dev';

function slugifyFilePart(input: string): string {
  return (
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'preletor'
  );
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  isOpen,
  onClose,
  lastSyncedAt,
  onExportBackup,
  onImportBackup,
  onNotify,
  activeUser,
  authToken,
  counts,
}) => {
  const [activeTab, setActiveTab] = useState<BackupModalTab>('computador');
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');

  // Local Computer Export filename
  const todayStr = new Date().toISOString().slice(0, 10);
  const defaultFileName = `backup-pulpito-palavra-${slugifyFilePart(
    activeUser?.fullName || activeUser?.username || 'acervo'
  )}-${todayStr}`;
  const [customFileName, setCustomFileName] = useState(defaultFileName);

  // Server Snapshots State
  const [snapshots, setSnapshots] = useState<BackupSnapshotSummary[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [creatingSnapshot, setCreatingSnapshot] = useState(false);
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [autoBackupDaily, setAutoBackupDaily] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`pulpito_auto_backup_${activeUser?.id || 'default'}`) !== 'false';
    } catch {
      return true;
    }
  });

  // Firebase Cloud State
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success'>('idle');

  // Developer Master Backup State
  const [devExporting, setDevExporting] = useState(false);
  const [devRestoring, setDevRestoring] = useState(false);
  const [devRestoreMode, setDevRestoreMode] = useState<'merge' | 'replace'>('merge');

  const localFileInputRef = useRef<HTMLInputElement | null>(null);
  const devFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    setCustomFileName(
      `backup-pulpito-palavra-${slugifyFilePart(
        activeUser?.fullName || activeUser?.username || 'acervo'
      )}-${new Date().toISOString().slice(0, 10)}`
    );
  }, [activeUser?.fullName, activeUser?.username]);

  const fetchServerSnapshots = useCallback(async () => {
    if (!authToken) return;
    setLoadingSnapshots(true);
    try {
      const res = await fetch('/api/user/backups', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (!res.ok) return;
      const data = await parseJsonResponseSafe<{ backups?: BackupSnapshotSummary[] }>(res);
      if (Array.isArray(data?.backups)) {
        setSnapshots(data.backups);
      }
    } catch {
      // Offline fallback
    } finally {
      setLoadingSnapshots(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (isOpen && authToken) {
      fetchServerSnapshots();
    }
  }, [isOpen, authToken, fetchServerSnapshots]);

  // Automatic daily server backup snapshot check when logged in
  useEffect(() => {
    if (!activeUser?.id || !authToken || !autoBackupDaily) return;
    const autoKey = `pulpito_last_auto_bkp_date_${activeUser.id}`;
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(autoKey) === today) return;
    } catch {
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const rawJson = onExportBackup();
        const parsedWorkspace = JSON.parse(rawJson);
        const res = await fetch('/api/user/backups', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            label: `Backup Automático Diário (${new Date().toLocaleDateString('pt-BR')})`,
            trigger: 'auto',
            workspace: parsedWorkspace,
          }),
        });
        if (res.ok) {
          localStorage.setItem(autoKey, today);
        }
      } catch {
        // Ignore offline error
      }
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [activeUser?.id, authToken, autoBackupDaily, onExportBackup]);

  const handleToggleAutoBackup = (enabled: boolean) => {
    setAutoBackupDaily(enabled);
    try {
      localStorage.setItem(
        `pulpito_auto_backup_${activeUser?.id || 'default'}`,
        enabled ? 'true' : 'false'
      );
    } catch {
      // Ignore
    }
    onNotify(
      enabled
        ? 'Backup Automático Diário ativado para sua conta.'
        : 'Backup Automático Diário desativado.'
    );
  };

  const handleDownloadComputerBackup = () => {
    const json = onExportBackup();
    const cleanName = (customFileName.trim() || defaultFileName).replace(/\.json$/i, '');
    downloadTextFile(`${cleanName}.json`, json);
    onNotify(`Backup salvo no computador: ${cleanName}.json`);
  };

  const handleDownloadReadableArchiveDoc = () => {
    try {
      const raw = JSON.parse(onExportBackup());
      const customSermons = Array.isArray(raw.customSermons) ? raw.customSermons : [];
      const customStudies = Array.isArray(raw.customStudies) ? raw.customStudies : [];
      const customEbd = Array.isArray(raw.customEbdLessons) ? raw.customEbdLessons : [];
      const appointments = Array.isArray(raw.appointments) ? raw.appointments : [];
      const notes = Array.isArray(raw.notes) ? raw.notes : [];

      const lines: string[] = [
        '====================================================================',
        'PÚLPITO & PALAVRA — RELATÓRIO E BACKUP LEGÍVEL DO ACERVO MINISTERIAL',
        '====================================================================',
        `Preletor / Autoria: ${formatPreacherFullCitation(activeUser)}`,
        `Data de Emissão do Backup: ${new Date().toLocaleString('pt-BR')}`,
        '--------------------------------------------------------------------',
        '',
        `RESUMO DO ACERVO PESSOAL:`,
        `• Esboços Personalizados / Gerados: ${customSermons.length}`,
        `• Estudos Doutrinários Personalizados: ${customStudies.length}`,
        `• Lições da EBD Personalizadas: ${customEbd.length}`,
        `• Agendamentos Ministeriais: ${appointments.length}`,
        `• Anotações Pastorais: ${notes.length}`,
        '',
      ];

      if (customSermons.length > 0) {
        lines.push('====================================================================');
        lines.push('1. ESBOÇOS E MINISTRAÇÕES DO PRELETOR');
        lines.push('====================================================================');
        for (const s of customSermons) {
          lines.push(`\nTÍTULO: ${s.title}`);
          lines.push(`Texto Base: ${s.baseText} | Tema: ${s.theme}`);
          lines.push(`Preletor / Autoria: ${s.authorName || formatPreacherDisplayName(activeUser)}`);
          lines.push(`Introdução: ${s.introduction || ''}`);
          if (Array.isArray(s.topics)) {
            for (const t of s.topics) {
              lines.push(`  - ${t.title}: ${t.explanation || ''}`);
            }
          }
          lines.push(`Aplicação Prática: ${s.practicalApplication || ''}`);
          lines.push(`Conclusão: ${s.conclusion || ''}`);
          lines.push('--------------------------------------------------------------------');
        }
      }

      if (appointments.length > 0) {
        lines.push('\n====================================================================');
        lines.push('2. AGENDA MINISTERIAL DE PREGAÇÕES');
        lines.push('====================================================================');
        for (const a of appointments) {
          lines.push(
            `\nDATA: ${a.date} às ${a.time} (${String(a.status || '').toUpperCase()})`
          );
          lines.push(`Evento: ${a.eventName} | Tema: ${a.eventTheme}`);
          lines.push(`Igreja: ${a.churchName} | Pastor Presidente: ${a.seniorPastorName}`);
          lines.push(`Líder do Ministério: ${a.ministryLeaderName}`);
          if (a.observations) lines.push(`Observações: ${a.observations}`);
          lines.push('--------------------------------------------------------------------');
        }
      }

      if (notes.length > 0) {
        lines.push('\n====================================================================');
        lines.push('3. ANOTAÇÕES PESSOAIS DE PÚLPITO E GABINETE');
        lines.push('====================================================================');
        for (const n of notes) {
          lines.push(`\n[${n.category}] ${n.title} (${n.updatedAt})`);
          lines.push(n.content);
          lines.push('--------------------------------------------------------------------');
        }
      }

      const cleanName = (customFileName.trim() || defaultFileName).replace(/\.json$/i, '');
      downloadTextFile(`${cleanName}-relatorio-legivel.txt`, lines.join('\n'));
      onNotify('Relatório legível do acervo exportado com sucesso!');
    } catch {
      onNotify('Não foi possível gerar o relatório legível.');
    }
  };

  const handleLocalFileRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result ?? '');
      const ok = onImportBackup(raw, restoreMode);
      if (ok) {
        onNotify(
          restoreMode === 'merge'
            ? 'Backup importado e mesclado ao seu acervo com sucesso!'
            : 'Backup restaurado completamente com sucesso!'
        );
      } else {
        onNotify('Arquivo inválido. Selecione um arquivo .json de backup do Púlpito & Palavra.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCreateServerSnapshot = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!authToken) {
      onNotify('Faça login para criar pontos de restauração no servidor.');
      return;
    }
    setCreatingSnapshot(true);
    try {
      const rawJson = onExportBackup();
      const parsedWorkspace = JSON.parse(rawJson);
      const labelToUse =
        snapshotLabel.trim() ||
        `Backup Manual (${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString(
          'pt-BR',
          { hour: '2-digit', minute: '2-digit' }
        )})`;

      const res = await fetch('/api/user/backups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          label: labelToUse,
          trigger: 'manual',
          workspace: parsedWorkspace,
        }),
      });
      const data = await parseJsonResponseSafe<{
        error?: string;
        backups?: BackupSnapshotSummary[];
      }>(res, 'Erro ao criar ponto de restauração.');
      if (!res.ok) {
        onNotify(data?.error || 'Erro ao criar ponto de restauração.');
        return;
      }
      if (Array.isArray(data?.backups)) {
        setSnapshots(data.backups);
      }
      setSnapshotLabel('');
      onNotify('Ponto de restauração criado com sucesso no servidor!');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Falha de conexão ao criar ponto de restauração.'
      );
    } finally {
      setCreatingSnapshot(false);
    }
  };

  const handleRestoreServerSnapshot = async (snap: BackupSnapshotSummary) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/user/backups/${snap.id}/restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ mode: restoreMode }),
      });
      const data = await parseJsonResponseSafe<{
        error?: string;
        workspace?: Record<string, unknown>;
      }>(res, 'Não foi possível restaurar este ponto.');
      if (!res.ok || !data?.workspace) {
        onNotify(data?.error || 'Não foi possível restaurar este ponto.');
        return;
      }
      const ok = onImportBackup(JSON.stringify(data.workspace), restoreMode);
      if (ok) {
        onNotify(`Ponto "${snap.label}" restaurado com sucesso!`);
      } else {
        onNotify('Erro ao aplicar os dados restaurados.');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Erro de comunicação ao restaurar backup.'
      );
    }
  };

  const handleDownloadServerSnapshot = async (snap: BackupSnapshotSummary) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/user/backups/${snap.id}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await parseJsonResponseSafe<{
        backup?: { workspace?: Record<string, unknown> };
      }>(res, 'Não foi possível baixar este ponto de restauração.');
      if (!res.ok || !data?.backup?.workspace) {
        onNotify('Não foi possível baixar este ponto de restauração.');
        return;
      }
      const datePart = snap.createdAt.slice(0, 10);
      const fileSlug = slugifyFilePart(snap.label);
      downloadTextFile(
        `backup-${fileSlug}-${datePart}.json`,
        JSON.stringify(data.backup.workspace, null, 2)
      );
      onNotify(`Ponto "${snap.label}" baixado para o computador.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Falha ao baixar o arquivo do servidor.'
      );
    }
  };

  const handleDeleteServerSnapshot = async (snapId: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/user/backups/${snapId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await parseJsonResponseSafe<{ backups?: BackupSnapshotSummary[] }>(
        res,
        'Erro ao remover ponto de restauração.'
      );
      if (res.ok && Array.isArray(data?.backups)) {
        setSnapshots(data.backups);
        onNotify('Ponto de restauração removido.');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Erro ao remover ponto de restauração.'
      );
    }
  };

  const handleGoogleLogin = async () => {
    setLoadingGoogle(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onNotify('Autenticado com Google com sucesso.');
    } catch (err) {
      onNotify(`Erro no login com Google: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleGoogleLogout = async () => {
    try {
      await signOut(auth);
      onNotify('Sessão Google encerrada na nuvem.');
    } catch {
      // Ignore
    }
  };

  const handlePushToCloud = async () => {
    if (!firebaseUser) return;
    setSyncStatus('syncing');
    try {
      const backupJson = onExportBackup();
      const stateDocumentId = activeUser?.id ? `state_${activeUser.id}` : 'state';
      const stateRef = doc(db, 'users', firebaseUser.uid, 'ministerial', stateDocumentId);
      await setDoc(stateRef, {
        userId: firebaseUser.uid,
        preacherId: activeUser?.id || 'default',
        preacherName: formatPreacherDisplayName(activeUser),
        payloadJson: backupJson,
        updatedAt: new Date().toISOString(),
      });

      const userRef = doc(db, 'users', firebaseUser.uid);
      await setDoc(
        userRef,
        {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          lastSyncedAt: new Date().toISOString(),
        },
        { merge: true }
      );

      setSyncStatus('success');
      onNotify('Backup salvo no Firebase Cloud com sucesso!');
      window.setTimeout(() => setSyncStatus('idle'), 2500);
    } catch (err) {
      setSyncStatus('idle');
      onNotify(`Erro ao salvar na nuvem: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handlePullFromCloud = async () => {
    if (!firebaseUser) return;
    setSyncStatus('syncing');
    try {
      const stateDocumentId = activeUser?.id ? `state_${activeUser.id}` : 'state';
      let snap = await getDoc(doc(db, 'users', firebaseUser.uid, 'ministerial', stateDocumentId));
      if (!snap.exists()) {
        snap = await getDoc(doc(db, 'users', firebaseUser.uid, 'ministerial', 'state'));
      }
      if (snap.exists() && snap.data()?.payloadJson) {
        const raw = snap.data().payloadJson;
        const ok = onImportBackup(raw, restoreMode);
        if (ok) {
          setSyncStatus('success');
          onNotify('Backup restaurado da nuvem Firebase com sucesso!');
          window.setTimeout(() => setSyncStatus('idle'), 2500);
        } else {
          setSyncStatus('idle');
          onNotify('Erro ao processar backup da nuvem.');
        }
      } else {
        setSyncStatus('idle');
        onNotify('Nenhum backup encontrado na nuvem para esta conta.');
      }
    } catch (err) {
      setSyncStatus('idle');
      onNotify(`Erro ao restaurar da nuvem: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  // Developer Master Backup Export/Restore
  const handleExportMasterSystemBackup = async () => {
    if (!authToken || activeUser?.role !== 'developer') return;
    setDevExporting(true);
    try {
      const res = await fetch('/api/dev/system-backup', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await parseJsonResponseSafe<{
        error?: string;
        masterBackup?: { usersCount?: number; workspacesCount?: number } & Record<string, unknown>;
      }>(res, 'Erro ao exportar Backup Geral do Sistema.');
      if (!res.ok || !data?.masterBackup) {
        onNotify(data?.error || 'Erro ao exportar Backup Geral do Sistema.');
        return;
      }
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadTextFile(
        `MASTER-BACKUP-SISTEMA-PULPITO-PALAVRA-${dateStr}.json`,
        JSON.stringify(data.masterBackup, null, 2)
      );
      onNotify(
        `Backup Geral do Sistema exportado (${data.masterBackup.usersCount} usuários e ${data.masterBackup.workspacesCount} acervos).`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Falha ao exportar Backup Geral do Sistema.'
      );
    } finally {
      setDevExporting(false);
    }
  };

  const handleRestoreMasterSystemBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !authToken || activeUser?.role !== 'developer') return;
    setDevRestoring(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? ''));
        const masterPayload = parsed.masterBackup || parsed;
        const res = await fetch('/api/dev/system-backup/restore', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            masterBackup: masterPayload,
            mode: devRestoreMode,
          }),
        });
        const data = await parseJsonResponseSafe<{
          error?: string;
          restoredUsersCount?: number;
          restoredWorkspacesCount?: number;
        }>(res, 'Falha ao restaurar Backup Geral do Sistema.');
        if (!res.ok) {
          onNotify(data?.error || 'Falha ao restaurar Backup Geral do Sistema.');
          return;
        }
        onNotify(
          `Sistema restaurado com sucesso! (${data.restoredUsersCount} usuários e ${data.restoredWorkspacesCount} acervos).`
        );
      } catch (err) {
        onNotify(
          err instanceof Error ? err.message : 'Arquivo de Backup Geral do Sistema inválido.'
        );
      } finally {
        setDevRestoring(false);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[90] flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-center-title"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#14171C] text-stone-900 dark:text-stone-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 id="backup-center-title" className="font-serif text-lg font-bold truncate">
                  Central de Backups &amp; Restauração
                </h2>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                  Protegido
                </span>
              </div>
              <p className="text-xs text-slate-300 truncate">
                Preletor: <strong>{formatPreacherDisplayName(activeUser)}</strong> · Computador,
                Servidor e Nuvem
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
            aria-label="Fechar Central de Backups"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 bg-stone-100 dark:bg-[#1A1E24] border-b border-stone-200 dark:border-stone-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('computador')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'computador'
                ? 'border-amber-600 dark:border-amber-400 bg-[#FAF8F5] dark:bg-[#14171C] text-stone-900 dark:text-white'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>1. Backup no Computador</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('servidor')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'servidor'
                ? 'border-amber-600 dark:border-amber-400 bg-[#FAF8F5] dark:bg-[#14171C] text-stone-900 dark:text-white'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>2. Pontos de Restauração ({snapshots.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('nuvem')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'nuvem'
                ? 'border-amber-600 dark:border-amber-400 bg-[#FAF8F5] dark:bg-[#14171C] text-stone-900 dark:text-white'
                : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>3. Nuvem Google</span>
          </button>

          {activeUser?.role === 'developer' && (
            <button
              type="button"
              onClick={() => setActiveTab('sistema-dev')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'sistema-dev'
                  ? 'border-amber-600 dark:border-amber-400 bg-[#FAF8F5] dark:bg-[#14171C] text-amber-800 dark:text-amber-300'
                  : 'border-transparent text-amber-700 dark:text-amber-400 hover:opacity-90'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>4. Backup Geral (Dev)</span>
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Quick Inventory Banner */}
          {counts && (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F26] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
                <span>Itens Protegidos no Acervo de {formatPreacherDisplayName(activeUser)}</span>
                <span className="font-mono text-[10px]">
                  Atualizado: {new Date(lastSyncedAt).toLocaleString('pt-BR')}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                <div className="p-2 rounded-lg bg-stone-50 dark:bg-[#14171C] border border-stone-200/70 dark:border-stone-800">
                  <div className="text-sm font-bold text-stone-900 dark:text-white">
                    {counts.sermons}
                  </div>
                  <div className="text-[10px] text-stone-500">Esboços</div>
                </div>
                <div className="p-2 rounded-lg bg-stone-50 dark:bg-[#14171C] border border-stone-200/70 dark:border-stone-800">
                  <div className="text-sm font-bold text-stone-900 dark:text-white">
                    {counts.studies}
                  </div>
                  <div className="text-[10px] text-stone-500">Estudos</div>
                </div>
                <div className="p-2 rounded-lg bg-stone-50 dark:bg-[#14171C] border border-stone-200/70 dark:border-stone-800">
                  <div className="text-sm font-bold text-stone-900 dark:text-white">
                    {counts.ebdLessons}
                  </div>
                  <div className="text-[10px] text-stone-500">Lições EBD</div>
                </div>
                <div className="p-2 rounded-lg bg-stone-50 dark:bg-[#14171C] border border-stone-200/70 dark:border-stone-800">
                  <div className="text-sm font-bold text-stone-900 dark:text-white">
                    {counts.appointments}
                  </div>
                  <div className="text-[10px] text-stone-500">Agenda</div>
                </div>
                <div className="p-2 rounded-lg bg-stone-50 dark:bg-[#14171C] border border-stone-200/70 dark:border-stone-800">
                  <div className="text-sm font-bold text-stone-900 dark:text-white">
                    {counts.notes}
                  </div>
                  <div className="text-[10px] text-stone-500">Anotações</div>
                </div>
                <div className="p-2 rounded-lg bg-stone-50 dark:bg-[#14171C] border border-stone-200/70 dark:border-stone-800">
                  <div className="text-sm font-bold text-stone-900 dark:text-white">
                    {counts.highlights}
                  </div>
                  <div className="text-[10px] text-stone-500">Marcações</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: BACKUP NO COMPUTADOR */}
          {activeTab === 'computador' && (
            <div className="space-y-5">
              {/* Export Card */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F26] p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-2">
                      <Download className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      Exportar e Salvar Backup no Computador
                    </h3>
                    <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                      Gera um arquivo completo com seus esboços, estudos, lições de EBD, agenda de
                      ministrações, marca-texto, anotações e preferência de tema.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                    Nome do Arquivo de Backup
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customFileName}
                      onChange={(e) => setCustomFileName(e.target.value)}
                      placeholder="backup-pulpito-palavra"
                      className="flex-1 px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#14171C] text-xs font-mono"
                    />
                    <span className="text-xs font-mono text-stone-500">.json</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadComputerBackup}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 px-4 py-3 text-xs font-bold hover:opacity-90 transition-opacity shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>Baixar Backup Completo (.json)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadReadableArchiveDoc}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#14171C] text-stone-800 dark:text-stone-200 px-4 py-3 text-xs font-bold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Exportar Relatório Legível (.txt)</span>
                  </button>
                </div>
              </div>

              {/* Restore Card */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F26] p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-2">
                    <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Restaurar Backup Salvo no Computador
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                    Selecione um arquivo <code className="font-mono">.json</code> salvo anteriormente
                    para restaurar seus dados.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRestoreMode('merge')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      restoreMode === 'merge'
                        ? 'border-amber-600 dark:border-amber-400 bg-amber-50/60 dark:bg-amber-950/30'
                        : 'border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-[#14171C]'
                    }`}
                  >
                    <div className="text-xs font-bold text-stone-900 dark:text-white">
                      Modo Mesclar (Recomendado)
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5">
                      Mantém seus itens atuais e adiciona/atualiza os itens do backup sem apagar nada.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRestoreMode('replace')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      restoreMode === 'replace'
                        ? 'border-amber-600 dark:border-amber-400 bg-amber-50/60 dark:bg-amber-950/30'
                        : 'border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-[#14171C]'
                    }`}
                  >
                    <div className="text-xs font-bold text-stone-900 dark:text-white">
                      Modo Substituição Total
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5">
                      Substitui o acervo atual exatamente pelo conteúdo existente no arquivo de backup.
                    </div>
                  </button>
                </div>

                <input
                  ref={localFileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleLocalFileRestore}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => localFileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 dark:border-stone-700 hover:border-amber-600 dark:hover:border-amber-400 py-3.5 px-4 text-xs font-bold text-stone-800 dark:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    Selecionar Arquivo de Backup (.json) do Computador (
                    {restoreMode === 'merge' ? 'Mesclar' : 'Substituir'})
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: PONTOS DE RESTAURAÇÃO NO SERVIDOR */}
          {activeTab === 'servidor' && (
            <div className="space-y-4">
              {/* Auto-backup toggle + Create manual snapshot */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F26] p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-stone-800">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      Backup Automático Diário no Servidor
                    </h3>
                    <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                      Gera automaticamente um ponto de restauração diário sempre que você acessa o
                      sistema.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleAutoBackup(!autoBackupDaily)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                      autoBackupDaily
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {autoBackupDaily ? 'Automático: ATIVO' : 'Automático: INATIVO'}
                  </button>
                </div>

                <form onSubmit={handleCreateServerSnapshot} className="space-y-2.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                    Criar Novo Ponto de Restauração Agora
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={snapshotLabel}
                      onChange={(e) => setSnapshotLabel(e.target.value)}
                      placeholder="Ex.: Antes do Congresso de Missões / Backup Semanal"
                      className="flex-1 px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#14171C] text-xs"
                    />
                    <button
                      type="submit"
                      disabled={creatingSnapshot}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 disabled:opacity-50 shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{creatingSnapshot ? 'Salvando...' : 'Criar Ponto Agora'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Snapshots List */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F26] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                    Histórico de Pontos de Restauração Salvos ({snapshots.length})
                  </h4>
                  <button
                    type="button"
                    onClick={fetchServerSnapshots}
                    className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900 dark:hover:text-white"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingSnapshots ? 'animate-spin' : ''}`} />
                    <span>Atualizar</span>
                  </button>
                </div>

                {snapshots.length === 0 ? (
                  <div className="py-8 text-center text-xs text-stone-500 dark:text-stone-400">
                    Nenhum ponto de restauração criado ainda. Clique em{' '}
                    <strong>"Criar Ponto Agora"</strong> acima para registrar seu primeiro snapshot
                    instantâneo.
                  </div>
                ) : (
                  <div className="divide-y divide-stone-200 dark:divide-stone-800 max-h-72 overflow-y-auto">
                    {snapshots.map((snap) => (
                      <div
                        key={snap.id}
                        className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-stone-900 dark:text-white truncate">
                              {snap.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                snap.trigger === 'auto'
                                  ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300'
                                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                              }`}
                            >
                              {snap.trigger === 'auto' ? 'Auto' : 'Manual'}
                            </span>
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 font-mono">
                            {new Date(snap.createdAt).toLocaleString('pt-BR')} ·{' '}
                            {Math.max(1, Math.round(snap.sizeBytes / 1024))} KB ·{' '}
                            {snap.stats.sermonsCount} esboços, {snap.stats.studiesCount} estudos,{' '}
                            {snap.stats.appointmentsCount} agendas, {snap.stats.notesCount} notas
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRestoreServerSnapshot(snap)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-[11px] font-bold hover:opacity-90"
                            title="Restaurar este ponto"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restaurar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadServerSnapshot(snap)}
                            className="p-1.5 rounded-lg border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
                            title="Baixar este backup (.json)"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteServerSnapshot(snap.id)}
                            className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                            title="Excluir ponto de restauração"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: NUVEM GOOGLE (FIREBASE FIRESTORE) */}
          {activeTab === 'nuvem' && (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F26] p-5 space-y-4">
              {firebaseUser ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#14171C] p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {firebaseUser.photoURL ? (
                        <img
                          src={firebaseUser.photoURL}
                          alt=""
                          className="w-10 h-10 rounded-full shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center shrink-0">
                          {firebaseUser.email?.slice(0, 1).toUpperCase() ?? 'U'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">
                          {firebaseUser.displayName || formatPreacherDisplayName(activeUser)}
                        </p>
                        <p className="text-xs text-stone-500 truncate">{firebaseUser.email}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleGoogleLogout}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Desconectar Google</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={syncStatus === 'syncing'}
                      onClick={handlePushToCloud}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 py-3 px-4 text-xs font-bold hover:opacity-90 disabled:opacity-50"
                    >
                      <Cloud className="w-4 h-4" />
                      <span>
                        {syncStatus === 'syncing'
                          ? 'Enviando para Nuvem...'
                          : syncStatus === 'success'
                            ? 'Salvo na Nuvem!'
                            : 'Enviar Backup para Nuvem Google'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={syncStatus === 'syncing'}
                      onClick={handlePullFromCloud}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#14171C] py-3 px-4 text-xs font-bold text-stone-900 dark:text-white hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                      />
                      <span>Restaurar Backup da Nuvem Google</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 py-3 text-center">
                  <ShieldCheck className="w-10 h-10 mx-auto text-amber-600 dark:text-amber-400" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold">
                      Sincronização Externa com Google Cloud / Firebase
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400 max-w-md mx-auto leading-relaxed">
                      Conecte sua Conta Google para manter uma cópia espelhada na nuvem Firebase
                      Firestore além dos pontos de restauração locais e do servidor.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={loadingGoogle}
                    onClick={handleGoogleLogin}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 py-3 px-6 text-xs font-bold hover:opacity-90 disabled:opacity-50 shadow-sm"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>
                      {loadingGoogle ? 'Conectando ao Google...' : 'Conectar com Conta Google'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: BACKUP GERAL DO SISTEMA (DEVELOPER ONLY) */}
          {activeTab === 'sistema-dev' && activeUser?.role === 'developer' && (
            <div className="rounded-xl border-2 border-amber-500/50 bg-amber-50/40 dark:bg-amber-950/20 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                  <Archive className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
                    Exclusivo Desenvolvedor
                  </span>
                  <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                    Master Backup Geral do Sistema (Todos os Preletores e Acervos)
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 leading-relaxed">
                    Exporta ou restaura um único pacote mestre contendo o cadastro completo de todos
                    os preletores (dados pessoais, eclesiásticos, fotos e credenciais) e os espaços
                    de trabalho isolados de cada usuário.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={devExporting}
                onClick={handleExportMasterSystemBackup}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 py-3 px-4 text-xs font-bold hover:opacity-90 disabled:opacity-50 shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>
                  {devExporting
                    ? 'Gerando Pacote Mestre...'
                    : 'Baixar Master Backup Geral do Sistema (.json)'}
                </span>
              </button>

              <div className="pt-3 border-t border-amber-500/30 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                    Modo de Restauração do Sistema:
                  </span>
                  <div className="inline-flex rounded-lg border border-stone-300 dark:border-stone-700 p-0.5 bg-white dark:bg-[#14171C]">
                    <button
                      type="button"
                      onClick={() => setDevRestoreMode('merge')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        devRestoreMode === 'merge'
                          ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      Mesclar Usuários
                    </button>
                    <button
                      type="button"
                      onClick={() => setDevRestoreMode('replace')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        devRestoreMode === 'replace'
                          ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      Substituir Todos
                    </button>
                  </div>
                </div>

                <input
                  ref={devFileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleRestoreMasterSystemBackup}
                  className="hidden"
                />

                <button
                  type="button"
                  disabled={devRestoring}
                  onClick={() => devFileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-amber-700/50 dark:border-amber-400/50 bg-white dark:bg-[#14171C] py-2.5 px-4 text-xs font-bold text-stone-900 dark:text-white hover:bg-stone-50 dark:hover:bg-stone-800"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    {devRestoring
                      ? 'Restaurando Sistema...'
                      : 'Restaurar Master Backup Geral do Sistema (.json)'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-stone-100 dark:bg-[#1A1E24] border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400 shrink-0">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Isolamento por Preletor &amp; Autoria Garantida</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 font-semibold hover:opacity-90"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
