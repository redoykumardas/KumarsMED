export type AuthProviderKind = 'email' | 'google';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  provider: AuthProviderKind;
  roleId: string;
  roleName: string;
  avatarInitials: string;
  avatarUrl?: string;
  birthDate?: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface AuthStatusInfo {
  adminClaimed: boolean;
  envPasscodeConfigured: boolean;
  googleOAuthConfigured: boolean;
  googleCallbackUrls: {
    development: string;
    shared: string;
  };
  sqliteReady: boolean;
  /** 'websocket' on the self-hosted Node server, 'polling' on Vercel serverless. */
  realtime?: 'websocket' | 'polling';
}

export type NotificationCategory = 'auth' | 'rx' | 'editorial' | 'system';

export type NotificationSeverity = 'info' | 'success' | 'warning' | 'alert';

export interface RealtimeNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  actorName: string;
  targetUserId: string | null;
  linkPath: string | null;
  severity: NotificationSeverity;
  createdAt: string;
  read: boolean;
}

export type WebSocketConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'offline'
  | 'polling';
