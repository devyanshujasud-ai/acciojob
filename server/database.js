import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export function database(path) {
  mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA busy_timeout=3000;
    PRAGMA journal_mode=WAL;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, email TEXT UNIQUE, name TEXT, hash TEXT, role TEXT DEFAULT 'fan' CHECK(role IN ('fan','admin'))
    );
    CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, user INTEGER REFERENCES users, expiry INTEGER);
    CREATE TABLE IF NOT EXISTS balls (
      seq INTEGER PRIMARY KEY, cycle INTEGER, innings INTEGER, overNo INTEGER, runs INTEGER, body TEXT
    );
    CREATE INDEX IF NOT EXISTS by_over ON balls(cycle,innings,overNo);
    CREATE TABLE IF NOT EXISTS predictions (
      user INTEGER REFERENCES users, cycle INTEGER, innings INTEGER, overNo INTEGER, bucket TEXT, points INTEGER, total INTEGER,
      PRIMARY KEY (cycle,innings,overNo,user)
    );
    CREATE TABLE IF NOT EXISTS chat (
      id INTEGER PRIMARY KEY, user INTEGER REFERENCES users, text TEXT, timestamp INTEGER
    );
    CREATE TABLE IF NOT EXISTS summaries (cycle INTEGER, innings INTEGER, body TEXT, PRIMARY KEY(cycle,innings));
    CREATE TABLE IF NOT EXISTS subscriptions (endpoint TEXT PRIMARY KEY, body TEXT);
  `)
  return {
    run: (sql, ...params) => db.prepare(sql).run(...params),
    one: (sql, ...params) => db.prepare(sql).get(...params),
    all: (sql, ...params) => db.prepare(sql).all(...params),
    atomic(fn) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = fn()
        db.exec('COMMIT')
        return result
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
    close: () => db.close(),
  }
}
