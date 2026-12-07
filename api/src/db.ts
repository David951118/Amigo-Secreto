import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import { dirname, join } from 'path';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  email         TEXT UNIQUE,          -- NULL = invitado (entró solo por un enlace)
  password_hash TEXT,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,
  owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  message     TEXT,
  event_date  TEXT NOT NULL,
  event_time  TEXT,
  place       TEXT,
  budget_min  INTEGER NOT NULL,
  budget_max  INTEGER NOT NULL,
  max_options INTEGER NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open',   -- open | drawn
  starter_id  TEXT,
  drawn_at    TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS participants (
  id           TEXT PRIMARY KEY,
  room_id      TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  first_name   TEXT NOT NULL,
  last_name    TEXT NOT NULL,
  observations TEXT,
  ready        INTEGER NOT NULL DEFAULT 0,
  gives_to     TEXT,
  created_at   TEXT NOT NULL,
  UNIQUE (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS wishes (
  id             TEXT PRIMARY KEY,
  participant_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  position       INTEGER NOT NULL,
  text           TEXT NOT NULL,
  note           TEXT
);

CREATE INDEX IF NOT EXISTS idx_rooms_owner ON rooms(owner_id);
CREATE INDEX IF NOT EXISTS idx_participants_user ON participants(user_id);
CREATE INDEX IF NOT EXISTS idx_wishes_participant ON wishes(participant_id);
`;

@Injectable()
export class Db implements OnModuleDestroy {
  readonly sql: Database.Database;

  constructor() {
    const file = process.env.DB_PATH ?? join(process.cwd(), 'data', 'amigosecreto.db');
    mkdirSync(dirname(file), { recursive: true });
    this.sql = new Database(file);
    this.sql.pragma('journal_mode = WAL');
    this.sql.pragma('foreign_keys = ON');
    this.sql.exec(SCHEMA);
    this.addColumns('users', {
      security_question: 'TEXT',
      security_answer_hash: 'TEXT',
      recovery_fails: 'INTEGER NOT NULL DEFAULT 0',
      recovery_locked_until: 'TEXT',
    });
    this.addColumns('participants', { revealed_at: 'TEXT' });
    this.addColumns('rooms', { join_deadline: 'TEXT', join_deadline_time: 'TEXT' });
  }

  /** Migración mínima: agrega las columnas que le falten a una base ya creada. */
  private addColumns(table: string, columns: Record<string, string>) {
    const existing = new Set(
      (this.sql.pragma(`table_info(${table})`) as { name: string }[]).map((c) => c.name),
    );
    for (const [name, type] of Object.entries(columns)) {
      if (!existing.has(name)) this.sql.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
    }
  }

  onModuleDestroy() {
    this.sql.close();
  }
}

export const now = () => new Date().toISOString();
