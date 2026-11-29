import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, onIdTokenChanged, signOut, type User } from 'firebase/auth';
import firebaseConfig from '../../../firebase-applet-config.json';
import { CustomerApi, CustomerApiError, type Language, type Preferences, type Profile } from './api';
import { translate, type Translate } from './i18n';

export const customerAuth = getAuth(initializeApp({
  apiKey: import.meta.env.VITE_CUSTOMER_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_CUSTOMER_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  projectId: import.meta.env.VITE_CUSTOMER_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  appId: import.meta.env.VITE_CUSTOMER_FIREBASE_APP_ID || firebaseConfig.appId,
}, 'attaie-customer'));

const emulatorOrigin = import.meta.env.DEV ? import.meta.env.VITE_CUSTOMER_AUTH_EMULATOR as string | undefined : undefined;
if (emulatorOrigin && /^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(emulatorOrigin)) {
  connectAuthEmulator(customerAuth, emulatorOrigin, { disableWarnings: true });
}

const anonymousApi = new CustomerApi(async () => null);
const languageKey = 'attaie-customer-language';
const savedLanguage = (): Language => {
  try { return localStorage.getItem(languageKey) === 'fa' ? 'fa' : 'en'; } catch { return 'en'; }
};

interface SessionData {
  user: User | null;
  authReady: boolean;
  api: CustomerApi;
  profile: Profile | null | undefined;
  profileError: unknown;
  reloadProfile: () => Promise<Profile | null>;
  setProfile: (profile: Profile) => void;
  verified: boolean;
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
}

const SessionContext = createContext<SessionData | null>(null);
export const useSession = () => {
  const session = useContext(SessionContext);
  if (!session) throw new Error('Customer session is missing');
  return session;
};

interface Identity {
  user: User | null;
  verified: boolean;
  generation: number;
}

export function CustomerSession({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<Identity>();
  const current = useRef<Identity>({ user: null, verified: false, generation: 0 });
  const revokedUsers = useRef(new WeakSet<User>());
  const [language, setLanguageState] = useState<Language>(savedLanguage);
  useEffect(() => onIdTokenChanged(customerAuth, firebaseUser => {
    const user = firebaseUser && !revokedUsers.current.has(firebaseUser) ? firebaseUser : null;
    const generation = current.current.generation + Number(current.current.user !== user);
    current.current = { user, verified: !!user?.emailVerified, generation };
    setIdentity(current.current);
  }), []);
  const isCurrent = useCallback((user: User, generation: number) =>
    current.current.user === user && current.current.generation === generation && customerAuth.currentUser === user, []);
  const invalidate = useCallback((user: User, generation: number) => {
    if (!isCurrent(user, generation)) return;
    revokedUsers.current.add(user);
    current.current = { user: null, verified: false, generation: generation + 1 };
    setIdentity(current.current);
    void signOut(customerAuth).catch(() => { /* The revoked identity stays blocked locally. */ });
  }, [isCurrent]);
  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try { localStorage.setItem(languageKey, next); } catch { /* Keep session language available if storage is disabled. */ }
  }, []);
  useEffect(() => {
    document.documentElement.lang = language === 'fa' ? 'fa-AF' : 'en';
    document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
    customerAuth.languageCode = language;
  }, [language]);
  return <IdentitySession key={identity?.generation ?? 0} identity={identity} isCurrent={isCurrent} invalidate={invalidate} language={language} setLanguage={setLanguage}>{children}</IdentitySession>;
}

function IdentitySession({ identity, isCurrent, invalidate, language, setLanguage, children }: {
  identity?: Identity;
  isCurrent: (user: User, generation: number) => boolean;
  invalidate: (user: User, generation: number) => void;
  language: Language;
  setLanguage: (language: Language) => void;
  children: ReactNode;
}) {
  const user = identity?.user ?? null;
  const generation = identity?.generation ?? 0;
  const [profile, setProfile] = useState<Profile | null>();
  const [profileError, setProfileError] = useState<unknown>();
  const api = useMemo(() => user ? new CustomerApi(forceRefresh => user.getIdToken(forceRefresh), undefined, {
    isCurrent: () => isCurrent(user, generation),
    invalidate: () => invalidate(user, generation),
  }) : anonymousApi, [user, generation, isCurrent, invalidate]);

  const loadProfile = useCallback(async (signal?: AbortSignal) => {
    try { return await api.request<Profile>('/profile', { signal }); }
    catch (error) {
      if (error instanceof CustomerApiError && error.code === 'PROFILE_REQUIRED') return null;
      throw error;
    }
  }, [api]);

  const reloadProfile = useCallback(async () => {
    try {
      const next = await loadProfile();
      setProfile(next);
      setProfileError(undefined);
      return next;
    } catch (error) {
      setProfileError(error);
      throw error;
    }
  }, [loadProfile]);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    loadProfile(controller.signal).then(next => { if (!controller.signal.aborted) setProfile(next); }, error => {
      if (!controller.signal.aborted) setProfileError(error);
    });
    api.request<Preferences>('/preferences', { signal: controller.signal }).then(preferences => {
      if (!controller.signal.aborted && (preferences.language === 'en' || preferences.language === 'fa')) setLanguage(preferences.language);
    }).catch(() => { /* Preferences can still be retried from the account page. */ });
    return () => controller.abort();
  }, [user, api, loadProfile, setLanguage]);

  const t = useMemo(() => translate(language), [language]);
  return <SessionContext.Provider value={{ user, authReady: identity !== undefined, api, profile, profileError, reloadProfile, setProfile, verified: !!identity?.verified, language, setLanguage, t }}>{children}</SessionContext.Provider>;
}
