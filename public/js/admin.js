import { apiFetch, uploadFile, escapeHtml, formatDate, formatBytes, showToast } from './api.js';

const adminState = {
  user: null,
  profile: null,
  events: [],
  examPapers: [],
  staff: [],
  achievements: [],
  draftEventImages: []
};

function switchTab(tabName) {
  document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.style.display = panel.id === `tab-${tabName}` ? 'block' : 'none';
  });
}

function updateBadges() {
  document.getElementById('badgeEvents').textContent = adminState.events.length;
  document.getElementById('badgePapers').textContent = adminState.examPapers.length;
  document.getElementById('badgeStaff').textContent = adminState.staff.length;
  document.getElementById('badgeAchievements').textContent = adminState.achievements.length;
}

// ---------------- EVENT IMAGES PREVIEW ----------------
function renderDraftEventImages() {
  const container = document.getElementById('eventImagesPreview');
  if (adminState.draftEventImages.length === 0) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = adminState.draftEventImages
    .map(
      (img, idx) => `
      <div class="upload-preview-item">
        <img src="${escapeHtml(img.image_url)}" alt="Event preview ${idx + 1}" />
        <input type="text" class="input" data-caption-idx="${idx}" value="${escapeHtml(img.caption || '')}" placeholder="Photo caption (optional)" style="padding:0.35rem 0.5rem;font-size:0.8rem;" />
        <button type="button" class="btn btn-danger btn-sm" data-remove-img-idx="${idx}">Remove Photo</button>
      </div>
    `
    )
    .join('');

  container.querySelectorAll('[data-caption-idx]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.dataset.captionIdx);
      if (adminState.draftEventImages[idx]) {
        adminState.draftEventImages[idx].caption = inp.value;
      }
    });
  });

  container.querySelectorAll('[data-remove-img-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.removeImgIdx);
      adminState.draftEventImages.splice(idx, 1);
      renderDraftEventImages();
    });
  });
}

function resetEventForm() {
  document.getElementById('eventId').value = '';
  document.getElementById('eventTitle').value = '';
  document.getElementById('eventDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('eventCategory').value = 'Academic';
  document.getElementById('eventLocation').value = '';
  document.getElementById('eventDescription').value = '';
  document.getElementById('eventImagesInput').value = '';
  adminState.draftEventImages = [];
  renderDraftEventImages();
  document.getElementById('eventFormHeading').textContent = 'Add School Event & Images';
  document.getElementById('saveEventBtn').textContent = 'Save Event';
  document.getElementById('resetEventFormBtn').style.display = 'none';
}

function renderAdminEvents() {
  const list = document.getElementById('adminEventsList');
  if (adminState.events.length === 0) {
    list.innerHTML = '<div class="empty-state">No events created yet.</div>';
    return;
  }
  list.innerHTML = adminState.events
    .map((ev) => {
      const thumb = ev.images?.[0]?.image_url || '/assets/samples/event-ceremony.svg';
      const count = ev.images?.length || 0;
      return `
        <div class="admin-row">
          <div class="admin-row-main">
            <img src="${escapeHtml(thumb)}" alt="" class="admin-thumb" />
            <div>
              <strong>${escapeHtml(ev.title)}</strong>
              <div style="font-size:0.84rem;color:var(--ink-500);">
                ${escapeHtml(formatDate(ev.event_date))} • ${escapeHtml(ev.category)} • 📷 ${count} ${count === 1 ? 'image' : 'images'}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:0.5rem;">
            <button type="button" class="btn btn-secondary btn-sm" data-edit-event="${ev.id}">Edit</button>
            <button type="button" class="btn btn-danger btn-sm" data-delete-event="${ev.id}">Delete</button>
          </div>
        </div>
      `;
    })
    .join('');

  list.querySelectorAll('[data-edit-event]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.editEvent);
      const ev = adminState.events.find((item) => item.id === id);
      if (!ev) return;
      document.getElementById('eventId').value = ev.id;
      document.getElementById('eventTitle').value = ev.title;
      document.getElementById('eventDate').value = ev.event_date;
      document.getElementById('eventCategory').value = ev.category;
      document.getElementById('eventLocation').value = ev.location || '';
      document.getElementById('eventDescription').value = ev.description || '';
      adminState.draftEventImages = (ev.images || []).map((img) => ({
        image_url: img.image_url,
        caption: img.caption || ''
      }));
      renderDraftEventImages();
      document.getElementById('eventFormHeading').textContent = 'Edit School Event';
      document.getElementById('saveEventBtn').textContent = 'Update Event';
      document.getElementById('resetEventFormBtn').style.display = 'inline-flex';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  list.querySelectorAll('[data-delete-event]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.deleteEvent);
      if (!confirm('Delete this event and all its attached event images?')) return;
      try {
        await apiFetch(`/api/events/${id}`, { method: 'DELETE' });
        showToast('Event deleted');
        await loadAllData();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

// ---------------- EXAM PAPERS ----------------
function resetPaperForm() {
  document.getElementById('paperId').value = '';
  document.getElementById('paperTitle').value = '';
  document.getElementById('paperGrade').value = '';
  document.getElementById('paperTerm').value = 'Term 1';
  document.getElementById('paperSubject').value = '';
  document.getElementById('paperYear').value = String(new Date().getFullYear());
  document.getElementById('paperMedium').value = 'Tamil';
  document.getElementById('paperFileInput').value = '';
  document.getElementById('paperFileUrl').value = '';
  document.getElementById('paperFileName').value = '';
  document.getElementById('paperFileSize').value = '0';
  document.getElementById('paperFormHeading').textContent = 'Add Exam Paper';
  document.getElementById('savePaperBtn').textContent = 'Save Exam Paper';
  document.getElementById('resetPaperFormBtn').style.display = 'none';
}

function renderAdminPapers() {
  const list = document.getElementById('adminPapersList');
  if (adminState.examPapers.length === 0) {
    list.innerHTML = '<div class="empty-state">No exam papers uploaded yet.</div>';
    return;
  }
  list.innerHTML = adminState.examPapers
    .map(
      (p) => `
      <div class="admin-row">
        <div class="admin-row-main">
          <div>
            <strong>${escapeHtml(p.title)}</strong>
            <div style="font-size:0.84rem;color:var(--ink-500);">
              ${escapeHtml(p.grade)} • ${escapeHtml(p.term)} • ${escapeHtml(p.subject)} • ${escapeHtml(p.medium)} • ${escapeHtml(p.year)}
              ${p.file_size ? ` • ${escapeHtml(formatBytes(p.file_size))}` : ''}
            </div>
          </div>
        </div>
        <div style="display:flex;gap:0.5rem;">
          <a href="${escapeHtml(p.file_url)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Open</a>
          <button type="button" class="btn btn-secondary btn-sm" data-edit-paper="${p.id}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete-paper="${p.id}">Delete</button>
        </div>
      </div>
    `
    )
    .join('');

  list.querySelectorAll('[data-edit-paper]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.editPaper);
      const p = adminState.examPapers.find((item) => item.id === id);
      if (!p) return;
      document.getElementById('paperId').value = p.id;
      document.getElementById('paperTitle').value = p.title;
      document.getElementById('paperGrade').value = p.grade;
      document.getElementById('paperTerm').value = p.term;
      document.getElementById('paperSubject').value = p.subject;
      document.getElementById('paperYear').value = p.year;
      document.getElementById('paperMedium').value = p.medium;
      document.getElementById('paperFileUrl').value = p.file_url;
      document.getElementById('paperFileName').value = p.file_name || '';
      document.getElementById('paperFileSize').value = p.file_size || 0;
      document.getElementById('paperFormHeading').textContent = 'Edit Exam Paper';
      document.getElementById('savePaperBtn').textContent = 'Update Exam Paper';
      document.getElementById('resetPaperFormBtn').style.display = 'inline-flex';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  list.querySelectorAll('[data-delete-paper]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.deletePaper);
      if (!confirm('Delete this exam paper?')) return;
      try {
        await apiFetch(`/api/exam-papers/${id}`, { method: 'DELETE' });
        showToast('Exam paper deleted');
        await loadAllData();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

// ---------------- STAFF ----------------
function resetStaffForm() {
  document.getElementById('staffId').value = '';
  document.getElementById('staffName').value = '';
  document.getElementById('staffDesignation').value = '';
  document.getElementById('staffCategory').value = 'Academic';
  document.getElementById('staffDepartment').value = '';
  document.getElementById('staffQualification').value = '';
  document.getElementById('staffSortOrder').value = '100';
  document.getElementById('staffEmail').value = '';
  document.getElementById('staffPhone').value = '';
  document.getElementById('staffPhotoInput').value = '';
  document.getElementById('staffPhotoUrl').value = '';
  document.getElementById('staffBio').value = '';
  document.getElementById('staffFormHeading').textContent = 'Add Staff Member';
  document.getElementById('saveStaffBtn').textContent = 'Save Staff Member';
  document.getElementById('resetStaffFormBtn').style.display = 'none';
}

function renderAdminStaff() {
  const list = document.getElementById('adminStaffList');
  if (adminState.staff.length === 0) {
    list.innerHTML = '<div class="empty-state">No staff members added yet.</div>';
    return;
  }
  list.innerHTML = adminState.staff
    .map(
      (s) => `
      <div class="admin-row">
        <div class="admin-row-main">
          ${
            s.photo_url
              ? `<img src="${escapeHtml(s.photo_url)}" alt="" class="admin-thumb" />`
              : `<div class="admin-thumb" style="display:grid;place-items:center;font-weight:800;color:var(--emerald-900);">${escapeHtml(s.name.slice(0, 2).toUpperCase())}</div>`
          }
          <div>
            <strong>${escapeHtml(s.name)}</strong>
            <div style="font-size:0.84rem;color:var(--ink-500);">
              ${escapeHtml(s.designation)} • ${escapeHtml(s.category)}
              ${s.department ? ` • ${escapeHtml(s.department)}` : ''}
            </div>
          </div>
        </div>
        <div style="display:flex;gap:0.5rem;">
          <button type="button" class="btn btn-secondary btn-sm" data-edit-staff="${s.id}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete-staff="${s.id}">Delete</button>
        </div>
      </div>
    `
    )
    .join('');

  list.querySelectorAll('[data-edit-staff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.editStaff);
      const s = adminState.staff.find((item) => item.id === id);
      if (!s) return;
      document.getElementById('staffId').value = s.id;
      document.getElementById('staffName').value = s.name;
      document.getElementById('staffDesignation').value = s.designation;
      document.getElementById('staffCategory').value = s.category;
      document.getElementById('staffDepartment').value = s.department || '';
      document.getElementById('staffQualification').value = s.qualification || '';
      document.getElementById('staffSortOrder').value = s.sort_order ?? 100;
      document.getElementById('staffEmail').value = s.email || '';
      document.getElementById('staffPhone').value = s.phone || '';
      document.getElementById('staffPhotoUrl').value = s.photo_url || '';
      document.getElementById('staffBio').value = s.bio || '';
      document.getElementById('staffFormHeading').textContent = 'Edit Staff Member';
      document.getElementById('saveStaffBtn').textContent = 'Update Staff Member';
      document.getElementById('resetStaffFormBtn').style.display = 'inline-flex';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  list.querySelectorAll('[data-delete-staff]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.deleteStaff);
      if (!confirm('Delete this staff profile?')) return;
      try {
        await apiFetch(`/api/staff/${id}`, { method: 'DELETE' });
        showToast('Staff member deleted');
        await loadAllData();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

// ---------------- ACHIEVEMENTS ----------------
function resetAchForm() {
  document.getElementById('achId').value = '';
  document.getElementById('achTitle').value = '';
  document.getElementById('achCategory').value = 'Academic';
  document.getElementById('achYear').value = String(new Date().getFullYear());
  document.getElementById('achDate').value = '';
  document.getElementById('achRecipient').value = '';
  document.getElementById('achImageInput').value = '';
  document.getElementById('achImageUrl').value = '';
  document.getElementById('achDescription').value = '';
  document.getElementById('achFormHeading').textContent = 'Add School Achievement';
  document.getElementById('saveAchBtn').textContent = 'Save Achievement';
  document.getElementById('resetAchFormBtn').style.display = 'none';
}

function renderAdminAchievements() {
  const list = document.getElementById('adminAchList');
  if (adminState.achievements.length === 0) {
    list.innerHTML = '<div class="empty-state">No achievements added yet.</div>';
    return;
  }
  list.innerHTML = adminState.achievements
    .map(
      (a) => `
      <div class="admin-row">
        <div class="admin-row-main">
          <img src="${escapeHtml(a.image_url || '/assets/samples/achievement-trophy.svg')}" alt="" class="admin-thumb" />
          <div>
            <strong>${escapeHtml(a.title)}</strong>
            <div style="font-size:0.84rem;color:var(--ink-500);">
              ${escapeHtml(a.category)} • ${escapeHtml(a.year)}
              ${a.recipient ? ` • ${escapeHtml(a.recipient)}` : ''}
            </div>
          </div>
        </div>
        <div style="display:flex;gap:0.5rem;">
          <button type="button" class="btn btn-secondary btn-sm" data-edit-ach="${a.id}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete-ach="${a.id}">Delete</button>
        </div>
      </div>
    `
    )
    .join('');

  list.querySelectorAll('[data-edit-ach]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.editAch);
      const a = adminState.achievements.find((item) => item.id === id);
      if (!a) return;
      document.getElementById('achId').value = a.id;
      document.getElementById('achTitle').value = a.title;
      document.getElementById('achCategory').value = a.category;
      document.getElementById('achYear').value = a.year;
      document.getElementById('achDate').value = a.achievement_date || '';
      document.getElementById('achRecipient').value = a.recipient || '';
      document.getElementById('achImageUrl').value = a.image_url || '';
      document.getElementById('achDescription').value = a.description || '';
      document.getElementById('achFormHeading').textContent = 'Edit School Achievement';
      document.getElementById('saveAchBtn').textContent = 'Update Achievement';
      document.getElementById('resetAchFormBtn').style.display = 'inline-flex';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  list.querySelectorAll('[data-delete-ach]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.deleteAch);
      if (!confirm('Delete this achievement?')) return;
      try {
        await apiFetch(`/api/achievements/${id}`, { method: 'DELETE' });
        showToast('Achievement deleted');
        await loadAllData();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

// ---------------- PROFILE / VISION & MISSION ----------------
function populateProfileForm() {
  const p = adminState.profile;
  if (!p) return;
  document.getElementById('profNameTa').value = p.name_ta || '';
  document.getElementById('profNameEn').value = p.name_en || '';
  document.getElementById('profNameSi').value = p.name_si || '';
  document.getElementById('profMotto').value = p.motto || '';
  document.getElementById('profEstd').value = p.established_year || '';
  document.getElementById('profVisionEn').value = p.vision_en || '';
  document.getElementById('profVisionTa').value = p.vision_ta || '';
  document.getElementById('profVisionSi').value = p.vision_si || '';
  document.getElementById('profMissionEn').value = p.mission_en || '';
  document.getElementById('profMissionTa').value = p.mission_ta || '';
  document.getElementById('profMissionSi').value = p.mission_si || '';
  document.getElementById('profNotice').value = p.notice_banner || '';
  document.getElementById('profPrincipalMsg').value = p.principal_message || '';
  document.getElementById('profAddress').value = p.address || '';
  document.getElementById('profPhone').value = p.phone || '';
  document.getElementById('profEmail').value = p.email || '';
}

async function loadAllData() {
  const [profile, eventsRes, papersRes, staffRes, achRes] = await Promise.all([
    apiFetch('/api/school-profile'),
    apiFetch('/api/events'),
    apiFetch('/api/exam-papers'),
    apiFetch('/api/staff'),
    apiFetch('/api/achievements')
  ]);
  adminState.profile = profile;
  adminState.events = eventsRes.events || [];
  adminState.examPapers = papersRes.examPapers || [];
  adminState.staff = staffRes.staff || [];
  adminState.achievements = achRes.achievements || [];

  updateBadges();
  renderAdminEvents();
  renderAdminPapers();
  renderAdminStaff();
  renderAdminAchievements();
  populateProfileForm();
}

function showAuthenticatedUI(user) {
  adminState.user = user;
  document.getElementById('loginView').style.display = 'none';
  document.getElementById('dashboardView').style.display = 'grid';
  document.getElementById('logoutBtn').style.display = 'inline-flex';
  document.getElementById('adminUserLabel').textContent = user.display_name || user.username;
}

function showLoginUI() {
  adminState.user = null;
  document.getElementById('loginView').style.display = 'grid';
  document.getElementById('dashboardView').style.display = 'none';
  document.getElementById('logoutBtn').style.display = 'none';
}

function bindAdminHandlers() {
  // Sidebar tabs
  document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Login
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const username = document.getElementById('loginUsername').value.trim();
      const password = document.getElementById('loginPassword').value;
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });
      showAuthenticatedUI(res.user);
      await loadAllData();
      showToast('Signed in to School Management Portal');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Logout
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    showLoginUI();
    showToast('Signed out');
  });

  // Multi-image upload for Events
  document.getElementById('eventImagesInput').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      showToast(`Uploading ${files.length} image(s)...`);
      const uploaded = await Promise.all(files.map((f) => uploadFile(f)));
      for (const item of uploaded) {
        adminState.draftEventImages.push({ image_url: item.url, caption: '' });
      }
      renderDraftEventImages();
      e.target.value = '';
      showToast(`${uploaded.length} image(s) ready!`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('resetEventFormBtn').addEventListener('click', resetEventForm);
  document.getElementById('eventForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('eventId').value;
    const payload = {
      title: document.getElementById('eventTitle').value.trim(),
      event_date: document.getElementById('eventDate').value,
      category: document.getElementById('eventCategory').value,
      location: document.getElementById('eventLocation').value.trim(),
      description: document.getElementById('eventDescription').value.trim(),
      images: adminState.draftEventImages
    };
    try {
      if (id) {
        await apiFetch(`/api/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Event updated');
      } else {
        await apiFetch('/api/events', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Event published');
      }
      resetEventForm();
      await loadAllData();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Exam Paper upload & save
  document.getElementById('paperFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showToast('Uploading exam paper...');
      const res = await uploadFile(file);
      document.getElementById('paperFileUrl').value = res.url;
      document.getElementById('paperFileName').value = res.fileName;
      document.getElementById('paperFileSize').value = String(res.size);
      showToast('Exam paper file uploaded');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('resetPaperFormBtn').addEventListener('click', resetPaperForm);
  document.getElementById('paperForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('paperId').value;
    const payload = {
      title: document.getElementById('paperTitle').value.trim(),
      grade: document.getElementById('paperGrade').value,
      term: document.getElementById('paperTerm').value,
      subject: document.getElementById('paperSubject').value.trim(),
      year: document.getElementById('paperYear').value.trim(),
      medium: document.getElementById('paperMedium').value,
      file_url: document.getElementById('paperFileUrl').value.trim(),
      file_name: document.getElementById('paperFileName').value.trim(),
      file_size: Number(document.getElementById('paperFileSize').value) || 0
    };
    try {
      if (id) {
        await apiFetch(`/api/exam-papers/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Exam paper updated');
      } else {
        await apiFetch('/api/exam-papers', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Exam paper added');
      }
      resetPaperForm();
      await loadAllData();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Staff photo upload & save
  document.getElementById('staffPhotoInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showToast('Uploading staff photo...');
      const res = await uploadFile(file);
      document.getElementById('staffPhotoUrl').value = res.url;
      showToast('Staff photo uploaded');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('resetStaffFormBtn').addEventListener('click', resetStaffForm);
  document.getElementById('staffForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('staffId').value;
    const payload = {
      name: document.getElementById('staffName').value.trim(),
      designation: document.getElementById('staffDesignation').value.trim(),
      category: document.getElementById('staffCategory').value,
      department: document.getElementById('staffDepartment').value.trim(),
      qualification: document.getElementById('staffQualification').value.trim(),
      sort_order: Number(document.getElementById('staffSortOrder').value) || 100,
      email: document.getElementById('staffEmail').value.trim(),
      phone: document.getElementById('staffPhone').value.trim(),
      photo_url: document.getElementById('staffPhotoUrl').value.trim(),
      bio: document.getElementById('staffBio').value.trim()
    };
    try {
      if (id) {
        await apiFetch(`/api/staff/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Staff member updated');
      } else {
        await apiFetch('/api/staff', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Staff member added');
      }
      resetStaffForm();
      await loadAllData();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Achievement image upload & save
  document.getElementById('achImageInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showToast('Uploading achievement photo...');
      const res = await uploadFile(file);
      document.getElementById('achImageUrl').value = res.url;
      showToast('Achievement photo uploaded');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('resetAchFormBtn').addEventListener('click', resetAchForm);
  document.getElementById('achForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('achId').value;
    const payload = {
      title: document.getElementById('achTitle').value.trim(),
      category: document.getElementById('achCategory').value,
      year: document.getElementById('achYear').value.trim(),
      achievement_date: document.getElementById('achDate').value,
      recipient: document.getElementById('achRecipient').value.trim(),
      image_url: document.getElementById('achImageUrl').value.trim(),
      description: document.getElementById('achDescription').value.trim()
    };
    try {
      if (id) {
        await apiFetch(`/api/achievements/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Achievement updated');
      } else {
        await apiFetch('/api/achievements', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Achievement added');
      }
      resetAchForm();
      await loadAllData();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Vision, Mission & School Info save
  document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name_ta: document.getElementById('profNameTa').value.trim(),
      name_en: document.getElementById('profNameEn').value.trim(),
      name_si: document.getElementById('profNameSi').value.trim(),
      motto: document.getElementById('profMotto').value.trim(),
      established_year: document.getElementById('profEstd').value.trim(),
      vision_en: document.getElementById('profVisionEn').value.trim(),
      vision_ta: document.getElementById('profVisionTa').value.trim(),
      vision_si: document.getElementById('profVisionSi').value.trim(),
      mission_en: document.getElementById('profMissionEn').value.trim(),
      mission_ta: document.getElementById('profMissionTa').value.trim(),
      mission_si: document.getElementById('profMissionSi').value.trim(),
      notice_banner: document.getElementById('profNotice').value.trim(),
      principal_message: document.getElementById('profPrincipalMsg').value.trim(),
      address: document.getElementById('profAddress').value.trim(),
      phone: document.getElementById('profPhone').value.trim(),
      email: document.getElementById('profEmail').value.trim()
    };
    try {
      await apiFetch('/api/school-profile', { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Vision, Mission & School Info saved!');
      await loadAllData();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Password change
  document.getElementById('passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: document.getElementById('currentPassword').value,
          newPassword: document.getElementById('newPassword').value
        })
      });
      document.getElementById('currentPassword').value = '';
      document.getElementById('newPassword').value = '';
      showToast('Password updated successfully');
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

async function init() {
  bindAdminHandlers();
  resetEventForm();
  resetPaperForm();
  resetStaffForm();
  resetAchForm();

  const hashTab = window.location.hash.replace('#', '');
  if (['events', 'papers', 'staff', 'achievements', 'profile', 'security'].includes(hashTab)) {
    switchTab(hashTab);
  }

  try {
    const me = await apiFetch('/api/auth/me');
    if (me.authenticated && me.user) {
      showAuthenticatedUI(me.user);
      await loadAllData();
    } else {
      showLoginUI();
    }
  } catch {
    showLoginUI();
  }
}

init();
