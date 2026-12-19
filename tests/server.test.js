import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { createApp } from '../server.js';
import { createSupabaseStore } from '../store-supabase.js';

function invoke(handleRequest, method, reqPath, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const req = new PassThrough();
    req.method = method;
    req.url = reqPath;
    req.headers = {
      host: 'localhost',
      ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]))
    };

    const res = new PassThrough();
    const resHeaders = {};
    let statusCode = 200;
    const chunks = [];

    res.headersSent = false;
    res.writeHead = (code, hdrs = {}) => {
      statusCode = code;
      res.headersSent = true;
      for (const [k, v] of Object.entries(hdrs)) {
        resHeaders[k.toLowerCase()] = v;
      }
      return res;
    };
    res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    res.on('finish', () => {
      const buf = Buffer.concat(chunks);
      resolve({
        status: statusCode,
        headers: resHeaders,
        buffer: buf,
        text: () => buf.toString('utf8'),
        json: () => JSON.parse(buf.toString('utf8'))
      });
    });
    res.on('error', reject);

    Promise.resolve(handleRequest(req, res)).catch(reject);

    if (body !== null && body !== undefined) {
      if (Buffer.isBuffer(body)) {
        req.end(body);
      } else if (typeof body === 'string') {
        req.end(Buffer.from(body, 'utf8'));
      } else {
        req.end(Buffer.from(JSON.stringify(body), 'utf8'));
      }
    } else {
      req.end();
    }
  });
}

describe('Al Hikma Maha Vidyalaya API & Website Tests', () => {
  let app;
  let tempDir;
  let sessionCookie = '';

  before(() => {
    process.env.ADMIN_DEFAULT_PASSWORD = 'test-admin-password-1';
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'alhikma-test-'));
    app = createApp({
      dbPath: path.join(tempDir, 'school.db'),
      uploadDir: path.join(tempDir, 'uploads'),
      publicDir: path.join(process.cwd(), 'public')
    });
  });

  after(() => {
    app.store.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('serves the public homepage, admin page, and school image assets', async () => {
    const [homeRes, adminRes, logoRes, boysRes, girlsRes] = await Promise.all([
      invoke(app.handleRequest, 'GET', '/'),
      invoke(app.handleRequest, 'GET', '/admin.html'),
      invoke(app.handleRequest, 'GET', '/assets/school-logo.jpeg'),
      invoke(app.handleRequest, 'GET', '/assets/boys-uniform.jpeg'),
      invoke(app.handleRequest, 'GET', '/assets/girls-uniform.jpeg')
    ]);

    assert.equal(homeRes.status, 200);
    const homeHtml = homeRes.text();
    assert.match(homeHtml, /வ\.ம\.மா\/அநு\/நொச்\/அல் ஹிக்மா மகா வித்தியாலயம்/);
    assert.match(homeHtml, /NCP\/ANU\/NOCH\/AL HIKMA MAHA VIDYALAYA/);
    assert.match(homeHtml, /උ\.මැ\.ප\.\/අනු\/නොච්\/අල් හික්මා මහා විද්යාලය/);
    assert.match(homeHtml, /DUTY FIRST/);

    assert.equal(adminRes.status, 200);
    assert.equal(logoRes.status, 200);
    assert.ok(logoRes.buffer.length > 1000);
    assert.equal(boysRes.status, 200);
    assert.ok(boysRes.buffer.length > 1000);
    assert.equal(girlsRes.status, 200);
    assert.ok(girlsRes.buffer.length > 1000);
  });

  it('returns trilingual school names, Duty First motto, and initially empty Vision & Mission', async () => {
    const res = await invoke(app.handleRequest, 'GET', '/api/school-profile');
    assert.equal(res.status, 200);
    const profile = res.json();
    assert.equal(profile.name_ta, 'வ.ம.மா/அநு/நொச்/அல் ஹிக்மா மகா வித்தியாலயம்');
    assert.equal(profile.name_en, 'NCP/ANU/NOCH/AL HIKMA MAHA VIDYALAYA');
    assert.equal(profile.name_si, 'උ.මැ.ප./අනු/නොච්/අල් හික්මා මහා විද්යාලය');
    assert.equal(profile.motto, 'DUTY FIRST');
    assert.equal(profile.vision_en, '');
    assert.equal(profile.mission_en, '');
  });

  it('blocks unauthenticated management writes with 401', async () => {
    const res = await invoke(app.handleRequest, 'POST', '/api/events', {
      headers: { 'Content-Type': 'application/json' },
      body: { title: 'Unauthorized Event', event_date: '2026-08-01' }
    });
    assert.equal(res.status, 401);
  });

  it('authenticates management login and verifies session', async () => {
    const loginRes = await invoke(app.handleRequest, 'POST', '/api/auth/login', {
      headers: { 'Content-Type': 'application/json' },
      body: { username: 'admin', password: process.env.ADMIN_DEFAULT_PASSWORD }
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers['set-cookie'];
    assert.ok(setCookie && setCookie.includes('alhikma_session='));
    sessionCookie = setCookie.split(';')[0];

    const meRes = await invoke(app.handleRequest, 'GET', '/api/auth/me', {
      headers: { Cookie: sessionCookie }
    });
    const me = meRes.json();
    assert.equal(me.authenticated, true);
    assert.equal(me.user.username, 'admin');
  });

  it('uploads allowed files and rejects unsafe extensions', async () => {
    const badRes = await invoke(app.handleRequest, 'POST', '/api/upload?filename=evil.html', {
      headers: { Cookie: sessionCookie },
      body: Buffer.from('<script>alert(1)</script>')
    });
    assert.equal(badRes.status, 400);

    const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const uploadRes = await invoke(app.handleRequest, 'POST', '/api/upload?filename=event-photo.png', {
      headers: { Cookie: sessionCookie, 'Content-Type': 'image/png' },
      body: pngBytes
    });
    assert.equal(uploadRes.status, 201);
    const uploaded = uploadRes.json();
    assert.ok(uploaded.url.startsWith('/uploads/'));

    const servedRes = await invoke(app.handleRequest, 'GET', uploaded.url);
    assert.equal(servedRes.status, 200);
    assert.deepEqual(servedRes.buffer, pngBytes);
  });

  it('manages Events with multiple Event Images', async () => {
    const createRes = await invoke(app.handleRequest, 'POST', '/api/events', {
      headers: { Cookie: sessionCookie, 'Content-Type': 'application/json' },
      body: {
        title: 'Science Exhibition 2026',
        event_date: '2026-09-15',
        category: 'Academic',
        location: 'Science Lab Complex',
        description: 'Student STEM innovations showcase.',
        images: [
          { image_url: '/assets/samples/event-academic.svg', caption: 'Opening Ribbon Cutting' },
          { image_url: '/assets/samples/event-ceremony.svg', caption: 'Award Winners' }
        ]
      }
    });
    assert.equal(createRes.status, 201);
    const created = createRes.json();
    assert.equal(created.images.length, 2);
    assert.equal(created.images[0].caption, 'Opening Ribbon Cutting');

    const updateRes = await invoke(app.handleRequest, 'PUT', `/api/events/${created.id}`, {
      headers: { Cookie: sessionCookie, 'Content-Type': 'application/json' },
      body: {
        title: 'Annual Science & STEM Exhibition 2026',
        images: [{ image_url: '/assets/samples/event-academic.svg', caption: 'Updated Photo' }]
      }
    });
    assert.equal(updateRes.status, 200);
    const updated = updateRes.json();
    assert.equal(updated.title, 'Annual Science & STEM Exhibition 2026');
    assert.equal(updated.images.length, 1);

    const delRes = await invoke(app.handleRequest, 'DELETE', `/api/events/${created.id}`, {
      headers: { Cookie: sessionCookie }
    });
    assert.equal(delRes.status, 200);
  });

  it('manages Exam Papers and tracks downloads', async () => {
    const pdfRes = await invoke(app.handleRequest, 'POST', '/api/upload?filename=grade11-maths.pdf', {
      headers: { Cookie: sessionCookie, 'Content-Type': 'application/pdf' },
      body: Buffer.from('%PDF-1.4\n%Test')
    });
    assert.equal(pdfRes.status, 201);
    const uploadedPdf = pdfRes.json();

    const createRes = await invoke(app.handleRequest, 'POST', '/api/exam-papers', {
      headers: { Cookie: sessionCookie, 'Content-Type': 'application/json' },
      body: {
        title: 'Grade 11 Mathematics Term 2',
        grade: 'Grade 11',
        term: 'Term 2',
        subject: 'Mathematics',
        year: '2026',
        medium: 'Tamil',
        file_url: uploadedPdf.url,
        file_name: uploadedPdf.fileName,
        file_size: uploadedPdf.size
      }
    });
    assert.equal(createRes.status, 201);
    const paper = createRes.json();
    assert.equal(paper.downloads, 0);

    const dlRes = await invoke(app.handleRequest, 'POST', `/api/exam-papers/${paper.id}/download`);
    assert.equal(dlRes.status, 200);
    const dlPaper = dlRes.json();
    assert.equal(dlPaper.downloads, 1);

    const delRes = await invoke(app.handleRequest, 'DELETE', `/api/exam-papers/${paper.id}`, {
      headers: { Cookie: sessionCookie }
    });
    assert.equal(delRes.status, 200);
  });

  it('manages Staff, Achievements, and later Vision & Mission updates', async () => {
    const staffRes = await invoke(app.handleRequest, 'POST', '/api/staff', {
      headers: { Cookie: sessionCookie, 'Content-Type': 'application/json' },
      body: {
        name: 'Mrs. F. N. Farook',
        designation: 'Senior Science Teacher',
        category: 'Academic',
        department: 'Science',
        qualification: 'B.Sc, PGDE'
      }
    });
    assert.equal(staffRes.status, 201);
    const staff = staffRes.json();
    assert.equal(staff.name, 'Mrs. F. N. Farook');

    const achRes = await invoke(app.handleRequest, 'POST', '/api/achievements', {
      headers: { Cookie: sessionCookie, 'Content-Type': 'application/json' },
      body: {
        title: 'Provincial Tamil Debate Champions',
        category: 'Co-Curricular',
        year: '2026',
        recipient: 'Senior Debating Team',
        description: 'Won 1st place in North Central Province.'
      }
    });
    assert.equal(achRes.status, 201);
    const ach = achRes.json();
    assert.equal(ach.title, 'Provincial Tamil Debate Champions');

    const profileRes = await invoke(app.handleRequest, 'PUT', '/api/school-profile', {
      headers: { Cookie: sessionCookie, 'Content-Type': 'application/json' },
      body: {
        vision_en: 'To build a disciplined, knowledgeable generation guided by Duty First.',
        mission_en: 'Providing holistic education in values, science, and community leadership.'
      }
    });
    assert.equal(profileRes.status, 200);
    const updatedProfile = profileRes.json();
    assert.equal(
      updatedProfile.vision_en,
      'To build a disciplined, knowledgeable generation guided by Duty First.'
    );
    assert.equal(
      updatedProfile.mission_en,
      'Providing holistic education in values, science, and community leadership.'
    );
  });
});

describe('Supabase Store Adapter & Render Cloud Integration Tests', () => {
  function createMockSupabaseFetch() {
    const tables = {
      users: [],
      sessions: [],
      school_profile: [],
      events: [],
      event_images: [],
      exam_papers: [],
      staff: [],
      achievements: []
    };
    const buckets = new Set();
    const objects = new Map();
    const seq = { users: 1, events: 1, event_images: 1, exam_papers: 1, staff: 1, achievements: 1 };

    function parseFilter(searchParams) {
      const filters = [];
      for (const [k, v] of searchParams.entries()) {
        if (['select', 'order', 'limit'].includes(k)) continue;
        if (v.startsWith('eq.')) {
          filters.push({ field: k, val: v.slice(3) });
        }
      }
      return filters;
    }

    function applyFilter(rows, filters) {
      return rows.filter((r) => filters.every((f) => String(r[f.field]) === String(f.val)));
    }

    return async (url, options = {}) => {
      const u = new URL(url);
      const method = (options.method || 'GET').toUpperCase();
      const jsonRes = (status, body) => ({
        ok: status >= 200 && status < 300,
        status,
        text: async () => (body === undefined ? '' : JSON.stringify(body))
      });

      if (u.pathname === '/storage/v1/bucket' && method === 'POST') {
        const parsed = JSON.parse(options.body);
        if (buckets.has(parsed.id)) return jsonRes(409, { message: 'Bucket already exists' });
        buckets.add(parsed.id);
        return jsonRes(200, { name: parsed.id });
      }

      if (u.pathname.startsWith('/storage/v1/object/') && method === 'POST') {
        objects.set(u.pathname, options.body);
        return jsonRes(200, { Key: u.pathname });
      }

      if (u.pathname === '/rest/v1/rpc/increment_exam_paper_downloads' && method === 'POST') {
        const { paper_id } = JSON.parse(options.body);
        const row = tables.exam_papers.find((p) => Number(p.id) === Number(paper_id));
        if (!row) return jsonRes(200, []);
        row.downloads = (Number(row.downloads) || 0) + 1;
        return jsonRes(200, [row]);
      }

      if (u.pathname.startsWith('/rest/v1/')) {
        const table = u.pathname.slice('/rest/v1/'.length);
        const rows = tables[table];
        if (!rows) return jsonRes(404, { message: `Unknown table ${table}` });
        const filters = parseFilter(u.searchParams);

        if (method === 'GET') {
          let result = applyFilter(rows, filters).map((r) => ({ ...r }));
          if (table === 'events' && (u.searchParams.get('select') || '').includes('event_images')) {
            result = result.map((ev) => ({
              ...ev,
              images: tables.event_images.filter((img) => Number(img.event_id) === Number(ev.id))
            }));
          }
          if (table === 'sessions' && (u.searchParams.get('select') || '').includes('users')) {
            result = result.map((s) => ({
              ...s,
              user: tables.users.find((usr) => Number(usr.id) === Number(s.user_id)) || null
            }));
          }
          const limit = Number(u.searchParams.get('limit'));
          if (limit > 0) result = result.slice(0, limit);
          return jsonRes(200, result);
        }

        if (method === 'POST') {
          const payload = JSON.parse(options.body);
          const list = Array.isArray(payload) ? payload : [payload];
          const inserted = list.map((item) => {
            const copy = { ...item };
            if (copy.id === undefined && seq[table]) {
              copy.id = seq[table]++;
            }
            if (table === 'exam_papers' && copy.downloads === undefined) copy.downloads = 0;
            rows.push(copy);
            return copy;
          });
          return jsonRes(201, inserted);
        }

        if (method === 'PATCH') {
          const patch = JSON.parse(options.body);
          const matched = applyFilter(rows, filters);
          for (const item of matched) {
            Object.assign(item, patch);
          }
          return jsonRes(200, matched);
        }

        if (method === 'DELETE') {
          const matched = applyFilter(rows, filters);
          tables[table] = rows.filter((r) => !matched.includes(r));
          if (table === 'events') {
            const ids = new Set(matched.map((m) => Number(m.id)));
            tables.event_images = tables.event_images.filter((img) => !ids.has(Number(img.event_id)));
          }
          return jsonRes(200, matched);
        }
      }

      return jsonRes(404, { message: 'Not found' });
    };
  }

  it('initializes bucket & school profile, uploads to Supabase Storage, and runs full API flow', async () => {
    process.env.ADMIN_DEFAULT_PASSWORD = 'test-supabase-admin-pw';
    const supabaseStore = createSupabaseStore({
      url: 'https://demo.supabase.co',
      serviceKey: 'test-service-key',
      bucket: 'school-media',
      fetchImpl: createMockSupabaseFetch()
    });
    const app = createApp({
      store: supabaseStore,
      publicDir: path.join(process.cwd(), 'public')
    });

    const healthRes = await invoke(app.handleRequest, 'GET', '/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.json().storage, 'supabase');

    const profileRes = await invoke(app.handleRequest, 'GET', '/api/school-profile');
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.json().motto, 'DUTY FIRST');
    assert.equal(profileRes.json().name_ta, 'வ.ம.மா/அநு/நொச்/அல் ஹிக்மா மகா வித்தியாலயம்');

    const loginRes = await invoke(app.handleRequest, 'POST', '/api/auth/login', {
      headers: { 'Content-Type': 'application/json' },
      body: { username: 'admin', password: process.env.ADMIN_DEFAULT_PASSWORD }
    });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers['set-cookie'].split(';')[0];

    const uploadRes = await invoke(app.handleRequest, 'POST', '/api/upload?filename=sports.jpg', {
      headers: { Cookie: cookie, 'Content-Type': 'image/jpeg' },
      body: Buffer.from([0xff, 0xd8, 0xff, 0xe0])
    });
    assert.equal(uploadRes.status, 201);
    const uploaded = uploadRes.json();
    assert.ok(uploaded.url.startsWith('https://demo.supabase.co/storage/v1/object/public/school-media/'));

    const evRes = await invoke(app.handleRequest, 'POST', '/api/events', {
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: {
        title: 'Cloud Hosted Event',
        event_date: '2026-10-01',
        category: 'Academic',
        images: [{ image_url: uploaded.url, caption: 'Uploaded to Supabase' }]
      }
    });
    assert.equal(evRes.status, 201);
    assert.equal(evRes.json().images.length, 1);
    assert.equal(evRes.json().images[0].image_url, uploaded.url);
  });
});
