import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SERVERLESS_RUNTIME = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const TMP_DB_FILE = process.env.SQLITE_DB_PATH?.trim() || path.join('/tmp', 'kumarsmed.db');

/**
 * Resolve a writable SQLite location.
 *
 * - Local / self-hosted: ./data/kumarsmed.db (persisted on disk)
 * - Vercel: /tmp/kumarsmed.db, seeded once per instance from the bundled snapshot.
 *   NOTE: /tmp is ephemeral, so writes survive only for the life of that instance.
 */
function resolveDbFilePath(explicit?: string): string {
  if (explicit) return explicit;
  return SERVERLESS_RUNTIME ? TMP_DB_FILE : path.resolve(process.cwd(), 'data', 'kumarsmed.db');
}

function moduleDirectory(): string | null {
  try {
    return path.dirname(new URL(import.meta.url).pathname);
  } catch {
    return null;
  }
}

function seedServerlessDatabase(targetFile: string) {
  if (fs.existsSync(targetFile)) return;

  const dirs = [process.cwd(), path.resolve(process.cwd(), '..'), moduleDirectory()].filter(
    (dir): dir is string => Boolean(dir)
  );
  const candidates = dirs.flatMap((dir) => [
    path.resolve(dir, 'data', 'kumarsmed.seed.db'),
    path.resolve(dir, 'data', 'kumarsmed.db'),
  ]);

  const seedFile = candidates.find((candidate) => fs.existsSync(candidate));
  if (!seedFile) return;

  try {
    fs.mkdirSync(path.dirname(targetFile), { recursive: true });
    fs.copyFileSync(seedFile, targetFile);
  } catch {
    // If seeding fails we still start with a fresh, empty schema.
  }
}

export function createSqliteDatabase(dbFilePath?: string): DatabaseSync {
  const resolved = resolveDbFilePath(dbFilePath);

  if (resolved !== ':memory:') {
    if (SERVERLESS_RUNTIME) {
      seedServerlessDatabase(resolved);
    }
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
  }

  const db = new DatabaseSync(resolved);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      provider TEXT NOT NULL DEFAULT 'email',
      google_sub TEXT UNIQUE,
      avatar_url TEXT,
      birth_date TEXT,
      role_id TEXT NOT NULL DEFAULT 'normal-user',
      role_name TEXT NOT NULL DEFAULT 'Reader',
      created_at TEXT NOT NULL,
      last_login_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      target_user_id TEXT,
      link_path TEXT,
      severity TEXT NOT NULL DEFAULT 'info',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

    CREATE TABLE IF NOT EXISTS notification_reads (
      notification_id TEXT NOT NULL,
      viewer_key TEXT NOT NULL,
      read_at TEXT NOT NULL,
      PRIMARY KEY (notification_id, viewer_key),
      FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      mrn TEXT NOT NULL UNIQUE,
      owner_user_id TEXT,
      owner_name TEXT,
      full_name TEXT NOT NULL,
      age TEXT NOT NULL,
      gender TEXT NOT NULL DEFAULT 'Male',
      phone TEXT,
      blood_group TEXT NOT NULL DEFAULT 'Unknown',
      allergies TEXT NOT NULL DEFAULT 'None known',
      chronic_conditions TEXT NOT NULL DEFAULT '',
      last_visit_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_patients_last_visit ON patients(last_visit_at DESC);

    CREATE TABLE IF NOT EXISTS patient_visits (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      visit_type TEXT NOT NULL DEFAULT 'consultation',
      title TEXT NOT NULL,
      diagnosis TEXT,
      notes TEXT,
      vitals TEXT,
      medicines_json TEXT,
      advice TEXT,
      follow_up_date TEXT,
      doctor_name TEXT NOT NULL,
      rx_token TEXT,
      rx_code TEXT,
      fee_bdt INTEGER NOT NULL DEFAULT 0,
      payment_status TEXT,
      recorded_at TEXT NOT NULL,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_patient_visits_patient ON patient_visits(patient_id, recorded_at DESC);
  `);

  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  const userColNames = new Set(userCols.map((c) => c.name));
  if (!userColNames.has('birth_date')) {
    db.exec('ALTER TABLE users ADD COLUMN birth_date TEXT');
  }

  const patientCols = db.prepare('PRAGMA table_info(patients)').all() as Array<{ name: string }>;
  const patientColNames = new Set(patientCols.map((c) => c.name));
  if (!patientColNames.has('owner_user_id')) {
    db.exec('ALTER TABLE patients ADD COLUMN owner_user_id TEXT');
  }
  if (!patientColNames.has('owner_name')) {
    db.exec('ALTER TABLE patients ADD COLUMN owner_name TEXT');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_patients_owner ON patients(owner_user_id)');

  const visitCols = db.prepare('PRAGMA table_info(patient_visits)').all() as Array<{ name: string }>;
  const colNames = new Set(visitCols.map((c) => c.name));
  if (!colNames.has('medicines_json')) {
    db.exec('ALTER TABLE patient_visits ADD COLUMN medicines_json TEXT');
  }
  if (!colNames.has('advice')) {
    db.exec('ALTER TABLE patient_visits ADD COLUMN advice TEXT');
  }
  if (!colNames.has('follow_up_date')) {
    db.exec('ALTER TABLE patient_visits ADD COLUMN follow_up_date TEXT');
  }

  return db;
}

export const sqliteDb = createSqliteDatabase();
