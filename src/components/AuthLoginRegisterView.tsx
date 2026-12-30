import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  EcclesiasticalData,
  formatPreacherDisplayName,
  MINISTERIAL_ROLE_OPTIONS,
  PreacherUserProfile,
} from '../types';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

export async function resizePreacherPhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const targetSize = 260;
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a foto.'));
          return;
        }
        // Center crop square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.fillStyle = '#f5f2eb';
        ctx.fillRect(0, 0, targetSize, targetSize);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface AuthLoginRegisterViewProps {
  onAuthenticated: (user: PreacherUserProfile, token: string, keepSignedIn?: boolean) => void;
}

export const AuthLoginRegisterView: React.FC<AuthLoginRegisterViewProps> = ({
  onAuthenticated,
}) => {
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!loginUsername.trim() || !loginPassword.trim()) {
      setErrorMsg('Informe seu usuário e sua senha para acessar.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });
      const data = await parseJsonResponseSafe<{
        error?: string;
        user?: PreacherUserProfile;
        token?: string;
      }>(res, 'Não foi possível realizar o login.');
      if (!res.ok) {
        setErrorMsg(data?.error || 'Não foi possível realizar o login.');
        return;
      }
      if (data?.user && data?.token) {
        onAuthenticated(data.user as PreacherUserProfile, String(data.token), keepSignedIn);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro de conexão com o servidor de autenticação.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f1ea] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between">
      {/* Top Bar */}
      <header className="border-b border-stone-300/80 dark:border-slate-800 bg-[#ebe6db]/90 dark:bg-slate-900/90 backdrop-blur px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-900 dark:bg-amber-500 text-amber-400 dark:text-slate-950 flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif font-bold text-lg tracking-tight text-slate-900 dark:text-white leading-none">
                Púlpito &amp; Palavra
              </h1>
              <p className="text-[11px] font-medium text-stone-600 dark:text-slate-400 mt-0.5">
                Plataforma Homilética, Doutrinária e Eclesiástica Individual
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-stone-600 dark:text-slate-400 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>Acervo e Autoria Isolados por Preletor</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-stone-300/90 dark:border-slate-800 overflow-hidden">
          {/* Left Editorial Identity Column */}
          <div className="lg:col-span-5 bg-slate-900 text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-400/30 text-amber-300 text-[11px] font-semibold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Credencial do Preletor
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-4 leading-snug text-white">
                Seu Gabinete Pastoral, Púlpito e Acervo com Autoria Própria
              </h2>
              <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                Acesse sua conta individual com suas credenciais ministeriais. Cada preletor
                visualiza exclusivamente seus esboços, estudos, lições, agenda e anotações, com seu
                nome e credencial impressos automaticamente em todos os documentos e relatórios.
              </p>

              <div className="mt-7 space-y-3.5 border-t border-slate-800 pt-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <strong className="text-white">Isolamento Total de Dados:</strong> Seus sermões,
                    agenda de pregações e marcações ficam restritos ao seu login.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <strong className="text-white">Autoria Ministerial Automática:</strong> Todo
                    esboço, estudo doutrinário, lição de EBD e PDF gerado traz o nome e cargo
                    eclesiástico do Preletor.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <strong className="text-white">Ficha Eclesiástica Completa:</strong> Foto do
                    ministro, cargo, igreja, convenção e pastor presidente integrados ao sistema.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-800/90 text-[11px] text-slate-400 flex items-center justify-between">
              <span> Tema Kindle Paperwhite &amp; Editorial</span>
              <span>2 Timóteo 2:15</span>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 flex items-start gap-2.5 text-red-700 dark:text-red-300 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white">
                  Acesso ao Gabinete do Preletor
                </h3>
                <p className="text-xs text-stone-600 dark:text-slate-400 mt-1">
                  Entre com seu usuário e senha cadastrados para abrir seu acervo pessoal.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-slate-300 mb-1.5">
                  Usuário ou Nome de Acesso
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Digite seu usuário cadastrado"
                    autoComplete="username"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-800/80 text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-slate-300 mb-1.5">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-800/80 text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                    title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-stone-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                    className="w-4 h-4 rounded border-stone-300 dark:border-slate-600 text-slate-900 dark:text-amber-500 focus:ring-amber-500"
                  />
                  <span>Manter conectado neste dispositivo (inclusive offline)</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                {loading ? 'Autenticando...' : 'Entrar no Sistema'}
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer className="py-3 px-6 text-center text-[11px] text-stone-500 dark:text-slate-500 border-t border-stone-200/80 dark:border-slate-800">
        Púlpito &amp; Palavra — Sistema Homilético e Doutrinário com Credencial Individual do
        Preletor
      </footer>
    </div>
  );
};

interface PreacherProfileModalProps {
  user: PreacherUserProfile;
  authToken: string;
  onClose: () => void;
  onUpdated: (updated: PreacherUserProfile) => void;
}

export const PreacherProfileModal: React.FC<PreacherProfileModalProps> = ({
  user,
  authToken,
  onClose,
  onUpdated,
}) => {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [cityState, setCityState] = useState(user.cityState || '');
  const [birthDate, setBirthDate] = useState(user.birthDate || '');
  const [bio, setBio] = useState(user.bio || '');
  const [photoDataUrl, setPhotoDataUrl] = useState(user.photoDataUrl || '');
  const [ecclesiastical, setEcclesiastical] = useState<EcclesiasticalData>({
    ...user.ecclesiastical,
  });
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizePreacherPhotoToDataUrl(file);
      setPhotoDataUrl(dataUrl);
    } catch {
      setMessage({ type: 'err', text: 'Não foi possível carregar a imagem.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          cityState: cityState.trim(),
          birthDate: birthDate.trim(),
          bio: bio.trim(),
          photoDataUrl: photoDataUrl || null,
          ecclesiastical,
          ...(newPassword.trim().length >= 4 ? { password: newPassword.trim() } : {}),
        }),
      });
      const data = await parseJsonResponseSafe<{
        error?: string;
        user?: PreacherUserProfile;
      }>(res, 'Falha ao atualizar perfil.');
      if (!res.ok) {
        setMessage({ type: 'err', text: data?.error || 'Falha ao atualizar perfil.' });
        return;
      }
      if (data?.user) {
        onUpdated(data.user as PreacherUserProfile);
        setMessage({
          type: 'ok',
          text: 'Credencial e dados eclesiásticos atualizados com sucesso!',
        });
        setNewPassword('');
      }
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro de comunicação com o servidor.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
              Credencial Ministerial e Autoria
            </span>
            <h3 className="font-serif text-lg font-bold">
              {formatPreacherDisplayName(user)}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5 flex-1">
          {message && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                message.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
              }`}
            >
              {message.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {/* Photo */}
          <div className="flex items-center gap-4 p-3.5 rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700">
            <div className="w-16 h-16 rounded-full bg-stone-200 dark:bg-slate-700 border-2 border-amber-500 overflow-hidden flex items-center justify-center shrink-0">
              {photoDataUrl ? (
                <img src={photoDataUrl} alt={fullName} className="w-full h-full object-cover" />
              ) : (
                <User className="w-7 h-7 text-stone-500" />
              )}
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold">Foto do Preletor</p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Alterar Foto
                </button>
                {photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl('')}
                    className="px-2.5 py-1.5 rounded-lg border border-red-300 text-red-600 text-xs font-medium"
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Nome Completo do Preletor *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Cargo Eclesiástico</label>
              <select
                value={ecclesiastical.ministerialRole}
                onChange={(e) => {
                  const roleVal = e.target.value;
                  const found = MINISTERIAL_ROLE_OPTIONS.find((o) => o.role === roleVal);
                  setEcclesiastical((prev) => ({
                    ...prev,
                    ministerialRole: roleVal,
                    titlePrefix: found ? found.prefix : prev.titlePrefix,
                  }));
                }}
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
              <label className="block text-xs font-semibold mb-1">Título / Abreviação</label>
              <input
                type="text"
                value={ecclesiastical.titlePrefix}
                onChange={(e) =>
                  setEcclesiastical((prev) => ({ ...prev, titlePrefix: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Igreja / Ministério Sede</label>
              <input
                type="text"
                value={ecclesiastical.churchName}
                onChange={(e) =>
                  setEcclesiastical((prev) => ({ ...prev, churchName: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Congregação / Campo</label>
              <input
                type="text"
                value={ecclesiastical.congregation}
                onChange={(e) =>
                  setEcclesiastical((prev) => ({ ...prev, congregation: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Convenção / Denominação</label>
              <input
                type="text"
                value={ecclesiastical.convention}
                onChange={(e) =>
                  setEcclesiastical((prev) => ({ ...prev, convention: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Nº Credencial Ministerial</label>
              <input
                type="text"
                value={ecclesiastical.credentialNumber}
                onChange={(e) =>
                  setEcclesiastical((prev) => ({ ...prev, credentialNumber: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Pastor Presidente</label>
              <input
                type="text"
                value={ecclesiastical.seniorPastor}
                onChange={(e) =>
                  setEcclesiastical((prev) => ({ ...prev, seniorPastor: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Telefone / WhatsApp</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Cidade / UF</label>
              <input
                type="text"
                value={cityState}
                onChange={(e) => setCityState(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Nova Senha (deixe em branco para manter)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Opcional"
                className="w-full px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-bold"
            >
              Fechar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold shadow-sm"
            >
              {saving ? 'Salvando...' : 'Salvar Credencial'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
