import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  doc,
  getDoc,
  collection,
  getDocs,
  query,
  limit,
  orderBy,
} from 'firebase/firestore';
import {
  auth,
  db,
  isFirebaseConfigured,
} from '../firebase';
import {
  DEFAULT_ADMIN_EMAIL,
  DEFAULT_SITE_SETTINGS,
  INITIAL_GALLERY_ITEMS,
  resolveAssetUrl,
} from '../data/defaults';
import type { GalleryItem, Lang, SiteSettings } from '../types';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  settings: SiteSettings;
  settingsLoaded: boolean;
  refreshSettings: () => Promise<void>;
  gallery: GalleryItem[];
  galleryLoaded: boolean;
  refreshGallery: () => Promise<void>;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signOutAdmin: () => Promise<void>;
  isDemoMode: boolean;
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('knd_lang');
      return saved === 'en' ? 'en' : 'hi';
    } catch {
      return 'hi';
    }
  });

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [gallery, setGallery] = useState<GalleryItem[]>(INITIAL_GALLERY_ITEMS);
  const [galleryLoaded, setGalleryLoaded] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [isAdmin, setIsAdmin] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem('knd_lang', next);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'hi' ? 'en' : 'hi');
  }, [lang, setLang]);

  const showToast = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshSettings = useCallback(async () => {
    if (!isFirebaseConfigured || !db) {
      setSettings(DEFAULT_SITE_SETTINGS);
      setSettingsLoaded(true);
      return;
    }
    try {
      const snap = await getDoc(doc(db, 'siteSettings', 'main'));
      if (snap.exists()) {
        const data = snap.data() as Partial<SiteSettings>;
        setSettings({
          ...DEFAULT_SITE_SETTINGS,
          ...data,
          logoUrl: resolveAssetUrl(data.logoUrl),
          qrCodeUrl: resolveAssetUrl(data.qrCodeUrl),
          bannerImageUrl:
            resolveAssetUrl(data.bannerImageUrl) || DEFAULT_SITE_SETTINGS.bannerImageUrl,
        });
      } else {
        setSettings(DEFAULT_SITE_SETTINGS);
      }
    } catch {
      // Fall back quietly to defaults on initial cold start before admin initializes settings
      setSettings(DEFAULT_SITE_SETTINGS);
    } finally {
      setSettingsLoaded(true);
    }
  }, []);

  const refreshGallery = useCallback(async () => {
    if (!isFirebaseConfigured || !db) {
      setGallery(INITIAL_GALLERY_ITEMS);
      setGalleryLoaded(true);
      return;
    }
    try {
      const q = query(collection(db, 'gallery'), orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const items: GalleryItem[] = snap.docs.map((d) => {
          const itemData = d.data() as Omit<GalleryItem, 'id'>;
          return {
            id: d.id,
            ...itemData,
            imageUrl: resolveAssetUrl(itemData.imageUrl),
          };
        });
        setGallery(items);
      } else {
        setGallery(INITIAL_GALLERY_ITEMS);
      }
    } catch {
      setGallery(INITIAL_GALLERY_ITEMS);
    } finally {
      setGalleryLoaded(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    void refreshSettings();
    void refreshGallery();
  }, [lang, refreshSettings, refreshGallery]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const verifiedOwner =
        Boolean(currentUser.emailVerified) &&
        currentUser.email?.toLowerCase() === DEFAULT_ADMIN_EMAIL.toLowerCase();

      if (verifiedOwner) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdmin(adminDoc.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  const signOutAdmin = useCallback(async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    setIsAdmin(false);
    setUser(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        settings,
        settingsLoaded,
        refreshSettings,
        gallery,
        galleryLoaded,
        refreshGallery,
        user,
        authReady,
        isAdmin,
        signOutAdmin,
        isDemoMode: !isFirebaseConfigured,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
