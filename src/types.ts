export type NavSection =
  | 'inicio'
  | 'esbocos'
  | 'oficina'
  | 'gerador'
  | 'coletanea'
  | 'base-offline'
  | 'estudos'
  | 'ebd'
  | 'liturgias'
  | 'pesquisa'
  | 'comentarios'
  | 'cronometro'
  | 'area-pessoal'
  | 'desenvolvedor';

export type FontSizeScale = 'sm' | 'md' | 'lg' | 'xl';

export type AppThemeMode = 'kindle' | 'editorial';
export type KindleSurface = 'paper' | 'sepia' | 'white' | 'night';
export type KindleFontFamily = 'bookerly' | 'sans' | 'mono';

export interface KindleSettings {
  surface: KindleSurface;
  brightness: number; // 0..24 (Kindle Paperwhite scale)
  warmth: number; // 0..24 (Kindle Warm Light scale)
  fontFamily: KindleFontFamily;
  margins: 'narrow' | 'medium' | 'wide';
  showClockInReader: boolean;
}

export const SERMON_THEMES = [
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

export type SermonTheme = (typeof SERMON_THEMES)[number];

export interface SermonTopic {
  title: string;
  content: string;
  subpoints: string[];
  verses: string[];
}

export interface PreachingRecord {
  id: string;
  date: string; // YYYY-MM-DD
  churchName: string;
  eventName: string;
  cityOrCongregation?: string;
  notes?: string;
}

export interface SermonOutline {
  id: string;
  title: string;
  theme: SermonTheme;
  baseText: string;
  keyVerse: string;
  keyVerseRef: string;
  introduction: string;
  topics: SermonTopic[];
  practicalApplication: string;
  conclusion: string;
  biblicalReferences: string[];
  supportCommentary: string;
  bibliographicSource: string;
  estimatedMinutes: number;
  isCustom?: boolean;
  collectionId?: string;
  sourceType?: 'manual' | 'generated' | 'digitized';
  authorId?: string;
  authorName?: string;
  authorRole?: string;
  authorChurch?: string;
  preachingHistory?: PreachingRecord[];
  updatedAt: string;
}

export interface SermonCollection {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export const DOCTRINE_CATEGORIES = [
  'Doutrina de Deus',
  'Doutrina de Cristo',
  'Doutrina do Espírito Santo',
  'Doutrina da Salvação',
  'Doutrina da Igreja',
  'Doutrina dos Anjos',
  'Doutrina do Pecado',
  'Escatologia',
  'Hermenêutica Bíblica',
  'Homilética',
  'Discipulado',
  'Ética Cristã',
] as const;

export type DoctrineCategory = (typeof DOCTRINE_CATEGORIES)[number];

export type DoctrineLevel = 'Fundamentos' | 'Intermediário' | 'Avançado';

export interface DoctrineSubpoint {
  title: string;
  detail: string;
  ref?: string;
}

export interface DoctrineSection {
  heading: string;
  body: string;
  keyPoint?: string;
  subpoints?: DoctrineSubpoint[];
  scriptures: string[];
}

export interface DoctrineComparativeTable {
  title: string;
  columns: string[];
  rows: string[][];
}

export interface DoctrineCommonError {
  error: string;
  biblicalRefutation: string;
  ref: string;
}

export interface DoctrineStudyCheck {
  question: string;
  expectedAnswer: string;
  ref: string;
}

export interface DoctrineStudy {
  id: string;
  title: string;
  subtitle?: string;
  level?: DoctrineLevel;
  category: DoctrineCategory;
  goldenText: string;
  goldenTextRef: string;
  objective: string;
  introduction?: string;
  centralHighlights?: string[];
  sections: DoctrineSection[];
  comparativeTable?: DoctrineComparativeTable;
  commonErrors?: DoctrineCommonError[];
  pastoralApplication?: string[];
  keyTerms: { term: string; original?: string; definition: string }[];
  studyChecks?: DoctrineStudyCheck[];
  reviewQuestions: string[];
  references: string[];
  estimatedReadMinutes: number;
  isCustom?: boolean;
  sourceType?: 'manual' | 'generated' | 'digitized';
  authorId?: string;
  authorName?: string;
  authorRole?: string;
  authorChurch?: string;
  updatedAt: string;
}

export type EbdClassLevel = 'Adultos' | 'Jovens' | 'Adolescentes' | 'Crianças' | 'Obreiros';

export interface EbdQuizItem {
  question: string;
  answer: string;
  reference: string;
}

export interface EbdCommentarySubtopic {
  number: string;
  title: string;
  content: string;
  references: string[];
}

export interface EbdCommentaryTopic {
  numeral: string;
  title: string;
  synopsis: string;
  subtopics: EbdCommentarySubtopic[];
  teacherTip?: string;
  imageUrl?: string;
}

export interface EbdGlossaryTerm {
  term: string;
  original?: string;
  meaning: string;
}

export interface EbdClassroomDynamic {
  title: string;
  durationMinutes: number;
  objective: string;
  materials: string[];
  steps: string[];
  reflectionQuestion: string;
}

export type EbdSlideLayout =
  | 'cover'
  | 'scripture'
  | 'topic'
  | 'split-image'
  | 'subsidy'
  | 'dynamic'
  | 'quiz'
  | 'closing';

export interface EbdSlide {
  id: string;
  layout: EbdSlideLayout;
  kicker: string;
  title: string;
  subtitle?: string;
  body?: string;
  bullets?: string[];
  scriptureRef?: string;
  scriptureText?: string;
  quizQuestion?: string;
  quizAnswer?: string;
  imageUrl?: string;
  speakerNotes: string;
}

export interface EbdLesson {
  id: string;
  quarterTitle: string;
  editionTag?: string;
  lessonNumber: number;
  title: string;
  classLevel: EbdClassLevel;
  coverImage?: string;
  goldenText: string;
  goldenTextRef: string;
  practicalTruth: string;
  classReadingRef?: string;
  classReadingVerses?: { ref: string; text: string }[];
  dailyReadings: { day: string; ref: string; theme: string }[];
  objectives: string[];
  introduction?: string;
  commentaryTopics?: EbdCommentaryTopic[];
  conclusion?: string;
  theologicalSubsidy?: {
    title: string;
    content: string;
    sourceNote: string;
  };
  glossaryTerms?: EbdGlossaryTerm[];
  classroomDynamic?: EbdClassroomDynamic;
  durationMinutes: number;
  teachingScript: {
    stage: string;
    minutes: number;
    guidance: string;
    points: string[];
  }[];
  questionnaire: EbdQuizItem[];
  practicalApplications: string[];
  biblicalReferences: string[];
  complementaryMaterial: {
    summary: string;
    recommendedReading: string[];
    visualTip: string;
  };
  slides?: EbdSlide[];
  isCustom?: boolean;
  sourceType?: 'manual' | 'generated' | 'digitized';
  authorId?: string;
  authorName?: string;
  authorRole?: string;
  authorChurch?: string;
  updatedAt: string;
}

export type LiturgyCategory =
  | 'Santa Ceia'
  | 'Batismo nas Águas'
  | 'Casamento'
  | 'Noivado'
  | 'Apresentação de Crianças'
  | 'Culto de Posse'
  | 'Culto de Ordenação'
  | 'Culto Fúnebre';

export interface LiturgySubVariant {
  id: string;
  label: string;
  biblicalQualification: string;
  examinationQuestions: string[];
  procedures: string[];
  prayer: string;
}

export interface HymnEntry {
  id: string;
  number: number;
  hinario: string;
  title: string;
  author: string;
  occasion: string;
  biblicalInspiration: string;
  verses: string[][];
  chorus?: string[];
}

export interface LiturgyGuide {
  id: string;
  title: string;
  category: LiturgyCategory;
  subtitle: string;
  estimatedMinutes: number;
  primaryScriptures: { ref: string; text: string }[];
  guidelines: string[];
  ceremonyOrder: { step: string; title: string; details: string; hymnIds?: string[] }[];
  suggestedHymnIds?: string[];
  ministerialDeclarations?: string[];
  suggestedPrayers: { occasion: string; text: string }[];
  consolationNotes?: string[];
  subVariants?: LiturgySubVariant[];
}

export type BibleCanonFilter =
  | 'Todos'
  | 'Antigo Testamento'
  | 'Novo Testamento'
  | 'Evangelhos'
  | 'Cartas Paulinas'
  | 'Livros Proféticos'
  | 'Livros Poéticos';

export type BibleSearchType =
  | 'Todos'
  | 'Versículo'
  | 'Personagem'
  | 'Livro'
  | 'Tema'
  | 'Evento'
  | 'Doutrina';

export interface BibleBookEntry {
  id: string;
  name: string;
  abbr: string;
  testament: 'Antigo Testamento' | 'Novo Testamento';
  division: string;
  canonTags: BibleCanonFilter[];
  chapters: number;
  author: string;
  theme: string;
  keyVerseRef: string;
  keyVerseText: string;
}

export interface BibleVerseEntry {
  id: string;
  reference: string;
  book: string;
  text: string;
  testament: 'Antigo Testamento' | 'Novo Testamento';
  canonTags: BibleCanonFilter[];
  themes: string[];
  doctrines: string[];
  characters: string[];
  events: string[];
  ministerialNote: string;
}

export interface BibleCharacterEntry {
  id: string;
  name: string;
  role: string;
  testament: 'Antigo Testamento' | 'Novo Testamento';
  canonTags: BibleCanonFilter[];
  books: string[];
  summary: string;
  keyLessons: string[];
  keyReferences: string[];
}

export interface BibleEventEntry {
  id: string;
  title: string;
  period: string;
  testament: 'Antigo Testamento' | 'Novo Testamento';
  canonTags: BibleCanonFilter[];
  reference: string;
  summary: string;
  theologicalMeaning: string;
}

export const COMMENTARY_SOURCES = [
  'Bíblia de Estudo Obreiro Aprovado (CPAD)',
  'Obreiro de Valor (Abrahão Cipriano — Editora Betel)',
  'Bíblia do Pregador Pentecostal (Sociedade Bíblica do Brasil)',
  'Comentário Bíblico Expositivo Wiersbe (6 volumes)',
  'Comentário Bíblico Bruce NVI (Antigo e Novo Testamento)',
] as const;

export type CommentarySource = (typeof COMMENTARY_SOURCES)[number];

export interface CommentaryEntry {
  id: string;
  passage: string;
  book: string;
  testament: 'Antigo Testamento' | 'Novo Testamento';
  title: string;
  theme: string;
  historicalContext: string;
  expositoryAnalysis: string;
  homileticInsight: string;
  pastoralApplication: string;
  consultedSources: {
    work: CommentarySource;
    studyGuideNote: string;
  }[];
  crossReferences: string[];
}

export interface PersonalNote {
  id: string;
  title: string;
  category: string;
  content: string;
  linkedItemType?: 'esboco' | 'estudo' | 'ebd' | 'liturgia' | 'comentario';
  linkedItemId?: string;
  linkedItemTitle?: string;
  updatedAt: string;
}

export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'orange' | 'purple';

export interface TextHighlight {
  id: string;
  docKey: string;
  docTitle: string;
  quote: string;
  color: HighlightColor;
  note?: string;
  createdAt: string;
}

export interface HistoryEntry {
  id: string;
  type: 'esboco' | 'estudo' | 'ebd' | 'liturgia' | 'comentario';
  itemId: string;
  title: string;
  subtitle: string;
  visitedAt: string;
}

export interface FavoriteItem {
  type: 'esboco' | 'estudo' | 'ebd' | 'liturgia' | 'comentario';
  itemId: string;
  addedAt: string;
}

export type GeneratedMaterialKind = 'sermon' | 'study' | 'ebd';

export interface OfflineBibleBook {
  id: string;
  abbrev: string;
  name: string;
  testament: 'Antigo Testamento' | 'Novo Testamento';
  division: string;
  chapters: string[][];
}

export const KNOWLEDGE_MODULE_CATEGORIES = [
  'Comentário Bíblico',
  'Bíblia / Escrituras',
  'Teologia & Doutrina',
  'Pregações & Esboços',
  'EBD & Ensino',
  'Acervo Pessoal',
] as const;

export type KnowledgeModuleCategory = (typeof KNOWLEDGE_MODULE_CATEGORIES)[number];

export interface KnowledgeSection {
  id: string;
  index: number;
  title: string;
  pageStart?: number;
  pageEnd?: number;
  content: string;
  excerpt: string;
  biblicalRefs: string[];
  keywords: string[];
}

export interface KnowledgeModule {
  id: string;
  title: string;
  author: string;
  category: KnowledgeModuleCategory;
  sourceFileName: string;
  sourceType: 'pdf' | 'txt' | 'md' | 'builtin-pdf';
  createdAt: string;
  totalPages: number;
  totalSections: number;
  totalWords: number;
  summary: string;
  biblicalRefs: string[];
  sections: KnowledgeSection[];
}

export interface OfflineDatabaseMeta {
  bibleVersion: string | null;
  bibleVersionName: string | null;
  bibleDownloadedAt: string | null;
  bibleTotalBooks: number;
  bibleTotalChapters: number;
  bibleTotalVerses: number;
  commentaryPackSyncedAt: string | null;
  commentaryPackCount: number;
  autoSyncEnabled: boolean;
  wiersbeIndexed: boolean;
}

export type AppointmentStatus = 'pendente' | 'confirmado' | 'realizado' | 'cancelado';

export interface AgendaPrepConfig {
  defaultDaysBefore: number;
  defaultReminderTime: string;
  browserNotificationsEnabled: boolean;
  bannerDismissedDate?: string;
}

export interface MinisterialAppointment {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: AppointmentStatus;
  confirmedAt?: string;
  // Dados do Evento
  eventName: string;
  eventTheme: string;
  eventBaseVerse?: string;
  expectedAudience?: string;
  preachingDurationMinutes?: number;
  // Dados da Igreja e Liderança
  churchName: string;
  churchAddress?: string;
  churchPhone?: string;
  seniorPastorName: string;
  seniorPastorPhone?: string;
  ministryLeaderName: string;
  ministryLeaderRole?: string;
  ministryLeaderPhone?: string;
  // Ministração Anexada & Observações
  attachedSermonId?: string;
  observations: string;
  // Programação de Mensagens Diárias de Conexão
  dailyPrepEnabled: boolean;
  prepDaysBefore: number;
  prepReminderTime: string;
  acknowledgedPrepDates?: string[];
  authorId?: string;
  authorName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EcclesiasticalData {
  ministerialRole: string; // ex: Pastor, Evangelista, Presbítero, Diácono, Missionário, Preletor, Professor de EBD
  titlePrefix: string; // ex: Pr., Ev., Pb., Dc., Miss., Prof.
  churchName: string; // Igreja / Ministério sede
  congregation: string; // Congregação / Filial
  convention: string; // Convenção / Denominação (ex: CGADB, CONAMAD, CBB, etc.)
  credentialNumber: string; // Registro / Credencial Ministerial
  ordinationDate: string; // Data de consagração / ordenação
  seniorPastor: string; // Pastor Presidente
  ministryArea: string; // Área de atuação (Ensino, Jovens, Missões, Púlpito, Família...)
}

export interface UserThemePreferences {
  themeMode: AppThemeMode;
  kindleSettings?: KindleSettings;
  darkMode?: boolean;
  fontSize?: FontSizeScale;
  updatedAt?: string;
}

export interface PreacherUserProfile {
  id: string;
  username: string;
  role: 'developer' | 'preacher';
  status: 'active' | 'blocked';
  fullName: string;
  email: string;
  phone: string;
  cityState: string;
  birthDate: string;
  bio: string;
  photoDataUrl?: string;
  ecclesiastical: EcclesiasticalData;
  themePreferences?: UserThemePreferences;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface PreacherUserWithStats extends PreacherUserProfile {
  stats?: {
    customSermons: number;
    customStudies: number;
    customEbd: number;
    appointments: number;
    notes: number;
    highlightsCount?: number;
    workspaceSizeBytes?: number;
    backupsCount?: number;
    lastBackupAt?: string | null;
  };
}

export const MINISTERIAL_ROLE_OPTIONS: { role: string; prefix: string }[] = [
  { role: 'Pastor', prefix: 'Pr.' },
  { role: 'Pastora', prefix: 'Pra.' },
  { role: 'Evangelista', prefix: 'Ev.' },
  { role: 'Presbítero', prefix: 'Pb.' },
  { role: 'Diácono', prefix: 'Dc.' },
  { role: 'Diaconisa', prefix: 'Dca.' },
  { role: 'Missionário(a)', prefix: 'Miss.' },
  { role: 'Preletor(a)', prefix: 'Prel.' },
  { role: 'Professor(a) de EBD', prefix: 'Prof.' },
  { role: 'Auxiliar / Cooperador(a)', prefix: 'Aux.' },
  { role: 'Obreiro(a)', prefix: 'Ob.' },
];

export function formatPreacherDisplayName(user?: PreacherUserProfile | null): string {
  if (!user) return 'Preletor Convidado';
  const prefix = (user.ecclesiastical?.titlePrefix || '').trim();
  const name = (user.fullName || user.username || '').trim();
  if (!name) return 'Preletor';
  if (prefix && !name.toLowerCase().startsWith(prefix.toLowerCase())) {
    return `${prefix} ${name}`;
  }
  return name;
}

export function formatPreacherFullCitation(user?: PreacherUserProfile | null): string {
  if (!user) return 'Ministério Púlpito & Palavra';
  const displayName = formatPreacherDisplayName(user);
  const role = user.ecclesiastical?.ministerialRole || 'Preletor';
  const church = user.ecclesiastical?.churchName || '';
  return church ? `${displayName} (${role} • ${church})` : `${displayName} (${role})`;
}

export interface BackupSnapshotSummary {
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
}




