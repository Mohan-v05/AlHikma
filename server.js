import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { hashPassword, verifyPassword } from './db.js';
import { createSqliteStore } from './store-sqlite.js';
import { createSupabaseStore } from './store-supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.txt': 'text/plain; charset=utf-8'
};

const ALLOWED_UPLOAD_EXTS = new Set([
  '.jpg', '.jpeg', '.png', '.webp', '.gif',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt'
]);

const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const SESSION_COOKIE = 'alhikma_session';

function sendJson(res, status, data, extraHeaders = {}) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(payload);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const cookies = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

function readBuffer(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on('data', (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        const err = new Error('Payload too large');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!settled) {
        settled = true;
        resolve(Buffer.concat(chunks));
      }
    });
    req.on('error', (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });
  });
}

async function readJson(req) {
  const buf = await readBuffer(req, MAX_JSON_BYTES);
  if (buf.length === 0) return {};
  try {
    return JSON.parse(buf.toString('utf8'));
  } catch {
    const err = new Error('Invalid JSON payload');
    err.statusCode = 400;
    throw err;
  }
}

function cleanStr(val, maxLen = 5000) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanInt(val, fallback = 0) {
  const n = Number.parseInt(val, 10);
  return Number.isFinite(n) ? n : fallback;
}

function serveStaticFile(res, baseDir, relPath) {
  const safeBase = path.resolve(baseDir);
  const resolved = path.resolve(safeBase, '.' + path.sep + relPath.replace(/^\/+/, ''));
  if (!resolved.startsWith(safeBase + path.sep) && resolved !== safeBase) {
    sendError(res, 403, 'Forbidden');
    return true;
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    return false;
  }
  const ext = path.extname(resolved).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff'
  });
  fs.createReadStream(resolved).pipe(res);
  return true;
}

export function createApp({
  store: providedStore = null,
  dbPath,
  uploadDir,
  publicDir = path.join(__dirname, 'public')
} = {}) {
  const dataRoot = process.env.DATA_DIR || __dirname;
  const resolvedDbPath = dbPath || path.join(dataRoot, 'data', 'school.db');
  const resolvedUploadDir = uploadDir || path.join(dataRoot, 'uploads');

  let store = providedStore;
  if (!store) {
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && !dbPath) {
      store = createSupabaseStore({
        url: process.env.SUPABASE_URL,
        serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
        bucket: process.env.SUPABASE_BUCKET || 'school-media'
      });
    } else {
      store = createSqliteStore({
        dbPath: resolvedDbPath,
        uploadDir: resolvedUploadDir
      });
    }
  }

  async function getSessionUser(req) {
    const cookies = parseCookies(req);
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = bearer || cookies[SESSION_COOKIE];
    if (!token) return null;

    const row = await store.getSessionWithUser(token);
    if (!row) return null;
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await store.deleteSession(token);
      return null;
    }
    return {
      token,
      id: row.id,
      username: row.username,
      display_name: row.display_name,
      role: row.role
    };
  }

  async function requireAuth(req, res) {
    const user = await getSessionUser(req);
    if (!user) {
      sendError(res, 401, 'Authentication required. Please sign in to the Management Portal.');
      return null;
    }
    return user;
  }

  async function handleRequest(req, res) {
    try {
      const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(urlObj.pathname);
      const method = (req.method || 'GET').toUpperCase();

      // Health check
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          storage: store.mode,
          time: new Date().toISOString()
        });
      }

      // Auth routes
      if (method === 'GET' && pathname === '/api/auth/me') {
        const user = await getSessionUser(req);
        if (!user) return sendJson(res, 200, { authenticated: false, user: null });
        return sendJson(res, 200, {
          authenticated: true,
          user: { id: user.id, username: user.username, display_name: user.display_name, role: user.role }
        });
      }

      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJson(req);
        const username = cleanStr(body.username, 100);
        const password = typeof body.password === 'string' ? body.password : '';
        if (!username || !password) {
          return sendError(res, 400, 'Username and password are required.');
        }
        const user = await store.getUserByUsername(username);
        if (!user || !verifyPassword(password, user.password_hash)) {
          return sendError(res, 401, 'Invalid username or password.');
        }
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        await store.createSession(token, user.id, expiresAt);
        const isHttps =
          req.headers['x-forwarded-proto'] === 'https' || Boolean(req.socket?.encrypted);
        const secureAttr = isHttps ? '; Secure' : '';
        return sendJson(
          res,
          200,
          {
            authenticated: true,
            user: { id: user.id, username: user.username, display_name: user.display_name, role: user.role }
          },
          {
            'Set-Cookie': `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}${secureAttr}`
          }
        );
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        const user = await getSessionUser(req);
        if (user) {
          await store.deleteSession(user.token);
        }
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0` }
        );
      }

      if (method === 'POST' && pathname === '/api/auth/change-password') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const body = await readJson(req);
        const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
        const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
        if (newPassword.length < 6) {
          return sendError(res, 400, 'New password must be at least 6 characters long.');
        }
        const dbUser = await store.getUserById(user.id);
        if (!dbUser || !verifyPassword(currentPassword, dbUser.password_hash)) {
          return sendError(res, 400, 'Current password is incorrect.');
        }
        await store.updateUserPassword(user.id, hashPassword(newPassword));
        return sendJson(res, 200, { ok: true, message: 'Password updated successfully.' });
      }

      // Upload endpoint
      if (method === 'POST' && pathname === '/api/upload') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const rawName = urlObj.searchParams.get('filename') || req.headers['x-file-name'] || 'upload.bin';
        const baseName = path.basename(String(rawName));
        const ext = path.extname(baseName).toLowerCase();
        if (!ALLOWED_UPLOAD_EXTS.has(ext)) {
          return sendError(
            res,
            400,
            `Unsupported file type "${ext || 'unknown'}". Allowed: images (JPG, PNG, WebP, GIF) and documents (PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT).`
          );
        }
        const buf = await readBuffer(req, MAX_UPLOAD_BYTES);
        if (buf.length === 0) {
          return sendError(res, 400, 'Uploaded file is empty.');
        }
        const storedName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
        const contentType = req.headers['content-type'] || MIME_TYPES[ext] || 'application/octet-stream';
        const saved = await store.saveUploadedFile({ storedName, buffer: buf, contentType });
        return sendJson(res, 201, {
          url: saved.url,
          fileName: baseName,
          size: buf.length
        });
      }

      // School Profile
      if (method === 'GET' && pathname === '/api/school-profile') {
        const profile = await store.getSchoolProfile();
        return sendJson(res, 200, profile);
      }

      if (method === 'PUT' && pathname === '/api/school-profile') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const body = await readJson(req);
        const existing = await store.getSchoolProfile();
        const next = {
          name_ta: (body.name_ta !== undefined ? cleanStr(body.name_ta, 250) : existing.name_ta) || existing.name_ta,
          name_en: (body.name_en !== undefined ? cleanStr(body.name_en, 250) : existing.name_en) || existing.name_en,
          name_si: (body.name_si !== undefined ? cleanStr(body.name_si, 250) : existing.name_si) || existing.name_si,
          motto: (body.motto !== undefined ? cleanStr(body.motto, 120) : existing.motto) || existing.motto,
          established_year:
            (body.established_year !== undefined
              ? cleanStr(body.established_year, 20)
              : existing.established_year) || existing.established_year,
          vision_en: body.vision_en !== undefined ? cleanStr(body.vision_en, 2500) : existing.vision_en,
          vision_ta: body.vision_ta !== undefined ? cleanStr(body.vision_ta, 2500) : existing.vision_ta,
          vision_si: body.vision_si !== undefined ? cleanStr(body.vision_si, 2500) : existing.vision_si,
          mission_en: body.mission_en !== undefined ? cleanStr(body.mission_en, 2500) : existing.mission_en,
          mission_ta: body.mission_ta !== undefined ? cleanStr(body.mission_ta, 2500) : existing.mission_ta,
          mission_si: body.mission_si !== undefined ? cleanStr(body.mission_si, 2500) : existing.mission_si,
          principal_message:
            body.principal_message !== undefined
              ? cleanStr(body.principal_message, 3000)
              : existing.principal_message,
          notice_banner:
            body.notice_banner !== undefined ? cleanStr(body.notice_banner, 500) : existing.notice_banner,
          address: body.address !== undefined ? cleanStr(body.address, 400) : existing.address,
          phone: body.phone !== undefined ? cleanStr(body.phone, 100) : existing.phone,
          email: body.email !== undefined ? cleanStr(body.email, 150) : existing.email
        };
        const updated = await store.updateSchoolProfile(next);
        return sendJson(res, 200, updated);
      }

      // Events & Event Images
      if (method === 'GET' && pathname === '/api/events') {
        const events = await store.listEvents();
        return sendJson(res, 200, { events });
      }

      if (method === 'POST' && pathname === '/api/events') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const body = await readJson(req);
        const title = cleanStr(body.title, 200);
        const event_date = cleanStr(body.event_date, 30);
        if (!title || !event_date) {
          return sendError(res, 400, 'Event title and date are required.');
        }
        const created = await store.createEvent({
          title,
          event_date,
          category: cleanStr(body.category, 60) || 'General',
          location: cleanStr(body.location, 200),
          description: cleanStr(body.description, 4000),
          images: Array.isArray(body.images) ? body.images : []
        });
        return sendJson(res, 201, created);
      }

      const eventIdMatch = pathname.match(/^\/api\/events\/(\d+)$/);
      if (eventIdMatch) {
        const id = Number(eventIdMatch[1]);
        if (method === 'GET') {
          const ev = await store.getEventById(id);
          if (!ev) return sendError(res, 404, 'Event not found.');
          return sendJson(res, 200, ev);
        }
        if (method === 'PUT') {
          const user = await requireAuth(req, res);
          if (!user) return;
          const existing = await store.getEventById(id);
          if (!existing) return sendError(res, 404, 'Event not found.');
          const body = await readJson(req);
          const title = body.title !== undefined ? cleanStr(body.title, 200) : existing.title;
          const event_date =
            body.event_date !== undefined ? cleanStr(body.event_date, 30) : existing.event_date;
          if (!title || !event_date) {
            return sendError(res, 400, 'Event title and date are required.');
          }
          const updated = await store.updateEvent(id, {
            title,
            event_date,
            category:
              body.category !== undefined ? cleanStr(body.category, 60) || 'General' : existing.category,
            location: body.location !== undefined ? cleanStr(body.location, 200) : existing.location,
            description:
              body.description !== undefined ? cleanStr(body.description, 4000) : existing.description,
            images: Array.isArray(body.images) ? body.images : undefined
          });
          return sendJson(res, 200, updated);
        }
        if (method === 'DELETE') {
          const user = await requireAuth(req, res);
          if (!user) return;
          const deleted = await store.deleteEvent(id);
          if (!deleted) return sendError(res, 404, 'Event not found.');
          return sendJson(res, 200, { ok: true });
        }
      }

      // Exam Papers
      if (method === 'GET' && pathname === '/api/exam-papers') {
        const examPapers = await store.listExamPapers();
        return sendJson(res, 200, { examPapers });
      }

      if (method === 'POST' && pathname === '/api/exam-papers') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const body = await readJson(req);
        const title = cleanStr(body.title, 200);
        const grade = cleanStr(body.grade, 60);
        const subject = cleanStr(body.subject, 120);
        const year = cleanStr(body.year, 20);
        const file_url = cleanStr(body.file_url, 1000);
        if (!title || !grade || !subject || !year || !file_url) {
          return sendError(res, 400, 'Title, grade, subject, year, and file are required.');
        }
        const created = await store.createExamPaper({
          title,
          grade,
          term: cleanStr(body.term, 60) || 'Term 1',
          subject,
          year,
          medium: cleanStr(body.medium, 40) || 'Tamil',
          file_url,
          file_name: cleanStr(body.file_name, 250),
          file_size: cleanInt(body.file_size, 0)
        });
        return sendJson(res, 201, created);
      }

      const paperDownloadMatch = pathname.match(/^\/api\/exam-papers\/(\d+)\/download$/);
      if (paperDownloadMatch && method === 'POST') {
        const id = Number(paperDownloadMatch[1]);
        const updated = await store.incrementExamPaperDownloads(id);
        if (!updated) return sendError(res, 404, 'Exam paper not found.');
        return sendJson(res, 200, updated);
      }

      const paperIdMatch = pathname.match(/^\/api\/exam-papers\/(\d+)$/);
      if (paperIdMatch) {
        const id = Number(paperIdMatch[1]);
        if (method === 'PUT') {
          const user = await requireAuth(req, res);
          if (!user) return;
          const existing = await store.getExamPaperById(id);
          if (!existing) return sendError(res, 404, 'Exam paper not found.');
          const body = await readJson(req);
          const title = body.title !== undefined ? cleanStr(body.title, 200) : existing.title;
          const grade = body.grade !== undefined ? cleanStr(body.grade, 60) : existing.grade;
          const subject = body.subject !== undefined ? cleanStr(body.subject, 120) : existing.subject;
          const year = body.year !== undefined ? cleanStr(body.year, 20) : existing.year;
          const file_url = body.file_url !== undefined ? cleanStr(body.file_url, 1000) : existing.file_url;
          if (!title || !grade || !subject || !year || !file_url) {
            return sendError(res, 400, 'Title, grade, subject, year, and file are required.');
          }
          const updated = await store.updateExamPaper(id, {
            title,
            grade,
            term: body.term !== undefined ? cleanStr(body.term, 60) || 'Term 1' : existing.term,
            subject,
            year,
            medium: body.medium !== undefined ? cleanStr(body.medium, 40) || 'Tamil' : existing.medium,
            file_url,
            file_name: body.file_name !== undefined ? cleanStr(body.file_name, 250) : existing.file_name,
            file_size: body.file_size !== undefined ? cleanInt(body.file_size, 0) : existing.file_size
          });
          return sendJson(res, 200, updated);
        }
        if (method === 'DELETE') {
          const user = await requireAuth(req, res);
          if (!user) return;
          const deleted = await store.deleteExamPaper(id);
          if (!deleted) return sendError(res, 404, 'Exam paper not found.');
          return sendJson(res, 200, { ok: true });
        }
      }

      // Staff Information
      if (method === 'GET' && pathname === '/api/staff') {
        const staff = await store.listStaff();
        return sendJson(res, 200, { staff });
      }

      if (method === 'POST' && pathname === '/api/staff') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const body = await readJson(req);
        const name = cleanStr(body.name, 160);
        const designation = cleanStr(body.designation, 160);
        if (!name || !designation) {
          return sendError(res, 400, 'Staff name and designation are required.');
        }
        const created = await store.createStaff({
          name,
          designation,
          category: cleanStr(body.category, 60) || 'Academic',
          department: cleanStr(body.department, 120),
          qualification: cleanStr(body.qualification, 200),
          email: cleanStr(body.email, 150),
          phone: cleanStr(body.phone, 60),
          photo_url: cleanStr(body.photo_url, 1000),
          bio: cleanStr(body.bio, 1500),
          sort_order: cleanInt(body.sort_order, 100)
        });
        return sendJson(res, 201, created);
      }

      const staffIdMatch = pathname.match(/^\/api\/staff\/(\d+)$/);
      if (staffIdMatch) {
        const id = Number(staffIdMatch[1]);
        if (method === 'PUT') {
          const user = await requireAuth(req, res);
          if (!user) return;
          const existing = await store.getStaffById(id);
          if (!existing) return sendError(res, 404, 'Staff member not found.');
          const body = await readJson(req);
          const name = body.name !== undefined ? cleanStr(body.name, 160) : existing.name;
          const designation =
            body.designation !== undefined ? cleanStr(body.designation, 160) : existing.designation;
          if (!name || !designation) {
            return sendError(res, 400, 'Staff name and designation are required.');
          }
          const updated = await store.updateStaff(id, {
            name,
            designation,
            category:
              body.category !== undefined ? cleanStr(body.category, 60) || 'Academic' : existing.category,
            department: body.department !== undefined ? cleanStr(body.department, 120) : existing.department,
            qualification:
              body.qualification !== undefined ? cleanStr(body.qualification, 200) : existing.qualification,
            email: body.email !== undefined ? cleanStr(body.email, 150) : existing.email,
            phone: body.phone !== undefined ? cleanStr(body.phone, 60) : existing.phone,
            photo_url: body.photo_url !== undefined ? cleanStr(body.photo_url, 1000) : existing.photo_url,
            bio: body.bio !== undefined ? cleanStr(body.bio, 1500) : existing.bio,
            sort_order: body.sort_order !== undefined ? cleanInt(body.sort_order, 100) : existing.sort_order
          });
          return sendJson(res, 200, updated);
        }
        if (method === 'DELETE') {
          const user = await requireAuth(req, res);
          if (!user) return;
          const deleted = await store.deleteStaff(id);
          if (!deleted) return sendError(res, 404, 'Staff member not found.');
          return sendJson(res, 200, { ok: true });
        }
      }

      // School Achievements
      if (method === 'GET' && pathname === '/api/achievements') {
        const achievements = await store.listAchievements();
        return sendJson(res, 200, { achievements });
      }

      if (method === 'POST' && pathname === '/api/achievements') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const body = await readJson(req);
        const title = cleanStr(body.title, 200);
        const year = cleanStr(body.year, 20);
        if (!title || !year) {
          return sendError(res, 400, 'Achievement title and year are required.');
        }
        const created = await store.createAchievement({
          title,
          category: cleanStr(body.category, 60) || 'Academic',
          achievement_date: cleanStr(body.achievement_date, 30),
          year,
          recipient: cleanStr(body.recipient, 200),
          description: cleanStr(body.description, 3000),
          image_url: cleanStr(body.image_url, 1000)
        });
        return sendJson(res, 201, created);
      }

      const achIdMatch = pathname.match(/^\/api\/achievements\/(\d+)$/);
      if (achIdMatch) {
        const id = Number(achIdMatch[1]);
        if (method === 'PUT') {
          const user = await requireAuth(req, res);
          if (!user) return;
          const existing = await store.getAchievementById(id);
          if (!existing) return sendError(res, 404, 'Achievement not found.');
          const body = await readJson(req);
          const title = body.title !== undefined ? cleanStr(body.title, 200) : existing.title;
          const year = body.year !== undefined ? cleanStr(body.year, 20) : existing.year;
          if (!title || !year) {
            return sendError(res, 400, 'Achievement title and year are required.');
          }
          const updated = await store.updateAchievement(id, {
            title,
            category:
              body.category !== undefined ? cleanStr(body.category, 60) || 'Academic' : existing.category,
            achievement_date:
              body.achievement_date !== undefined
                ? cleanStr(body.achievement_date, 30)
                : existing.achievement_date,
            year,
            recipient: body.recipient !== undefined ? cleanStr(body.recipient, 200) : existing.recipient,
            description:
              body.description !== undefined ? cleanStr(body.description, 3000) : existing.description,
            image_url: body.image_url !== undefined ? cleanStr(body.image_url, 1000) : existing.image_url
          });
          return sendJson(res, 200, updated);
        }
        if (method === 'DELETE') {
          const user = await requireAuth(req, res);
          if (!user) return;
          const deleted = await store.deleteAchievement(id);
          if (!deleted) return sendError(res, 404, 'Achievement not found.');
          return sendJson(res, 200, { ok: true });
        }
      }

      if (pathname.startsWith('/api/')) {
        return sendError(res, 404, 'API endpoint not found.');
      }

      // Serve locally uploaded files (SQLite/local mode)
      if (method === 'GET' && pathname.startsWith('/uploads/')) {
        const rel = pathname.slice('/uploads/'.length);
        if (serveStaticFile(res, resolvedUploadDir, rel)) return;
        return sendError(res, 404, 'Uploaded file not found.');
      }

      // Serve static public files
      if (method === 'GET') {
        const target = pathname === '/' ? 'index.html' : pathname === '/admin' ? 'admin.html' : pathname;
        if (serveStaticFile(res, publicDir, target)) return;
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    } catch (err) {
      const status = err?.statusCode || 500;
      const msg = status >= 500 ? 'Internal server error' : err.message;
      if (status >= 500) console.error(err);
      if (!res.headersSent) {
        sendError(res, status, msg);
      }
    }
  }

  const server = http.createServer(handleRequest);

  server.on('close', () => {
    store.close();
  });

  return { server, store, handleRequest };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  const PORT = Number(process.env.PORT) || 3000;
  const { server, store } = createApp();
  await store.init();
  server.listen(PORT, () => {
    console.log(`Al Hikma Maha Vidyalaya website running at http://localhost:${PORT} (storage: ${store.mode})`);
    console.log(`Management Portal available at http://localhost:${PORT}/admin.html`);
  });
}
