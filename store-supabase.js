import { hashPassword, resolveInitialAdminPassword } from './db.js';

export function createSupabaseStore({
  url,
  serviceKey,
  bucket = 'school-media',
  fetchImpl = globalThis.fetch
}) {
  const baseUrl = String(url || '').replace(/\/+$/, '');
  let initialized = false;
  let initPromise = null;

  async function request(endpoint, { method = 'GET', headers = {}, body } = {}) {
    const res = await fetchImpl(`${baseUrl}${endpoint}`, {
      method,
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        ...headers
      },
      body
    });
    const text = await res.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    if (!res.ok) {
      const msg =
        (data && (data.message || data.error_description || data.error)) ||
        `Supabase request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function rest(pathAndQuery, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    return request(`/rest/v1/${pathAndQuery}`, { ...options, headers });
  }

  function normalizeEvent(ev) {
    if (!ev) return null;
    const images = Array.isArray(ev.images)
      ? [...ev.images].sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id))
      : [];
    return { ...ev, images };
  }

  async function syncEventImages(eventId, images) {
    if (!Array.isArray(images)) return;
    await rest(`event_images?event_id=eq.${eventId}`, { method: 'DELETE' });
    const rows = images
      .map((img, idx) => {
        const image_url =
          typeof img === 'string'
            ? img.trim().slice(0, 1000)
            : String(img?.image_url || '').trim().slice(0, 1000);
        const caption =
          typeof img === 'string' ? '' : String(img?.caption || '').trim().slice(0, 300);
        return image_url ? { event_id: eventId, image_url, caption, sort_order: idx + 1 } : null;
      })
      .filter(Boolean);
    if (rows.length > 0) {
      await rest('event_images', {
        method: 'POST',
        body: JSON.stringify(rows)
      });
    }
  }

  async function ensureBucket() {
    try {
      await request('/storage/v1/bucket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: bucket, name: bucket, public: true })
      });
    } catch (err) {
      // 409 / already exists is expected on subsequent startups
      if (err.status !== 409 && !/already exists/i.test(err.message)) {
        console.warn(`Supabase storage bucket check warning: ${err.message}`);
      }
    }
  }

  async function ensureSeedData() {
    const existingAdmin = await rest('users?username=eq.admin&select=id&limit=1');
    if (!Array.isArray(existingAdmin) || existingAdmin.length === 0) {
      const defaultPass = resolveInitialAdminPassword();
      await rest('users', {
        method: 'POST',
        body: JSON.stringify({
          username: 'admin',
          password_hash: hashPassword(defaultPass),
          display_name: 'School Management',
          role: 'admin'
        })
      });
    }

    const existingProfile = await rest('school_profile?id=eq.1&select=id&limit=1');
    if (!Array.isArray(existingProfile) || existingProfile.length === 0) {
      await rest('school_profile', {
        method: 'POST',
        body: JSON.stringify({
          id: 1,
          name_ta: 'வ.ம.மா/அநு/நொச்/அல் ஹிக்மா மகா வித்தியாலயம்',
          name_en: 'NCP/ANU/NOCH/AL HIKMA MAHA VIDYALAYA',
          name_si: 'උ.මැ.ප./අනු/නොච්/අල් හික්මා මහා විද්යාලය',
          motto: 'DUTY FIRST',
          established_year: '1959',
          vision_en: '',
          vision_ta: '',
          vision_si: '',
          mission_en: '',
          mission_ta: '',
          mission_si: '',
          principal_message:
            'Welcome to Al Hikma Maha Vidyalaya, Nochchiyagama. Guided by our enduring motto "Duty First", we strive to nurture disciplined, knowledgeable, and compassionate students ready to serve society.',
          notice_banner:
            'School Management Portal is active — update Vision, Mission, Events, Exam Papers, Staff & Achievements anytime.',
          address: 'Nochchiyagama, Anuradhapura District, North Central Province, Sri Lanka',
          phone: '',
          email: ''
        })
      });

      const existingEvents = await rest('events?select=id&limit=1');
      if (!Array.isArray(existingEvents) || existingEvents.length === 0) {
        const createdEvents = await rest('events', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify([
            {
              title: 'Annual Inter-House Sports Meet',
              event_date: '2026-03-14',
              category: 'Sports',
              location: 'School Main Grounds',
              description:
                'Students showcased teamwork, sportsmanship, and athletic excellence across track and field events under the guiding spirit of Duty First.'
            },
            {
              title: 'Annual Prize Giving & Academic Excellence Day',
              event_date: '2026-07-22',
              category: 'Academic',
              location: 'Main School Auditorium',
              description:
                'Celebrating top performers in G.C.E. O/L, A/L, Grade 5 Scholarship, and co-curricular leadership alongside parents and alumni.'
            }
          ])
        });
        if (Array.isArray(createdEvents) && createdEvents.length >= 2) {
          await rest('event_images', {
            method: 'POST',
            body: JSON.stringify([
              {
                event_id: createdEvents[0].id,
                image_url: '/assets/samples/event-sports.svg',
                caption: 'Opening March Past & House Parade',
                sort_order: 1
              },
              {
                event_id: createdEvents[0].id,
                image_url: '/assets/samples/event-ceremony.svg',
                caption: 'Championship Trophy Presentation',
                sort_order: 2
              },
              {
                event_id: createdEvents[1].id,
                image_url: '/assets/samples/event-academic.svg',
                caption: 'Academic Honors & Awards Ceremony',
                sort_order: 1
              }
            ])
          });
        }
      }

      const existingAch = await rest('achievements?select=id&limit=1');
      if (!Array.isArray(existingAch) || existingAch.length === 0) {
        await rest('achievements', {
          method: 'POST',
          body: JSON.stringify([
            {
              title: 'Zonal Academic Excellence Recognition',
              category: 'Academic',
              achievement_date: '2026-05-10',
              year: '2026',
              recipient: 'G.C.E. O/L & A/L Cohort',
              description:
                'Recognized at the Anuradhapura Zonal level for consistent improvement in Science, Mathematics, and Commerce pass rates.',
              image_url: '/assets/samples/achievement-trophy.svg'
            },
            {
              title: 'Divisional Athletics & Relay Champions',
              category: 'Sports',
              achievement_date: '2026-02-28',
              year: '2026',
              recipient: 'School Senior Athletics Squad',
              description:
                'Secured top podium finishes in the Divisional Inter-School Athletics Championship.',
              image_url: '/assets/samples/event-sports.svg'
            }
          ])
        });
      }

      const existingStaff = await rest('staff?select=id&limit=1');
      if (!Array.isArray(existingStaff) || existingStaff.length === 0) {
        await rest('staff', {
          method: 'POST',
          body: JSON.stringify([
            {
              name: 'Principal (Update via Portal)',
              designation: 'Principal',
              category: 'Administration',
              department: 'School Administration',
              qualification: 'SLPS',
              bio: 'School leadership profile can be updated directly from the Management Portal.',
              sort_order: 1
            },
            {
              name: 'Deputy Principal (Update via Portal)',
              designation: 'Deputy Principal',
              category: 'Administration',
              department: 'Academic & Discipline',
              qualification: 'SLPS / B.Ed',
              bio: 'Oversees curriculum delivery, student welfare, and school discipline.',
              sort_order: 2
            },
            {
              name: 'Senior Science & Mathematics Faculty',
              designation: 'Sectional Head - Science & Maths',
              category: 'Academic',
              department: 'Science & Mathematics',
              qualification: 'B.Sc, PGDE',
              bio: 'Staff profiles, photos, and subject assignments can be added and edited by management.',
              sort_order: 10
            }
          ])
        });
      }
    }
  }

  async function init() {
    if (initialized) return;
    if (!initPromise) {
      initPromise = (async () => {
        await ensureBucket();
        await ensureSeedData();
        initialized = true;
      })().catch((err) => {
        initPromise = null;
        throw err;
      });
    }
    return initPromise;
  }

  return {
    mode: 'supabase',
    init,

    async getUserByUsername(username) {
      await init();
      const rows = await rest(`users?username=eq.${encodeURIComponent(username)}&limit=1`);
      return rows[0] || null;
    },

    async getUserById(id) {
      await init();
      const rows = await rest(`users?id=eq.${id}&limit=1`);
      return rows[0] || null;
    },

    async updateUserPassword(userId, passwordHash) {
      await init();
      await rest(`users?id=eq.${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ password_hash: passwordHash })
      });
    },

    async createSession(token, userId, expiresAt) {
      await init();
      await rest('sessions', {
        method: 'POST',
        body: JSON.stringify({ token, user_id: userId, expires_at: expiresAt })
      });
    },

    async getSessionWithUser(token) {
      await init();
      const rows = await rest(
        `sessions?token=eq.${encodeURIComponent(token)}&select=token,expires_at,user:users(id,username,display_name,role)&limit=1`
      );
      const row = rows[0];
      if (!row || !row.user) return null;
      const u = Array.isArray(row.user) ? row.user[0] : row.user;
      if (!u) return null;
      return {
        id: u.id,
        username: u.username,
        display_name: u.display_name,
        role: u.role,
        expires_at: row.expires_at
      };
    },

    async deleteSession(token) {
      await init();
      await rest(`sessions?token=eq.${encodeURIComponent(token)}`, { method: 'DELETE' });
    },

    async getSchoolProfile() {
      await init();
      const rows = await rest('school_profile?id=eq.1&limit=1');
      return rows[0] || null;
    },

    async updateSchoolProfile(next) {
      await init();
      const rows = await rest('school_profile?id=eq.1', {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          ...next,
          updated_at: new Date().toISOString()
        })
      });
      return rows[0] || null;
    },

    async listEvents() {
      await init();
      const rows = await rest('events?select=*,images:event_images(*)&order=event_date.desc,id.desc');
      return (rows || []).map(normalizeEvent);
    },

    async getEventById(id) {
      await init();
      const rows = await rest(`events?id=eq.${id}&select=*,images:event_images(*)&limit=1`);
      return normalizeEvent(rows[0] || null);
    },

    async createEvent({ title, event_date, category, location, description, images }) {
      await init();
      const rows = await rest('events', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ title, event_date, category, location, description })
      });
      const created = rows[0];
      if (Array.isArray(images)) {
        await syncEventImages(created.id, images);
      }
      return this.getEventById(created.id);
    },

    async updateEvent(id, { title, event_date, category, location, description, images }) {
      await init();
      await rest(`events?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title,
          event_date,
          category,
          location,
          description,
          updated_at: new Date().toISOString()
        })
      });
      if (Array.isArray(images)) {
        await syncEventImages(id, images);
      }
      return this.getEventById(id);
    },

    async deleteEvent(id) {
      await init();
      const rows = await rest(`events?id=eq.${id}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=representation' }
      });
      return Array.isArray(rows) && rows.length > 0;
    },

    async listExamPapers() {
      await init();
      return rest('exam_papers?order=year.desc,id.desc');
    },

    async getExamPaperById(id) {
      await init();
      const rows = await rest(`exam_papers?id=eq.${id}&limit=1`);
      return rows[0] || null;
    },

    async createExamPaper(data) {
      await init();
      const rows = await rest('exam_papers', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(data)
      });
      return rows[0];
    },

    async updateExamPaper(id, data) {
      await init();
      const rows = await rest(`exam_papers?id=eq.${id}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ ...data, updated_at: new Date().toISOString() })
      });
      return rows[0] || null;
    },

    async deleteExamPaper(id) {
      await init();
      const rows = await rest(`exam_papers?id=eq.${id}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=representation' }
      });
      return Array.isArray(rows) && rows.length > 0;
    },

    async incrementExamPaperDownloads(id) {
      await init();
      try {
        const updated = await rest('rpc/increment_exam_paper_downloads', {
          method: 'POST',
          body: JSON.stringify({ paper_id: id })
        });
        if (Array.isArray(updated)) return updated[0] || null;
        if (updated && typeof updated === 'object') return updated;
      } catch {
        // Fallback if RPC wasn't created yet
      }
      const existing = await this.getExamPaperById(id);
      if (!existing) return null;
      const rows = await rest(`exam_papers?id=eq.${id}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ downloads: (Number(existing.downloads) || 0) + 1 })
      });
      return rows[0] || null;
    },

    async listStaff() {
      await init();
      return rest('staff?order=sort_order.asc,id.asc');
    },

    async getStaffById(id) {
      await init();
      const rows = await rest(`staff?id=eq.${id}&limit=1`);
      return rows[0] || null;
    },

    async createStaff(data) {
      await init();
      const rows = await rest('staff', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(data)
      });
      return rows[0];
    },

    async updateStaff(id, data) {
      await init();
      const rows = await rest(`staff?id=eq.${id}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ ...data, updated_at: new Date().toISOString() })
      });
      return rows[0] || null;
    },

    async deleteStaff(id) {
      await init();
      const rows = await rest(`staff?id=eq.${id}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=representation' }
      });
      return Array.isArray(rows) && rows.length > 0;
    },

    async listAchievements() {
      await init();
      return rest('achievements?order=year.desc,achievement_date.desc,id.desc');
    },

    async getAchievementById(id) {
      await init();
      const rows = await rest(`achievements?id=eq.${id}&limit=1`);
      return rows[0] || null;
    },

    async createAchievement(data) {
      await init();
      const rows = await rest('achievements', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(data)
      });
      return rows[0];
    },

    async updateAchievement(id, data) {
      await init();
      const rows = await rest(`achievements?id=eq.${id}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ ...data, updated_at: new Date().toISOString() })
      });
      return rows[0] || null;
    },

    async deleteAchievement(id) {
      await init();
      const rows = await rest(`achievements?id=eq.${id}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=representation' }
      });
      return Array.isArray(rows) && rows.length > 0;
    },

    async saveUploadedFile({ storedName, buffer, contentType }) {
      await init();
      const objectPath = encodeURIComponent(storedName);
      await request(`/storage/v1/object/${bucket}/${objectPath}`, {
        method: 'POST',
        headers: {
          'Content-Type': contentType || 'application/octet-stream',
          'x-upsert': 'true'
        },
        body: buffer
      });
      return {
        url: `${baseUrl}/storage/v1/object/public/${bucket}/${objectPath}`
      };
    },

    close() {
      // HTTP client requires no persistent teardown
    }
  };
}
