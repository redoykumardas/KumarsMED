import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type {
  NotificationCategory,
  NotificationSeverity,
  RealtimeNotification,
} from '../src/types/auth.ts';
import { sqliteDb } from './sqliteDb.ts';

interface NotificationRow {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  actor_name: string;
  target_user_id: string | null;
  link_path: string | null;
  severity: NotificationSeverity;
  created_at: string;
  is_read: number;
}

export type NotificationSubscriber = (
  event:
    | { type: 'notification:new'; notification: RealtimeNotification }
    | { type: 'notification:read'; notificationId: string; viewerKey: string }
    | { type: 'notifications:read_all'; viewerKey: string }
) => void;

function viewerKeyFor(userId?: string | null): string {
  return userId ? `user:${userId}` : 'guest';
}

function rowToNotification(row: NotificationRow): RealtimeNotification {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    body: row.body,
    actorName: row.actor_name,
    targetUserId: row.target_user_id,
    linkPath: row.link_path,
    severity: row.severity,
    createdAt: row.created_at,
    read: Boolean(row.is_read),
  };
}

export function createNotificationStore(db: DatabaseSync) {
  const subscribers = new Set<NotificationSubscriber>();

  const countStmt = db.prepare('SELECT COUNT(*) AS cnt FROM notifications');
  const insertNotifStmt = db.prepare(`
    INSERT INTO notifications (
      id, category, title, body, actor_name, target_user_id, link_path, severity, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const listForViewerStmt = db.prepare(`
    SELECT
      n.*,
      CASE WHEN nr.notification_id IS NOT NULL THEN 1 ELSE 0 END AS is_read
    FROM notifications n
    LEFT JOIN notification_reads nr
      ON nr.notification_id = n.id AND nr.viewer_key = ?
    WHERE n.target_user_id IS NULL OR n.target_user_id = ?
    ORDER BY n.created_at DESC
    LIMIT ?
  `);

  const markReadStmt = db.prepare(`
    INSERT OR IGNORE INTO notification_reads (notification_id, viewer_key, read_at)
    VALUES (?, ?, ?)
  `);

  const markAllReadStmt = db.prepare(`
    INSERT OR IGNORE INTO notification_reads (notification_id, viewer_key, read_at)
    SELECT id, ?, ?
    FROM notifications
    WHERE target_user_id IS NULL OR target_user_id = ?
  `);

  // Seed initial real-time clinical feed entry if SQLite notifications table is brand new
  const countRow = countStmt.get() as { cnt: number };
  if (countRow.cnt === 0) {
    const now = Date.now();
    insertNotifStmt.run(
      'notif-seed-rx-1',
      'rx',
      'bKash TrxID awaiting check',
      'Tariqul Islam submitted TrxID B9K4X2M8P1 (৳500) for KM-RX-26041.',
      'Patient Portal',
      null,
      '/studio/prescriptions',
      'warning',
      new Date(now - 2 * 60 * 1000).toISOString()
    );
    insertNotifStmt.run(
      'notif-seed-sys-1',
      'system',
      'SQLite & live WebSocket notifications active',
      'Sign in, register, Google OAuth, and bKash payment updates stream in real time.',
      'Kumars MED Engine',
      null,
      '/auth',
      'info',
      new Date(now - 5 * 60 * 1000).toISOString()
    );
  }

  return {
    subscribe(listener: NotificationSubscriber): () => void {
      subscribers.add(listener);
      return () => {
        subscribers.delete(listener);
      };
    },

    publish(input: {
      category: NotificationCategory;
      title: string;
      body: string;
      actorName: string;
      targetUserId?: string | null;
      linkPath?: string | null;
      severity?: NotificationSeverity;
    }): RealtimeNotification {
      const created: RealtimeNotification = {
        id: `notif-${crypto.randomUUID()}`,
        category: input.category,
        title: input.title.trim(),
        body: input.body.trim(),
        actorName: input.actorName.trim() || 'System',
        targetUserId: input.targetUserId ?? null,
        linkPath: input.linkPath ?? null,
        severity: input.severity ?? 'info',
        createdAt: new Date().toISOString(),
        read: false,
      };

      insertNotifStmt.run(
        created.id,
        created.category,
        created.title,
        created.body,
        created.actorName,
        created.targetUserId,
        created.linkPath,
        created.severity,
        created.createdAt
      );

      for (const listener of subscribers) {
        try {
          listener({ type: 'notification:new', notification: created });
        } catch {
          // ignore failing client listener
        }
      }

      return created;
    },

    listForViewer(userId?: string | null, limit = 30): RealtimeNotification[] {
      const vKey = viewerKeyFor(userId);
      const rows = listForViewerStmt.all(vKey, userId || '', limit) as unknown as NotificationRow[];
      return rows.map(rowToNotification);
    },

    markAsRead(notificationId: string, userId?: string | null) {
      const vKey = viewerKeyFor(userId);
      markReadStmt.run(notificationId, vKey, new Date().toISOString());
      for (const listener of subscribers) {
        try {
          listener({ type: 'notification:read', notificationId, viewerKey: vKey });
        } catch {
          // ignore
        }
      }
    },

    markAllAsRead(userId?: string | null) {
      const vKey = viewerKeyFor(userId);
      markAllReadStmt.run(vKey, new Date().toISOString(), userId || '');
      for (const listener of subscribers) {
        try {
          listener({ type: 'notifications:read_all', viewerKey: vKey });
        } catch {
          // ignore
        }
      }
    },
  };
}

export const notificationStore = createNotificationStore(sqliteDb);
