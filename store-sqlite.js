import fs from 'node:fs';
import path from 'node:path';
import { createDatabase } from './db.js';

export function createSqliteStore({ dbPath, uploadDir }) {
  fs.mkdirSync(uploadDir, { recursive: true });
  const db = createDatabase(dbPath);

  function syncEventImages(eventId, images) {
    if (!Array.isArray(images)) return;
    db.prepare('DELETE FROM event_images WHERE event_id = ?').run(eventId);
    const insertImg = db.prepare(
      'INSERT INTO event_images (event_id, image_url, caption, sort_order) VALUES (?, ?, ?, ?)'
    );
    images.forEach((img, idx) => {
      const url = typeof img === 'string' ? img.trim().slice(0, 1000) : String(img?.image_url || '').trim().slice(0, 1000);
      const caption = typeof img === 'string' ? '' : String(img?.caption || '').trim().slice(0, 300);
      if (url) {
        insertImg.run(eventId, url, caption, idx + 1);
      }
    });
  }

  return {
    mode: 'sqlite',

    async init() {
      // Database schema & seed initialized synchronously in createDatabase
    },

    async getUserByUsername(username) {
      return db.prepare('SELECT * FROM users WHERE username = ?').get(username) || null;
    },

    async getUserById(id) {
      return db.prepare('SELECT * FROM users WHERE id = ?').get(id) || null;
    },

    async updateUserPassword(userId, passwordHash) {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, userId);
    },

    async createSession(token, userId, expiresAt) {
      db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
        token,
        userId,
        expiresAt
      );
    },

    async getSessionWithUser(token) {
      return (
        db.prepare(`
          SELECT u.id, u.username, u.display_name, u.role, s.expires_at
          FROM sessions s
          JOIN users u ON u.id = s.user_id
          WHERE s.token = ?
        `).get(token) || null
      );
    },

    async deleteSession(token) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    },

    async getSchoolProfile() {
      return db.prepare('SELECT * FROM school_profile WHERE id = 1').get();
    },

    async updateSchoolProfile(next) {
      db.prepare(`
        UPDATE school_profile SET
          name_ta = ?, name_en = ?, name_si = ?, motto = ?, established_year = ?,
          vision_en = ?, vision_ta = ?, vision_si = ?,
          mission_en = ?, mission_ta = ?, mission_si = ?,
          principal_message = ?, notice_banner = ?,
          address = ?, phone = ?, email = ?,
          updated_at = datetime('now')
        WHERE id = 1
      `).run(
        next.name_ta,
        next.name_en,
        next.name_si,
        next.motto,
        next.established_year,
        next.vision_en,
        next.vision_ta,
        next.vision_si,
        next.mission_en,
        next.mission_ta,
        next.mission_si,
        next.principal_message,
        next.notice_banner,
        next.address,
        next.phone,
        next.email
      );
      return db.prepare('SELECT * FROM school_profile WHERE id = 1').get();
    },

    async listEvents() {
      const events = db.prepare('SELECT * FROM events ORDER BY event_date DESC, id DESC').all();
      const images = db.prepare('SELECT * FROM event_images ORDER BY sort_order ASC, id ASC').all();
      const imagesByEvent = new Map();
      for (const img of images) {
        if (!imagesByEvent.has(img.event_id)) imagesByEvent.set(img.event_id, []);
        imagesByEvent.get(img.event_id).push(img);
      }
      return events.map((ev) => ({
        ...ev,
        images: imagesByEvent.get(ev.id) || []
      }));
    },

    async getEventById(id) {
      const ev = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
      if (!ev) return null;
      const images = db.prepare(
        'SELECT * FROM event_images WHERE event_id = ? ORDER BY sort_order ASC, id ASC'
      ).all(id);
      return { ...ev, images };
    },

    async createEvent({ title, event_date, category, location, description, images }) {
      const result = db.prepare(
        'INSERT INTO events (title, event_date, category, location, description) VALUES (?, ?, ?, ?, ?)'
      ).run(title, event_date, category, location, description);
      const eventId = Number(result.lastInsertRowid);
      if (Array.isArray(images)) {
        syncEventImages(eventId, images);
      }
      return this.getEventById(eventId);
    },

    async updateEvent(id, { title, event_date, category, location, description, images }) {
      db.prepare(`
        UPDATE events
        SET title = ?, event_date = ?, category = ?, location = ?, description = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(title, event_date, category, location, description, id);
      if (Array.isArray(images)) {
        syncEventImages(id, images);
      }
      return this.getEventById(id);
    },

    async deleteEvent(id) {
      const info = db.prepare('DELETE FROM events WHERE id = ?').run(id);
      return info.changes > 0;
    },

    async listExamPapers() {
      return db.prepare('SELECT * FROM exam_papers ORDER BY year DESC, id DESC').all();
    },

    async getExamPaperById(id) {
      return db.prepare('SELECT * FROM exam_papers WHERE id = ?').get(id) || null;
    },

    async createExamPaper({ title, grade, term, subject, year, medium, file_url, file_name, file_size }) {
      const result = db.prepare(`
        INSERT INTO exam_papers (title, grade, term, subject, year, medium, file_url, file_name, file_size)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(title, grade, term, subject, year, medium, file_url, file_name, file_size);
      return db.prepare('SELECT * FROM exam_papers WHERE id = ?').get(result.lastInsertRowid);
    },

    async updateExamPaper(id, { title, grade, term, subject, year, medium, file_url, file_name, file_size }) {
      db.prepare(`
        UPDATE exam_papers
        SET title = ?, grade = ?, term = ?, subject = ?, year = ?, medium = ?, file_url = ?, file_name = ?, file_size = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(title, grade, term, subject, year, medium, file_url, file_name, file_size, id);
      return db.prepare('SELECT * FROM exam_papers WHERE id = ?').get(id);
    },

    async deleteExamPaper(id) {
      const info = db.prepare('DELETE FROM exam_papers WHERE id = ?').run(id);
      return info.changes > 0;
    },

    async incrementExamPaperDownloads(id) {
      const existing = db.prepare('SELECT * FROM exam_papers WHERE id = ?').get(id);
      if (!existing) return null;
      db.prepare('UPDATE exam_papers SET downloads = downloads + 1 WHERE id = ?').run(id);
      return db.prepare('SELECT * FROM exam_papers WHERE id = ?').get(id);
    },

    async listStaff() {
      return db.prepare('SELECT * FROM staff ORDER BY sort_order ASC, id ASC').all();
    },

    async getStaffById(id) {
      return db.prepare('SELECT * FROM staff WHERE id = ?').get(id) || null;
    },

    async createStaff({ name, designation, category, department, qualification, email, phone, photo_url, bio, sort_order }) {
      const result = db.prepare(`
        INSERT INTO staff (name, designation, category, department, qualification, email, phone, photo_url, bio, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(name, designation, category, department, qualification, email, phone, photo_url, bio, sort_order);
      return db.prepare('SELECT * FROM staff WHERE id = ?').get(result.lastInsertRowid);
    },

    async updateStaff(id, { name, designation, category, department, qualification, email, phone, photo_url, bio, sort_order }) {
      db.prepare(`
        UPDATE staff
        SET name = ?, designation = ?, category = ?, department = ?, qualification = ?, email = ?, phone = ?, photo_url = ?, bio = ?, sort_order = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(name, designation, category, department, qualification, email, phone, photo_url, bio, sort_order, id);
      return db.prepare('SELECT * FROM staff WHERE id = ?').get(id);
    },

    async deleteStaff(id) {
      const info = db.prepare('DELETE FROM staff WHERE id = ?').run(id);
      return info.changes > 0;
    },

    async listAchievements() {
      return db.prepare('SELECT * FROM achievements ORDER BY year DESC, achievement_date DESC, id DESC').all();
    },

    async getAchievementById(id) {
      return db.prepare('SELECT * FROM achievements WHERE id = ?').get(id) || null;
    },

    async createAchievement({ title, category, achievement_date, year, recipient, description, image_url }) {
      const result = db.prepare(`
        INSERT INTO achievements (title, category, achievement_date, year, recipient, description, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(title, category, achievement_date, year, recipient, description, image_url);
      return db.prepare('SELECT * FROM achievements WHERE id = ?').get(result.lastInsertRowid);
    },

    async updateAchievement(id, { title, category, achievement_date, year, recipient, description, image_url }) {
      db.prepare(`
        UPDATE achievements
        SET title = ?, category = ?, achievement_date = ?, year = ?, recipient = ?, description = ?, image_url = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(title, category, achievement_date, year, recipient, description, image_url, id);
      return db.prepare('SELECT * FROM achievements WHERE id = ?').get(id);
    },

    async deleteAchievement(id) {
      const info = db.prepare('DELETE FROM achievements WHERE id = ?').run(id);
      return info.changes > 0;
    },

    async saveUploadedFile({ storedName, buffer }) {
      const destPath = path.join(uploadDir, storedName);
      fs.writeFileSync(destPath, buffer);
      return { url: `/uploads/${storedName}` };
    },

    close() {
      try {
        db.close();
      } catch {
        // ignore close errors
      }
    }
  };
}
