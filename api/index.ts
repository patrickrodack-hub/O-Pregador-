import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GoogleGenAI, Type } from '@google/genai';

const IS_VERCEL_RUNTIME = Boolean(process.env.VERCEL);
const MODEL_NAME = 'gemini-4-hydrogen';

const ALLOWED_THEMES = [
  'Fé',
  'Salvação',
  'Espírito Santo',
  'Santificação',
  'Família',
  'Casamento',
  'Jovens',
  'Crianças',
  'Evangelismo',
  'Missões',
  'Oração',
  'Avivamento',
  'Escatologia',
  'Cura Divina',
  'Prosperidade Bíblica',
  'Liderança Cristã',
  'Chamado Ministerial',
  'Graça',
  'Discipulado',
  'Adoração',
] as const;

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/markdown',
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'Chave da API Gemini (GEMINI_API_KEY) não configurada nas variáveis de ambiente do servidor.'
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleApiError(res: express.Response, error: unknown, fallbackMessage: string) {
  const errObj = error as { status?: number; code?: number; message?: string };
  const status = errObj?.status || errObj?.code || 500;
  const rawMessage = errObj?.message || fallbackMessage;

  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error:
        'Limite de requisições atingido temporariamente. Aguarde alguns instantes ou verifique a cota da chave de API no servidor.',
    });
    return;
  }
  if (status === 403 || status === 401 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    res.status(403).json({
      error:
        'Não foi possível autenticar com o serviço de geração. Verifique a variável GEMINI_API_KEY no servidor.',
    });
    return;
  }

  const httpStatus = status >= 400 && status < 600 ? status : 500;
  res.status(httpStatus).json({
    error: httpStatus === 503 ? rawMessage : fallbackMessage,
  });
}

const SERMON_OBJECT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Título reverente e claro da ministração' },
    theme: {
      type: Type.STRING,
      description: `Um dos 20 temas oficiais: ${ALLOWED_THEMES.join(', ')}`,
    },
    baseText: { type: Type.STRING, description: 'Passagem bíblica base (ex.: Hebreus 11.1-6)' },
    keyVerse: { type: Type.STRING, description: 'Texto completo do versículo-chave em português' },
    keyVerseRef: { type: Type.STRING, description: 'Referência do versículo-chave (ex.: Hebreus 11.1)' },
    introduction: { type: Type.STRING, description: 'Introdução homilética contextualizando a passagem' },
    topics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Título numerado do tópico (ex.: 1. A Natureza da Fé)' },
          content: { type: Type.STRING, description: 'Exposição bíblica clara do tópico' },
          subpoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 a 3 subtópicos práticos e objetivos',
          },
          verses: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Referências bíblicas de apoio (ex.: Rm 10.17)',
          },
        },
        required: ['title', 'content', 'subpoints', 'verses'],
      },
    },
    practicalApplication: { type: Type.STRING, description: 'Aplicação prática para a igreja hoje' },
    conclusion: { type: Type.STRING, description: 'Conclusão edificante e convite à oração/decisão' },
    biblicalReferences: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Lista de referências bíblicas utilizadas no esboço',
    },
    supportCommentary: {
      type: Type.STRING,
      description: 'Breve nota exegética, histórica ou pastoral de apoio ao pregador',
    },
    bibliographicSource: {
      type: Type.STRING,
      description: 'Indicação de referência bibliográfica de estudo ou origem do material',
    },
    estimatedMinutes: { type: Type.INTEGER, description: 'Tempo estimado de ministração em minutos' },
  },
  required: [
    'title',
    'theme',
    'baseText',
    'keyVerse',
    'keyVerseRef',
    'introduction',
    'topics',
    'practicalApplication',
    'conclusion',
    'biblicalReferences',
    'supportCommentary',
    'bibliographicSource',
    'estimatedMinutes',
  ],
};

function sanitizeTheme(raw: string | undefined): (typeof ALLOWED_THEMES)[number] {
  if (!raw) return 'Fé';
  const match = ALLOWED_THEMES.find((t) => t.toLowerCase() === raw.trim().toLowerCase());
  return match ?? 'Fé';
}

// ============================================================================
// SERVER-SIDE AUTHENTICATION, PREACHER REGISTRY & PER-USER WORKSPACE ISOLATION
// ============================================================================

let ephemeralFallbackSigningKey: Buffer | null = null;

function getSessionSigningKey(): Buffer {
  const explicit = process.env.SESSION_SIGNING_KEY?.trim();
  if (explicit) {
    return crypto.createHash('sha256').update(explicit).digest();
  }
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey && geminiKey !== 'MY_GEMINI_API_KEY') {
    return crypto.createHmac('sha256', geminiKey).update('pulpito-session-key-v1').digest();
  }
  const devPass = process.env.DEV_ADMIN_PASSCODE?.trim();
  if (devPass) {
    return crypto.createHmac('sha256', devPass).update('pulpito-session-key-v1').digest();
  }
  if (!ephemeralFallbackSigningKey) {
    ephemeralFallbackSigningKey = crypto.randomBytes(32);
  }
  return ephemeralFallbackSigningKey;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

// Pre-computed scrypt(passcode, salt, 64) for the developer account (no plaintext in source)
const DEV_DEFAULT_SCRYPT_HASH =
  'e8b19c4d7a023f6158c0a9d41e7b2305:638eab3fac6f1bc8c8833ef14b10f63f82d2cb0b7942fe1168bc7633e4657c4caa63571875b3d81867d16308010d3d7538bc263c7fd421b93299285f4e9824f2';
const DEV_CANONICAL_USERNAME = 'Patrick Pessoa';
const DEV_USER_ID = 'usr-dev-patrick-pessoa';

export interface ServerEcclesiasticalData {
  titlePrefix: string; // Ex.: Pr., Ev., Pb., Dc., Miss., Prof., Ir.
  ministerialRole: string; // Ex.: Pastor, Evangelista, Presbítero, Diácono, Preletor, Professor de EBD
  churchName: string; // Igreja / Denominação
  congregation: string; // Congregação / Campo / Setor
  convention: string; // Convenção / Ministério (ex.: CGADB, CONAMAD)
  credentialNumber: string; // Nº Credencial / Matrícula Ministerial
  ordinationDate: string; // Data de Ordenação / Consagração
  seniorPastor: string; // Pastor Presidente
  ministryArea: string; // Área de Atuação Principal
}

export interface ServerUserThemePreferences {
  themeMode: 'kindle' | 'editorial';
  kindleSettings?: Record<string, unknown>;
  darkMode?: boolean;
  fontSize?: 'sm' | 'md' | 'lg' | 'xl';
  updatedAt?: string;
}

export interface ServerUserRecord {
  id: string;
  username: string;
  passwordHash: string;
  role: 'developer' | 'preacher';
  status: 'ativo' | 'bloqueado';
  fullName: string;
  email: string;
  phone: string;
  cityState: string;
  birthDate: string;
  bio: string;
  photoDataUrl: string;
  ecclesiastical: ServerEcclesiasticalData;
  themePreferences?: ServerUserThemePreferences;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export type PublicPreacherUser = Omit<ServerUserRecord, 'passwordHash'>;

function resolveBaseDataDir(): string {
  const customDir = process.env.SERVER_DATA_DIR?.trim();
  if (customDir) return path.resolve(customDir);
  if (IS_VERCEL_RUNTIME) {
    return path.join(os.tmpdir(), 'pulpito_palavra_server_data');
  }
  return path.resolve(process.cwd(), '.server_data');
}

let SERVER_DATA_DIR = resolveBaseDataDir();
let USERS_DB_PATH = path.resolve(SERVER_DATA_DIR, 'preachers_registry.json');
let WORKSPACES_DIR = path.resolve(SERVER_DATA_DIR, 'workspaces');
let BACKUPS_DIR = path.resolve(SERVER_DATA_DIR, 'backups');

export interface ServerBackupSnapshot {
  id: string;
  userId: string;
  authorName: string;
  label: string;
  trigger: 'manual' | 'auto';
  createdAt: string;
  sizeBytes: number;
  stats: {
    sermonsCount: number;
    studiesCount: number;
    ebdCount: number;
    appointmentsCount: number;
    notesCount: number;
    highlightsCount: number;
  };
  workspace: Record<string, unknown>;
}

function ensureServerDataDirs() {
  const mkDirs = (baseDir: string) => {
    const wsDir = path.resolve(baseDir, 'workspaces');
    const bpDir = path.resolve(baseDir, 'backups');
    if (!fs.existsSync(baseDir)) fs.mkdirSync(baseDir, { recursive: true });
    if (!fs.existsSync(wsDir)) fs.mkdirSync(wsDir, { recursive: true });
    if (!fs.existsSync(bpDir)) fs.mkdirSync(bpDir, { recursive: true });
  };

  try {
    mkDirs(SERVER_DATA_DIR);
  } catch {
    // Fallback cleanly to OS temp directory on read-only filesystems (e.g., serverless)
    SERVER_DATA_DIR = path.join(os.tmpdir(), 'pulpito_palavra_server_data');
    USERS_DB_PATH = path.resolve(SERVER_DATA_DIR, 'preachers_registry.json');
    WORKSPACES_DIR = path.resolve(SERVER_DATA_DIR, 'workspaces');
    BACKUPS_DIR = path.resolve(SERVER_DATA_DIR, 'backups');
    mkDirs(SERVER_DATA_DIR);
  }
}

function writeFileAtomic(targetPath: string, content: string): void {
  ensureServerDataDirs();
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmpPath, content, 'utf8');
    fs.renameSync(tmpPath, targetPath);
  } catch {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup error
    }
    fs.writeFileSync(targetPath, content, 'utf8');
  }
}

function hashPasswordScrypt(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  try {
    const derived = crypto.scryptSync(plainPassword, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyDeveloperPasscode(plainPassword: string, storedHash: string): boolean {
  const envPass = process.env.DEV_ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) {
    const a = Buffer.from(plainPassword, 'utf8');
    const b = Buffer.from(envPass, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
    return verifyPasswordScrypt(plainPassword, storedHash);
  }
  return (
    verifyPasswordScrypt(plainPassword, storedHash) ||
    verifyPasswordScrypt(plainPassword, DEV_DEFAULT_SCRYPT_HASH)
  );
}

function buildDefaultDeveloperRecord(): ServerUserRecord {
  const nowIso = new Date().toISOString();
  return {
    id: DEV_USER_ID,
    username: DEV_CANONICAL_USERNAME,
    passwordHash: DEV_DEFAULT_SCRYPT_HASH,
    role: 'developer',
    status: 'ativo',
    fullName: 'Patrick Pessoa',
    email: 'patrickrodack@gmail.com',
    phone: '',
    cityState: 'Brasil',
    birthDate: '1996-09-19',
    bio: 'Desenvolvedor do Sistema e Ministro do Evangelho · Púlpito & Palavra',
    photoDataUrl: '',
    ecclesiastical: {
      titlePrefix: 'Pr.',
      ministerialRole: 'Ministro / Desenvolvedor Geral',
      churchName: 'Púlpito & Palavra — Coordenação Geral',
      congregation: 'Sede Geral',
      convention: 'Coordenação Ministerial',
      credentialNumber: 'DEV-0001',
      ordinationDate: '',
      seniorPastor: '',
      ministryArea: 'Pregação Expositiva, Ensino Bíblico & Desenvolvimento',
    },
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function loadUsersRegistry(): ServerUserRecord[] {
  ensureServerDataDirs();
  let list: ServerUserRecord[] = [];
  try {
    if (fs.existsSync(USERS_DB_PATH)) {
      const raw = fs.readFileSync(USERS_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        list = parsed;
      }
    }
  } catch {
    list = [];
  }

  // Ensure the Developer account always exists directly from code
  const devIndex = list.findIndex(
    (u) =>
      u.id === DEV_USER_ID ||
      u.username.trim().replace(/\s+/g, ' ').toLowerCase() ===
        DEV_CANONICAL_USERNAME.toLowerCase()
  );
  if (devIndex === -1) {
    list.unshift(buildDefaultDeveloperRecord());
    try {
      saveUsersRegistry(list);
    } catch {
      // Non-fatal on read-only serverless filesystems; built-in developer remains in memory
    }
  } else {
    list[devIndex].role = 'developer';
    list[devIndex].status = 'ativo';
    if (!list[devIndex].username || !list[devIndex].username.trim()) {
      list[devIndex].username = DEV_CANONICAL_USERNAME;
    }
    if (!list[devIndex].passwordHash) {
      list[devIndex].passwordHash = DEV_DEFAULT_SCRYPT_HASH;
    }
  }
  return list;
}

function saveUsersRegistry(users: ServerUserRecord[]): void {
  ensureServerDataDirs();
  writeFileAtomic(USERS_DB_PATH, JSON.stringify(users, null, 2));
}

function toPublicUser(u: ServerUserRecord): PublicPreacherUser {
  const { passwordHash: _ignored, ...rest } = u;
  if (!rest.themePreferences) {
    try {
      const wsPath = resolveUserWorkspacePath(u.id);
      if (wsPath && fs.existsSync(wsPath)) {
        const wsRaw = JSON.parse(fs.readFileSync(wsPath, 'utf8'));
        if (wsRaw && (wsRaw.themeMode === 'kindle' || wsRaw.themeMode === 'editorial')) {
          rest.themePreferences = {
            themeMode: wsRaw.themeMode,
            kindleSettings:
              wsRaw.kindleSettings && typeof wsRaw.kindleSettings === 'object'
                ? wsRaw.kindleSettings
                : undefined,
            darkMode: typeof wsRaw.darkMode === 'boolean' ? wsRaw.darkMode : undefined,
            fontSize:
              wsRaw.fontSize === 'sm' ||
              wsRaw.fontSize === 'md' ||
              wsRaw.fontSize === 'lg' ||
              wsRaw.fontSize === 'xl'
                ? wsRaw.fontSize
                : undefined,
            updatedAt: typeof wsRaw.lastSyncedAt === 'string' ? wsRaw.lastSyncedAt : undefined,
          };
        }
      }
    } catch {
      // Ignore read errors
    }
  }
  return rest;
}

function signAuthToken(userId: string, role: 'developer' | 'preacher'): string {
  const payload = JSON.stringify({
    sub: userId,
    role,
    exp: Date.now() + SESSION_TTL_MS,
  });
  const b64Payload = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(b64Payload)
    .digest('base64url');
  return `${b64Payload}.${sig}`;
}

function verifyAuthToken(token: string): { sub: string; role: 'developer' | 'preacher' } | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64Payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(b64Payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(b64Payload, 'base64url').toString('utf8')) as {
      sub?: string;
      role?: 'developer' | 'preacher';
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return {
      sub: parsed.sub,
      role: parsed.role === 'developer' ? 'developer' : 'preacher',
    };
  } catch {
    return null;
  }
}

function extractBearerUser(req: express.Request): ServerUserRecord | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const verified = verifyAuthToken(token);
  if (!verified) return null;
  const users = loadUsersRegistry();
  const user = users.find((u) => u.id === verified.sub);
  if (!user || user.status === 'bloqueado') return null;
  return user;
}

function sanitizePhotoDataUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    !/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) ||
    trimmed.length > 450_000
  ) {
    return '';
  }
  return trimmed;
}

function sanitizeEcclesiasticalInput(raw: unknown): ServerEcclesiasticalData {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const str = (key: string, max = 140, fallback = '') =>
    typeof obj[key] === 'string' ? (obj[key] as string).trim().slice(0, max) : fallback;
  return {
    titlePrefix: str('titlePrefix', 25, 'Pr.'),
    ministerialRole: str('ministerialRole', 80, 'Preletor(a)'),
    churchName: str('churchName', 160, ''),
    congregation: str('congregation', 140, ''),
    convention: str('convention', 120, ''),
    credentialNumber: str('credentialNumber', 60, ''),
    ordinationDate: str('ordinationDate', 30, ''),
    seniorPastor: str('seniorPastor', 140, ''),
    ministryArea: str('ministryArea', 140, 'Pregação e Ensino da Palavra'),
  };
}

function resolveUserWorkspacePath(userId: string): string | null {
  const cleanId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId || cleanId !== userId) return null;
  ensureServerDataDirs();
  const candidate = path.resolve(WORKSPACES_DIR, `${cleanId}.json`);
  if (!candidate.startsWith(WORKSPACES_DIR + path.sep)) return null;
  return candidate;
}

function resolveUserBackupsPath(userId: string): string | null {
  const cleanId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId || cleanId !== userId) return null;
  ensureServerDataDirs();
  const candidate = path.resolve(BACKUPS_DIR, `${cleanId}.json`);
  if (!candidate.startsWith(BACKUPS_DIR + path.sep)) return null;
  return candidate;
}

function loadUserBackups(userId: string): ServerBackupSnapshot[] {
  const bpPath = resolveUserBackupsPath(userId);
  if (!bpPath || !fs.existsSync(bpPath)) return [];
  try {
    const raw = fs.readFileSync(bpPath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUserBackups(userId: string, list: ServerBackupSnapshot[]): void {
  const bpPath = resolveUserBackupsPath(userId);
  if (!bpPath) return;
  writeFileAtomic(bpPath, JSON.stringify(list, null, 2));
}

function computeWorkspaceStats(ws: Record<string, unknown>) {
  const arrLen = (key: string) => (Array.isArray(ws[key]) ? (ws[key] as unknown[]).length : 0);
  const objLen = (key: string) =>
    ws[key] && typeof ws[key] === 'object' ? Object.keys(ws[key] as object).length : 0;
  return {
    sermonsCount: arrLen('customSermons') + objLen('editedBuiltInSermons'),
    studiesCount: arrLen('customStudies'),
    ebdCount: arrLen('customEbdLessons') + objLen('editedBuiltInEbdLessons'),
    appointmentsCount: arrLen('appointments'),
    notesCount: arrLen('notes'),
    highlightsCount: arrLen('highlights'),
  };
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);

  // Restore original /api/* path when Vercel rewrites /api/(.*) -> /api/index?__vercel_path=$1
  app.use((req, _res, next) => {
    if (req.url === '/api/index' || req.url.startsWith('/api/index?')) {
      try {
        const parsed = new URL(req.url, 'http://localhost');
        const vPath = parsed.searchParams.get('__vercel_path');
        if (vPath !== null) {
          parsed.searchParams.delete('__vercel_path');
          const qs = parsed.searchParams.toString();
          const cleanPath = vPath.replace(/^\/+/, '');
          req.url = `/api/${cleanPath}${qs ? `?${qs}` : ''}`;
        }
      } catch {
        // Keep original URL if parsing fails
      }
    }
    next();
  });

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  // Guard if serverless runtime pre-parsed req.body before Express body-parser runs
  app.use((req, _res, next) => {
    const anyReq = req as express.Request & { _body?: boolean };
    if (
      anyReq.body &&
      typeof anyReq.body === 'object' &&
      Object.keys(anyReq.body).length > 0 &&
      !anyReq._body
    ) {
      anyReq._body = true;
    }
    next();
  });

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      ok: true,
      service: 'pulpito-e-palavra',
      runtime: IS_VERCEL_RUNTIME ? 'vercel-serverless' : 'node-server',
      aiConfigured: hasGeminiKey,
      persistentSessionKey: Boolean(
        process.env.SESSION_SIGNING_KEY?.trim() ||
          hasGeminiKey ||
          process.env.DEV_ADMIN_PASSCODE?.trim()
      ),
      timestamp: new Date().toISOString(),
    });
  });

  // ==========================================================================
  // AUTHENTICATION & PREACHER REGISTRATION ENDPOINTS
  // ==========================================================================

  app.post('/api/auth/login', (req, res) => {
    const usernameInput =
      typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 100) : '';
    const passwordInput =
      typeof req.body?.password === 'string' ? req.body.password.trim().slice(0, 120) : '';

    if (!usernameInput || !passwordInput) {
      res.status(400).json({ error: 'Informe o nome de usuário e a senha para entrar.' });
      return;
    }

    const normalizedInput = usernameInput.replace(/\s+/g, ' ').toLowerCase();
    const users = loadUsersRegistry();
    const matched = users.find((u) => {
      const normalizedUser = u.username.trim().replace(/\s+/g, ' ').toLowerCase();
      const normalizedEmail = (u.email || '').trim().toLowerCase();
      return normalizedUser === normalizedInput || (normalizedEmail && normalizedEmail === normalizedInput);
    });

    if (!matched) {
      res.status(401).json({ error: 'Usuário ou senha inválidos. Verifique seus dados.' });
      return;
    }

    const validPassword =
      matched.role === 'developer'
        ? verifyDeveloperPasscode(passwordInput, matched.passwordHash)
        : verifyPasswordScrypt(passwordInput, matched.passwordHash);

    if (!validPassword) {
      res.status(401).json({ error: 'Usuário ou senha inválidos. Verifique seus dados.' });
      return;
    }

    if (matched.status === 'bloqueado') {
      res.status(403).json({
        error: 'Este cadastro encontra-se desativado. Entre em contato com o administrador.',
      });
      return;
    }

    matched.lastLoginAt = new Date().toISOString();
    try {
      saveUsersRegistry(users);
    } catch {
      // Non-fatal on ephemeral/read-only filesystems
    }

    const token = signAuthToken(matched.id, matched.role);
    res.json({
      token,
      user: toPublicUser(matched),
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const username =
      typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 60) : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password.trim().slice(0, 120) : '';
    const fullName =
      typeof req.body?.fullName === 'string' ? req.body.fullName.trim().slice(0, 120) : '';

    if (username.length < 3) {
      res.status(400).json({ error: 'O nome de usuário deve ter pelo menos 3 caracteres.' });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ error: 'A senha deve ter pelo menos 4 caracteres.' });
      return;
    }
    if (fullName.length < 3) {
      res.status(400).json({ error: 'Informe o nome completo do Preletor.' });
      return;
    }

    const users = loadUsersRegistry();
    const exists = users.some((u) => u.username.trim().toLowerCase() === username.toLowerCase());
    if (exists) {
      res.status(409).json({
        error: 'Este nome de usuário já está cadastrado. Escolha outro nome de usuário.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const newUser: ServerUserRecord = {
      id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      username,
      passwordHash: hashPasswordScrypt(password),
      role: 'preacher',
      status: 'ativo',
      fullName,
      email: typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 120) : '',
      phone: typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 50) : '',
      cityState:
        typeof req.body?.cityState === 'string' ? req.body.cityState.trim().slice(0, 100) : '',
      birthDate:
        typeof req.body?.birthDate === 'string' ? req.body.birthDate.trim().slice(0, 20) : '',
      bio: typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 600) : '',
      photoDataUrl: sanitizePhotoDataUrl(req.body?.photoDataUrl),
      ecclesiastical: sanitizeEcclesiasticalInput(req.body?.ecclesiastical),
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
    };

    users.push(newUser);
    saveUsersRegistry(users);

    const token = signAuthToken(newUser.id, newUser.role);
    res.status(201).json({
      token,
      user: toPublicUser(newUser),
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = extractBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.put('/api/auth/profile', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }

    const users = loadUsersRegistry();
    const idx = users.findIndex((u) => u.id === authUser.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }

    const target = users[idx];
    if (typeof req.body?.fullName === 'string' && req.body.fullName.trim().length >= 3) {
      target.fullName = req.body.fullName.trim().slice(0, 120);
    }
    if (typeof req.body?.email === 'string') {
      target.email = req.body.email.trim().slice(0, 120);
    }
    if (typeof req.body?.phone === 'string') {
      target.phone = req.body.phone.trim().slice(0, 50);
    }
    if (typeof req.body?.cityState === 'string') {
      target.cityState = req.body.cityState.trim().slice(0, 100);
    }
    if (typeof req.body?.birthDate === 'string') {
      target.birthDate = req.body.birthDate.trim().slice(0, 20);
    }
    if (typeof req.body?.bio === 'string') {
      target.bio = req.body.bio.trim().slice(0, 600);
    }
    if (req.body?.photoDataUrl !== undefined) {
      target.photoDataUrl = sanitizePhotoDataUrl(req.body.photoDataUrl);
    }
    if (req.body?.ecclesiastical && typeof req.body.ecclesiastical === 'object') {
      target.ecclesiastical = sanitizeEcclesiasticalInput(req.body.ecclesiastical);
    }
    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.trim().length >= 4) {
      target.passwordHash = hashPasswordScrypt(req.body.newPassword.trim().slice(0, 120));
    }

    target.updatedAt = new Date().toISOString();
    saveUsersRegistry(users);
    res.json({ user: toPublicUser(target) });
  });

  // ==========================================================================
  // PER-USER ISOLATED WORKSPACE SYNC ON SERVER
  // ==========================================================================

  app.get('/api/user/workspace', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }
    const wsPath = resolveUserWorkspacePath(authUser.id);
    if (!wsPath || !fs.existsSync(wsPath)) {
      res.json({ workspace: null });
      return;
    }
    try {
      const raw = fs.readFileSync(wsPath, 'utf8');
      res.json({ workspace: JSON.parse(raw) });
    } catch {
      res.json({ workspace: null });
    }
  });

  app.put('/api/user/workspace', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }
    const wsPath = resolveUserWorkspacePath(authUser.id);
    if (!wsPath) {
      res.status(400).json({ error: 'Identificador de usuário inválido.' });
      return;
    }
    const workspace = req.body?.workspace;
    if (!workspace || typeof workspace !== 'object') {
      res.status(400).json({ error: 'Dados do espaço de trabalho inválidos.' });
      return;
    }
    try {
      const nowIso = new Date().toISOString();
      writeFileAtomic(wsPath, JSON.stringify(workspace));

      // Also sync the user's selected theme preferences onto their user record
      if (workspace.themeMode === 'kindle' || workspace.themeMode === 'editorial') {
        const users = loadUsersRegistry();
        const idx = users.findIndex((u) => u.id === authUser.id);
        if (idx !== -1) {
          users[idx].themePreferences = {
            themeMode: workspace.themeMode,
            kindleSettings:
              workspace.kindleSettings && typeof workspace.kindleSettings === 'object'
                ? workspace.kindleSettings
                : users[idx].themePreferences?.kindleSettings,
            darkMode:
              typeof workspace.darkMode === 'boolean'
                ? workspace.darkMode
                : users[idx].themePreferences?.darkMode,
            fontSize:
              workspace.fontSize === 'sm' ||
              workspace.fontSize === 'md' ||
              workspace.fontSize === 'lg' ||
              workspace.fontSize === 'xl'
                ? workspace.fontSize
                : users[idx].themePreferences?.fontSize,
            updatedAt: nowIso,
          };
          saveUsersRegistry(users);
        }
      }

      res.json({ ok: true, updatedAt: nowIso });
    } catch {
      res.status(500).json({ error: 'Erro ao salvar espaço de trabalho no servidor.' });
    }
  });

  app.put('/api/user/theme', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }
    const rawThemeMode = req.body?.themeMode;
    if (rawThemeMode !== 'kindle' && rawThemeMode !== 'editorial') {
      res.status(400).json({ error: 'Tema inválido.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const prefs: ServerUserThemePreferences = {
      themeMode: rawThemeMode,
      kindleSettings:
        req.body?.kindleSettings && typeof req.body.kindleSettings === 'object'
          ? req.body.kindleSettings
          : authUser.themePreferences?.kindleSettings,
      darkMode:
        typeof req.body?.darkMode === 'boolean'
          ? req.body.darkMode
          : authUser.themePreferences?.darkMode,
      fontSize:
        req.body?.fontSize === 'sm' ||
        req.body?.fontSize === 'md' ||
        req.body?.fontSize === 'lg' ||
        req.body?.fontSize === 'xl'
          ? req.body.fontSize
          : authUser.themePreferences?.fontSize,
      updatedAt: nowIso,
    };

    try {
      const users = loadUsersRegistry();
      const idx = users.findIndex((u) => u.id === authUser.id);
      if (idx !== -1) {
        users[idx].themePreferences = prefs;
        users[idx].updatedAt = nowIso;
        saveUsersRegistry(users);
      }

      // Also update the user's workspace file if it exists so both stay in sync
      const wsPath = resolveUserWorkspacePath(authUser.id);
      if (wsPath && fs.existsSync(wsPath)) {
        try {
          const existingWs = JSON.parse(fs.readFileSync(wsPath, 'utf8'));
          if (existingWs && typeof existingWs === 'object') {
            existingWs.themeMode = prefs.themeMode;
            if (prefs.kindleSettings) existingWs.kindleSettings = prefs.kindleSettings;
            if (typeof prefs.darkMode === 'boolean') existingWs.darkMode = prefs.darkMode;
            if (prefs.fontSize) existingWs.fontSize = prefs.fontSize;
            existingWs.lastSyncedAt = nowIso;
            writeFileAtomic(wsPath, JSON.stringify(existingWs));
          }
        } catch {
          // Ignore workspace patch failure
        }
      }

      res.json({ ok: true, themePreferences: prefs });
    } catch {
      res.status(500).json({ error: 'Erro ao salvar preferência de tema.' });
    }
  });

  // ==========================================================================
  // PER-USER BACKUP SNAPSHOTS (POINTS OF RESTORATION ON SERVER)
  // ==========================================================================

  app.get('/api/user/backups', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }
    const list = loadUserBackups(authUser.id);
    const summaries = list.map(({ workspace: _ws, ...meta }) => meta);
    res.json({ backups: summaries });
  });

  app.get('/api/user/backups/:backupId', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }
    const list = loadUserBackups(authUser.id);
    const found = list.find((b) => b.id === req.params.backupId);
    if (!found) {
      res.status(404).json({ error: 'Ponto de restauração não encontrado.' });
      return;
    }
    res.json({ backup: found });
  });

  app.post('/api/user/backups', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }

    let workspace = req.body?.workspace as Record<string, unknown> | undefined;
    if (!workspace || typeof workspace !== 'object') {
      const wsPath = resolveUserWorkspacePath(authUser.id);
      if (wsPath && fs.existsSync(wsPath)) {
        try {
          workspace = JSON.parse(fs.readFileSync(wsPath, 'utf8'));
        } catch {
          workspace = undefined;
        }
      }
    }

    if (!workspace || typeof workspace !== 'object') {
      res.status(400).json({ error: 'Nenhum dado de acervo enviado para gerar o backup.' });
      return;
    }

    const rawLabel =
      typeof req.body?.label === 'string' && req.body.label.trim().length > 0
        ? req.body.label.trim().slice(0, 120)
        : `Ponto de Restauração (${new Date().toLocaleDateString('pt-BR')})`;
    const trigger: 'manual' | 'auto' = req.body?.trigger === 'auto' ? 'auto' : 'manual';
    const nowIso = new Date().toISOString();
    const serialized = JSON.stringify(workspace);

    const snapshot: ServerBackupSnapshot = {
      id: `bkp-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      userId: authUser.id,
      authorName: `${authUser.ecclesiastical?.titlePrefix || ''} ${authUser.fullName}`.trim(),
      label: rawLabel,
      trigger,
      createdAt: nowIso,
      sizeBytes: Buffer.byteLength(serialized, 'utf8'),
      stats: computeWorkspaceStats(workspace),
      workspace,
    };

    try {
      const existing = loadUserBackups(authUser.id);
      const updated = [snapshot, ...existing].slice(0, 20);
      saveUserBackups(authUser.id, updated);

      // Also ensure current workspace is persisted
      const wsPath = resolveUserWorkspacePath(authUser.id);
      if (wsPath) {
        writeFileAtomic(wsPath, serialized);
      }

      const summaries = updated.map(({ workspace: _ws, ...meta }) => meta);
      const { workspace: _omit, ...createdSummary } = snapshot;
      res.status(201).json({
        ok: true,
        backup: createdSummary,
        backups: summaries,
      });
    } catch {
      res.status(500).json({ error: 'Falha ao gravar o ponto de restauração no servidor.' });
    }
  });

  app.post('/api/user/backups/:backupId/restore', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }
    const list = loadUserBackups(authUser.id);
    const found = list.find((b) => b.id === req.params.backupId);
    if (!found) {
      res.status(404).json({ error: 'Ponto de restauração não encontrado.' });
      return;
    }

    try {
      const wsPath = resolveUserWorkspacePath(authUser.id);
      if (wsPath && req.body?.mode !== 'merge') {
        writeFileAtomic(wsPath, JSON.stringify(found.workspace));
      }
      res.json({
        ok: true,
        workspace: found.workspace,
        restoredLabel: found.label,
        restoredAt: new Date().toISOString(),
      });
    } catch {
      res.status(500).json({ error: 'Falha ao restaurar o ponto de backup.' });
    }
  });

  app.delete('/api/user/backups/:backupId', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }
    const list = loadUserBackups(authUser.id);
    const next = list.filter((b) => b.id !== req.params.backupId);
    saveUserBackups(authUser.id, next);
    const summaries = next.map(({ workspace: _ws, ...meta }) => meta);
    res.json({ ok: true, backups: summaries });
  });

  // ==========================================================================
  // DEVELOPER MASTER SYSTEM BACKUP (ALL USERS + ALL WORKSPACES)
  // ==========================================================================

  app.get('/api/dev/system-backup', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser || authUser.role !== 'developer') {
      res.status(403).json({ error: 'Acesso exclusivo ao Desenvolvedor.' });
      return;
    }

    try {
      const users = loadUsersRegistry();
      const workspacesMap: Record<string, unknown> = {};
      for (const u of users) {
        const wsPath = resolveUserWorkspacePath(u.id);
        if (wsPath && fs.existsSync(wsPath)) {
          try {
            workspacesMap[u.id] = JSON.parse(fs.readFileSync(wsPath, 'utf8'));
          } catch {
            // Skip malformed workspace
          }
        }
      }

      const masterPackage = {
        format: 'pulpito-palavra-master-system-backup-v1',
        exportedAt: new Date().toISOString(),
        exportedBy: authUser.fullName,
        usersCount: users.length,
        workspacesCount: Object.keys(workspacesMap).length,
        users,
        workspaces: workspacesMap,
      };

      res.json({ masterBackup: masterPackage });
    } catch {
      res.status(500).json({ error: 'Erro ao gerar o Backup Geral do Sistema.' });
    }
  });

  app.post('/api/dev/system-backup/restore', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser || authUser.role !== 'developer') {
      res.status(403).json({ error: 'Acesso exclusivo ao Desenvolvedor.' });
      return;
    }

    const pkg = req.body?.masterBackup;
    if (!pkg || typeof pkg !== 'object' || !Array.isArray(pkg.users)) {
      res.status(400).json({ error: 'Pacote de Backup Geral do Sistema inválido.' });
      return;
    }

    const mode: 'merge' | 'replace' = req.body?.mode === 'replace' ? 'replace' : 'merge';

    try {
      const currentUsers = loadUsersRegistry();
      const devAccount =
        currentUsers.find((u) => u.id === DEV_USER_ID || u.role === 'developer') ||
        buildDefaultDeveloperRecord();

      const incomingUsers = pkg.users as ServerUserRecord[];
      let nextUsers: ServerUserRecord[] = [];

      if (mode === 'replace') {
        nextUsers = [
          devAccount,
          ...incomingUsers.filter(
            (u) =>
              u &&
              typeof u.id === 'string' &&
              u.id !== DEV_USER_ID &&
              u.role !== 'developer' &&
              u.username?.trim().toLowerCase() !== DEV_CANONICAL_USERNAME.toLowerCase()
          ),
        ];
      } else {
        const byId = new Map<string, ServerUserRecord>();
        for (const u of currentUsers) {
          byId.set(u.id, u);
        }
        for (const inc of incomingUsers) {
          if (
            inc &&
            typeof inc.id === 'string' &&
            inc.id !== DEV_USER_ID &&
            inc.role !== 'developer'
          ) {
            byId.set(inc.id, inc);
          }
        }
        byId.set(devAccount.id, devAccount);
        nextUsers = Array.from(byId.values());
      }

      saveUsersRegistry(nextUsers);

      let restoredWorkspaces = 0;
      const incomingWorkspaces =
        pkg.workspaces && typeof pkg.workspaces === 'object'
          ? (pkg.workspaces as Record<string, unknown>)
          : {};

      for (const [uid, wsData] of Object.entries(incomingWorkspaces)) {
        if (wsData && typeof wsData === 'object') {
          const wsPath = resolveUserWorkspacePath(uid);
          if (wsPath) {
            writeFileAtomic(wsPath, JSON.stringify(wsData));
            restoredWorkspaces++;
          }
        }
      }

      res.json({
        ok: true,
        restoredUsersCount: nextUsers.length,
        restoredWorkspacesCount: restoredWorkspaces,
      });
    } catch {
      res.status(500).json({ error: 'Falha ao restaurar o Backup Geral do Sistema.' });
    }
  });

  // ==========================================================================
  // DEVELOPER-ONLY AREA ENDPOINTS (RESTRICTED TO ROLE === 'developer')
  // ==========================================================================

  app.get('/api/dev/users', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser || authUser.role !== 'developer') {
      res.status(403).json({ error: 'Acesso restrito exclusivamente ao Desenvolvedor.' });
      return;
    }

    const users = loadUsersRegistry();
    const enriched = users.map((u) => {
      const userBackups = loadUserBackups(u.id);
      let stats = {
        customSermons: 0,
        customStudies: 0,
        customEbd: 0,
        appointments: 0,
        notes: 0,
        highlightsCount: 0,
        workspaceSizeBytes: 0,
        backupsCount: userBackups.length,
        lastBackupAt: userBackups[0]?.createdAt ?? null,
      };
      const wsPath = resolveUserWorkspacePath(u.id);
      if (wsPath && fs.existsSync(wsPath)) {
        try {
          const rawWs = fs.readFileSync(wsPath, 'utf8');
          const parsed = JSON.parse(rawWs);
          stats = {
            ...stats,
            customSermons: Array.isArray(parsed?.customSermons) ? parsed.customSermons.length : 0,
            customStudies: Array.isArray(parsed?.customStudies) ? parsed.customStudies.length : 0,
            customEbd: Array.isArray(parsed?.customEbdLessons) ? parsed.customEbdLessons.length : 0,
            appointments: Array.isArray(parsed?.appointments) ? parsed.appointments.length : 0,
            notes: Array.isArray(parsed?.notes) ? parsed.notes.length : 0,
            highlightsCount: Array.isArray(parsed?.highlights) ? parsed.highlights.length : 0,
            workspaceSizeBytes: Buffer.byteLength(rawWs, 'utf8'),
          };
        } catch {
          // Ignore parse error
        }
      }
      return {
        ...toPublicUser(u),
        stats,
      };
    });

    res.json({ users: enriched });
  });

  // Individual Preacher Backup Download by Developer (Melhoria 9)
  app.get('/api/dev/users/:id/backup', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser || authUser.role !== 'developer') {
      res.status(403).json({ error: 'Acesso restrito exclusivamente ao Desenvolvedor.' });
      return;
    }

    const targetId = String(req.params.id || '').trim();
    const users = loadUsersRegistry();
    const target = users.find((u) => u.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'Preletor não encontrado.' });
      return;
    }

    let workspace: Record<string, unknown> = {};
    const wsPath = resolveUserWorkspacePath(target.id);
    if (wsPath && fs.existsSync(wsPath)) {
      try {
        workspace = JSON.parse(fs.readFileSync(wsPath, 'utf8'));
      } catch {
        workspace = {};
      }
    }

    res.json({
      backupPackage: {
        format: 'pulpito-palavra-user-backup-v1',
        app: 'Púlpito & Palavra',
        backupType: 'individual-preacher-backup',
        exportedAt: new Date().toISOString(),
        userProfile: toPublicUser(target),
        workspace,
      },
    });
  });

  // Create Server Restore Point Snapshot for a specific Preacher by Developer (Melhoria 9)
  app.post('/api/dev/users/:id/snapshot', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser || authUser.role !== 'developer') {
      res.status(403).json({ error: 'Acesso restrito exclusivamente ao Desenvolvedor.' });
      return;
    }

    const targetId = String(req.params.id || '').trim();
    const users = loadUsersRegistry();
    const target = users.find((u) => u.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'Preletor não encontrado.' });
      return;
    }

    let workspace: Record<string, unknown> = {};
    const wsPath = resolveUserWorkspacePath(target.id);
    if (wsPath && fs.existsSync(wsPath)) {
      try {
        workspace = JSON.parse(fs.readFileSync(wsPath, 'utf8'));
      } catch {
        workspace = {};
      }
    }

    const nowIso = new Date().toISOString();
    const serialized = JSON.stringify(workspace);
    const label =
      typeof req.body?.label === 'string' && req.body.label.trim().length > 0
        ? req.body.label.trim().slice(0, 120)
        : `Snapshot Administrativo (${new Date().toLocaleDateString('pt-BR')})`;

    const snapshot: ServerBackupSnapshot = {
      id: `bkp-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      userId: target.id,
      authorName: `${target.ecclesiastical?.titlePrefix || ''} ${target.fullName}`.trim(),
      label,
      trigger: 'manual',
      createdAt: nowIso,
      sizeBytes: Buffer.byteLength(serialized, 'utf8'),
      stats: computeWorkspaceStats(workspace),
      workspace,
    };

    try {
      const existing = loadUserBackups(target.id);
      const updated = [snapshot, ...existing].slice(0, 20);
      saveUserBackups(target.id, updated);
      const { workspace: _omit, ...createdSummary } = snapshot;
      res.status(201).json({
        ok: true,
        backup: createdSummary,
      });
    } catch {
      res.status(500).json({ error: 'Não foi possível gerar o snapshot do preletor.' });
    }
  });

  app.post('/api/dev/users', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser || authUser.role !== 'developer') {
      res.status(403).json({ error: 'Acesso restrito exclusivamente ao Desenvolvedor.' });
      return;
    }

    const username =
      typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 60) : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password.trim().slice(0, 120) : '';
    const fullName =
      typeof req.body?.fullName === 'string' ? req.body.fullName.trim().slice(0, 120) : '';

    if (username.length < 3) {
      res.status(400).json({ error: 'O nome de usuário deve ter pelo menos 3 caracteres.' });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ error: 'A senha deve ter pelo menos 4 caracteres.' });
      return;
    }
    if (fullName.length < 3) {
      res.status(400).json({ error: 'Informe o nome completo do Preletor.' });
      return;
    }

    const users = loadUsersRegistry();
    if (users.some((u) => u.username.trim().toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: 'Já existe um usuário com este login.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const created: ServerUserRecord = {
      id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      username,
      passwordHash: hashPasswordScrypt(password),
      role: 'preacher',
      status: req.body?.status === 'bloqueado' ? 'bloqueado' : 'ativo',
      fullName,
      email: typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 120) : '',
      phone: typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 50) : '',
      cityState:
        typeof req.body?.cityState === 'string' ? req.body.cityState.trim().slice(0, 100) : '',
      birthDate:
        typeof req.body?.birthDate === 'string' ? req.body.birthDate.trim().slice(0, 20) : '',
      bio: typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 600) : '',
      photoDataUrl: sanitizePhotoDataUrl(req.body?.photoDataUrl),
      ecclesiastical: sanitizeEcclesiasticalInput(req.body?.ecclesiastical),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    users.push(created);
    saveUsersRegistry(users);
    res.status(201).json({ user: toPublicUser(created) });
  });

  app.put('/api/dev/users/:id', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser || authUser.role !== 'developer') {
      res.status(403).json({ error: 'Acesso restrito exclusivamente ao Desenvolvedor.' });
      return;
    }

    const targetId = String(req.params.id || '').trim();
    const users = loadUsersRegistry();
    const idx = users.findIndex((u) => u.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }

    const target = users[idx];
    if (
      typeof req.body?.username === 'string' &&
      req.body.username.trim().length >= 3 &&
      target.role !== 'developer'
    ) {
      const nextUsername = req.body.username.trim().slice(0, 60);
      const duplicate = users.some(
        (u, i) => i !== idx && u.username.trim().toLowerCase() === nextUsername.toLowerCase()
      );
      if (duplicate) {
        res.status(409).json({ error: 'Outro usuário já utiliza este login.' });
        return;
      }
      target.username = nextUsername;
    }

    if (typeof req.body?.fullName === 'string' && req.body.fullName.trim().length >= 3) {
      target.fullName = req.body.fullName.trim().slice(0, 120);
    }
    if (typeof req.body?.email === 'string') {
      target.email = req.body.email.trim().slice(0, 120);
    }
    if (typeof req.body?.phone === 'string') {
      target.phone = req.body.phone.trim().slice(0, 50);
    }
    if (typeof req.body?.cityState === 'string') {
      target.cityState = req.body.cityState.trim().slice(0, 100);
    }
    if (typeof req.body?.birthDate === 'string') {
      target.birthDate = req.body.birthDate.trim().slice(0, 20);
    }
    if (typeof req.body?.bio === 'string') {
      target.bio = req.body.bio.trim().slice(0, 600);
    }
    if (req.body?.photoDataUrl !== undefined) {
      target.photoDataUrl = sanitizePhotoDataUrl(req.body.photoDataUrl);
    }
    if (req.body?.ecclesiastical && typeof req.body.ecclesiastical === 'object') {
      target.ecclesiastical = sanitizeEcclesiasticalInput(req.body.ecclesiastical);
    }
    if (target.role !== 'developer' && (req.body?.status === 'ativo' || req.body?.status === 'bloqueado')) {
      target.status = req.body.status;
    }
    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.trim().length >= 4) {
      target.passwordHash = hashPasswordScrypt(req.body.newPassword.trim().slice(0, 120));
    }

    target.updatedAt = new Date().toISOString();
    saveUsersRegistry(users);
    res.json({ user: toPublicUser(target) });
  });

  app.delete('/api/dev/users/:id', (req, res) => {
    const authUser = extractBearerUser(req);
    if (!authUser || authUser.role !== 'developer') {
      res.status(403).json({ error: 'Acesso restrito exclusivamente ao Desenvolvedor.' });
      return;
    }

    const targetId = String(req.params.id || '').trim();
    const users = loadUsersRegistry();
    const target = users.find((u) => u.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }
    if (target.role === 'developer') {
      res.status(400).json({ error: 'A conta principal do Desenvolvedor não pode ser excluída.' });
      return;
    }

    const remaining = users.filter((u) => u.id !== targetId);
    saveUsersRegistry(remaining);

    const wsPath = resolveUserWorkspacePath(targetId);
    if (wsPath && fs.existsSync(wsPath)) {
      try {
        fs.unlinkSync(wsPath);
      } catch {
        // Ignore unlink errors
      }
    }

    res.json({ ok: true });
  });

  // 1. Biblical Verse Lookup & Brief Explanation
  app.post('/api/verse-lookup', async (req, res) => {
    try {
      const reference = typeof req.body?.reference === 'string' ? req.body.reference.trim() : '';
      if (!reference || reference.length > 120) {
        res.status(400).json({ error: 'Informe uma referência bíblica válida (ex.: João 3.16).' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Forneça o texto bíblico em português (estilo fiel clássico como Almeida Corrigida Fiel / Revista e Corrigida) e uma breve explanação pastoral e teológica para a referência: "${reference}".`,
        config: {
          systemInstruction:
            'Você é um assistente bíblico-teológico evangélico pentecostal (tradição das Assembleias de Deus). Responda em português do Brasil claro, reverente, fiel às Escrituras e conciso.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reference: { type: Type.STRING },
              book: { type: Type.STRING },
              testament: { type: Type.STRING, description: 'Antigo Testamento ou Novo Testamento' },
              text: { type: Type.STRING, description: 'Texto bíblico completo da referência solicitada' },
              explanation: {
                type: Type.STRING,
                description: 'Breve explanação exegética e teológica em 2 a 3 frases objetivas',
              },
              application: {
                type: Type.STRING,
                description: 'Aplicação prática ministerial em 1 frase',
              },
            },
            required: ['reference', 'book', 'testament', 'text', 'explanation', 'application'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        reference: parsed.reference || reference,
        book: parsed.book || 'Bíblia Sagrada',
        testament:
          parsed.testament === 'Antigo Testamento' ? 'Antigo Testamento' : 'Novo Testamento',
        text: parsed.text || '',
        explanation: parsed.explanation || '',
        application: parsed.application || '',
      });
    } catch (error) {
      handleApiError(res, error, 'Não foi possível consultar o versículo neste momento.');
    }
  });

  // 2. Generate Structured Sermon Grounded in App Library Context
  app.post('/api/generate-sermon', async (req, res) => {
    try {
      const theme = typeof req.body?.theme === 'string' ? req.body.theme.trim().slice(0, 120) : '';
      const verse = typeof req.body?.verse === 'string' ? req.body.verse.trim().slice(0, 200) : '';
      const occasion =
        typeof req.body?.occasion === 'string' ? req.body.occasion.trim().slice(0, 100) : 'Culto de Ensino';
      const pastorNotes =
        typeof req.body?.pastorNotes === 'string' ? req.body.pastorNotes.trim().slice(0, 1500) : '';
      const libraryContext =
        typeof req.body?.libraryContext === 'string'
          ? req.body.libraryContext.trim().slice(0, 8000)
          : '';
      const rawDuration = Number(req.body?.durationMinutes);
      const durationMinutes = Number.isFinite(rawDuration)
        ? Math.max(10, Math.min(120, Math.round(rawDuration)))
        : 40;

      if (!theme && !verse) {
        res.status(400).json({ error: 'Informe ao menos um tema ou um versículo bíblico.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        'Elabore um esboço completo de ministração bíblica pronto para o púlpito, seguindo rigorosamente a estrutura homilética da plataforma.',
        `Tema solicitado: ${theme || 'Definir conforme o versículo'}`,
        `Versículo ou texto base solicitado: ${verse || 'Escolher passagem bíblica central adequada ao tema'}`,
        `Ocasião / Público: ${occasion}`,
        `Duração desejada: ${durationMinutes} minutos`,
        pastorNotes ? `Observações e ênfase do pregador: ${pastorNotes}` : '',
        libraryContext
          ? `\nCONTEÚDO DE APOIO DO ACERVO DA PLATAFORMA (utilize como base teológica, referências e harmonia doutrinária, sintetizando uma mensagem original e coesa):\n${libraryContext}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'Você é um teólogo e homileta evangélico da tradição pentecostal clássica / Assembleias de Deus. Produza esboços originais, biblicamente fiéis, profundos, claros e práticos para o púlpito em português do Brasil. Inclua 3 ou 4 tópicos bem desenvolvidos com subtópicos e referências bíblicas reais. Respeite direitos autorais: nunca copie livros inteiros, apenas crie conteúdo expositivo original com indicações bibliográficas de estudo.',
          responseMimeType: 'application/json',
          responseSchema: SERMON_OBJECT_SCHEMA,
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        sermon: {
          ...parsed,
          theme: sanitizeTheme(parsed.theme || theme),
          estimatedMinutes: durationMinutes,
          isCustom: true,
        },
      });
    } catch (error) {
      handleApiError(res, error, 'Não foi possível gerar a ministração neste momento.');
    }
  });

  // 3. Import & Digitize User Material (Photos, PDFs, Text) into Structured Sermons
  app.post('/api/digitize-material', async (req, res) => {
    try {
      const collectionName =
        typeof req.body?.collectionName === 'string'
          ? req.body.collectionName.trim().slice(0, 120)
          : 'Coletânea Digitalizada';
      const rawText =
        typeof req.body?.rawText === 'string' ? req.body.rawText.trim().slice(0, 40000) : '';
      const fileName =
        typeof req.body?.fileName === 'string' ? req.body.fileName.trim().slice(0, 180) : '';
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
      const fileBase64 =
        typeof req.body?.fileBase64 === 'string' ? req.body.fileBase64.trim() : '';

      if (!rawText && !fileBase64) {
        res
          .status(400)
          .json({ error: 'Envie um arquivo (foto, PDF ou texto) ou cole o conteúdo a digitalizar.' });
        return;
      }

      if (fileBase64) {
        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
          res.status(400).json({
            error:
              'Formato de arquivo não suportado. Utilize imagens (JPG, PNG, WEBP), PDF ou arquivos de texto (TXT, MD).',
          });
          return;
        }
        if (fileBase64.length > 14 * 1024 * 1024) {
          res.status(413).json({ error: 'O arquivo excede o limite máximo de 10 MB.' });
          return;
        }
      }

      const ai = getGeminiClient();

      const instructionText = [
        `Digitalize, transcreva fielmente e organize o material ministerial enviado pelo usuário para a coletânea "${collectionName}".`,
        fileName ? `Arquivo enviado: ${fileName}` : '',
        'Regras obrigatórias:',
        '1. Preserve fielmente as ideias, textos bíblicos, tópicos e ilustrações do autor original.',
        '2. Estruture o conteúdo no padrão homilético da plataforma (título, texto base, versículo-chave, introdução, tópicos com subtópicos e referências, aplicação prática, conclusão, referências bíblicas e comentário de apoio).',
        '3. Se o material contiver MAIS DE UMA pregação/esboço/estudo separado, extraia cada um como um item distinto no array "sermons" (até 6 ministrações por importação).',
        '4. Classifique cada item em um dos 20 temas oficiais da plataforma.',
        rawText ? `\nCONTEÚDO ENVIADO PELO USUÁRIO:\n${rawText}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (fileBase64 && mimeType && !mimeType.startsWith('text/')) {
        parts.push({
          inlineData: {
            mimeType,
            data: fileBase64,
          },
        });
      }

      parts.push({ text: instructionText });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction:
            'Você é um especialista em digitalização e organização editorial de materiais ministeriais cristãos (cadernos de pregação, anotações manuscritas, apostilas e esboços). Transcreva e estruture com alta fidelidade em português do Brasil.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedSummary: {
                type: Type.STRING,
                description: 'Resumo breve do que foi identificado e digitalizado no material',
              },
              sermons: {
                type: Type.ARRAY,
                items: SERMON_OBJECT_SCHEMA,
                description: 'Lista de ministrações estruturadas extraídas do material',
              },
            },
            required: ['detectedSummary', 'sermons'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const digitizedSermons = Array.isArray(parsed.sermons)
        ? parsed.sermons.map((s: Record<string, unknown>) => ({
            ...s,
            theme: sanitizeTheme(typeof s.theme === 'string' ? s.theme : undefined),
            bibliographicSource:
              typeof s.bibliographicSource === 'string' && s.bibliographicSource.trim()
                ? s.bibliographicSource
                : `Material digitalizado pelo ministro (${fileName || collectionName}).`,
            estimatedMinutes:
              typeof s.estimatedMinutes === 'number' && s.estimatedMinutes >= 5
                ? Math.round(s.estimatedMinutes)
                : 35,
            isCustom: true,
          }))
        : [];

      if (digitizedSermons.length === 0) {
        res.status(422).json({
          error:
            'Não foi possível identificar conteúdo ministerial legível no material enviado. Tente uma imagem mais nítida ou um texto mais detalhado.',
        });
        return;
      }

      res.json({
        detectedSummary:
          parsed.detectedSummary || `${digitizedSermons.length} ministração(ões) digitalizada(s).`,
        sermons: digitizedSermons,
      });
    } catch (error) {
      handleApiError(res, error, 'Não foi possível digitalizar o material enviado.');
    }
  });

  // 4. Online Automatic Download of 100% Complete Portuguese Bible (ACF / AA) for IndexedDB Offline Storage
  const bibleMemoryCache = new Map<
    string,
    {
      version: string;
      versionName: string;
      totalBooks: number;
      totalChapters: number;
      totalVerses: number;
      books: Array<{
        id: string;
        abbrev: string;
        name: string;
        testament: 'Antigo Testamento' | 'Novo Testamento';
        division: string;
        chapters: string[][];
      }>;
    }
  >();

  const CANON_BOOK_META: Array<{
    id: string;
    name: string;
    abbrev: string;
    testament: 'Antigo Testamento' | 'Novo Testamento';
    division: string;
  }> = [
    { id: 'gn', name: 'Gênesis', abbrev: 'Gn', testament: 'Antigo Testamento', division: 'Pentateuco' },
    { id: 'ex', name: 'Êxodo', abbrev: 'Êx', testament: 'Antigo Testamento', division: 'Pentateuco' },
    { id: 'lv', name: 'Levítico', abbrev: 'Lv', testament: 'Antigo Testamento', division: 'Pentateuco' },
    { id: 'nm', name: 'Números', abbrev: 'Nm', testament: 'Antigo Testamento', division: 'Pentateuco' },
    { id: 'dt', name: 'Deuteronômio', abbrev: 'Dt', testament: 'Antigo Testamento', division: 'Pentateuco' },
    { id: 'js', name: 'Josué', abbrev: 'Js', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: 'jz', name: 'Juízes', abbrev: 'Jz', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: 'rt', name: 'Rute', abbrev: 'Rt', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: '1sm', name: '1 Samuel', abbrev: '1 Sm', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: '2sm', name: '2 Samuel', abbrev: '2 Sm', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: '1rs', name: '1 Reis', abbrev: '1 Rs', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: '2rs', name: '2 Reis', abbrev: '2 Rs', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: '1cr', name: '1 Crônicas', abbrev: '1 Cr', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: '2cr', name: '2 Crônicas', abbrev: '2 Cr', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: 'ed', name: 'Esdras', abbrev: 'Ed', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: 'ne', name: 'Neemias', abbrev: 'Ne', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: 'et', name: 'Ester', abbrev: 'Et', testament: 'Antigo Testamento', division: 'Históricos' },
    { id: 'job', name: 'Jó', abbrev: 'Jó', testament: 'Antigo Testamento', division: 'Poéticos' },
    { id: 'sl', name: 'Salmos', abbrev: 'Sl', testament: 'Antigo Testamento', division: 'Poéticos' },
    { id: 'pv', name: 'Provérbios', abbrev: 'Pv', testament: 'Antigo Testamento', division: 'Poéticos' },
    { id: 'ec', name: 'Eclesiastes', abbrev: 'Ec', testament: 'Antigo Testamento', division: 'Poéticos' },
    { id: 'ct', name: 'Cantares', abbrev: 'Ct', testament: 'Antigo Testamento', division: 'Poéticos' },
    { id: 'is', name: 'Isaías', abbrev: 'Is', testament: 'Antigo Testamento', division: 'Profetas Maiores' },
    { id: 'jr', name: 'Jeremias', abbrev: 'Jr', testament: 'Antigo Testamento', division: 'Profetas Maiores' },
    { id: 'lm', name: 'Lamentações', abbrev: 'Lm', testament: 'Antigo Testamento', division: 'Profetas Maiores' },
    { id: 'ez', name: 'Ezequiel', abbrev: 'Ez', testament: 'Antigo Testamento', division: 'Profetas Maiores' },
    { id: 'dn', name: 'Daniel', abbrev: 'Dn', testament: 'Antigo Testamento', division: 'Profetas Maiores' },
    { id: 'os', name: 'Oséias', abbrev: 'Os', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'jl', name: 'Joel', abbrev: 'Jl', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'am', name: 'Amós', abbrev: 'Am', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'ob', name: 'Obadias', abbrev: 'Ob', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'jn', name: 'Jonas', abbrev: 'Jn', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'mq', name: 'Miqueias', abbrev: 'Mq', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'na', name: 'Naum', abbrev: 'Na', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'hc', name: 'Habacuque', abbrev: 'Hc', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'sf', name: 'Sofonias', abbrev: 'Sf', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'ag', name: 'Ageu', abbrev: 'Ag', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'zc', name: 'Zacarias', abbrev: 'Zc', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'ml', name: 'Malaquias', abbrev: 'Ml', testament: 'Antigo Testamento', division: 'Profetas Menores' },
    { id: 'mt', name: 'Mateus', abbrev: 'Mt', testament: 'Novo Testamento', division: 'Evangelhos' },
    { id: 'mc', name: 'Marcos', abbrev: 'Mc', testament: 'Novo Testamento', division: 'Evangelhos' },
    { id: 'lc', name: 'Lucas', abbrev: 'Lc', testament: 'Novo Testamento', division: 'Evangelhos' },
    { id: 'jo', name: 'João', abbrev: 'Jo', testament: 'Novo Testamento', division: 'Evangelhos' },
    { id: 'at', name: 'Atos dos Apóstolos', abbrev: 'At', testament: 'Novo Testamento', division: 'Histórico do NT' },
    { id: 'rm', name: 'Romanos', abbrev: 'Rm', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: '1co', name: '1 Coríntios', abbrev: '1 Co', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: '2co', name: '2 Coríntios', abbrev: '2 Co', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: 'gl', name: 'Gálatas', abbrev: 'Gl', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: 'ef', name: 'Efésios', abbrev: 'Ef', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: 'fp', name: 'Filipenses', abbrev: 'Fp', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: 'cl', name: 'Colossenses', abbrev: 'Cl', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: '1ts', name: '1 Tessalonicenses', abbrev: '1 Ts', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: '2ts', name: '2 Tessalonicenses', abbrev: '2 Ts', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: '1tm', name: '1 Timóteo', abbrev: '1 Tm', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: '2tm', name: '2 Timóteo', abbrev: '2 Tm', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: 'tt', name: 'Tito', abbrev: 'Tt', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: 'fm', name: 'Filemom', abbrev: 'Fm', testament: 'Novo Testamento', division: 'Cartas Paulinas' },
    { id: 'hb', name: 'Hebreus', abbrev: 'Hb', testament: 'Novo Testamento', division: 'Cartas Gerais' },
    { id: 'tg', name: 'Tiago', abbrev: 'Tg', testament: 'Novo Testamento', division: 'Cartas Gerais' },
    { id: '1pe', name: '1 Pedro', abbrev: '1 Pe', testament: 'Novo Testamento', division: 'Cartas Gerais' },
    { id: '2pe', name: '2 Pedro', abbrev: '2 Pe', testament: 'Novo Testamento', division: 'Cartas Gerais' },
    { id: '1jo', name: '1 João', abbrev: '1 Jo', testament: 'Novo Testamento', division: 'Cartas Gerais' },
    { id: '2jo', name: '2 João', abbrev: '2 Jo', testament: 'Novo Testamento', division: 'Cartas Gerais' },
    { id: '3jo', name: '3 João', abbrev: '3 Jo', testament: 'Novo Testamento', division: 'Cartas Gerais' },
    { id: 'jd', name: 'Judas', abbrev: 'Jd', testament: 'Novo Testamento', division: 'Cartas Gerais' },
    { id: 'ap', name: 'Apocalipse', abbrev: 'Ap', testament: 'Novo Testamento', division: 'Profético do NT' },
  ];

  app.get('/api/offline-sync/bible', async (req, res) => {
    try {
      const requested = String(req.query.version || 'acf').toLowerCase();
      const version = requested === 'aa' ? 'aa' : 'acf';
      const versionName =
        version === 'aa'
          ? 'Almeida Revisada Imprensa Bíblica (AA)'
          : 'Almeida Corrigida Fiel (ACF)';

      const cached = bibleMemoryCache.get(version);
      if (cached) {
        res.json(cached);
        return;
      }

      const urls = [
        `https://raw.githubusercontent.com/thiagobodruk/bible/master/json/pt_${version}.json`,
        `https://cdn.jsdelivr.net/gh/thiagobodruk/bible@master/json/pt_${version}.json`,
      ];

      let rawJsonText = '';
      for (const url of urls) {
        try {
          const resp = await fetch(url, { signal: AbortSignal.timeout(15000) });
          if (resp.ok) {
            rawJsonText = (await resp.text()).replace(/^\uFEFF/, '');
            break;
          }
        } catch {
          // Try next mirror
        }
      }

      if (!rawJsonText) {
        res.status(502).json({
          error:
            'Não foi possível baixar o texto completo da Bíblia neste momento. Tente novamente em instantes ou importe seu próprio PDF bíblico.',
        });
        return;
      }

      const rawBooks = JSON.parse(rawJsonText) as Array<{
        abbrev?: string;
        name?: string;
        chapters: string[][];
      }>;

      let totalChapters = 0;
      let totalVerses = 0;

      const normalizedBooks = rawBooks.map((rb, idx) => {
        const meta = CANON_BOOK_META[idx] ?? {
          id: (rb.abbrev || `b${idx + 1}`).toLowerCase(),
          name: rb.name || `Livro ${idx + 1}`,
          abbrev: rb.abbrev || `L${idx + 1}`,
          testament: idx < 39 ? ('Antigo Testamento' as const) : ('Novo Testamento' as const),
          division: idx < 39 ? 'Antigo Testamento' : 'Novo Testamento',
        };
        const chapters = Array.isArray(rb.chapters) ? rb.chapters : [];
        totalChapters += chapters.length;
        for (const ch of chapters) {
          if (Array.isArray(ch)) totalVerses += ch.length;
        }
        return {
          id: meta.id,
          abbrev: meta.abbrev,
          name: meta.name,
          testament: meta.testament,
          division: meta.division,
          chapters,
        };
      });

      const payload = {
        version,
        versionName,
        totalBooks: normalizedBooks.length,
        totalChapters,
        totalVerses,
        books: normalizedBooks,
      };
      bibleMemoryCache.set(version, payload);
      res.json(payload);
    } catch (error) {
      handleApiError(res, error, 'Falha ao sincronizar a Bíblia completa para uso offline.');
    }
  });

  // 5. Online Download of Expanded Offline Commentary Pack (OT + NT Expository Guides)
  app.get('/api/offline-sync/commentaries', (_req, res) => {
    const expandedPack = [
      {
        id: 'sync-com-gn-01',
        passage: 'Gênesis 1.1-31; 2.1-3',
        book: 'Gênesis',
        testament: 'Antigo Testamento',
        title: 'A Criação Soberana e a Dignidade da Imagem de Deus',
        theme: 'Doutrina de Deus e Criação',
        historicalContext:
          'Moisés redige Gênesis para Israel recém-liberto do Egito, contrapondo o politeísmo pagão à verdade de um único Deus eterno, pessoal e soberano.',
        expositoryAnalysis:
          'O verbo hebraico "bara" (criar do nada) aplica-se exclusivamente a Deus. Cada ato criador obedece à Palavra falada ("E disse Deus"), culminando na coroa da criação: homem e mulher formados à imagem e semelhança de Deus para comunhão e mordomia responsável.',
        homileticInsight:
          'Excelente base para mensagens sobre propósito de vida, valor da família e soberania divina diante do caos.',
        pastoralApplication:
          'Reafirme à igreja que ninguém é fruto do acaso: cada vida carrega a imagem de Deus e encontra descanso verdadeiro no Criador.',
        consultedSources: [
          {
            work: 'Comentário Bíblico Bruce NVI (Antigo e Novo Testamento)',
            studyGuideNote: 'Estudo introdutório sobre a estrutura literária dos seis dias da criação e o descanso sabático.',
          },
          {
            work: 'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
            studyGuideNote: 'Volume Pentateuco: análise da ordem divina sobre o vazio e o significado de "imagem de Deus".',
          },
        ],
        crossReferences: ['Jo 1.1-3', 'Cl 1.16-17', 'Sl 19.1', 'Hb 11.3'],
      },
      {
        id: 'sync-com-is-53',
        passage: 'Isaías 53.1-12',
        book: 'Isaías',
        testament: 'Antigo Testamento',
        title: 'O Servo Sofredor e a Expiação Substitutiva',
        theme: 'Cristologia e Redenção',
        historicalContext:
          'Quarto Cântico do Servo em Isaías, profetizado cerca de sete séculos antes de Cristo, anunciando o sacrifício vicário do Messias.',
        expositoryAnalysis:
          'Os pronomes estabelecem a troca graciosa da cruz: "nossas enfermidades", "nossas transgressões", "nossas iniquidades" caíram sobre "Ele". A justiça divina é plenamente satisfeita sem anular o amor redentor.',
        homileticInsight:
          'Passagem indispensável para cultos de Santa Ceia, Sexta-Feira da Paixão e pregações evangelísticas.',
        pastoralApplication:
          'Conduza a congregação à gratidão profunda pela suficiência completa da cruz de Cristo.',
        consultedSources: [
          {
            work: 'Bíblia de Estudo Obreiro Aprovado (CPAD)',
            studyGuideNote: 'Notas messiânicas ligando Isaías 53 aos Evangelhos e a Atos 8.32-35.',
          },
          {
            work: 'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
            studyGuideNote: 'Volume Profetas: os quatro cânticos do Servo e a vitória da ressurreição em Is 53.10-12.',
          },
        ],
        crossReferences: ['Mt 8.17', 'At 8.32-35', '1 Pe 2.24', '2 Co 5.21'],
      },
      {
        id: 'sync-com-mt-05',
        passage: 'Mateus 5.1-16',
        book: 'Mateus',
        testament: 'Novo Testamento',
        title: 'As Bem-Aventuranças e a Ética do Reino de Deus',
        theme: 'Discipulado e Ética Cristã',
        historicalContext:
          'No Sermão do Monte, Jesus instrui Seus discípulos sobre o caráter interior dos cidadãos do Reino dos Céus, contrastando-o com a religiosidade meramente externa.',
        expositoryAnalysis:
          'Cada bem-aventurança descreve não méritos para conquistar salvação, mas marcas do coração regenerado. Como consequência natural desse caráter, os discípulos exercem influência preservadora ("sal da terra") e iluminadora ("luz do mundo").',
        homileticInsight:
          'Estruture uma série de estudos bíblicos destacando a progressão espiritual da humildade (pobre de espírito) à coragem no testemunho.',
        pastoralApplication:
          'Desafie a igreja a viver uma fé visível no trabalho, na família e na sociedade, glorificando ao Pai.',
        consultedSources: [
          {
            work: 'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
            studyGuideNote: 'NT Conciso (Mateus 5): o manifesto do Rei e o caráter transformado do discípulo.',
          },
          {
            work: 'Bíblia do Pregador Pentecostal (Sociedade Bíblica do Brasil)',
            studyGuideNote: 'Esboços práticos sobre sal e luz no cotidiano cristão.',
          },
        ],
        crossReferences: ['Sl 1.1-3', 'Fp 2.15', '1 Pe 2.12', 'Mt 7.24-27'],
      },
      {
        id: 'sync-com-jo-15',
        passage: 'João 15.1-11',
        book: 'João',
        testament: 'Novo Testamento',
        title: 'A Videira Verdadeira e o Segredo da Frutificação',
        theme: 'Santificação e Comunhão com Cristo',
        historicalContext:
          'Proferido por Jesus na noite da traição, preparando os onze apóstolos para continuarem frutificando após Sua partida ao Pai.',
        expositoryAnalysis:
          'O verbo "permanecer" (gr. meno) repete-se intensamente. A poda do Pai não é rejeição, mas cuidado amoroso para maior fecundidade. Sem conexão vital com Cristo ("sem mim nada podeis fazer"), o ativismo religioso torna-se estéril.',
        homileticInsight:
          'Mostre a progressão bíblica do fruto: sem fruto → fruto → mais fruto → muito fruto (Jo 15.2,5,8).',
        pastoralApplication:
          'Oriente obreiros cansados a priorizarem comunhão diária com Cristo antes da agenda de tarefas.',
        consultedSources: [
          {
            work: 'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
            studyGuideNote: 'NT Conciso (João 15): a disciplina da poda, a oração eficaz e a alegria completa.',
          },
          {
            work: 'Obreiro de Valor (Abrahão Cipriano — Editora Betel)',
            studyGuideNote: 'Reflexões sobre dependência espiritual no exercício do ministério.',
          },
        ],
        crossReferences: ['Gl 5.22-23', 'Sl 1.3', 'Cl 2.6-7', 'Jo 14.23'],
      },
      {
        id: 'sync-com-1co-12',
        passage: '1 Coríntios 12.1-14; 13.1-13',
        book: '1 Coríntios',
        testament: 'Novo Testamento',
        title: 'Dons Espirituais, Unidade do Corpo e o Caminho do Amor',
        theme: 'Espírito Santo e Eclesiologia',
        historicalContext:
          'A igreja em Corinto era rica em dons espirituais, mas sofria com divisões, orgulho e desordem no culto público.',
        expositoryAnalysis:
          'Paulo afirma que a diversidade de dons procede do mesmo Espírito e visa "o que for útil" (edificação comum). O capítulo 13 não substitui os dons, mas estabelece o amor ágape como a atmosfera indispensável para que qualquer ministério tenha valor eterno.',
        homileticInsight:
          'Indispensável para cultos de doutrina pentecostal: poder espiritual genuíno sempre caminha junto com ordem, unidade e amor fraternal.',
        pastoralApplication:
          'Estimule a igreja a buscar os dons espirituais com humildade, servindo ao Corpo de Cristo em amor.',
        consultedSources: [
          {
            work: 'Bíblia de Estudo Obreiro Aprovado (CPAD)',
            studyGuideNote: 'Notas doutrinárias sobre os nove dons do Espírito e a ordem no culto.',
          },
          {
            work: 'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
            studyGuideNote: 'NT Conciso (1 Coríntios 12–13): o corpo unido e a supremacia do amor cristão.',
          },
        ],
        crossReferences: ['Rm 12.4-8', 'Ef 4.11-16', '1 Co 14.40', 'Gl 5.22'],
      },
      {
        id: 'sync-com-hb-11',
        passage: 'Hebreus 11.1-16; 12.1-2',
        book: 'Hebreus',
        testament: 'Novo Testamento',
        title: 'A Galeria da Fé e a Corrida com Olhos em Jesus',
        theme: 'Fé e Perseverança',
        historicalContext:
          'Escrita a cristãos judeus pressionados a recuar diante de perseguições, a epístola demonstra a superioridade absoluta de Cristo e convoca à perseverança.',
        expositoryAnalysis:
          'A fé bíblica não é otimismo vago, mas convicção apoiada no caráter fiel de Deus. A nuvem de testemunhas de Hebreus 11 não apenas nos observa, mas testifica que Deus é fiel; porém o alvo fixo da corrida é exclusivamente Jesus, Autor e Consumador da fé.',
        homileticInsight:
          'Combine Hebreus 11 (exemplos de fé em ação) com Hebreus 12.1-2 (desembaraçar-se de pesos e pecados para correr com perseverança).',
        pastoralApplication:
          'Encoraje crentes desanimados a fixarem o olhar em Cristo e não nas tempestades passageiras.',
        consultedSources: [
          {
            work: 'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
            studyGuideNote: 'NT Conciso (Hebreus 11–12): fé que obedece, espera e persevera até o fim.',
          },
          {
            work: 'Comentário Bíblico Bruce NVI (Antigo e Novo Testamento)',
            studyGuideNote: 'Análise lexical de "hypostasis" (firme fundamento) e "elenchos" (prova).',
          },
        ],
        crossReferences: ['Rm 10.17', '2 Co 5.7', 'Tg 2.17', 'Fp 3.13-14'],
      },
      {
        id: 'sync-com-tg-01',
        passage: 'Tiago 1.2-8, 22-25',
        book: 'Tiago',
        testament: 'Novo Testamento',
        title: 'Fé Prática, Sabedoria nas Provações e Prática da Palavra',
        theme: 'Vida Cristã e Maturidade',
        historicalContext:
          'Tiago escreve às doze tribos na dispersão enfrentando provas financeiras e sociais, ensinando que a fé autêntica produz obras visíveis e domínio próprio.',
        expositoryAnalysis:
          'As provações produzem perseverança que conduz à maturidade espiritual. A Palavra é comparada a um espelho: olhar e esquecer engana a si mesmo, mas praticar traz bem-aventurança real.',
        homileticInsight:
          'Ótima estrutura para EBD e cultos de ensino prático: ouvir com prontidão, pedir sabedoria com fé e praticar a Palavra com coerência.',
        pastoralApplication:
          'Incentive a congregação a transformar cada sermão ouvido em atitudes concretas durante a semana.',
        consultedSources: [
          {
            work: 'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
            studyGuideNote: 'NT Conciso (Tiago 1): a maturidade cristã forjada pelas provas e pela obediência.',
          },
          {
            work: 'Bíblia do Pregador Pentecostal (Sociedade Bíblica do Brasil)',
            studyGuideNote: 'Notas práticas sobre fé operosa e oração sem hesitação.',
          },
        ],
        crossReferences: ['Rm 5.3-5', 'Mt 7.24', '1 Pe 1.6-7', 'Pv 2.6'],
      },
      {
        id: 'sync-com-ap-21',
        passage: 'Apocalipse 21.1-8; 22.1-5',
        book: 'Apocalipse',
        testament: 'Novo Testamento',
        title: 'Novos Céus, Nova Terra e a Eternidade com o Cordeiro',
        theme: 'Escatologia e Esperança Eterna',
        historicalContext:
          'Exilado na ilha de Patmos, o apóstolo João recebe a revelação de Jesus Cristo glorificado para fortalecer igrejas perseguidas na Ásia Menor.',
        expositoryAnalysis:
          'O ponto alto da eternidade não são as ruas de ouro, mas a comunhão restaurada: "Eis o tabernáculo de Deus com os homens... e Deus limpará de seus olhos toda lágrima". A maldição de Gênesis 3 é totalmente revertida.',
        homileticInsight:
          'Encerre mensagens sobre esperança ou cultos fúnebres apontando para o consolo definitivo da presença eterna de Deus.',
        pastoralApplication:
          'Renove o ânimo dos que sofrem lembrando que as dores presentes são temporárias, mas a glória em Cristo é eterna.',
        consultedSources: [
          {
            work: 'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
            studyGuideNote: 'NT Conciso (Apocalipse 21–22): a consumação da redenção e o convite final do Espírito e da Noiva.',
          },
          {
            work: 'Bíblia de Estudo Obreiro Aprovado (CPAD)',
            studyGuideNote: 'Quadro final da Nova Jerusalém e promessas aos vencedores.',
          },
        ],
        crossReferences: ['Is 65.17', 'Jo 14.2-3', '1 Co 15.54', 'Ap 22.20'],
      },
    ];

    res.json({
      packName: 'Pacote Offline de Comentários Expositivos (AT & NT)',
      updatedAt: new Date().toISOString(),
      entries: expandedPack,
    });
  });

  // 6. Unified Material Generator (Sermon / Doctrine Study / EBD Lesson) Grounded in Offline Base & PDF Modules
  const DOCTRINE_STUDY_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      subtitle: { type: Type.STRING },
      level: { type: Type.STRING },
      category: { type: Type.STRING },
      goldenText: { type: Type.STRING },
      goldenTextRef: { type: Type.STRING },
      objective: { type: Type.STRING },
      introduction: { type: Type.STRING },
      centralHighlights: { type: Type.ARRAY, items: { type: Type.STRING } },
      sections: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            heading: { type: Type.STRING },
            body: { type: Type.STRING },
            keyPoint: { type: Type.STRING },
            subpoints: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  detail: { type: Type.STRING },
                  ref: { type: Type.STRING },
                },
                required: ['title', 'detail', 'ref'],
              },
            },
            scriptures: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['heading', 'body', 'keyPoint', 'subpoints', 'scriptures'],
        },
      },
      comparativeTable: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          columns: { type: Type.ARRAY, items: { type: Type.STRING } },
          rows: {
            type: Type.ARRAY,
            items: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
        },
        required: ['title', 'columns', 'rows'],
      },
      commonErrors: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            error: { type: Type.STRING },
            biblicalRefutation: { type: Type.STRING },
            ref: { type: Type.STRING },
          },
          required: ['error', 'biblicalRefutation', 'ref'],
        },
      },
      pastoralApplication: { type: Type.ARRAY, items: { type: Type.STRING } },
      keyTerms: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            term: { type: Type.STRING },
            original: { type: Type.STRING },
            definition: { type: Type.STRING },
          },
          required: ['term', 'original', 'definition'],
        },
      },
      studyChecks: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            expectedAnswer: { type: Type.STRING },
            ref: { type: Type.STRING },
          },
          required: ['question', 'expectedAnswer', 'ref'],
        },
      },
      reviewQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
      references: { type: Type.ARRAY, items: { type: Type.STRING } },
      estimatedReadMinutes: { type: Type.INTEGER },
    },
    required: [
      'title',
      'subtitle',
      'level',
      'category',
      'goldenText',
      'goldenTextRef',
      'objective',
      'introduction',
      'centralHighlights',
      'sections',
      'comparativeTable',
      'commonErrors',
      'pastoralApplication',
      'keyTerms',
      'studyChecks',
      'reviewQuestions',
      'references',
      'estimatedReadMinutes',
    ],
  };

  const EBD_LESSON_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      quarterTitle: { type: Type.STRING },
      lessonNumber: { type: Type.INTEGER },
      title: { type: Type.STRING },
      classLevel: { type: Type.STRING },
      goldenText: { type: Type.STRING },
      goldenTextRef: { type: Type.STRING },
      practicalTruth: { type: Type.STRING },
      classReadingRef: { type: Type.STRING },
      classReadingVerses: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            ref: { type: Type.STRING },
            text: { type: Type.STRING },
          },
          required: ['ref', 'text'],
        },
      },
      dailyReadings: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            day: { type: Type.STRING },
            ref: { type: Type.STRING },
            theme: { type: Type.STRING },
          },
          required: ['day', 'ref', 'theme'],
        },
      },
      objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
      introduction: { type: Type.STRING },
      commentaryTopics: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            numeral: { type: Type.STRING },
            title: { type: Type.STRING },
            synopsis: { type: Type.STRING },
            teacherTip: { type: Type.STRING },
            subtopics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  number: { type: Type.STRING },
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                  references: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['number', 'title', 'content', 'references'],
              },
            },
          },
          required: ['numeral', 'title', 'synopsis', 'subtopics'],
        },
      },
      conclusion: { type: Type.STRING },
      theologicalSubsidy: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
          sourceNote: { type: Type.STRING },
        },
        required: ['title', 'content', 'sourceNote'],
      },
      glossaryTerms: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            term: { type: Type.STRING },
            original: { type: Type.STRING },
            meaning: { type: Type.STRING },
          },
          required: ['term', 'meaning'],
        },
      },
      classroomDynamic: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          durationMinutes: { type: Type.INTEGER },
          objective: { type: Type.STRING },
          materials: { type: Type.ARRAY, items: { type: Type.STRING } },
          steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          reflectionQuestion: { type: Type.STRING },
        },
        required: ['title', 'durationMinutes', 'objective', 'materials', 'steps', 'reflectionQuestion'],
      },
      durationMinutes: { type: Type.INTEGER },
      teachingScript: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            stage: { type: Type.STRING },
            minutes: { type: Type.INTEGER },
            guidance: { type: Type.STRING },
            points: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['stage', 'minutes', 'guidance', 'points'],
        },
      },
      questionnaire: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            answer: { type: Type.STRING },
            reference: { type: Type.STRING },
          },
          required: ['question', 'answer', 'reference'],
        },
      },
      practicalApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
      biblicalReferences: { type: Type.ARRAY, items: { type: Type.STRING } },
      complementaryMaterial: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          recommendedReading: { type: Type.ARRAY, items: { type: Type.STRING } },
          visualTip: { type: Type.STRING },
        },
        required: ['summary', 'recommendedReading', 'visualTip'],
      },
    },
    required: [
      'quarterTitle',
      'lessonNumber',
      'title',
      'classLevel',
      'goldenText',
      'goldenTextRef',
      'practicalTruth',
      'classReadingRef',
      'classReadingVerses',
      'dailyReadings',
      'objectives',
      'introduction',
      'commentaryTopics',
      'conclusion',
      'theologicalSubsidy',
      'glossaryTerms',
      'classroomDynamic',
      'durationMinutes',
      'teachingScript',
      'questionnaire',
      'practicalApplications',
      'biblicalReferences',
      'complementaryMaterial',
    ],
  };

  app.post('/api/generate-material', async (req, res) => {
    try {
      const materialType =
        req.body?.materialType === 'study' || req.body?.materialType === 'ebd'
          ? (req.body.materialType as 'study' | 'ebd')
          : 'sermon';
      const theme = typeof req.body?.theme === 'string' ? req.body.theme.trim().slice(0, 140) : '';
      const verse = typeof req.body?.verse === 'string' ? req.body.verse.trim().slice(0, 220) : '';
      const occasion =
        typeof req.body?.occasion === 'string' ? req.body.occasion.trim().slice(0, 120) : 'Culto de Ensino';
      const classLevel =
        typeof req.body?.classLevel === 'string' ? req.body.classLevel.trim().slice(0, 40) : 'Adultos';
      const doctrineCategory =
        typeof req.body?.doctrineCategory === 'string'
          ? req.body.doctrineCategory.trim().slice(0, 80)
          : 'Doutrina da Salvação';
      const pastorNotes =
        typeof req.body?.pastorNotes === 'string' ? req.body.pastorNotes.trim().slice(0, 1500) : '';
      const libraryContext =
        typeof req.body?.libraryContext === 'string'
          ? req.body.libraryContext.trim().slice(0, 12000)
          : '';
      const rawDuration = Number(req.body?.durationMinutes);
      const durationMinutes = Number.isFinite(rawDuration)
        ? Math.max(10, Math.min(120, Math.round(rawDuration)))
        : 45;

      if (!theme && !verse) {
        res.status(400).json({ error: 'Informe ao menos um tema ou uma referência bíblica.' });
        return;
      }

      const ai = getGeminiClient();

      if (materialType === 'study') {
        const requestedLevel =
          req.body?.level === 'Fundamentos' ||
          req.body?.level === 'Intermediário' ||
          req.body?.level === 'Avançado'
            ? req.body.level
            : 'Intermediário';

        const prompt = [
          'Elabore um Estudo Doutrinário / Teologia Sistemática profundo, encorpado, didático e pronto para ensino ministerial e seminário bíblico.',
          `Tema solicitado: ${theme || 'Definir conforme a passagem'}`,
          `Categoria doutrinária: ${doctrineCategory}`,
          `Nível teológico: ${requestedLevel}`,
          `Texto/Versículo base: ${verse || 'Escolher passagem central'}`,
          pastorNotes ? `Ênfase do ministro: ${pastorNotes}` : '',
          libraryContext
            ? `\nBASE DE DADOS OFFLINE E MÓDULOS IMPORTADOS PELO USUÁRIO (fundamente o estudo nesta base):\n${libraryContext}`
            : '',
          '\nOBRIGATÓRIO ENTREGAR COM ALTA PROFUNDIDADE E CORPO TEOLÓGICO:',
          '- Subtítulo editorial e Introdução contextualizada (1 parágrafo rico).',
          '- 4 Pontos em Destaque (centralHighlights) objetivos com referências bíblicas.',
          '- 3 a 4 Seções Expositivas substanciais, cada uma contendo: 2 parágrafos expositivos (separados por \\n\\n), 1 Ponto-Chave destacado (keyPoint), 2 a 3 Subpontos estruturados (title, detail, ref) e 4 a 6 referências bíblicas.',
          '- 1 Quadro Comparativo / Síntese Doutrinária (comparativeTable) com 3 a 4 colunas e 3 a 5 linhas ricas.',
          '- 2 a 3 Erros Doutrinários Comuns / Heresias com refutação bíblica clara (commonErrors).',
          '- 3 a 4 Aplicações Pastorais concretas para a vida da igreja.',
          '- 3 a 4 Termos-Chave no Glossário com termo original em Grego/Hebraico/Latim quando aplicável.',
          '- 2 a 3 Questões de Autoavaliação com Gabarito e referência (studyChecks) + 2 a 3 Questões de Reflexão/Debate.',
        ]
          .filter(Boolean)
          .join('\n');

        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'Você é um professor doutor em Teologia Sistemática e Bíblica na tradição cristã histórica e pentecostal clássica. Produza estudos doutrinários robustos, rigorosamente fiéis às Escrituras Sagradas, com riqueza exegética, clareza didática, quadros comparativos, defesa apologética contra erros doutrinários e aplicação pastoral em português do Brasil.',
            responseMimeType: 'application/json',
            responseSchema: DOCTRINE_STUDY_SCHEMA,
          },
        });
        const parsed = JSON.parse((response.text ?? '{}').trim());
        const safeLevel =
          parsed.level === 'Fundamentos' ||
          parsed.level === 'Intermediário' ||
          parsed.level === 'Avançado'
            ? parsed.level
            : requestedLevel;
        res.json({
          materialType: 'study',
          study: {
            ...parsed,
            level: safeLevel,
            category: doctrineCategory,
            isCustom: true,
            sourceType: 'generated',
          },
        });
        return;
      }

      if (materialType === 'ebd') {
        const prompt = [
          'Elabore uma Lição Completa de Revista da Escola Bíblica Dominical (EBD) seguindo fielmente o modelo pedagógico clássico das Lições Bíblicas da CPAD (com conteúdo 100% autoral, profundo e bíblico).',
          `Tema da lição: ${theme || 'Definir conforme a passagem'}`,
          `Classe alvo: ${classLevel}`,
          `Texto/Versículo base: ${verse || 'Escolher passagem central'}`,
          `Duração da aula: ${durationMinutes} minutos`,
          pastorNotes ? `Observações do professor: ${pastorNotes}` : '',
          libraryContext
            ? `\nBASE DE DADOS OFFLINE E MÓDULOS IMPORTADOS PELO USUÁRIO (utilize como fundamento bíblico e exegético):\n${libraryContext}`
            : '',
          '\nOBRIGATÓRIO INCLUIR COM PROFUNDIDADE:',
          '- Leitura Bíblica em Classe com 4 a 6 versículos transcritos.',
          '- Leitura Diária completa (Segunda a Sábado).',
          '- Introdução envolvente + 3 Tópicos principais (numerais I, II, III), cada um com Sinopse, Dica do Professor e 2 a 3 Subtópicos expositivos bem desenvolvidos (parágrafos completos com referências bíblicas).',
          '- Conclusão edificante + Subsídio Teológico/Histórico aprofundado + Glossário com 3 termos (incluindo original grego/hebraico quando aplicável).',
          '- Dinâmica Interativa em Sala com passo a passo e pergunta de reflexão.',
          '- Questionário "Hora da Revisão" com 4 perguntas, gabarito e referência bíblica.',
        ]
          .filter(Boolean)
          .join('\n');

        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'Você é um comentarista e superintendente experiente de Escola Bíblica Dominical (EBD) na tradição pentecostal clássica (modelo pedagógico de Lições Bíblicas CPAD). Crie lições ricas, aprofundadas, expositivas, fiéis às Escrituras e prontas para aula em português do Brasil.',
            responseMimeType: 'application/json',
            responseSchema: EBD_LESSON_SCHEMA,
          },
        });
        const parsed = JSON.parse((response.text ?? '{}').trim());
        res.json({
          materialType: 'ebd',
          lesson: {
            ...parsed,
            editionTag: `Revista Interativa · ${classLevel} · Modelo CPAD`,
            classLevel,
            durationMinutes,
            isCustom: true,
            sourceType: 'generated',
          },
        });
        return;
      }

      // Default: Sermon
      const prompt = [
        'Elabore um esboço completo de ministração bíblica pronto para o púlpito.',
        `Tema solicitado: ${theme || 'Definir conforme o versículo'}`,
        `Versículo ou texto base: ${verse || 'Escolher passagem bíblica adequada'}`,
        `Ocasião / Público: ${occasion}`,
        `Duração desejada: ${durationMinutes} minutos`,
        pastorNotes ? `Observações do pregador: ${pastorNotes}` : '',
        libraryContext
          ? `\nBASE DE DADOS OFFLINE, BÍBLIA, COMENTÁRIOS E MÓDULOS PDF IMPORTADOS PELO USUÁRIO (sintetize e fundamente a ministração neste acervo):\n${libraryContext}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'Você é um teólogo e homileta evangélico da tradição pentecostal clássica / Assembleias de Deus. Produza esboços originais, biblicamente fiéis, profundos, claros e práticos para o púlpito em português do Brasil, incorporando de forma coesa as referências da base de dados fornecida.',
          responseMimeType: 'application/json',
          responseSchema: SERMON_OBJECT_SCHEMA,
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        materialType: 'sermon',
        sermon: {
          ...parsed,
          theme: sanitizeTheme(parsed.theme || theme),
          estimatedMinutes: durationMinutes,
          isCustom: true,
          sourceType: 'generated',
        },
      });
    } catch (error) {
      handleApiError(res, error, 'Não foi possível gerar o material online neste momento.');
    }
  });

  // 7. Preacher's Workshop: Organize, Improve & Enrich a Preacher's Draft Sermon with Local Database Context
  const ORGANIZED_SERMON_RESPONSE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      sermon: SERMON_OBJECT_SCHEMA,
      preservedReferences: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Referências bíblicas citadas pelo pregador no rascunho que foram preservadas e integradas',
      },
      addedReferences: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Novas referências bíblicas acrescentadas a partir das bases de dados locais para enriquecer a mensagem',
      },
      improvementsSummary: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Lista objetiva de 3 a 5 melhorias estruturais, textuais e bíblicas aplicadas ao rascunho original',
      },
      structureRationale: {
        type: Type.STRING,
        description: 'Explicação breve de como o texto do pregador foi organizado em Introdução, Tópicos, Aplicação e Conclusão',
      },
    },
    required: [
      'sermon',
      'preservedReferences',
      'addedReferences',
      'improvementsSummary',
      'structureRationale',
    ],
  };

  app.post('/api/organize-sermon', async (req, res) => {
    try {
      const draftText =
        typeof req.body?.draftText === 'string' ? req.body.draftText.trim().slice(0, 15000) : '';
      const theme = typeof req.body?.theme === 'string' ? req.body.theme.trim().slice(0, 120) : 'Fé';
      const subtheme =
        typeof req.body?.subtheme === 'string' ? req.body.subtheme.trim().slice(0, 160) : '';
      const occasion =
        typeof req.body?.occasion === 'string' ? req.body.occasion.trim().slice(0, 120) : 'Culto de Ensino';
      const enrichmentLevel =
        req.body?.enrichmentLevel === 'polir' || req.body?.enrichmentLevel === 'aprofundar'
          ? (req.body.enrichmentLevel as 'polir' | 'aprofundar')
          : 'enriquecer';
      const citedReferences = Array.isArray(req.body?.citedReferences)
        ? req.body.citedReferences
            .filter((r: unknown): r is string => typeof r === 'string' && r.trim().length > 0)
            .slice(0, 25)
        : [];
      const libraryContext =
        typeof req.body?.libraryContext === 'string'
          ? req.body.libraryContext.trim().slice(0, 14000)
          : '';
      const rawDuration = Number(req.body?.durationMinutes);
      const durationMinutes = Number.isFinite(rawDuration)
        ? Math.max(10, Math.min(120, Math.round(rawDuration)))
        : 40;

      if (draftText.length < 25) {
        res.status(400).json({
          error:
            'Digite ou cole o texto da sua ministração (pelo menos 25 caracteres) para que o assistente possa organizá-lo e enriquecê-lo.',
        });
        return;
      }

      const levelGuidance =
        enrichmentLevel === 'polir'
          ? 'Preserve o texto do pregador o mais fielmente possível, corrigindo clareza, coesão e organizando rigorosamente em Introdução, Tópicos, Aplicação Prática e Conclusão, acrescentando 2 a 3 referências complementares da base.'
          : enrichmentLevel === 'aprofundar'
            ? 'Faça um aprofundamento expositivo vigoroso: preserve 100% da mensagem central e das citações do pregador, desenvolva cada tópico com riqueza teológica e ilustrativa usando os comentários e módulos PDF da base local, e adicione 5 a 8 referências bíblicas complementares pertinentes.'
            : 'Reorganize e aprimore o texto do pregador com excelente fluidez homilética, mantendo integralmente suas ideias e referências bíblicas citadas, enriquecendo cada seção com referências e subsídios expositivos retirados da base de dados local.';

      const ai = getGeminiClient();
      const prompt = [
        'TAREFA: Você recebeu o rascunho/texto original escrito por um pregador. Organize, classifique, melhore e enriqueça esta ministração dentro da temática escolhida.',
        `Temática Principal: ${theme}`,
        subtheme ? `Enfoque / Subtema: ${subtheme}` : '',
        `Ocasião do Culto: ${occasion}`,
        `Duração prevista: ${durationMinutes} minutos`,
        `Nível de enriquecimento solicitado: ${levelGuidance}`,
        citedReferences.length > 0
          ? `Referências bíblicas detectadas no texto do pregador (OBRIGATÓRIO preservar e integrar no esboço): ${citedReferences.join(', ')}`
          : 'Verifique se há citações ou alusões bíblicas no texto e integre-as explicitamente.',
        `\n--- RASCUNHO ORIGINAL DO PREGADOR ---\n${draftText}\n--- FIM DO RASCUNHO ---`,
        libraryContext
          ? `\n--- BASE DE DADOS LOCAL DO SISTEMA (BÍBLIA OFFLINE, MÓDULOS PDF IMPORTADOS E COMENTÁRIOS) ---\nUse estas fontes reais para validar o texto dos versículos citados, acrescentar novas referências bíblicas de apoio e aprofundar o comentário expositivo:\n${libraryContext}\n--- FIM DA BASE LOCAL ---`
          : '',
        '\nREGRAS OBRIGATÓRIAS DE SAÍDA:',
        '1. Divida com clareza em: Introdução, Tópicos (de 3 a 5 tópicos numerados com exposição melhorada, subtópicos objetivos e versículos de apoio), Aplicação Prática e Conclusão.',
        '2. Mantenha fidelidade absoluta à mensagem e intenção pastoral do pregador, elevando a qualidade gramatical, homilética e expositiva dentro da temática escolhida.',
        '3. Liste em "preservedReferences" as referências já trazidas pelo pregador e em "addedReferences" as novas referências incorporadas para enriquecer o esboço.',
        '4. Em "biblicalReferences", consolide todas as referências (preservadas + acrescentadas).',
        '5. Em "supportCommentary", inclua uma nota expositiva e pastoral citando os subsídios da base de dados consultada (como comentários e módulos PDF quando presentes).',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'Você é um editor homilético e teólogo evangélico pentecostal (tradição das Assembleias de Deus) auxiliando um pregador a estruturar e enriquecer sua própria ministração em português do Brasil. Jamais substitua a essência da pregação do usuário por algo genérico: valorize, classifique, refine e enriqueça biblicamente o texto dele com base nas Escrituras e nos materiais de consulta fornecidos.',
          responseMimeType: 'application/json',
          responseSchema: ORGANIZED_SERMON_RESPONSE_SCHEMA,
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const rawSermon = parsed.sermon || {};

      res.json({
        sermon: {
          ...rawSermon,
          theme: sanitizeTheme(rawSermon.theme || theme),
          estimatedMinutes: durationMinutes,
          isCustom: true,
          sourceType: 'generated',
        },
        enrichmentReport: {
          preservedReferences: Array.isArray(parsed.preservedReferences)
            ? parsed.preservedReferences
            : citedReferences,
          addedReferences: Array.isArray(parsed.addedReferences) ? parsed.addedReferences : [],
          improvementsSummary: Array.isArray(parsed.improvementsSummary)
            ? parsed.improvementsSummary
            : [],
          structureRationale:
            typeof parsed.structureRationale === 'string' ? parsed.structureRationale : '',
        },
      });
    } catch (error) {
      handleApiError(
        res,
        error,
        'Não foi possível organizar e enriquecer a ministração online neste momento.'
      );
    }
  });

  // 8. EBD Animated Slide Deck Generator (creates tailored 9-11 slide classroom presentation with matched biblical imagery & speaker notes)
  const EBD_SLIDES_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      slides: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            layout: {
              type: Type.STRING,
              description:
                'Um destes valores exatos: cover, scripture, topic, split-image, subsidy, dynamic, quiz, closing',
            },
            kicker: { type: Type.STRING },
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            body: { type: Type.STRING },
            bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
            scriptureRef: { type: Type.STRING },
            scriptureText: { type: Type.STRING },
            quizQuestion: { type: Type.STRING },
            quizAnswer: { type: Type.STRING },
            imageKey: {
              type: Type.STRING,
              description:
                'Chave de ilustração bíblica mais compatível: scriptures_light, pentecost_spirit, christian_family, missions_world, youth_courage ou church_fellowship',
            },
            speakerNotes: {
              type: Type.STRING,
              description: 'Notas didáticas concisas para o professor falar durante este slide',
            },
          },
          required: ['layout', 'kicker', 'title', 'imageKey', 'speakerNotes'],
        },
      },
    },
    required: ['slides'],
  };

  const ARTWORK_KEY_TO_URL: Record<string, string> = {
    scriptures_light: '/assets/ebd/scriptures_light.jpg',
    pentecost_spirit: '/assets/ebd/pentecost_spirit.jpg',
    christian_family: '/assets/ebd/christian_family.jpg',
    missions_world: '/assets/ebd/missions_world.jpg',
    youth_courage: '/assets/ebd/youth_courage.jpg',
    church_fellowship: '/assets/ebd/church_fellowship.jpg',
  };

  app.post('/api/generate-ebd-slides', async (req, res) => {
    try {
      const lesson = req.body?.lesson;
      const teachingStyle =
        typeof req.body?.teachingStyle === 'string'
          ? req.body.teachingStyle.trim().slice(0, 80)
          : 'Expositivo e Participativo (Padrão CPAD)';

      if (!lesson || typeof lesson.title !== 'string') {
        res.status(400).json({ error: 'Dados da lição da EBD são obrigatórios para gerar os slides.' });
        return;
      }

      const ai = getGeminiClient();
      const topicsSummary = Array.isArray(lesson.commentaryTopics) && lesson.commentaryTopics.length > 0
        ? lesson.commentaryTopics
            .map(
              (t: { numeral?: string; title?: string; synopsis?: string; subtopics?: { title?: string; content?: string; references?: string[] }[] }) =>
                `Tópico ${t.numeral || ''}: ${t.title || ''} — ${t.synopsis || ''}\nSubtópicos: ${(t.subtopics || [])
                  .map((st) => `${st.title || ''} (${(st.references || []).join(', ')}): ${(st.content || '').slice(0, 180)}`)
                  .join(' | ')}`
            )
            .join('\n')
        : Array.isArray(lesson.teachingScript)
          ? lesson.teachingScript
              .map((s: { stage?: string; guidance?: string; points?: string[] }) => `${s.stage}: ${s.guidance} (${(s.points || []).join('; ')})`)
              .join('\n')
          : '';

      const quizSummary = Array.isArray(lesson.questionnaire)
        ? lesson.questionnaire
            .slice(0, 4)
            .map((q: { question?: string; answer?: string; reference?: string }) => `P: ${q.question} | R: ${q.answer} (${q.reference})`)
            .join('\n')
        : '';

      const prompt = [
        'Crie um roteiro visual de 9 a 11 SLIDES ANIMADOS E DINÂMICOS para projetar em sala de aula da Escola Bíblica Dominical (EBD).',
        `Trimestre: ${lesson.quarterTitle || ''}`,
        `Lição ${lesson.lessonNumber || 1}: ${lesson.title}`,
        `Classe: ${lesson.classLevel || 'Adultos'} · Estilo desejado: ${teachingStyle}`,
        `Texto Áureo (${lesson.goldenTextRef || ''}): ${lesson.goldenText || ''}`,
        `Verdade Prática: ${lesson.practicalTruth || ''}`,
        lesson.introduction ? `Introdução: ${String(lesson.introduction).slice(0, 450)}` : '',
        topicsSummary ? `\nCONTEÚDO DOS TÓPICOS DA LIÇÃO:\n${topicsSummary.slice(0, 3800)}` : '',
        lesson.theologicalSubsidy?.content
          ? `\nSUBSÍDIO TEOLÓGICO:\n${lesson.theologicalSubsidy.title}: ${String(lesson.theologicalSubsidy.content).slice(0, 500)}`
          : '',
        lesson.classroomDynamic?.title
          ? `\nDINÂMICA EM SALA:\n${lesson.classroomDynamic.title} — ${lesson.classroomDynamic.reflectionQuestion || ''}`
          : '',
        quizSummary ? `\nQUESTIONÁRIO DA LIÇÃO:\n${quizSummary}` : '',
        '\nREGRAS PARA SLIDES EXCELENTES DE PROJEÇÃO:',
        '1. Textos curtos, impactantes e legíveis de longe (evite paredes de texto! Use 3 a 4 tópicos objetivos por slide).',
        '2. Sequência pedagógica obrigatória: Slide 1 (layout "cover"), Slide 2 (layout "scripture" com Texto Áureo e Verdade Prática), Slides 3–6 (alternando "split-image" e "topic" para os tópicos I, II e III), Slide 7 (layout "subsidy" com vocabulário/subsídio CPAD), Slide 8 (layout "dynamic" com dinâmica interativa ou pergunta de debate), Slides 9–10 (layout "quiz" com quizQuestion + quizAnswer + scriptureRef para revelação animada em sala), Slide final (layout "closing" com aplicações práticas e convite à oração).',
        '3. Escolha o "imageKey" mais pertinente ao assunto de cada slide entre: scriptures_light (Bíblia/doutrina/obreiros), pentecost_spirit (Espírito Santo/oração/avivamento), christian_family (família/lar/oliveira), missions_world (missões/evangelismo/Galileia), youth_courage (jovens/fé/Davi/coragem), church_fellowship (comunhão/ceia/igreja).',
        '4. Preencha "speakerNotes" em todos os slides com orientações práticas para o professor conduzir o momento com dinamismo.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'Você é um designer instrucional e professor de Escola Bíblica Dominical especialista em apresentações visuais didáticas para igrejas. Crie slides envolventes, claros, fiéis às Escrituras e otimizados para projeção em português do Brasil.',
          responseMimeType: 'application/json',
          responseSchema: EBD_SLIDES_SCHEMA,
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const rawSlides = Array.isArray(parsed.slides) ? parsed.slides : [];
      const validLayouts = new Set([
        'cover',
        'scripture',
        'topic',
        'split-image',
        'subsidy',
        'dynamic',
        'quiz',
        'closing',
      ]);

      const normalizedSlides = rawSlides.map((s: Record<string, unknown>, idx: number) => {
        const layout =
          typeof s.layout === 'string' && validLayouts.has(s.layout) ? s.layout : 'topic';
        const imageKey = typeof s.imageKey === 'string' ? s.imageKey : 'scriptures_light';
        return {
          id: `sl-ai-${Date.now()}-${idx}`,
          layout,
          kicker: typeof s.kicker === 'string' ? s.kicker : `Slide ${idx + 1}`,
          title: typeof s.title === 'string' ? s.title : lesson.title,
          subtitle: typeof s.subtitle === 'string' ? s.subtitle : undefined,
          body: typeof s.body === 'string' ? s.body : undefined,
          bullets: Array.isArray(s.bullets)
            ? s.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
            : undefined,
          scriptureRef: typeof s.scriptureRef === 'string' ? s.scriptureRef : undefined,
          scriptureText: typeof s.scriptureText === 'string' ? s.scriptureText : undefined,
          quizQuestion: typeof s.quizQuestion === 'string' ? s.quizQuestion : undefined,
          quizAnswer: typeof s.quizAnswer === 'string' ? s.quizAnswer : undefined,
          imageUrl: ARTWORK_KEY_TO_URL[imageKey] || '/assets/ebd/scriptures_light.jpg',
          speakerNotes:
            typeof s.speakerNotes === 'string'
              ? s.speakerNotes
              : 'Conduza este slide estimulando a participação da classe.',
        };
      });

      res.json({ slides: normalizedSlides });
    } catch (error) {
      handleApiError(res, error, 'Não foi possível gerar os slides dinâmicos online neste momento.');
    }
  });

  // Guarantee that any unmatched /api/* route always returns JSON (never index.html)
  app.all('/api/*', (_req, res) => {
    res.status(404).json({
      error: 'Rota de serviço da API não encontrada no servidor.',
    });
  });

  // Global Express error middleware for /api/* (e.g. PayloadTooLargeError 413, malformed JSON)
  app.use(
    (
      err: { type?: string; status?: number; statusCode?: number; message?: string },
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (!req.path.startsWith('/api/')) {
        next(err);
        return;
      }
      if (err?.type === 'entity.too.large' || err?.status === 413 || err?.statusCode === 413) {
        res.status(413).json({
          error:
            'O arquivo ou conteúdo enviado excede o limite máximo de 25 MB. Tente enviar um arquivo menor ou dividido em partes.',
        });
        return;
      }
      if (err?.type === 'entity.parse.failed' || err?.status === 400) {
        res.status(400).json({
          error: 'Os dados enviados ao servidor estão em formato inválido. Tente novamente.',
        });
        return;
      }
      res.status(err?.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
        error: 'Erro interno ao processar a solicitação no servidor. Tente novamente em instantes.',
      });
    }
  );

  return app;
}

export const app = createApiApp();
export default app;

