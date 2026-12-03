import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  clearGmailAccessToken,
  connectGmailWithFirebasePopup,
  disconnectFirebaseGmail,
  initFirebaseGmailAuth,
} from '../lib/firebaseGmail';
import { usePortal } from './PortalContext';
import type {
  AuthStatusInfo,
  AuthUser,
  RealtimeNotification,
  WebSocketConnectionStatus,
} from '../types/auth';
import { countUnreadNotifications, upsertRealtimeNotification } from '../utils/authLogic';

export type AuthModalMode = 'signin' | 'register';

interface AuthActionResult {
  ok: boolean;
  error?: string;
}

interface GooglePopupResult {
  ok: boolean;
  needsSetup?: boolean;
  redirectUri?: string;
  error?: string;
}

interface AuthNotificationsContextValue {
  authUser: AuthUser | null;
  authToken: string | null;
  authStatus: AuthStatusInfo | null;
  isAuthModalOpen: boolean;
  authModalMode: AuthModalMode;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;

  signInWithEmail: (input: { email: string; password: string }) => Promise<AuthActionResult>;
  registerWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
    accountType: 'patient' | 'contributor';
  }) => Promise<AuthActionResult>;
  signInWithGooglePopup: () => Promise<GooglePopupResult>;
  gmailAccessToken: string | null;
  gmailEmail: string | null;
  connectGmailAccount: () => Promise<{ ok: boolean; email?: string; error?: string }>;
  disconnectGmailAccount: () => Promise<void>;
  invalidateGmailToken: () => void;
  claimAdminPasscode: (passcode: string) => Promise<AuthActionResult>;
  refreshAuthUser: () => Promise<void>;
  updateProfile: (input: {
    fullName: string;
    avatarUrl?: string;
    birthDate?: string;
  }) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;

  notifications: RealtimeNotification[];
  unreadCount: number;
  wsStatus: WebSocketConnectionStatus;
  liveToast: RealtimeNotification | null;
  dismissLiveToast: () => void;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  desktopPushEnabled: boolean;
  requestDesktopNotifications: () => Promise<boolean>;
}

const AuthNotificationsContext = createContext<AuthNotificationsContextValue | null>(null);

export function AuthNotificationsProvider({ children }: { children: React.ReactNode }) {
  const { switchSession, roles } = usePortal();

  // Strictly keep Bearer authToken in JS memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusInfo | null>(null);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signin');

  const [notifications, setNotifications] = useState<RealtimeNotification[]>([]);
  const [wsStatus, setWsStatus] = useState<WebSocketConnectionStatus>('connecting');
  const [liveToast, setLiveToast] = useState<RealtimeNotification | null>(null);
  const [desktopPushEnabled, setDesktopPushEnabled] = useState(false);

  // Strictly in-memory Gmail OAuth access token (cleared automatically on sign-out)
  const [gmailAccessToken, setGmailAccessToken] = useState<string | null>(null);
  const [gmailEmail, setGmailEmail] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const authTokenRef = useRef<string | null>(null);
  authTokenRef.current = authToken;
  const desktopPushRef = useRef(desktopPushEnabled);
  desktopPushRef.current = desktopPushEnabled;
  const notificationsRef = useRef<RealtimeNotification[]>([]);
  notificationsRef.current = notifications;

  useEffect(() => {
    const unsubscribe = initFirebaseGmailAuth(
      (fbUser, accessToken) => {
        setGmailAccessToken(accessToken);
        setGmailEmail(fbUser.email || null);
      },
      () => {
        setGmailAccessToken(null);
      }
    );
    return unsubscribe;
  }, []);

  const maybeShowDesktopNotification = useCallback((notification: RealtimeNotification) => {
    if (
      !desktopPushRef.current ||
      typeof Notification === 'undefined' ||
      Notification.permission !== 'granted'
    ) {
      return;
    }
    try {
      new Notification(notification.title, { body: notification.body });
    } catch {
      // ignore desktop notification failure
    }
  }, []);

  const syncPortalSessionFromUser = useCallback(
    (user: AuthUser | null) => {
      if (!user) return;
      const roleExists = roles.find((r) => r.id === user.roleId);
      switchSession({
        userId: user.id,
        name: user.fullName,
        roleId: roleExists ? roleExists.id : user.roleId,
        roleName: roleExists ? roleExists.name : user.roleName,
      });
    },
    [roles, switchSession]
  );

  const refreshAuthUser = useCallback(async () => {
    const token = authTokenRef.current;
    if (!token) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as { user?: AuthUser | null };
      if (data.user) {
        setAuthUser(data.user);
        syncPortalSessionFromUser(data.user);
      }
    } catch {
      // ignore transient error
    }
  }, [syncPortalSessionFromUser]);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (!res.ok) return;
      const data = (await res.json()) as AuthStatusInfo;
      setAuthStatus(data);
    } catch {
      // ignore transient status fetch error
    }
  }, []);

  useEffect(() => {
    refreshAuthStatus();
  }, [refreshAuthStatus]);

  // Real-time notification client.
  // - Local / self-hosted Node server: WebSocket with exponential backoff reconnect.
  // - Vercel (serverless, no WebSocket support): lightweight REST polling.
  const realtimeMode = authStatus?.realtime ?? null;

  useEffect(() => {
    if (realtimeMode !== 'websocket') return;

    let active = true;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (!active) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/notifications`;

      setWsStatus(attempt === 0 ? 'connecting' : 'reconnecting');
      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        if (!active) return;
        attempt = 0;
        setWsStatus('connected');
        if (authTokenRef.current) {
          socket.send(JSON.stringify({ type: 'auth', token: authTokenRef.current }));
        }
      };

      socket.onmessage = (event) => {
        if (!active) return;
        try {
          const payload = JSON.parse(String(event.data)) as
            | { type: 'notifications:init'; notifications: RealtimeNotification[] }
            | { type: 'notification:new'; notification: RealtimeNotification }
            | { type: 'notification:read'; notificationId: string }
            | { type: 'notifications:read_all' };

          if (payload.type === 'notifications:init') {
            setNotifications(payload.notifications);
          } else if (payload.type === 'notification:new') {
            setNotifications((prev) => upsertRealtimeNotification(prev, payload.notification));
            setLiveToast(payload.notification);
            maybeShowDesktopNotification(payload.notification);
          } else if (payload.type === 'notification:read') {
            setNotifications((prev) =>
              prev.map((item) =>
                item.id === payload.notificationId ? { ...item, read: true } : item
              )
            );
          } else if (payload.type === 'notifications:read_all') {
            setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
          }
        } catch {
          // ignore invalid frame
        }
      };

      socket.onclose = () => {
        if (!active) return;
        wsRef.current = null;
        setWsStatus('reconnecting');
        const delay = Math.min(10000, 1000 * Math.pow(2, attempt));
        attempt += 1;
        reconnectTimer = window.setTimeout(connect, delay);
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    connect();

    return () => {
      active = false;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [realtimeMode, maybeShowDesktopNotification]);

  // Serverless polling fallback (Vercel). Re-runs when the viewer signs in/out so
  // personalized notifications are fetched with the new bearer token.
  useEffect(() => {
    if (realtimeMode !== 'polling') return;

    let active = true;
    const knownIds = new Set(notificationsRef.current.map((n) => n.id));
    setWsStatus('polling');

    const poll = async () => {
      try {
        const token = authTokenRef.current;
        const res = await fetch('/api/notifications', {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          cache: 'no-store',
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { notifications?: RealtimeNotification[] };
        const list = Array.isArray(data.notifications) ? data.notifications : [];
        const fresh = list.filter((n) => !knownIds.has(n.id));
        for (const notification of fresh) knownIds.add(notification.id);

        setNotifications(list);
        setWsStatus('polling');

        const newest = fresh[0];
        if (newest && Date.now() - new Date(newest.createdAt).getTime() < 2 * 60 * 1000) {
          setLiveToast(newest);
          maybeShowDesktopNotification(newest);
        }
      } catch {
        if (active) setWsStatus('offline');
      }
    };

    void poll();
    const intervalId = window.setInterval(poll, 8000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [realtimeMode, authToken, maybeShowDesktopNotification]);

  // Re-authenticate live WebSocket frame whenever user signs in or signs out
  useEffect(() => {
    const socket = wsRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'auth', token: authToken || '' }));
    }
  }, [authToken]);

  // Auto-dismiss transient toast banner after 5.5s
  useEffect(() => {
    if (!liveToast) return;
    const id = window.setTimeout(() => setLiveToast(null), 5500);
    return () => window.clearTimeout(id);
  }, [liveToast]);

  const openAuthModal = useCallback((mode: AuthModalMode = 'signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const signInWithEmail = useCallback(
    async (input: { email: string; password: string }): Promise<AuthActionResult> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Unable to sign in.' };
        }
        setAuthToken(data.token);
        setAuthUser(data.user);
        syncPortalSessionFromUser(data.user);
        setIsAuthModalOpen(false);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while signing in.' };
      }
    },
    [syncPortalSessionFromUser]
  );

  const registerWithEmail = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      accountType: 'patient' | 'contributor';
    }): Promise<AuthActionResult> => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Unable to create account.' };
        }
        setAuthToken(data.token);
        setAuthUser(data.user);
        syncPortalSessionFromUser(data.user);
        setIsAuthModalOpen(false);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while registering.' };
      }
    },
    [syncPortalSessionFromUser]
  );

  const updateProfile = useCallback(
    async (input: {
      fullName: string;
      avatarUrl?: string;
      birthDate?: string;
    }): Promise<AuthActionResult> => {
      const token = authTokenRef.current;
      if (!token) {
        return { ok: false, error: 'Please sign in to update your profile.' };
      }
      try {
        const res = await fetch('/api/auth/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Unable to update profile.' };
        }
        setAuthUser(data.user);
        syncPortalSessionFromUser(data.user);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while updating profile.' };
      }
    },
    [syncPortalSessionFromUser]
  );

  const connectGmailAccount = useCallback(async (): Promise<{
    ok: boolean;
    email?: string;
    error?: string;
  }> => {
    try {
      const fbSession = await connectGmailWithFirebasePopup();
      setGmailAccessToken(fbSession.accessToken);
      setGmailEmail(fbSession.email || null);
      return { ok: true, email: fbSession.email };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Google sign-in was cancelled or blocked.';
      return { ok: false, error: message };
    }
  }, []);

  const invalidateGmailToken = useCallback(() => {
    clearGmailAccessToken();
    setGmailAccessToken(null);
  }, []);

  const disconnectGmailAccount = useCallback(async () => {
    await disconnectFirebaseGmail();
    setGmailAccessToken(null);
    setGmailEmail(null);
  }, []);

  const signInWithGooglePopup = useCallback(async (): Promise<GooglePopupResult> => {
    try {
      const fbSession = await connectGmailWithFirebasePopup();
      setGmailAccessToken(fbSession.accessToken);
      setGmailEmail(fbSession.email || null);

      const res = await fetch('/api/auth/firebase-google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: fbSession.idToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          error: data.error || 'Could not complete Google Sign-In.',
        };
      }
      setAuthToken(data.token);
      setAuthUser(data.user);
      syncPortalSessionFromUser(data.user);
      setIsAuthModalOpen(false);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Could not launch Google Sign-In.',
      };
    }
  }, [syncPortalSessionFromUser]);

  const claimAdminPasscode = useCallback(
    async (passcode: string): Promise<AuthActionResult> => {
      if (!authToken) {
        return { ok: false, error: 'Please sign in first.' };
      }
      try {
        const res = await fetch('/api/auth/claim-admin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ passcode }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Could not claim Admin access.' };
        }
        setAuthUser(data.user);
        syncPortalSessionFromUser(data.user);
        await refreshAuthStatus();
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while verifying Admin passcode.' };
      }
    },
    [authToken, refreshAuthStatus, syncPortalSessionFromUser]
  );

  const signOut = useCallback(async () => {
    const token = authTokenRef.current;
    setAuthToken(null);
    setAuthUser(null);
    setGmailAccessToken(null);
    setGmailEmail(null);
    await disconnectFirebaseGmail();
    switchSession({
      userId: 'usr-reader',
      name: 'Public Reader',
      roleId: 'normal-user',
      roleName: 'Reader',
    });

    try {
      if (token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch {
      // ignore sign-out network error
    }
  }, [switchSession]);

  const markNotificationRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    try {
      await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'POST',
        headers: authTokenRef.current
          ? { Authorization: `Bearer ${authTokenRef.current}` }
          : undefined,
      });
    } catch {
      // ignore
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: authTokenRef.current
          ? { Authorization: `Bearer ${authTokenRef.current}` }
          : undefined,
      });
    } catch {
      // ignore
    }
  }, []);

  const requestDesktopNotifications = useCallback(async (): Promise<boolean> => {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') {
      setDesktopPushEnabled((prev) => !prev);
      return true;
    }
    const perm = await Notification.requestPermission();
    const granted = perm === 'granted';
    setDesktopPushEnabled(granted);
    return granted;
  }, []);

  const unreadCount = useMemo(
    () => countUnreadNotifications(notifications),
    [notifications]
  );

  return (
    <AuthNotificationsContext.Provider
      value={{
        authUser,
        authToken,
        authStatus,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        signInWithEmail,
        registerWithEmail,
        signInWithGooglePopup,
        gmailAccessToken,
        gmailEmail,
        connectGmailAccount,
        disconnectGmailAccount,
        invalidateGmailToken,
        claimAdminPasscode,
        refreshAuthUser,
        updateProfile,
        signOut,
        notifications,
        unreadCount,
        wsStatus,
        liveToast,
        dismissLiveToast: () => setLiveToast(null),
        markNotificationRead,
        markAllNotificationsRead,
        desktopPushEnabled,
        requestDesktopNotifications,
      }}
    >
      {children}
    </AuthNotificationsContext.Provider>
  );
}

export function useAuthNotifications() {
  const ctx = useContext(AuthNotificationsContext);
  if (!ctx) {
    throw new Error('useAuthNotifications must be used within AuthNotificationsProvider');
  }
  return ctx;
}
