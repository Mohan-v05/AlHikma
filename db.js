import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createDatabase(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT 'School Management',
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS school_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name_ta TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_si TEXT NOT NULL,
      motto TEXT NOT NULL,
      established_year TEXT NOT NULL DEFAULT '1959',
      vision_en TEXT NOT NULL DEFAULT '',
      vision_ta TEXT NOT NULL DEFAULT '',
      vision_si TEXT NOT NULL DEFAULT '',
      mission_en TEXT NOT NULL DEFAULT '',
      mission_ta TEXT NOT NULL DEFAULT '',
      mission_si TEXT NOT NULL DEFAULT '',
      principal_message TEXT NOT NULL DEFAULT '',
      notice_banner TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      event_date TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      location TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS event_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exam_papers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      grade TEXT NOT NULL,
      term TEXT NOT NULL DEFAULT 'Term 1',
      subject TEXT NOT NULL,
      year TEXT NOT NULL,
      medium TEXT NOT NULL DEFAULT 'Tamil',
      file_url TEXT NOT NULL,
      file_name TEXT NOT NULL DEFAULT '',
      file_size INTEGER NOT NULL DEFAULT 0,
      downloads INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      designation TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Academic',
      department TEXT NOT NULL DEFAULT '',
      qualification TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 100,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Academic',
      achievement_date TEXT NOT NULL DEFAULT '',
      year TEXT NOT NULL,
      recipient TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialData(db);
  return db;
}

export function resolveInitialAdminPassword() {
  const configured = (process.env.ADMIN_DEFAULT_PASSWORD || '').trim();
  if (configured) return configured;
  const generated = crypto.randomBytes(12).toString('base64url');
  console.log(`[Setup] Initial admin password generated for username "admin": ${generated}`);
  console.log('[Setup] Sign in at /admin.html and change it anytime in Security & Password.');
  return generated;
}

function seedInitialData(db) {
  const existingAdmin = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!existingAdmin) {
    const defaultPass = resolveInitialAdminPassword();
    db.prepare(
      'INSERT INTO users (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)'
    ).run('admin', hashPassword(defaultPass), 'School Management', 'admin');
  }

  const existingProfile = db.prepare('SELECT id FROM school_profile WHERE id = 1').get();
  if (!existingProfile) {
    db.prepare(`
      INSERT INTO school_profile (
        id, name_ta, name_en, name_si, motto, established_year,
        vision_en, vision_ta, vision_si,
        mission_en, mission_ta, mission_si,
        principal_message, notice_banner, address, phone, email
      ) VALUES (1, ?, ?, ?, ?, ?, '', '', '', '', '', '', ?, ?, ?, '', '')
    `).run(
      'வ.ம.மா/அநு/நொச்/அல் ஹிக்மா மகா வித்தியாலயம்',
      'NCP/ANU/NOCH/AL HIKMA MAHA VIDYALAYA',
      'උ.මැ.ප./අනු/නොච්/අල් හික්මා මහා විද්යාලය',
      'DUTY FIRST',
      '1959',
      'Welcome to Al Hikma Maha Vidyalaya, Nochchiyagama. Guided by our enduring motto "Duty First", we strive to nurture disciplined, knowledgeable, and compassionate students ready to serve society.',
      'School Management Portal is active — update Vision, Mission, Events, Exam Papers, Staff & Achievements anytime.',
      'Nochchiyagama, Anuradhapura District, North Central Province, Sri Lanka'
    );
  }

  const eventCount = db.prepare('SELECT COUNT(*) AS count FROM events').get().count;
  if (eventCount === 0) {
    const insertEvent = db.prepare(
      'INSERT INTO events (title, event_date, category, location, description) VALUES (?, ?, ?, ?, ?)'
    );
    const insertImg = db.prepare(
      'INSERT INTO event_images (event_id, image_url, caption, sort_order) VALUES (?, ?, ?, ?)'
    );

    const e1 = insertEvent.run(
      'Annual Inter-House Sports Meet',
      '2026-03-14',
      'Sports',
      'School Main Grounds',
      'Students showcased teamwork, sportsmanship, and athletic excellence across track and field events under the guiding spirit of Duty First.'
    );
    insertImg.run(e1.lastInsertRowid, '/assets/samples/event-sports.svg', 'Opening March Past & House Parade', 1);
    insertImg.run(e1.lastInsertRowid, '/assets/samples/event-ceremony.svg', 'Championship Trophy Presentation', 2);

    const e2 = insertEvent.run(
      'Annual Prize Giving & Academic Excellence Day',
      '2026-07-22',
      'Academic',
      'Main School Auditorium',
      'Celebrating top performers in G.C.E. O/L, A/L, Grade 5 Scholarship, and co-curricular leadership alongside parents and alumni.'
    );
    insertImg.run(e2.lastInsertRowid, '/assets/samples/event-academic.svg', 'Academic Honors & Awards Ceremony', 1);
  }

  const achievementCount = db.prepare('SELECT COUNT(*) AS count FROM achievements').get().count;
  if (achievementCount === 0) {
    const insertAch = db.prepare(
      'INSERT INTO achievements (title, category, achievement_date, year, recipient, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    insertAch.run(
      'Zonal Academic Excellence Recognition',
      'Academic',
      '2026-05-10',
      '2026',
      'G.C.E. O/L & A/L Cohort',
      'Recognized at the Anuradhapura Zonal level for consistent improvement in Science, Mathematics, and Commerce pass rates.',
      '/assets/samples/achievement-trophy.svg'
    );
    insertAch.run(
      'Divisional Athletics & Relay Champions',
      'Sports',
      '2026-02-28',
      '2026',
      'School Senior Athletics Squad',
      'Secured top podium finishes in the Divisional Inter-School Athletics Championship.',
      '/assets/samples/event-sports.svg'
    );
  }

  const staffCount = db.prepare('SELECT COUNT(*) AS count FROM staff').get().count;
  if (staffCount === 0) {
    const insertStaff = db.prepare(
      'INSERT INTO staff (name, designation, category, department, qualification, bio, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    insertStaff.run(
      'Principal (Update via Portal)',
      'Principal',
      'Administration',
      'School Administration',
      'SLPS',
      'School leadership profile can be updated directly from the Management Portal.',
      1
    );
    insertStaff.run(
      'Deputy Principal (Update via Portal)',
      'Deputy Principal',
      'Administration',
      'Academic & Discipline',
      'SLPS / B.Ed',
      'Oversees curriculum delivery, student welfare, and school discipline.',
      2
    );
    insertStaff.run(
      'Senior Science & Mathematics Faculty',
      'Sectional Head - Science & Maths',
      'Academic',
      'Science & Mathematics',
      'B.Sc, PGDE',
      'Staff profiles, photos, and subject assignments can be added and edited by management.',
      10
    );
  }
}
