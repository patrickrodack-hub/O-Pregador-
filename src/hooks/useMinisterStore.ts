import { useCallback, useEffect, useRef, useState } from 'react';
import { INITIAL_DOCTRINES } from '../data/doctrines';
import { INITIAL_EBD_LESSONS } from '../data/ebd';
import { INITIAL_SERMONS } from '../data/sermons';
import {
  AgendaPrepConfig,
  AppointmentStatus,
  AppThemeMode,
  DoctrineStudy,
  EbdLesson,
  FavoriteItem,
  FontSizeScale,
  formatPreacherDisplayName,
  HighlightColor,
  HistoryEntry,
  KindleSettings,
  MinisterialAppointment,
  PersonalNote,
  PreacherUserProfile,
  SermonCollection,
  SermonOutline,
  TextHighlight,
  UserThemePreferences,
} from '../types';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

const LEGACY_STORAGE_KEY = 'pulpito_palavra_offline_db_v1';

function getStorageKeyForUser(userId?: string | null): string {
  if (!userId) return LEGACY_STORAGE_KEY;
  return `pulpito_palavra_offline_db_v2_${userId}`;
}

function getThemePrefsKeyForUser(userId?: string | null): string | null {
  if (!userId) return null;
  return `pulpito_palavra_user_theme_prefs_v1_${userId}`;
}

export interface StoredData {
  customSermons: SermonOutline[];
  editedBuiltInSermons: Record<string, SermonOutline>;
  collections: SermonCollection[];
  customStudies: DoctrineStudy[];
  customEbdLessons: EbdLesson[];
  editedBuiltInEbdLessons: Record<string, EbdLesson>;
  favorites: FavoriteItem[];
  notes: PersonalNote[];
  highlights: TextHighlight[];
  history: HistoryEntry[];
  appointments: MinisterialAppointment[];
  agendaPrepConfig: AgendaPrepConfig;
  themeMode: AppThemeMode;
  kindleSettings: KindleSettings;
  darkMode: boolean;
  fontSize: FontSizeScale;
  lastSyncedAt: string;
}

const DEFAULT_NOTES: PersonalNote[] = [
  {
    id: 'note-welcome-1',
    title: 'Preparação para Culto de Doutrina',
    category: 'Pregação',
    content:
      'Lembrar de enfatizar a leitura coletiva do texto base antes de entrar nos tópicos e reservar 5 minutos finais para oração intercessória pela igreja.',
    updatedAt: '2026-02-10',
  },
  {
    id: 'note-welcome-2',
    title: 'Escala de Leitura Diária da EBD',
    category: 'EBD',
    content:
      'Incentivar os alunos a trazerem dúvidas práticas da leitura semanal para os primeiros 10 minutos da classe de Adultos.',
    updatedAt: '2026-02-12',
  },
];

const DEFAULT_COLLECTIONS: SermonCollection[] = [
  {
    id: 'col-digitalizadas',
    name: 'Minhas Pregações Digitalizadas',
    description: 'Esboços e cadernos importados e digitalizados para uso no púlpito.',
    createdAt: '2026-02-15',
  },
  {
    id: 'col-geradas',
    name: 'Ministrações Preparadas na Plataforma',
    description: 'Sermões estruturados a partir do acervo bíblico e doutrinário do aplicativo.',
    createdAt: '2026-02-15',
  },
];

const DEFAULT_AGENDA_PREP_CONFIG: AgendaPrepConfig = {
  defaultDaysBefore: 7,
  defaultReminderTime: '07:30',
  browserNotificationsEnabled: false,
};

const DEFAULT_KINDLE_SETTINGS: KindleSettings = {
  surface: 'paper',
  brightness: 21,
  warmth: 4,
  fontFamily: 'bookerly',
  margins: 'medium',
  showClockInReader: true,
};

function offsetIsoDate(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildDefaultAppointments(user?: PreacherUserProfile | null): MinisterialAppointment[] {
  const todayIso = offsetIsoDate(0);
  const church =
    user?.ecclesiastical?.churchName || 'Igreja Evangélica Assembleia de Deus — Templo Sede';
  const pastor = user?.ecclesiastical?.seniorPastor || 'Pr. José Carlos Almeida';
  return [
    {
      id: 'appt-sample-01',
      date: offsetIsoDate(4),
      time: '19:30',
      status: 'confirmado',
      confirmedAt: todayIso,
      eventName: 'Culto de Ensino e Avivamento (Exemplo)',
      eventTheme: 'Fé Inabalável em Tempos de Provação',
      eventBaseVerse: 'Hebreus 11:1',
      expectedAudience: 'Igreja Geral e Obreiros',
      preachingDurationMinutes: 45,
      churchName: church,
      churchAddress: user?.cityState ? `${user.cityState}` : 'Rua das Palmeiras, 420 · Centro',
      churchPhone: user?.phone || '(11) 99999-0000',
      seniorPastorName: pastor,
      seniorPastorPhone: '(11) 98888-1111',
      ministryLeaderName: 'Ev. Marcos Vinícius',
      ministryLeaderRole: 'Líder de Ensino e Cultos',
      ministryLeaderPhone: '(11) 97777-2222',
      attachedSermonId: INITIAL_SERMONS[0]?.id,
      observations:
        'Chegar 30 minutos antes para oração no gabinete pastoral. Haverá louvor com o coral da igreja antes da ministração. Você pode editar ou excluir este exemplo a qualquer momento.',
      dailyPrepEnabled: true,
      prepDaysBefore: 7,
      prepReminderTime: '07:30',
      acknowledgedPrepDates: [],
      authorId: user?.id,
      authorName: user ? formatPreacherDisplayName(user) : undefined,
      createdAt: todayIso,
      updatedAt: todayIso,
    },
  ];
}

function normalizeParsedStoredData(
  parsed: Partial<StoredData>,
  user?: PreacherUserProfile | null
): StoredData {
  return {
    customSermons: Array.isArray(parsed.customSermons) ? parsed.customSermons : [],
    editedBuiltInSermons: parsed.editedBuiltInSermons ?? {},
    collections:
      Array.isArray(parsed.collections) && parsed.collections.length > 0
        ? parsed.collections
        : DEFAULT_COLLECTIONS,
    customStudies: Array.isArray(parsed.customStudies) ? parsed.customStudies : [],
    customEbdLessons: Array.isArray(parsed.customEbdLessons) ? parsed.customEbdLessons : [],
    editedBuiltInEbdLessons: parsed.editedBuiltInEbdLessons ?? {},
    favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : DEFAULT_NOTES,
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
    history: Array.isArray(parsed.history) ? parsed.history : [],
    appointments: Array.isArray(parsed.appointments)
      ? parsed.appointments
      : buildDefaultAppointments(user),
    agendaPrepConfig: {
      ...DEFAULT_AGENDA_PREP_CONFIG,
      ...(parsed.agendaPrepConfig ?? {}),
    },
    themeMode:
      parsed.themeMode === 'editorial' || parsed.themeMode === 'kindle'
        ? parsed.themeMode
        : 'kindle',
    kindleSettings: {
      ...DEFAULT_KINDLE_SETTINGS,
      ...(parsed.kindleSettings ?? {}),
    },
    darkMode: Boolean(parsed.darkMode),
    fontSize: parsed.fontSize ?? 'md',
    lastSyncedAt: parsed.lastSyncedAt ?? new Date().toISOString(),
  };
}

function loadSavedThemePrefsForUser(
  user?: PreacherUserProfile | null
): UserThemePreferences | null {
  if (!user?.id) return null;
  const prefsKey = getThemePrefsKeyForUser(user.id);
  let localPrefs: UserThemePreferences | null = null;
  if (prefsKey) {
    try {
      const raw = localStorage.getItem(prefsKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UserThemePreferences>;
        if (parsed && (parsed.themeMode === 'kindle' || parsed.themeMode === 'editorial')) {
          localPrefs = {
            themeMode: parsed.themeMode,
            kindleSettings: parsed.kindleSettings
              ? { ...DEFAULT_KINDLE_SETTINGS, ...parsed.kindleSettings }
              : undefined,
            darkMode: typeof parsed.darkMode === 'boolean' ? parsed.darkMode : undefined,
            fontSize: parsed.fontSize,
            updatedAt: parsed.updatedAt,
          };
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }

  const serverPrefs =
    user.themePreferences &&
    (user.themePreferences.themeMode === 'kindle' ||
      user.themePreferences.themeMode === 'editorial')
      ? user.themePreferences
      : null;

  if (localPrefs && serverPrefs) {
    const localTs = localPrefs.updatedAt ? Date.parse(localPrefs.updatedAt) : 0;
    const serverTs = serverPrefs.updatedAt ? Date.parse(serverPrefs.updatedAt) : 0;
    return serverTs > localTs ? serverPrefs : localPrefs;
  }

  return localPrefs || serverPrefs;
}

function saveThemePrefsLocally(userId: string | undefined | null, prefs: UserThemePreferences) {
  const prefsKey = getThemePrefsKeyForUser(userId);
  if (!prefsKey) return;
  try {
    localStorage.setItem(prefsKey, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors
  }
}

function applyThemePrefsToStoredData(
  base: StoredData,
  prefs: UserThemePreferences | null
): StoredData {
  if (!prefs) return base;
  const nextKindleSettings: KindleSettings = {
    ...DEFAULT_KINDLE_SETTINGS,
    ...base.kindleSettings,
    ...(prefs.kindleSettings ?? {}),
  };
  const nextThemeMode: AppThemeMode =
    prefs.themeMode === 'editorial' || prefs.themeMode === 'kindle'
      ? prefs.themeMode
      : base.themeMode;
  const nextDarkMode =
    nextThemeMode === 'kindle'
      ? nextKindleSettings.surface === 'night'
      : typeof prefs.darkMode === 'boolean'
        ? prefs.darkMode
        : base.darkMode;
  return {
    ...base,
    themeMode: nextThemeMode,
    kindleSettings: nextKindleSettings,
    darkMode: nextDarkMode,
    fontSize: prefs.fontSize ?? base.fontSize,
  };
}

function loadUserDataFromStorage(user?: PreacherUserProfile | null): StoredData {
  const userKey = getStorageKeyForUser(user?.id);
  const savedThemePrefs = loadSavedThemePrefsForUser(user);
  try {
    const raw = localStorage.getItem(userKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredData>;
      const normalized = normalizeParsedStoredData(parsed, user);
      return applyThemePrefsToStoredData(normalized, savedThemePrefs);
    }
    // If developer is logging in for the very first time and has legacy data, migrate it cleanly
    if (user?.role === 'developer') {
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw) as Partial<StoredData>;
        const normalized = normalizeParsedStoredData(parsed, user);
        return applyThemePrefsToStoredData(normalized, savedThemePrefs);
      }
    }
  } catch {
    // Fallback to defaults if storage is unavailable
  }
  const initialDefault: StoredData = {
    customSermons: [],
    editedBuiltInSermons: {},
    collections: DEFAULT_COLLECTIONS,
    customStudies: [],
    customEbdLessons: [],
    editedBuiltInEbdLessons: {},
    favorites: [
      { type: 'esboco', itemId: 'serm-fe-01', addedAt: '2026-02-15' },
      { type: 'liturgia', itemId: 'lit-santa-ceia', addedAt: '2026-02-15' },
    ],
    notes: DEFAULT_NOTES,
    highlights: [],
    history: [],
    appointments: buildDefaultAppointments(user),
    agendaPrepConfig: DEFAULT_AGENDA_PREP_CONFIG,
    themeMode: 'kindle',
    kindleSettings: DEFAULT_KINDLE_SETTINGS,
    darkMode: false,
    fontSize: 'md',
    lastSyncedAt: new Date().toISOString(),
  };
  return applyThemePrefsToStoredData(initialDefault, savedThemePrefs);
}

export function useMinisterStore(
  activeUser?: PreacherUserProfile | null,
  authToken?: string | null
) {
  const [data, setData] = useState<StoredData>(() => loadUserDataFromStorage(activeUser));
  const currentUserIdRef = useRef<string | undefined>(activeUser?.id);
  const hydratedUserIdRef = useRef<string | undefined>(activeUser?.id);
  const skipNextRemoteSyncRef = useRef<boolean>(false);

  const syncThemeToServerNow = useCallback(
    (prefs: UserThemePreferences) => {
      if (!activeUser?.id) return;
      saveThemePrefsLocally(activeUser.id, prefs);
      if (!authToken) return;
      fetch('/api/user/theme', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(prefs),
      }).catch(() => {
        // Offline fallback already saved in localStorage
      });
    },
    [activeUser?.id, authToken]
  );

  // Switch local workspace when activeUser changes (strictly isolating each preacher's data)
  useEffect(() => {
    if (currentUserIdRef.current !== activeUser?.id) {
      currentUserIdRef.current = activeUser?.id;
      skipNextRemoteSyncRef.current = true;
      const loaded = loadUserDataFromStorage(activeUser);
      hydratedUserIdRef.current = activeUser?.id;
      setData(loaded);
      if (activeUser?.id) {
        saveThemePrefsLocally(activeUser.id, {
          themeMode: loaded.themeMode,
          kindleSettings: loaded.kindleSettings,
          darkMode: loaded.darkMode,
          fontSize: loaded.fontSize,
          updatedAt: loaded.lastSyncedAt,
        });
      }
    }
  }, [activeUser]);

  // Save to per-user localStorage key (only after the activeUser's state has hydrated!)
  useEffect(() => {
    if (!activeUser?.id || hydratedUserIdRef.current !== activeUser.id) return;
    try {
      const key = getStorageKeyForUser(activeUser.id);
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [data, activeUser?.id]);

  // Load isolated workspace from server on login
  useEffect(() => {
    if (!activeUser?.id || !authToken) return;
    let cancelled = false;

    async function fetchServerWorkspace() {
      try {
        const res = await fetch('/api/user/workspace', {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });
        if (!res.ok || cancelled) return;
        const json = await parseJsonResponseSafe<{ workspace?: Partial<StoredData> }>(res);
        const remote = json?.workspace;
        if (remote && typeof remote === 'object' && Object.keys(remote).length > 0) {
          const hasRemoteContent =
            (Array.isArray(remote.customSermons) && remote.customSermons.length > 0) ||
            (Array.isArray(remote.customStudies) && remote.customStudies.length > 0) ||
            (Array.isArray(remote.customEbdLessons) && remote.customEbdLessons.length > 0) ||
            (Array.isArray(remote.appointments) && remote.appointments.length > 0) ||
            (Array.isArray(remote.notes) && remote.notes.length > 0) ||
            (Array.isArray(remote.highlights) && remote.highlights.length > 0) ||
            Boolean(remote.lastSyncedAt);

          if (hasRemoteContent && !cancelled) {
            skipNextRemoteSyncRef.current = true;
            setData((prev) => {
              const prevTime = prev.lastSyncedAt ? Date.parse(prev.lastSyncedAt) : 0;
              const remoteTime = remote.lastSyncedAt ? Date.parse(remote.lastSyncedAt) : 0;
              const savedPrefs = loadSavedThemePrefsForUser(activeUser);
              const savedPrefsTime = savedPrefs?.updatedAt ? Date.parse(savedPrefs.updatedAt) : 0;

              const normalizedRemote = normalizeParsedStoredData(remote, activeUser);
              const baseNext = prevTime > remoteTime ? prev : normalizedRemote;

              // Determine the most recent theme preference between local saved prefs and remote
              const resolvedThemePrefs: UserThemePreferences =
                savedPrefs && savedPrefsTime >= remoteTime
                  ? savedPrefs
                  : {
                      themeMode: normalizedRemote.themeMode,
                      kindleSettings: normalizedRemote.kindleSettings,
                      darkMode: normalizedRemote.darkMode,
                      fontSize: normalizedRemote.fontSize,
                      updatedAt: normalizedRemote.lastSyncedAt,
                    };

              if (activeUser?.id) {
                saveThemePrefsLocally(activeUser.id, resolvedThemePrefs);
              }

              return applyThemePrefsToStoredData(baseNext, resolvedThemePrefs);
            });
          }
        }
      } catch {
        // Offline fallback remains active
      }
    }

    fetchServerWorkspace();
    return () => {
      cancelled = true;
    };
  }, [activeUser, authToken]);

  // Debounced sync of isolated workspace back to server
  useEffect(() => {
    if (!activeUser?.id || !authToken) return;
    if (skipNextRemoteSyncRef.current) {
      skipNextRemoteSyncRef.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        await fetch('/api/user/workspace', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ workspace: data }),
        });
      } catch {
        // Ignore network errors while offline
      }
    }, 900);

    return () => window.clearTimeout(timer);
  }, [data, activeUser?.id, authToken]);

  useEffect(() => {
    const root = document.documentElement;
    const isKindle = data.themeMode === 'kindle';
    const isDark = isKindle ? data.kindleSettings.surface === 'night' : data.darkMode;

    root.classList.toggle('dark', isDark);
    root.classList.toggle('theme-kindle', isKindle);
    root.classList.remove(
      'kindle-surface-paper',
      'kindle-surface-sepia',
      'kindle-surface-white',
      'kindle-surface-night',
      'kindle-font-bookerly',
      'kindle-font-sans',
      'kindle-font-mono'
    );
    if (isKindle) {
      root.classList.add(`kindle-surface-${data.kindleSettings.surface}`);
      root.classList.add(`kindle-font-${data.kindleSettings.fontFamily}`);
    }
  }, [data.darkMode, data.themeMode, data.kindleSettings.surface, data.kindleSettings.fontFamily]);

  const activePreacherDisplay = activeUser ? formatPreacherDisplayName(activeUser) : undefined;
  const activePreacherRole = activeUser?.ecclesiastical?.ministerialRole || undefined;
  const activePreacherChurch = activeUser?.ecclesiastical?.churchName || undefined;

  const stampSermonAuthorship = useCallback(
    (s: SermonOutline): SermonOutline => ({
      ...s,
      authorId: s.authorId || activeUser?.id,
      authorName: s.authorName || activePreacherDisplay,
      authorRole: s.authorRole || activePreacherRole,
      authorChurch: s.authorChurch || activePreacherChurch,
    }),
    [activeUser?.id, activePreacherDisplay, activePreacherRole, activePreacherChurch]
  );

  const stampStudyAuthorship = useCallback(
    (s: DoctrineStudy): DoctrineStudy => ({
      ...s,
      authorId: s.authorId || activeUser?.id,
      authorName: s.authorName || activePreacherDisplay,
      authorRole: s.authorRole || activePreacherRole,
      authorChurch: s.authorChurch || activePreacherChurch,
    }),
    [activeUser?.id, activePreacherDisplay, activePreacherRole, activePreacherChurch]
  );

  const stampEbdAuthorship = useCallback(
    (l: EbdLesson): EbdLesson => ({
      ...l,
      authorId: l.authorId || activeUser?.id,
      authorName: l.authorName || activePreacherDisplay,
      authorRole: l.authorRole || activePreacherRole,
      authorChurch: l.authorChurch || activePreacherChurch,
    }),
    [activeUser?.id, activePreacherDisplay, activePreacherRole, activePreacherChurch]
  );

  const sermons: SermonOutline[] = [
    ...data.customSermons.map(stampSermonAuthorship),
    ...INITIAL_SERMONS.map((s) => stampSermonAuthorship(data.editedBuiltInSermons[s.id] ?? s)),
  ];

  const studies: DoctrineStudy[] = [
    ...data.customStudies.map(stampStudyAuthorship),
    ...INITIAL_DOCTRINES.map(stampStudyAuthorship),
  ];

  const ebdLessons: EbdLesson[] = [
    ...data.customEbdLessons.map(stampEbdAuthorship),
    ...INITIAL_EBD_LESSONS.map((l) => stampEbdAuthorship(data.editedBuiltInEbdLessons[l.id] ?? l)),
  ];

  const saveSermon = useCallback(
    (sermon: SermonOutline) => {
      const isBuiltIn = INITIAL_SERMONS.some((s) => s.id === sermon.id);
      const stamped: SermonOutline = {
        ...sermon,
        authorId: activeUser?.id || sermon.authorId,
        authorName: activePreacherDisplay || sermon.authorName,
        authorRole: activePreacherRole || sermon.authorRole,
        authorChurch: activePreacherChurch || sermon.authorChurch,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      setData((prev) => {
        if (isBuiltIn) {
          return {
            ...prev,
            editedBuiltInSermons: {
              ...prev.editedBuiltInSermons,
              [sermon.id]: stamped,
            },
            lastSyncedAt: new Date().toISOString(),
          };
        }
        const exists = prev.customSermons.some((s) => s.id === sermon.id);
        const updated = { ...stamped, isCustom: true };
        return {
          ...prev,
          customSermons: exists
            ? prev.customSermons.map((s) => (s.id === sermon.id ? updated : s))
            : [updated, ...prev.customSermons],
          lastSyncedAt: new Date().toISOString(),
        };
      });
    },
    [activeUser?.id, activePreacherDisplay, activePreacherRole, activePreacherChurch]
  );

  const deleteSermon = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      customSermons: prev.customSermons.filter((s) => s.id !== id),
      favorites: prev.favorites.filter((f) => !(f.type === 'esboco' && f.itemId === id)),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const saveSermonsBatch = useCallback(
    (newSermons: SermonOutline[]) => {
      const today = new Date().toISOString().slice(0, 10);
      setData((prev) => ({
        ...prev,
        customSermons: [
          ...newSermons.map((s) => ({
            ...s,
            isCustom: true,
            authorId: activeUser?.id || s.authorId,
            authorName: activePreacherDisplay || s.authorName,
            authorRole: activePreacherRole || s.authorRole,
            authorChurch: activePreacherChurch || s.authorChurch,
            updatedAt: today,
          })),
          ...prev.customSermons,
        ],
        lastSyncedAt: new Date().toISOString(),
      }));
    },
    [activeUser?.id, activePreacherDisplay, activePreacherRole, activePreacherChurch]
  );

  const createCollection = useCallback((name: string, description: string): SermonCollection => {
    const col: SermonCollection = {
      id: `col-${Date.now()}`,
      name: name.trim(),
      description: description.trim() || 'Coletânea personalizada de ministrações.',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setData((prev) => ({
      ...prev,
      collections: [col, ...prev.collections],
      lastSyncedAt: new Date().toISOString(),
    }));
    return col;
  }, []);

  const deleteCollection = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      collections: prev.collections.filter((c) => c.id !== id),
      customSermons: prev.customSermons.map((s) =>
        s.collectionId === id ? { ...s, collectionId: undefined } : s
      ),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const assignSermonToCollection = useCallback((sermonId: string, collectionId?: string) => {
    setData((prev) => ({
      ...prev,
      customSermons: prev.customSermons.map((s) =>
        s.id === sermonId ? { ...s, collectionId } : s
      ),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const saveStudy = useCallback(
    (study: DoctrineStudy) => {
      setData((prev) => {
        const exists = prev.customStudies.some((s) => s.id === study.id);
        const updated: DoctrineStudy = {
          ...study,
          isCustom: true,
          authorId: activeUser?.id || study.authorId,
          authorName: activePreacherDisplay || study.authorName,
          authorRole: activePreacherRole || study.authorRole,
          authorChurch: activePreacherChurch || study.authorChurch,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        return {
          ...prev,
          customStudies: exists
            ? prev.customStudies.map((s) => (s.id === study.id ? updated : s))
            : [updated, ...prev.customStudies],
          lastSyncedAt: new Date().toISOString(),
        };
      });
    },
    [activeUser?.id, activePreacherDisplay, activePreacherRole, activePreacherChurch]
  );

  const deleteStudy = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      customStudies: prev.customStudies.filter((s) => s.id !== id),
      favorites: prev.favorites.filter((f) => !(f.type === 'estudo' && f.itemId === id)),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const saveEbdLesson = useCallback(
    (lesson: EbdLesson) => {
      const isBuiltIn = INITIAL_EBD_LESSONS.some((l) => l.id === lesson.id);
      const stamped: EbdLesson = {
        ...lesson,
        authorId: activeUser?.id || lesson.authorId,
        authorName: activePreacherDisplay || lesson.authorName,
        authorRole: activePreacherRole || lesson.authorRole,
        authorChurch: activePreacherChurch || lesson.authorChurch,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      setData((prev) => {
        if (isBuiltIn) {
          return {
            ...prev,
            editedBuiltInEbdLessons: {
              ...prev.editedBuiltInEbdLessons,
              [lesson.id]: stamped,
            },
            lastSyncedAt: new Date().toISOString(),
          };
        }
        const exists = prev.customEbdLessons.some((l) => l.id === lesson.id);
        const updated = { ...stamped, isCustom: true };
        return {
          ...prev,
          customEbdLessons: exists
            ? prev.customEbdLessons.map((l) => (l.id === lesson.id ? updated : l))
            : [updated, ...prev.customEbdLessons],
          lastSyncedAt: new Date().toISOString(),
        };
      });
    },
    [activeUser?.id, activePreacherDisplay, activePreacherRole, activePreacherChurch]
  );

  const deleteEbdLesson = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      customEbdLessons: prev.customEbdLessons.filter((l) => l.id !== id),
      favorites: prev.favorites.filter((f) => !(f.type === 'ebd' && f.itemId === id)),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const isFavorite = useCallback(
    (type: FavoriteItem['type'], itemId: string) =>
      data.favorites.some((f) => f.type === type && f.itemId === itemId),
    [data.favorites]
  );

  const toggleFavorite = useCallback((type: FavoriteItem['type'], itemId: string) => {
    setData((prev) => {
      const exists = prev.favorites.some((f) => f.type === type && f.itemId === itemId);
      return {
        ...prev,
        favorites: exists
          ? prev.favorites.filter((f) => !(f.type === type && f.itemId === itemId))
          : [{ type, itemId, addedAt: new Date().toISOString().slice(0, 10) }, ...prev.favorites],
        lastSyncedAt: new Date().toISOString(),
      };
    });
  }, []);

  const saveNote = useCallback((note: PersonalNote) => {
    setData((prev) => {
      const exists = prev.notes.some((n) => n.id === note.id);
      const updated = { ...note, updatedAt: new Date().toISOString().slice(0, 10) };
      return {
        ...prev,
        notes: exists ? prev.notes.map((n) => (n.id === note.id ? updated : n)) : [updated, ...prev.notes],
        lastSyncedAt: new Date().toISOString(),
      };
    });
  }, []);

  const deleteNote = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const addHighlight = useCallback(
    (entry: Omit<TextHighlight, 'id' | 'createdAt'>): TextHighlight => {
      const created: TextHighlight = {
        ...entry,
        quote: entry.quote.trim(),
        id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => {
        const normalizedQuote = created.quote.toLowerCase();
        const existing = prev.highlights.find(
          (h) => h.docKey === created.docKey && h.quote.toLowerCase() === normalizedQuote
        );
        if (existing) {
          return {
            ...prev,
            highlights: prev.highlights.map((h) =>
              h.id === existing.id
                ? {
                    ...h,
                    color: created.color,
                    note: created.note !== undefined ? created.note : h.note,
                  }
                : h
            ),
            lastSyncedAt: new Date().toISOString(),
          };
        }
        return {
          ...prev,
          highlights: [created, ...prev.highlights],
          lastSyncedAt: new Date().toISOString(),
        };
      });
      return created;
    },
    []
  );

  const updateHighlight = useCallback(
    (id: string, partial: { color?: HighlightColor; note?: string }) => {
      setData((prev) => ({
        ...prev,
        highlights: prev.highlights.map((h) => (h.id === id ? { ...h, ...partial } : h)),
        lastSyncedAt: new Date().toISOString(),
      }));
    },
    []
  );

  const deleteHighlight = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((h) => h.id !== id),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const clearDocHighlights = useCallback((docKey: string) => {
    setData((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((h) => h.docKey !== docKey),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const recordHistory = useCallback(
    (entry: Omit<HistoryEntry, 'id' | 'visitedAt'>) => {
      setData((prev) => {
        const filtered = prev.history.filter(
          (h) => !(h.type === entry.type && h.itemId === entry.itemId)
        );
        const nextEntry: HistoryEntry = {
          ...entry,
          id: `${entry.type}-${entry.itemId}`,
          visitedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        };
        return {
          ...prev,
          history: [nextEntry, ...filtered].slice(0, 25),
        };
      });
    },
    []
  );

  const clearHistory = useCallback(() => {
    setData((prev) => ({ ...prev, history: [] }));
  }, []);

  const saveAppointment = useCallback(
    (appointment: MinisterialAppointment) => {
      const today = new Date().toISOString().slice(0, 10);
      setData((prev) => {
        const exists = prev.appointments.some((a) => a.id === appointment.id);
        const normalized: MinisterialAppointment = {
          ...appointment,
          authorId: activeUser?.id || appointment.authorId,
          authorName: activePreacherDisplay || appointment.authorName,
          updatedAt: today,
          createdAt: appointment.createdAt || today,
        };
        return {
          ...prev,
          appointments: exists
            ? prev.appointments.map((a) => (a.id === appointment.id ? normalized : a))
            : [...prev.appointments, normalized].sort((a, b) =>
                `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
              ),
          lastSyncedAt: new Date().toISOString(),
        };
      });
    },
    [activeUser?.id, activePreacherDisplay]
  );

  const deleteAppointment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      appointments: prev.appointments.filter((a) => a.id !== id),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const updateAppointmentStatus = useCallback((id: string, status: AppointmentStatus) => {
    const today = new Date().toISOString().slice(0, 10);
    setData((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === id
          ? {
              ...a,
              status,
              confirmedAt: status === 'confirmado' ? a.confirmedAt || today : a.confirmedAt,
              updatedAt: today,
            }
          : a
      ),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const acknowledgePrepDate = useCallback((appointmentId: string, isoDate: string) => {
    setData((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => {
        if (a.id !== appointmentId) return a;
        const current = a.acknowledgedPrepDates ?? [];
        if (current.includes(isoDate)) return a;
        return {
          ...a,
          acknowledgedPrepDates: [...current, isoDate],
        };
      }),
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const updateAgendaPrepConfig = useCallback((partial: Partial<AgendaPrepConfig>) => {
    setData((prev) => ({
      ...prev,
      agendaPrepConfig: {
        ...prev.agendaPrepConfig,
        ...partial,
      },
      lastSyncedAt: new Date().toISOString(),
    }));
  }, []);

  const setThemeMode = useCallback(
    (mode: AppThemeMode) => {
      const nowIso = new Date().toISOString();
      setData((prev) => {
        const nextDarkMode =
          mode === 'kindle' ? prev.kindleSettings.surface === 'night' : prev.darkMode;
        syncThemeToServerNow({
          themeMode: mode,
          kindleSettings: prev.kindleSettings,
          darkMode: nextDarkMode,
          fontSize: prev.fontSize,
          updatedAt: nowIso,
        });
        return {
          ...prev,
          themeMode: mode,
          darkMode: nextDarkMode,
          lastSyncedAt: nowIso,
        };
      });
    },
    [syncThemeToServerNow]
  );

  const updateKindleSettings = useCallback(
    (partial: Partial<KindleSettings>) => {
      const nowIso = new Date().toISOString();
      setData((prev) => {
        const nextSettings: KindleSettings = {
          ...prev.kindleSettings,
          ...partial,
        };
        const nextDarkMode =
          prev.themeMode === 'kindle' && partial.surface !== undefined
            ? partial.surface === 'night'
            : prev.darkMode;
        syncThemeToServerNow({
          themeMode: prev.themeMode,
          kindleSettings: nextSettings,
          darkMode: nextDarkMode,
          fontSize: prev.fontSize,
          updatedAt: nowIso,
        });
        return {
          ...prev,
          kindleSettings: nextSettings,
          darkMode: nextDarkMode,
          lastSyncedAt: nowIso,
        };
      });
    },
    [syncThemeToServerNow]
  );

  const setDarkMode = useCallback(
    (val: boolean) => {
      const nowIso = new Date().toISOString();
      setData((prev) => {
        const nextKindleSettings: KindleSettings =
          prev.themeMode === 'kindle'
            ? {
                ...prev.kindleSettings,
                surface: val
                  ? 'night'
                  : prev.kindleSettings.surface === 'night'
                    ? 'paper'
                    : prev.kindleSettings.surface,
              }
            : prev.kindleSettings;
        syncThemeToServerNow({
          themeMode: prev.themeMode,
          kindleSettings: nextKindleSettings,
          darkMode: val,
          fontSize: prev.fontSize,
          updatedAt: nowIso,
        });
        return {
          ...prev,
          darkMode: val,
          kindleSettings: nextKindleSettings,
          lastSyncedAt: nowIso,
        };
      });
    },
    [syncThemeToServerNow]
  );

  const setFontSize = useCallback(
    (size: FontSizeScale) => {
      const nowIso = new Date().toISOString();
      setData((prev) => {
        syncThemeToServerNow({
          themeMode: prev.themeMode,
          kindleSettings: prev.kindleSettings,
          darkMode: prev.darkMode,
          fontSize: size,
          updatedAt: nowIso,
        });
        return {
          ...prev,
          fontSize: size,
          lastSyncedAt: nowIso,
        };
      });
    },
    [syncThemeToServerNow]
  );

  const exportBackupJson = useCallback(() => {
    const payload = {
      backupFormat: 'pulpito-palavra-preacher-backup-v2',
      exportedAt: new Date().toISOString(),
      preacher: activeUser
        ? {
            id: activeUser.id,
            fullName: activeUser.fullName,
            displayName: formatPreacherDisplayName(activeUser),
            ministerialRole: activeUser.ecclesiastical?.ministerialRole,
            churchName: activeUser.ecclesiastical?.churchName,
            convention: activeUser.ecclesiastical?.convention,
          }
        : undefined,
      ...data,
    };
    return JSON.stringify(payload, null, 2);
  }, [data, activeUser]);

  const importBackupJson = useCallback(
    (raw: string, mode: 'merge' | 'replace' = 'replace'): boolean => {
      try {
        const rawObj = JSON.parse(raw);
        if (!rawObj || typeof rawObj !== 'object') return false;
        const parsed: Partial<StoredData> =
          rawObj.workspace && typeof rawObj.workspace === 'object' ? rawObj.workspace : rawObj;

        const hasValidStructure =
          Array.isArray(parsed.customSermons) ||
          Array.isArray(parsed.customStudies) ||
          Array.isArray(parsed.customEbdLessons) ||
          Array.isArray(parsed.appointments) ||
          Array.isArray(parsed.notes) ||
          Array.isArray(parsed.favorites) ||
          parsed.themeMode === 'kindle' ||
          parsed.themeMode === 'editorial';

        if (!hasValidStructure) return false;

        const mergeById = <T extends { id: string }>(current: T[], incoming?: T[]): T[] => {
          if (!Array.isArray(incoming)) return current;
          const map = new Map<string, T>();
          for (const item of current) {
            if (item && item.id) map.set(item.id, item);
          }
          for (const item of incoming) {
            if (item && item.id) map.set(item.id, item);
          }
          return Array.from(map.values());
        };

        const nowIso = new Date().toISOString();

        setData((prev) => {
          const nextThemeMode =
            parsed.themeMode === 'kindle' || parsed.themeMode === 'editorial'
              ? parsed.themeMode
              : prev.themeMode;
          const nextKindleSettings = parsed.kindleSettings
            ? { ...prev.kindleSettings, ...parsed.kindleSettings }
            : prev.kindleSettings;
          const nextDarkMode =
            typeof parsed.darkMode === 'boolean' ? parsed.darkMode : prev.darkMode;
          const nextFontSize = parsed.fontSize ?? prev.fontSize;

          syncThemeToServerNow({
            themeMode: nextThemeMode,
            kindleSettings: nextKindleSettings,
            darkMode: nextDarkMode,
            fontSize: nextFontSize,
            updatedAt: nowIso,
          });

          if (mode === 'merge') {
            const favMap = new Map<string, FavoriteItem>();
            for (const f of prev.favorites) favMap.set(`${f.type}:${f.itemId}`, f);
            if (Array.isArray(parsed.favorites)) {
              for (const f of parsed.favorites) {
                if (f && f.type && f.itemId) favMap.set(`${f.type}:${f.itemId}`, f);
              }
            }
            return {
              ...prev,
              customSermons: mergeById(prev.customSermons, parsed.customSermons),
              editedBuiltInSermons: {
                ...prev.editedBuiltInSermons,
                ...(parsed.editedBuiltInSermons ?? {}),
              },
              collections: mergeById(prev.collections, parsed.collections),
              customStudies: mergeById(prev.customStudies, parsed.customStudies),
              customEbdLessons: mergeById(prev.customEbdLessons, parsed.customEbdLessons),
              editedBuiltInEbdLessons: {
                ...prev.editedBuiltInEbdLessons,
                ...(parsed.editedBuiltInEbdLessons ?? {}),
              },
              favorites: Array.from(favMap.values()),
              notes: mergeById(prev.notes, parsed.notes),
              highlights: mergeById(prev.highlights, parsed.highlights),
              history: mergeById(prev.history, parsed.history).slice(0, 25),
              appointments: mergeById(prev.appointments, parsed.appointments),
              agendaPrepConfig: parsed.agendaPrepConfig
                ? { ...prev.agendaPrepConfig, ...parsed.agendaPrepConfig }
                : prev.agendaPrepConfig,
              themeMode: nextThemeMode,
              kindleSettings: nextKindleSettings,
              darkMode: nextDarkMode,
              fontSize: nextFontSize,
              lastSyncedAt: nowIso,
            };
          }

          return {
            ...prev,
            customSermons: Array.isArray(parsed.customSermons)
              ? parsed.customSermons
              : prev.customSermons,
            editedBuiltInSermons: parsed.editedBuiltInSermons ?? prev.editedBuiltInSermons,
            collections: Array.isArray(parsed.collections) ? parsed.collections : prev.collections,
            customStudies: Array.isArray(parsed.customStudies)
              ? parsed.customStudies
              : prev.customStudies,
            customEbdLessons: Array.isArray(parsed.customEbdLessons)
              ? parsed.customEbdLessons
              : prev.customEbdLessons,
            editedBuiltInEbdLessons:
              parsed.editedBuiltInEbdLessons ?? prev.editedBuiltInEbdLessons,
            favorites: Array.isArray(parsed.favorites) ? parsed.favorites : prev.favorites,
            notes: Array.isArray(parsed.notes) ? parsed.notes : prev.notes,
            highlights: Array.isArray(parsed.highlights) ? parsed.highlights : prev.highlights,
            history: Array.isArray(parsed.history) ? parsed.history : prev.history,
            appointments: Array.isArray(parsed.appointments)
              ? parsed.appointments
              : prev.appointments,
            agendaPrepConfig: parsed.agendaPrepConfig
              ? { ...prev.agendaPrepConfig, ...parsed.agendaPrepConfig }
              : prev.agendaPrepConfig,
            themeMode: nextThemeMode,
            kindleSettings: nextKindleSettings,
            darkMode: nextDarkMode,
            fontSize: nextFontSize,
            lastSyncedAt: nowIso,
          };
        });
        return true;
      } catch {
        return false;
      }
    },
    [syncThemeToServerNow]
  );

  const markSyncedNow = useCallback(() => {
    setData((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString() }));
  }, []);

  return {
    sermons,
    customSermons: data.customSermons.map(stampSermonAuthorship),
    collections: data.collections,
    studies,
    customStudies: data.customStudies.map(stampStudyAuthorship),
    ebdLessons,
    customEbdLessons: data.customEbdLessons.map(stampEbdAuthorship),
    favorites: data.favorites,
    notes: data.notes,
    highlights: data.highlights,
    history: data.history,
    appointments: data.appointments,
    agendaPrepConfig: data.agendaPrepConfig,
    themeMode: data.themeMode,
    kindleSettings: data.kindleSettings,
    darkMode: data.themeMode === 'kindle' ? data.kindleSettings.surface === 'night' : data.darkMode,
    fontSize: data.fontSize,
    lastSyncedAt: data.lastSyncedAt,
    saveSermon,
    saveSermonsBatch,
    deleteSermon,
    createCollection,
    deleteCollection,
    assignSermonToCollection,
    saveStudy,
    deleteStudy,
    saveEbdLesson,
    deleteEbdLesson,
    isFavorite,
    toggleFavorite,
    saveNote,
    deleteNote,
    addHighlight,
    updateHighlight,
    deleteHighlight,
    clearDocHighlights,
    recordHistory,
    clearHistory,
    saveAppointment,
    deleteAppointment,
    updateAppointmentStatus,
    acknowledgePrepDate,
    updateAgendaPrepConfig,
    setThemeMode,
    updateKindleSettings,
    setDarkMode,
    setFontSize,
    exportBackupJson,
    importBackupJson,
    markSyncedNow,
  };
}
