import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Building2,
  Camera,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { resizePreacherPhotoToDataUrl } from '../components/AuthLoginRegisterView';
import {
  EcclesiasticalData,
  formatPreacherDisplayName,
  MINISTERIAL_ROLE_OPTIONS,
  PreacherUserProfile,
  PreacherUserWithStats,
} from '../types';
import { downloadTextFile } from '../utils/exportHelpers';
import { PrintableDocument } from '../utils/printEngine';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

interface DeveloperAreaModuleProps {
  activeUser: PreacherUserProfile;
  authToken: string;
  onActiveUserUpdated: (updated: PreacherUserProfile) => void;
  onOpenPrint?: (doc: PrintableDocument) => void;
  onOpenBackupCenter?: () => void;
}

const DEFAULT_ECCLESIASTICAL: EcclesiasticalData = {
  ministerialRole: 'Pastor',
  titlePrefix: 'Pr.',
  churchName: '',
  congregation: '',
  convention: '',
  credentialNumber: '',
  ordinationDate: '',
  seniorPastor: '',
  ministryArea: 'Ministração da Palavra & Ensino',
};

export const DeveloperAreaModule: React.FC<DeveloperAreaModuleProps> = ({
  activeUser,
  authToken,
  onActiveUserUpdated,
  onOpenPrint,
  onOpenBackupCenter,
}) => {
  const [users, setUsers] = useState<PreacherUserWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Form Modal / Panel State
  const [showForm, setShowForm] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'active' | 'blocked'>('active');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cityState, setCityState] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [bio, setBio] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [ecclesiastical, setEcclesiastical] =
    useState<EcclesiasticalData>(DEFAULT_ECCLESIASTICAL);
  const [submitting, setSubmitting] = useState(false);

  // Custom Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<PreacherUserWithStats | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dev/users', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await parseJsonResponseSafe<{
        error?: string;
        users?: PreacherUserWithStats[];
      }>(res, 'Não foi possível carregar os preletores cadastrados.');
      if (res.ok && Array.isArray(data?.users)) {
        setUsers(data.users);
      } else {
        setStatusMessage({
          type: 'err',
          text: data?.error || 'Não foi possível carregar os preletores cadastrados.',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Falha de comunicação ao consultar o cadastro de usuários.',
      });
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (activeUser.role === 'developer') {
      fetchUsers();
    }
  }, [activeUser.role, fetchUsers]);

  if (activeUser.role !== 'developer') {
    return (
      <div className="p-8 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-center">
        <ShieldAlert className="w-10 h-10 text-red-600 mx-auto mb-3" />
        <h2 className="font-serif text-xl font-bold text-red-900 dark:text-red-200">
          Acesso Restrito ao Desenvolvedor
        </h2>
        <p className="text-xs text-red-700 dark:text-red-300 mt-1">
          Somente a credencial de Desenvolvedor possui permissão para visualizar ou gerenciar
          cadastros de usuários.
        </p>
      </div>
    );
  }

  const openCreateForm = () => {
    setEditingUserId(null);
    setFullName('');
    setUsername('');
    setPassword('');
    setStatus('active');
    setEmail('');
    setPhone('');
    setCityState('');
    setBirthDate('');
    setBio('');
    setPhotoDataUrl('');
    setEcclesiastical(DEFAULT_ECCLESIASTICAL);
    setStatusMessage(null);
    setShowForm(true);
  };

  const openEditForm = (u: PreacherUserWithStats) => {
    setEditingUserId(u.id);
    setFullName(u.fullName || '');
    setUsername(u.username || '');
    setPassword('');
    setStatus(u.status || 'active');
    setEmail(u.email || '');
    setPhone(u.phone || '');
    setCityState(u.cityState || '');
    setBirthDate(u.birthDate || '');
    setBio(u.bio || '');
    setPhotoDataUrl(u.photoDataUrl || '');
    setEcclesiastical({
      ...DEFAULT_ECCLESIASTICAL,
      ...(u.ecclesiastical || {}),
    });
    setStatusMessage(null);
    setShowForm(true);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizePreacherPhotoToDataUrl(file);
      setPhotoDataUrl(resized);
    } catch {
      setStatusMessage({ type: 'err', text: 'Erro ao processar a foto selecionada.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleRoleSelect = (roleValue: string) => {
    const found = MINISTERIAL_ROLE_OPTIONS.find((o) => o.role === roleValue);
    setEcclesiastical((prev) => ({
      ...prev,
      ministerialRole: roleValue,
      titlePrefix: found ? found.prefix : prev.titlePrefix,
    }));
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!fullName.trim()) {
      setStatusMessage({ type: 'err', text: 'Informe o nome completo do preletor.' });
      return;
    }
    if (!username.trim() || username.trim().length < 3) {
      setStatusMessage({
        type: 'err',
        text: 'Informe um usuário de login válido (mínimo 3 caracteres).',
      });
      return;
    }
    if (!editingUserId && (!password || password.length < 4)) {
      setStatusMessage({
        type: 'err',
        text: 'Defina uma senha inicial com pelo menos 4 caracteres para o novo usuário.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const url = editingUserId ? `/api/dev/users/${editingUserId}` : '/api/dev/users';
      const method = editingUserId ? 'PUT' : 'POST';

      const payload: Record<string, unknown> = {
        fullName: fullName.trim(),
        username: username.trim(),
        status,
        email: email.trim(),
        phone: phone.trim(),
        cityState: cityState.trim(),
        birthDate: birthDate.trim(),
        bio: bio.trim(),
        photoDataUrl: photoDataUrl || null,
        ecclesiastical,
      };
      if (password.trim().length >= 4) {
        payload.password = password.trim();
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await parseJsonResponseSafe<{
        error?: string;
        user?: PreacherUserProfile;
      }>(res, 'Não foi possível salvar o cadastro do usuário.');
      if (!res.ok || !data?.user) {
        setStatusMessage({
          type: 'err',
          text: data?.error || 'Não foi possível salvar o cadastro do usuário.',
        });
        return;
      }

      if (editingUserId === activeUser.id && data?.user) {
        onActiveUserUpdated(data.user as PreacherUserProfile);
      }

      setStatusMessage({
        type: 'ok',
        text: editingUserId
          ? `Cadastro de ${formatPreacherDisplayName(data.user)} atualizado com sucesso!`
          : `Novo preletor ${formatPreacherDisplayName(data.user)} cadastrado com sucesso!`,
      });
      setShowForm(false);
      await fetchUsers();
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro de comunicação ao salvar usuário.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleUserStatus = async (u: PreacherUserWithStats) => {
    if (u.role === 'developer') return;
    const nextStatus = u.status === 'active' ? 'blocked' : 'active';
    try {
      const res = await fetch(`/api/dev/users/${u.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        await fetchUsers();
        setStatusMessage({
          type: 'ok',
          text: `Status de ${formatPreacherDisplayName(u)} alterado para ${
            nextStatus === 'active' ? 'Ativo' : 'Bloqueado'
          }.`,
        });
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'Não foi possível alterar o status do usuário.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/dev/users/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await parseJsonResponseSafe<{ error?: string }>(
        res,
        'Falha ao remover cadastro.'
      );
      if (!res.ok) {
        setStatusMessage({
          type: 'err',
          text: data?.error || 'Falha ao remover cadastro.',
        });
      } else {
        setStatusMessage({
          type: 'ok',
          text: `Cadastro de ${formatPreacherDisplayName(deleteTarget)} removido com sucesso.`,
        });
        await fetchUsers();
      }
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao excluir usuário.',
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleDownloadUserBackup = async (u: PreacherUserWithStats) => {
    try {
      const res = await fetch(`/api/dev/users/${u.id}/backup`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await parseJsonResponseSafe<{
        error?: string;
        backupPackage?: Record<string, unknown>;
      }>(res, 'Não foi possível gerar o backup individual deste preletor.');
      if (!res.ok || !data?.backupPackage) {
        setStatusMessage({
          type: 'err',
          text: data?.error || 'Não foi possível gerar o backup individual deste preletor.',
        });
        return;
      }
      const dateSlug = new Date().toISOString().slice(0, 10);
      const safeUser = (u.username || 'preletor').replace(/[^a-zA-Z0-9_-]/g, '_');
      downloadTextFile(
        `backup-gabinete-${safeUser}-${dateSlug}.json`,
        JSON.stringify(data.backupPackage, null, 2)
      );
      setStatusMessage({
        type: 'ok',
        text: `Pacote de backup individual de ${formatPreacherDisplayName(u)} baixado com sucesso!`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao baixar o backup individual do preletor.',
      });
    }
  };

  const handleCreateUserSnapshot = async (u: PreacherUserWithStats) => {
    try {
      const res = await fetch(`/api/dev/users/${u.id}/snapshot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          label: `Snapshot Administrativo (Área Dev) — ${new Date().toLocaleDateString('pt-BR')}`,
        }),
      });
      const data = await parseJsonResponseSafe<{ error?: string }>(
        res,
        'Falha ao criar ponto de restauração para este preletor.'
      );
      if (!res.ok) {
        setStatusMessage({
          type: 'err',
          text: data?.error || 'Falha ao criar ponto de restauração para este preletor.',
        });
        return;
      }
      await fetchUsers();
      setStatusMessage({
        type: 'ok',
        text: `Snapshot de segurança criado no servidor para ${formatPreacherDisplayName(u)}!`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Erro de comunicação ao criar snapshot para o preletor.',
      });
    }
  };

  const handlePrintUsersReport = () => {
    if (!onOpenPrint) return;
    const doc: PrintableDocument = {
      id: `dev-users-report-${Date.now()}`,
      code: `PP-DEV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
      kindLabel: 'Relatório Administrativo & Eclesiástico — Área do Desenvolvedor',
      title: 'Relatório Geral de Preletores e Credenciais Eclesiásticas',
      subtitle: `Total de ${users.length} ministros/preletores cadastrados com isolamento individual de dados`,
      issuedAt: new Date().toLocaleString('pt-BR'),
      metadata: [
        { label: 'Preletor / Emissor', value: formatPreacherDisplayName(activeUser) },
        {
          label: 'Cargo / Igreja',
          value: `${activeUser.ecclesiastical.ministerialRole} • ${
            activeUser.ecclesiastical.churchName || 'Administração Geral'
          }`,
        },
        { label: 'Data de Emissão', value: new Date().toLocaleDateString('pt-BR') },
        { label: 'Total de Cadastros', value: `${users.length} usuários` },
      ],
      sections: users.map((u, idx) => ({
        heading: `${idx + 1}. ${formatPreacherDisplayName(u)} (${
          u.role === 'developer' ? 'Desenvolvedor / Ministro' : 'Preletor Cadastrado'
        })`,
        paragraphs: [
          `Nome Completo: ${u.fullName} | Usuário de Login: ${u.username} | Status: ${
            u.status === 'active' ? 'Ativo' : 'Bloqueado'
          }`,
          `Dados Eclesiásticos: Cargo: ${u.ecclesiastical.ministerialRole || '—'} (${
            u.ecclesiastical.titlePrefix || '—'
          }) | Igreja/Ministério: ${u.ecclesiastical.churchName || '—'} | Congregação: ${
            u.ecclesiastical.congregation || '—'
          }`,
          `Convenção: ${u.ecclesiastical.convention || '—'} | Credencial Nº: ${
            u.ecclesiastical.credentialNumber || '—'
          } | Pastor Presidente: ${u.ecclesiastical.seniorPastor || '—'}`,
          `Contato: E-mail: ${u.email || '—'} | Telefone: ${u.phone || '—'} | Cidade/UF: ${
            u.cityState || '—'
          }`,
        ],
        bullets: u.stats
          ? [
              `Esboços próprios: ${u.stats.customSermons} | Estudos próprios: ${u.stats.customStudies} | Lições EBD próprias: ${u.stats.customEbd} | Agendamentos: ${u.stats.appointments}`,
            ]
          : undefined,
      })),
      bibliographicFooter: `Relatório emitido por ${formatPreacherDisplayName(
        activeUser
      )} — Plataforma Púlpito & Palavra`,
    };
    onOpenPrint(doc);
  };

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      (u.ecclesiastical?.churchName || '').toLowerCase().includes(q) ||
      (u.ecclesiastical?.ministerialRole || '').toLowerCase().includes(q) ||
      (u.cityState || '').toLowerCase().includes(q)
    );
  });

  const totalCustomSermons = users.reduce((acc, u) => acc + (u.stats?.customSermons ?? 0), 0);
  const totalAppointments = users.reduce((acc, u) => acc + (u.stats?.appointments ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-slate-900 text-white p-6 sm:p-7 border border-slate-800 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-400/30 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
              <Shield className="w-3.5 h-3.5" />
              Área Exclusiva do Desenvolvedor
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-2">
              Gestão e Cadastro de Preletores &amp; Dados Eclesiásticos
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl">
              Gerencie os usuários cadastrados na plataforma. Cada preletor possui banco de dados
              isolado (visualizando exclusivamente seus próprios documentos) e autoria ministerial
              impressa em todos os materiais.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenBackupCenter && (
              <button
                type="button"
                onClick={onOpenBackupCenter}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold transition-all"
              >
                <Database className="w-4 h-4 text-emerald-400" />
                Backups do Sistema
              </button>
            )}
            {onOpenPrint && (
              <button
                type="button"
                onClick={handlePrintUsersReport}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold transition-all"
              >
                <Printer className="w-4 h-4 text-amber-400" />
                Imprimir Relatório de Preletores
              </button>
            )}
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md transition-all"
            >
              <UserPlus className="w-4 h-4" />
              Novo Cadastro de Preletor
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800">
          <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/70">
            <p className="text-[11px] text-slate-400 uppercase font-semibold">
              Preletores Cadastrados
            </p>
            <p className="text-2xl font-serif font-bold text-white mt-0.5">{users.length}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/70">
            <p className="text-[11px] text-slate-400 uppercase font-semibold">Cadastros Ativos</p>
            <p className="text-2xl font-serif font-bold text-emerald-400 mt-0.5">
              {users.filter((u) => u.status === 'active').length}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/70">
            <p className="text-[11px] text-slate-400 uppercase font-semibold">
              Esboços com Autoria
            </p>
            <p className="text-2xl font-serif font-bold text-amber-400 mt-0.5">
              {totalCustomSermons}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/70">
            <p className="text-[11px] text-slate-400 uppercase font-semibold">
              Agendas Ministeriais
            </p>
            <p className="text-2xl font-serif font-bold text-sky-400 mt-0.5">
              {totalAppointments}
            </p>
          </div>
        </div>
      </div>

      {/* Status Alert */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs font-semibold ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="p-1 hover:opacity-75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Create / Edit Preacher Form Card */}
      {showForm && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-amber-500/60 dark:border-amber-500/50 shadow-xl overflow-hidden">
          <div className="px-6 py-4 bg-stone-100 dark:bg-slate-800 border-b border-stone-200 dark:border-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <UserPlus className="w-5 h-5 text-amber-700 dark:text-amber-400" />
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                  {editingUserId
                    ? 'Editar Ficha de Usuário e Credencial Eclesiástica'
                    : 'Cadastrar Novo Usuário / Preletor'}
                </h3>
                <p className="text-xs text-stone-600 dark:text-slate-400">
                  Dados pessoais, foto de perfil e informações eclesiásticas completas
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-stone-500 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveUser} className="p-6 space-y-6">
            {/* Photo inclusion */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700">
              <div className="w-20 h-20 rounded-full bg-stone-200 dark:bg-slate-700 border-2 border-amber-500 overflow-hidden flex items-center justify-center shrink-0">
                {photoDataUrl ? (
                  <img
                    src={photoDataUrl}
                    alt="Foto do Preletor"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-9 h-9 text-stone-500 dark:text-slate-400" />
                )}
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Inclusão de Foto do Preletor
                </h4>
                <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                  Selecione uma foto do computador ou dispositivo. A imagem será ajustada
                  automaticamente para a credencial ministerial do usuário.
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {photoDataUrl ? 'Substituir Foto' : 'Selecionar Foto'}
                  </button>
                  {photoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setPhotoDataUrl('')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remover Foto
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Section 1: Normal user registration details */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 border-b border-stone-200 dark:border-slate-800 pb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                1. Informações Pessoais e Credenciais de Login
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Nome Completo do Preletor (Autor nas Ministrações) *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex.: Samuel Oliveira Santos"
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Status de Acesso</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'active' | 'blocked')}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="active">Ativo (Acesso Liberado)</option>
                    <option value="blocked">Bloqueado (Acesso Suspenso)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nome de Usuário (Login) *
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ex.: pr.samuel"
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {editingUserId ? 'Redefinir Senha (Opcional)' : 'Senha de Acesso *'}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required={!editingUserId}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        editingUserId ? 'Em branco mantém a atual' : 'Mínimo 4 caracteres'
                      }
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Data de Nascimento</label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">E-mail</label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="preletor@igreja.org"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Telefone / WhatsApp</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(11) 99999-0000"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Cidade / Estado (UF)</label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={cityState}
                      onChange={(e) => setCityState(e.target.value)}
                      placeholder="Ex.: Curitiba - PR"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Ecclesiastical Details */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 border-b border-stone-200 dark:border-slate-800 pb-1.5 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                2. Dados Eclesiásticos e Ministeriais
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Cargo / Função Eclesiástica *
                  </label>
                  <select
                    value={ecclesiastical.ministerialRole}
                    onChange={(e) => handleRoleSelect(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    {MINISTERIAL_ROLE_OPTIONS.map((opt) => (
                      <option key={opt.role} value={opt.role}>
                        {opt.role} ({opt.prefix})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Título / Abreviação (Impresso nos Documentos)
                  </label>
                  <input
                    type="text"
                    value={ecclesiastical.titlePrefix}
                    onChange={(e) =>
                      setEcclesiastical((prev) => ({ ...prev, titlePrefix: e.target.value }))
                    }
                    placeholder="Ex.: Pr., Ev., Pb., Dc."
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nº Credencial / Registro Ministerial
                  </label>
                  <input
                    type="text"
                    value={ecclesiastical.credentialNumber}
                    onChange={(e) =>
                      setEcclesiastical((prev) => ({
                        ...prev,
                        credentialNumber: e.target.value,
                      }))
                    }
                    placeholder="Ex.: CGADB 045892"
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Igreja / Ministério Sede *
                  </label>
                  <div className="relative">
                    <Building2 className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={ecclesiastical.churchName}
                      onChange={(e) =>
                        setEcclesiastical((prev) => ({ ...prev, churchName: e.target.value }))
                      }
                      placeholder="Ex.: Igreja Evangélica Assembleia de Deus"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Congregação / Filial / Setor
                  </label>
                  <input
                    type="text"
                    value={ecclesiastical.congregation}
                    onChange={(e) =>
                      setEcclesiastical((prev) => ({ ...prev, congregation: e.target.value }))
                    }
                    placeholder="Ex.: Templo Sede / Setor 4"
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Convenção / Denominação
                  </label>
                  <input
                    type="text"
                    value={ecclesiastical.convention}
                    onChange={(e) =>
                      setEcclesiastical((prev) => ({ ...prev, convention: e.target.value }))
                    }
                    placeholder="Ex.: CGADB, CONAMAD, CBB, IPB"
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Data de Ordenação / Consagração
                  </label>
                  <input
                    type="date"
                    value={ecclesiastical.ordinationDate}
                    onChange={(e) =>
                      setEcclesiastical((prev) => ({
                        ...prev,
                        ordinationDate: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Pastor Presidente
                  </label>
                  <input
                    type="text"
                    value={ecclesiastical.seniorPastor}
                    onChange={(e) =>
                      setEcclesiastical((prev) => ({ ...prev, seniorPastor: e.target.value }))
                    }
                    placeholder="Nome do Pastor Presidente"
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold mb-1">
                    Área Ministerial de Atuação
                  </label>
                  <input
                    type="text"
                    value={ecclesiastical.ministryArea}
                    onChange={(e) =>
                      setEcclesiastical((prev) => ({ ...prev, ministryArea: e.target.value }))
                    }
                    placeholder="Ex.: Púlpito, Ensino Teológico, Escola Bíblica Dominical, Missões, Família"
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold mb-1">
                    Observações / Histórico Ministerial
                  </label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Informações adicionais sobre o ministério do preletor..."
                    className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold shadow-md flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                {submitting
                  ? 'Salvando Cadastro...'
                  : editingUserId
                    ? 'Salvar Alterações do Preletor'
                    : 'Confirmar Cadastro do Preletor'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-stone-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar preletor por nome, usuário, cargo eclesiástico, igreja ou cidade..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchUsers}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar Lista
          </button>
        </div>
      </div>

      {/* Users Cards Grid */}
      {loading ? (
        <div className="p-12 text-center text-sm text-stone-500">
          Carregando cadastro de preletores...
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-center">
          <Users className="w-10 h-10 text-stone-400 mx-auto mb-2" />
          <p className="font-serif text-base font-bold">Nenhum preletor encontrado</p>
          <p className="text-xs text-stone-500 mt-1">
            Clique em &ldquo;Novo Cadastro de Preletor&rdquo; para adicionar um novo ministro ao
            sistema.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredUsers.map((u) => {
            const displayName = formatPreacherDisplayName(u);
            const isDev = u.role === 'developer';

            return (
              <div
                key={u.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-stone-200/90 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  {/* Card Top: Photo + Name + Badges */}
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-full bg-stone-200 dark:bg-slate-800 border-2 border-amber-500/60 overflow-hidden flex items-center justify-center shrink-0">
                      {u.photoDataUrl ? (
                        <img
                          src={u.photoDataUrl}
                          alt={displayName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-7 h-7 text-stone-500 dark:text-slate-400" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isDev ? (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-[10px] font-bold uppercase">
                            Desenvolvedor &amp; Ministro
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-300 text-[10px] font-bold uppercase">
                            Preletor Cadastrado
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            u.status === 'active'
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                          }`}
                        >
                          {u.status === 'active' ? 'Ativo' : 'Bloqueado'}
                        </span>
                      </div>

                      <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white mt-1 truncate">
                        {displayName}
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-slate-400">
                        Login: <strong className="text-slate-700 dark:text-slate-200">{u.username}</strong>{' '}
                        • Cargo:{' '}
                        <strong className="text-amber-800 dark:text-amber-400">
                          {u.ecclesiastical?.ministerialRole || 'Preletor'}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Ecclesiastical & Personal Info */}
                  <div className="mt-4 pt-3.5 border-t border-stone-100 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-stone-600 dark:text-slate-300">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-stone-400 block">
                        Igreja / Ministério
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {u.ecclesiastical?.churchName || 'Não informada'}
                      </span>
                      {u.ecclesiastical?.congregation && (
                        <span className="block text-[11px] text-stone-500">
                          Congregação: {u.ecclesiastical.congregation}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-stone-400 block">
                        Convenção &amp; Credencial
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {u.ecclesiastical?.convention || '—'}{' '}
                        {u.ecclesiastical?.credentialNumber
                          ? `• Nº ${u.ecclesiastical.credentialNumber}`
                          : ''}
                      </span>
                      {u.ecclesiastical?.seniorPastor && (
                        <span className="block text-[11px] text-stone-500">
                          Pr. Pres.: {u.ecclesiastical.seniorPastor}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-stone-400 block">
                        Contato
                      </span>
                      <span>{u.email || 'Sem e-mail'}</span>
                      {u.phone && <span className="block text-[11px]">{u.phone}</span>}
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-stone-400 block">
                        Cidade / Área Ministerial
                      </span>
                      <span>{u.cityState || '—'}</span>
                      {u.ecclesiastical?.ministryArea && (
                        <span className="block text-[11px] text-stone-500 truncate">
                          {u.ecclesiastical.ministryArea}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Isolated Workspace Stats & Audit Metrics */}
                  {u.stats && (
                    <div className="mt-3.5 space-y-2">
                      <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/70 dark:border-slate-700/70 grid grid-cols-6 gap-1 text-center">
                        <div>
                          <span className="block text-xs font-bold text-slate-900 dark:text-white">
                            {u.stats.customSermons}
                          </span>
                          <span className="text-[10px] text-stone-500">Esboços</span>
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-slate-900 dark:text-white">
                            {u.stats.customStudies}
                          </span>
                          <span className="text-[10px] text-stone-500">Estudos</span>
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-slate-900 dark:text-white">
                            {u.stats.customEbd}
                          </span>
                          <span className="text-[10px] text-stone-500">EBD</span>
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-slate-900 dark:text-white">
                            {u.stats.appointments}
                          </span>
                          <span className="text-[10px] text-stone-500">Agenda</span>
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-slate-900 dark:text-white">
                            {u.stats.notes}
                          </span>
                          <span className="text-[10px] text-stone-500">Notas</span>
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-amber-800 dark:text-amber-400">
                            {u.stats.highlightsCount ?? 0}
                          </span>
                          <span className="text-[10px] text-stone-500">Grifos</span>
                        </div>
                      </div>

                      <div className="px-3 py-2 rounded-xl bg-amber-50/60 dark:bg-slate-800/40 border border-amber-200/60 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600 dark:text-slate-300">
                        <span>
                          Acervo:{' '}
                          <strong className="text-slate-800 dark:text-white">
                            {((u.stats.workspaceSizeBytes || 0) / 1024).toFixed(1)} KB
                          </strong>
                        </span>
                        <span>
                          Snapshots:{' '}
                          <strong className="text-slate-800 dark:text-white">
                            {u.stats.backupsCount ?? 0}
                          </strong>
                        </span>
                        <span>
                          Último Backup:{' '}
                          <strong className="text-slate-800 dark:text-white">
                            {u.stats.lastBackupAt
                              ? new Date(u.stats.lastBackupAt).toLocaleDateString('pt-BR')
                              : 'Nenhum'}
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="pt-3 border-t border-stone-100 dark:border-slate-800 space-y-2">
                  {/* Individual Backup & Snapshot Row (Improvement 9) */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadUserBackup(u)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-300 border border-amber-500/30 text-[11px] font-bold transition-colors"
                      title="Baixar arquivo .json completo do gabinete deste preletor"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Baixar Backup (.json)
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCreateUserSnapshot(u)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-stone-200 dark:border-slate-700 text-[11px] font-bold transition-colors"
                      title="Criar ponto de restauração (Snapshot) no servidor para este preletor"
                    >
                      <Database className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      Criar Snapshot
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(u)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar Cadastro / Eclesiástico
                    </button>

                    {!isDev && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(u)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                            u.status === 'active'
                              ? 'border-amber-300 text-amber-800 dark:border-amber-700 dark:text-amber-300'
                              : 'border-emerald-300 text-emerald-800 dark:border-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {u.status === 'active' ? (
                            <>
                              <UserX className="w-3.5 h-3.5" />
                              Bloquear
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              Ativar
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          className="p-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50"
                          title="Excluir Cadastro"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="font-serif text-lg font-bold">Confirmar Exclusão de Preletor</h3>
            </div>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
              Tem certeza que deseja excluir o cadastro de{' '}
              <strong>{formatPreacherDisplayName(deleteTarget)}</strong> ({deleteTarget.username})?
              Esta ação removerá o acesso deste usuário ao sistema.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
