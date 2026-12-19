import { apiFetch, escapeHtml, formatDate, formatBytes, showToast } from './api.js';

const I18N = {
  en: {
    noticeLabel: 'Notice',
    navVision: 'Vision & Mission',
    navEvents: 'Events',
    navPapers: 'Exam Papers',
    navStaff: 'Staff',
    navAchievements: 'Achievements',
    navUniforms: 'Uniforms',
    navAdmin: 'Management Portal',
    mottoPrefix: 'School Motto:',
    heroSubtitle:
      'Serving the Nochchiyagama community in the North Central Province since 1959 — dedicated to academic excellence, character, discipline, and Duty First.',
    ctaEvents: 'Explore School Events',
    ctaPapers: 'Download Exam Papers',
    ctaPortal: 'School Management Login',
    statEventsLabel: 'School Events & Galleries',
    statPapersLabel: 'Exam Papers Available',
    statStaffLabel: 'Dedicated Staff Members',
    statAchievementsLabel: 'School Achievements',
    eyebrowIdentity: 'Our Guiding Principles',
    titleVisionMission: 'Vision & Mission',
    descVisionMission:
      'Guided by our school motto "Duty First". Vision and mission statements can be updated directly by school management.',
    updateVisionBtn: 'Update in Management Portal',
    visionHeading: 'School Vision',
    missionHeading: 'School Mission',
    principalHeading: 'Message from School Leadership',
    eyebrowEvents: 'Campus Life',
    titleEvents: 'School Events & Photo Gallery',
    descEvents:
      'Highlights from recent celebrations, sports meets, and academic events. Click any event to view all event images.',
    eyebrowPapers: 'Academic Resources',
    titlePapers: 'Exam Papers Repository',
    descPapers:
      'Filter by grade, term, or medium to view and download past term tests, model papers, and revision sheets.',
    eyebrowStaff: 'Faculty & Administration',
    titleStaff: 'School Staff Directory',
    descStaff:
      'Meet the dedicated administration, teachers, and support staff guiding our students every day.',
    eyebrowAchievements: 'Pride of Al Hikma',
    titleAchievements: 'School Achievements',
    descAchievements:
      'Celebrating excellence in academics, athletics, co-curricular competitions, and community honors.',
    eyebrowUniforms: 'Discipline & Identity',
    titleUniforms: 'Official School Uniform Specifications',
    descUniforms:
      'Click either uniform chart to inspect the detailed measurements and dress code guidelines.'
  },
  ta: {
    noticeLabel: 'அறிவிப்பு',
    navVision: 'நோக்கு & பணி',
    navEvents: 'நிகழ்வுகள்',
    navPapers: 'வினாத்தாள்கள்',
    navStaff: 'ஆசிரியர் குழாம்',
    navAchievements: 'சாதனைகள்',
    navUniforms: 'சீருடை',
    navAdmin: 'நிர்வாக தளம்',
    mottoPrefix: 'பாடசாலை மகுட வாசகம்:',
    heroSubtitle:
      '1959 முதல் வடமத்திய மாகாணம் நொச்சியாகம சமூகத்திற்கு சேவையாற்றி, கல்வி மேம்பாடு, ஒழுக்கம் மற்றும் "கடமை முதலில்" என்ற இலட்சியத்துடன் வழிநடத்துகிறது.',
    ctaEvents: 'பாடசாலை நிகழ்வுகள்',
    ctaPapers: 'வினாத்தாள்களை பதிவிறக்க',
    ctaPortal: 'பாடசாலை நிர்வாக உள்நுழைவு',
    statEventsLabel: 'நிகழ்வுகள் & படத்தொகுப்பு',
    statPapersLabel: 'வினாத்தாள்கள்',
    statStaffLabel: 'ஆசிரியர் & பணியாளர்கள்',
    statAchievementsLabel: 'பாடசாலை சாதனைகள்',
    eyebrowIdentity: 'வழிகாட்டும் கோட்பாடுகள்',
    titleVisionMission: 'தூரநோக்கு & பணி இலக்கு',
    descVisionMission:
      '"Duty First" என்ற மகுட வாசகத்தைக் கொண்ட பாடசாலையின் தூரநோக்கு மற்றும் பணி இலக்கை நிர்வாகம் பின்னர் சேர்க்கலாம் / புதுப்பிக்கலாம்.',
    updateVisionBtn: 'நிர்வாக தளத்தில் சேர்க்க',
    visionHeading: 'பாடசாலை தூரநோக்கு (Vision)',
    missionHeading: 'பாடசாலை பணி (Mission)',
    principalHeading: 'பாடசாலை தலைமைச் செய்தி',
    eyebrowEvents: 'பாடசாலை வாழ்க்கை',
    titleEvents: 'நிகழ்வுகள் & புகைப்படத் தொகுப்பு',
    descEvents: 'பாடசாலை நிகழ்வுகள் மற்றும் புகைப்படங்களைக் காண நிகழ்வை அழுத்தவும்.',
    eyebrowPapers: 'கல்வி வளங்கள்',
    titlePapers: 'பரீட்சை வினாத்தாள்கள்',
    descPapers: 'தரம், தவணை மற்றும் மொழி மூலம் வினாத்தாள்களைத் தேடிப் பதிவிறக்கம் செய்யவும்.',
    eyebrowStaff: 'நிர்வாகம் & ஆசிரியர்கள்',
    titleStaff: 'பாடசாலை பணியாளர் விபரம்',
    descStaff: 'மாணவர்களை வழிநடத்தும் அதிபர், ஆசிரியர்கள் மற்றும் பணியாளர் விபரங்கள்.',
    eyebrowAchievements: 'அல் ஹிக்மா பெருமை',
    titleAchievements: 'பாடசாலை சாதனைகள்',
    descAchievements: 'கல்வி, விளையாட்டு மற்றும் இணைப்பாடவிதான சாதனைகள்.',
    eyebrowUniforms: 'ஒழுக்கம் & அடையாளம்',
    titleUniforms: 'பாடசாலை சீருடை அமைப்பு மாதிரி',
    descUniforms: 'சீருடை விபரங்களை முழுமையாகப் பார்க்க படத்தை அழுத்தவும்.'
  },
  si: {
    noticeLabel: 'දැන්වීම',
    navVision: 'දැක්ම සහ මෙහෙවර',
    navEvents: 'උත්සව',
    navPapers: 'ප්‍රශ්න පත්‍ර',
    navStaff: 'කාර්ය මණ්ඩලය',
    navAchievements: 'ජයග්‍රහණ',
    navUniforms: 'නිල ඇඳුම්',
    navAdmin: 'කළමනාකරණ පද්ධතිය',
    mottoPrefix: 'පාසල් ආදර්ශ පාඨය:',
    heroSubtitle:
      '1959 සිට උතුරු මැද පළාතේ නොච්චියාගම ප්‍රජාවට සේවය කරමින්, අධ්‍යාපනික විශිෂ්ටත්වය, විනය සහ "Duty First" තේමාව යටතේ ඉදිරියට යයි.',
    ctaEvents: 'පාසල් උත්සව බලන්න',
    ctaPapers: 'ප්‍රශ්න පත්‍ර බාගත කරන්න',
    ctaPortal: 'පාසල් කළමනාකරණ පිවිසුම',
    statEventsLabel: 'පාසල් උත්සව හා ඡායාරූප',
    statPapersLabel: 'ප්‍රශ්න පත්‍ර',
    statStaffLabel: 'කාර්ය මණ්ඩලය',
    statAchievementsLabel: 'පාසල් ජයග්‍රහණ',
    eyebrowIdentity: 'අපගේ මඟපෙන්වීම',
    titleVisionMission: 'දැක්ම සහ මෙහෙවර',
    descVisionMission:
      '"Duty First" ආදර්ශ පාඨය යටතේ පාසල් කළමනාකාරිත්වය විසින් දැක්ම සහ මෙහෙවර පසුව එක් කිරීමට හෝ යාවත්කාලීන කිරීමට හැකිය.',
    updateVisionBtn: 'කළමනාකරණ පද්ධතියෙන් එක් කරන්න',
    visionHeading: 'පාසල් දැක්ම (Vision)',
    missionHeading: 'පාසල් මෙහෙවර (Mission)',
    principalHeading: 'පාසල් නායකත්ව පණිවිඩය',
    eyebrowEvents: 'පාසල් ජීවිතය',
    titleEvents: 'පාසල් උත්සව සහ ඡායාරූප එකතුව',
    descEvents: 'උත්සව ඡායාරූප සියල්ල නැරඹීමට ඕනෑම උත්සවයක් මත ක්ලික් කරන්න.',
    eyebrowPapers: 'අධ්‍යාපන සම්පත්',
    titlePapers: 'විභාග ප්‍රශ්න පත්‍ර',
    descPapers: 'ශ්‍රේණිය, වාරය හා මාධ්‍යය අනුව ප්‍රශ්න පත්‍ර සොයා බාගත කරන්න.',
    eyebrowStaff: 'පරිපාලනය සහ ගුරු මණ්ඩලය',
    titleStaff: 'කාර්ය මණ්ඩල නාමාවලිය',
    descStaff: 'සිසුන්ට මඟ පෙන්වන විදුහල්පතිතුමා, ගුරු මණ්ඩලය සහ කාර්ය මණ්ඩලය.',
    eyebrowAchievements: 'පාසල් අභිමානය',
    titleAchievements: 'පාසල් ජයග්‍රහණ',
    descAchievements: 'අධ්‍යාපනික, ක්‍රීඩා සහ සමස්ත ලංකා/කලාප ජයග්‍රහණ.',
    eyebrowUniforms: 'විනය සහ අනන්‍යතාවය',
    titleUniforms: 'නිල පාසල් නිල ඇඳුම් සැකැස්ම',
    descUniforms: 'සම්පූර්ණ විස්තර බැලීමට නිල ඇඳුම් රූපය මත ක්ලික් කරන්න.'
  }
};

const state = {
  lang: 'en',
  profile: null,
  events: [],
  examPapers: [],
  staff: [],
  achievements: [],
  eventCategory: 'All',
  eventSearch: '',
  staffCategory: 'All',
  staffSearch: '',
  achCategory: 'All',
  achSearch: '',
  paperSearch: '',
  paperGrade: 'All',
  paperTerm: 'All',
  paperMedium: 'All',
  galleryImages: [],
  galleryIndex: 0
};

function applyLanguage(lang) {
  state.lang = lang;
  const dict = I18N[lang] || I18N.en;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
}

function renderProfile() {
  const p = state.profile;
  if (!p) return;

  // Always show all 3 school names
  document.getElementById('headerNameTa').textContent = p.name_ta;
  document.getElementById('headerNameEn').textContent = p.name_en;
  document.getElementById('headerNameSi').textContent = p.name_si;
  document.getElementById('heroNameTa').textContent = p.name_ta;
  document.getElementById('heroNameEn').textContent = p.name_en;
  document.getElementById('heroNameSi').textContent = p.name_si;
  document.getElementById('footerNameTa').textContent = p.name_ta;
  document.getElementById('footerNameEn').textContent = p.name_en;
  document.getElementById('footerNameSi').textContent = p.name_si;

  const motto = p.motto || 'DUTY FIRST';
  const estd = p.established_year || '1959';
  document.getElementById('heroMotto').textContent = motto;
  document.getElementById('heroEstd').textContent = estd;
  document.getElementById('crestMottoCaption').textContent = `${motto} • ESTD. ${estd}`;
  document.getElementById('footerMotto').textContent = motto;

  document.getElementById('noticeBannerText').textContent =
    p.notice_banner || `${p.name_en} — ${motto}`;

  renderVisionMissionBlock('visionContent', {
    en: p.vision_en,
    ta: p.vision_ta,
    si: p.vision_si,
    label: 'Vision'
  });

  renderVisionMissionBlock('missionContent', {
    en: p.mission_en,
    ta: p.mission_ta,
    si: p.mission_si,
    label: 'Mission'
  });

  const principalBox = document.getElementById('principalMessageBox');
  if (p.principal_message && p.principal_message.trim()) {
    principalBox.style.display = 'block';
    document.getElementById('principalMessageText').textContent = p.principal_message;
  } else {
    principalBox.style.display = 'none';
  }

  document.getElementById('footerAddress').textContent =
    p.address || 'Nochchiyagama, Anuradhapura District, North Central Province, Sri Lanka';
  document.getElementById('footerPhone').textContent = p.phone ? `Tel: ${p.phone}` : '';
  document.getElementById('footerEmail').textContent = p.email ? `Email: ${p.email}` : '';
}

function renderVisionMissionBlock(containerId, { en, ta, si, label }) {
  const el = document.getElementById(containerId);
  const parts = [
    { lang: 'English', text: en },
    { lang: 'தமிழ்', text: ta },
    { lang: 'සිංහල', text: si }
  ].filter((item) => item.text && item.text.trim());

  if (parts.length === 0) {
    el.innerHTML = `
      <div class="vm-placeholder">
        <strong>School ${escapeHtml(label)} will be added by School Management.</strong><br />
        <span>Authorized staff can enter the ${escapeHtml(label.toLowerCase())} statement in English, Tamil, or Sinhala anytime via the Management Portal.</span>
      </div>
    `;
    return;
  }

  el.innerHTML = parts
    .map(
      (part, idx) => `
      <div class="${idx > 0 ? 'vm-lang-block' : ''}">
        ${parts.length > 1 ? `<div style="font-size:0.75rem;font-weight:700;color:var(--emerald-700);margin-bottom:0.2rem;">${escapeHtml(part.lang)}</div>` : ''}
        <p style="margin:0;white-space:pre-line;">${escapeHtml(part.text)}</p>
      </div>
    `
    )
    .join('');
}

function renderEvents() {
  const grid = document.getElementById('eventsGrid');
  const q = state.eventSearch.toLowerCase();
  const filtered = state.events.filter((ev) => {
    const matchCat = state.eventCategory === 'All' || ev.category === state.eventCategory;
    const matchQuery =
      !q ||
      ev.title.toLowerCase().includes(q) ||
      ev.description.toLowerCase().includes(q) ||
      ev.location.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">No matching school events found. Management can add events and event photos from the Management Portal.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((ev) => {
      const cover = ev.images?.[0]?.image_url || '/assets/samples/event-ceremony.svg';
      const photoCount = ev.images?.length || 0;
      return `
        <article class="card">
          <div class="card-media">
            <img src="${escapeHtml(cover)}" alt="${escapeHtml(ev.title)}" loading="lazy" />
            <span class="card-badge-float">${escapeHtml(ev.category)}</span>
            <span class="photo-count-pill">📷 ${photoCount} ${photoCount === 1 ? 'Photo' : 'Photos'}</span>
          </div>
          <div class="card-body">
            <div class="card-meta">
              <span>📅 ${escapeHtml(formatDate(ev.event_date))}</span>
              ${ev.location ? `<span>📍 ${escapeHtml(ev.location)}</span>` : ''}
            </div>
            <h3 class="card-title">${escapeHtml(ev.title)}</h3>
            <p class="card-text">${escapeHtml(ev.description || 'School event gallery and highlights.')}</p>
          </div>
          <div class="card-footer">
            <span style="font-size:0.82rem;color:var(--ink-500);">${photoCount} event ${photoCount === 1 ? 'image' : 'images'}</span>
            <button type="button" class="btn btn-primary btn-sm" data-event-id="${ev.id}">View Event &amp; Photos</button>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-event-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.eventId);
      const ev = state.events.find((item) => item.id === id);
      if (ev) openEventModal(ev);
    });
  });
}

function populatePaperFilterOptions() {
  const gradeSelect = document.getElementById('paperGradeFilter');
  const termSelect = document.getElementById('paperTermFilter');
  const grades = [...new Set(state.examPapers.map((p) => p.grade).filter(Boolean))].sort();
  const terms = [...new Set(state.examPapers.map((p) => p.term).filter(Boolean))].sort();

  gradeSelect.innerHTML =
    '<option value="All">All Grades</option>' +
    grades.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
  termSelect.innerHTML =
    '<option value="All">All Terms</option>' +
    terms.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');

  gradeSelect.value = grades.includes(state.paperGrade) ? state.paperGrade : 'All';
  termSelect.value = terms.includes(state.paperTerm) ? state.paperTerm : 'All';
}

function renderExamPapers() {
  const grid = document.getElementById('examPapersGrid');
  const q = state.paperSearch.toLowerCase();
  const filtered = state.examPapers.filter((p) => {
    const matchGrade = state.paperGrade === 'All' || p.grade === state.paperGrade;
    const matchTerm = state.paperTerm === 'All' || p.term === state.paperTerm;
    const matchMedium = state.paperMedium === 'All' || p.medium === state.paperMedium;
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.subject.toLowerCase().includes(q) ||
      p.grade.toLowerCase().includes(q) ||
      p.year.toLowerCase().includes(q);
    return matchGrade && matchTerm && matchMedium && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">No exam papers uploaded matching your filter yet. School management can upload PDF, Word, or image exam papers from the Management Portal.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (p) => `
      <article class="paper-item">
        <div class="paper-tags">
          <span class="tag">${escapeHtml(p.grade)}</span>
          <span class="tag tag-gold">${escapeHtml(p.term)}</span>
          <span class="tag">${escapeHtml(p.medium)}</span>
          <span class="tag">${escapeHtml(p.year)}</span>
        </div>
        <h3 class="card-title">${escapeHtml(p.title)}</h3>
        <div class="card-meta">
          <span>📘 Subject: <strong>${escapeHtml(p.subject)}</strong></span>
          ${p.file_size ? `<span>📦 ${escapeHtml(formatBytes(p.file_size))}</span>` : ''}
          <span>⬇ ${Number(p.downloads) || 0} downloads</span>
        </div>
        <div style="margin-top:auto;display:flex;gap:0.6rem;flex-wrap:wrap;padding-top:0.4rem;">
          <a href="${escapeHtml(p.file_url)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm" data-download-paper="${p.id}">
            Open / Download Paper
          </a>
        </div>
      </article>
    `
    )
    .join('');

  grid.querySelectorAll('[data-download-paper]').forEach((link) => {
    link.addEventListener('click', async () => {
      const id = Number(link.dataset.downloadPaper);
      try {
        const updated = await apiFetch(`/api/exam-papers/${id}/download`, { method: 'POST' });
        const idx = state.examPapers.findIndex((item) => item.id === id);
        if (idx !== -1) {
          state.examPapers[idx] = updated;
          renderExamPapers();
        }
      } catch {
        // ignore download metric failure so file still opens
      }
    });
  });
}

function getInitials(name) {
  return String(name || 'S')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function renderStaff() {
  const grid = document.getElementById('staffGrid');
  const q = state.staffSearch.toLowerCase();
  const filtered = state.staff.filter((s) => {
    const matchCat = state.staffCategory === 'All' || s.category === state.staffCategory;
    const matchQuery =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.designation.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      s.qualification.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">No staff profiles match your search.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((s) => {
      const avatar = s.photo_url
        ? `<img src="${escapeHtml(s.photo_url)}" alt="${escapeHtml(s.name)}" class="staff-avatar" />`
        : `<div class="staff-avatar">${escapeHtml(getInitials(s.name))}</div>`;
      return `
        <article class="staff-card">
          <div class="staff-top">
            ${avatar}
            <div>
              <span class="tag" style="margin-bottom:0.35rem;">${escapeHtml(s.category)}</span>
              <h3 class="card-title">${escapeHtml(s.name)}</h3>
              <div style="font-size:0.88rem;font-weight:700;color:var(--emerald-700);">${escapeHtml(s.designation)}</div>
            </div>
          </div>
          <div class="card-meta">
            ${s.department ? `<span>🏫 ${escapeHtml(s.department)}</span>` : ''}
            ${s.qualification ? `<span>🎓 ${escapeHtml(s.qualification)}</span>` : ''}
          </div>
          ${s.bio ? `<p class="card-text">${escapeHtml(s.bio)}</p>` : ''}
          ${
            s.email || s.phone
              ? `<div style="font-size:0.82rem;color:var(--ink-500);border-top:1px solid var(--border-subtle);padding-top:0.55rem;">
                  ${s.email ? `<div>✉ ${escapeHtml(s.email)}</div>` : ''}
                  ${s.phone ? `<div>☎ ${escapeHtml(s.phone)}</div>` : ''}
                </div>`
              : ''
          }
        </article>
      `;
    })
    .join('');
}

function renderAchievements() {
  const grid = document.getElementById('achievementsGrid');
  const q = state.achSearch.toLowerCase();
  const filtered = state.achievements.filter((a) => {
    const matchCat = state.achCategory === 'All' || a.category === state.achCategory;
    const matchQuery =
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.recipient.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      a.year.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">No achievements match your filter.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((a) => {
      const img = a.image_url || '/assets/samples/achievement-trophy.svg';
      return `
        <article class="card">
          <div class="card-media">
            <img src="${escapeHtml(img)}" alt="${escapeHtml(a.title)}" loading="lazy" />
            <span class="card-badge-float">${escapeHtml(a.category)} • ${escapeHtml(a.year)}</span>
          </div>
          <div class="card-body">
            <div class="card-meta">
              ${a.recipient ? `<span>🏆 ${escapeHtml(a.recipient)}</span>` : ''}
              ${a.achievement_date ? `<span>📅 ${escapeHtml(formatDate(a.achievement_date))}</span>` : ''}
            </div>
            <h3 class="card-title">${escapeHtml(a.title)}</h3>
            <p class="card-text">${escapeHtml(a.description)}</p>
          </div>
          <div class="card-footer">
            <span style="font-size:0.82rem;color:var(--ink-500);">Year ${escapeHtml(a.year)}</span>
            <button type="button" class="btn btn-secondary btn-sm" data-ach-id="${a.id}">View Details</button>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-ach-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.achId);
      const ach = state.achievements.find((item) => item.id === id);
      if (ach) openAchievementModal(ach);
    });
  });
}

function renderStats() {
  document.getElementById('statEvents').textContent = state.events.length;
  document.getElementById('statPapers').textContent = state.examPapers.length;
  document.getElementById('statStaff').textContent = state.staff.length;
  document.getElementById('statAchievements').textContent = state.achievements.length;
}

function openModal(title, htmlContent) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = htmlContent;
  document.getElementById('detailModal').classList.add('open');
}

function closeModal() {
  document.getElementById('detailModal').classList.remove('open');
}

function openEventModal(ev) {
  const images =
    ev.images && ev.images.length > 0
      ? ev.images
      : [{ image_url: '/assets/samples/event-ceremony.svg', caption: ev.title }];
  state.galleryImages = images;
  state.galleryIndex = 0;

  const html = `
    <div class="gallery-stage">
      <img id="galleryMainImg" src="${escapeHtml(images[0].image_url)}" alt="${escapeHtml(ev.title)}" />
      ${
        images.length > 1
          ? `<button type="button" class="gallery-nav prev" id="galleryPrevBtn" aria-label="Previous image">‹</button>
             <button type="button" class="gallery-nav next" id="galleryNextBtn" aria-label="Next image">›</button>`
          : ''
      }
    </div>
    <p id="galleryCaption" style="margin:0 0 0.75rem;font-size:0.9rem;color:var(--ink-500);text-align:center;">
      ${escapeHtml(images[0].caption || '')}
    </p>
    ${
      images.length > 1
        ? `<div class="gallery-thumbs" id="galleryThumbs">
            ${images
              .map(
                (img, idx) =>
                  `<img src="${escapeHtml(img.image_url)}" alt="${escapeHtml(img.caption || ev.title)}" class="gallery-thumb ${idx === 0 ? 'active' : ''}" data-idx="${idx}" />`
              )
              .join('')}
          </div>`
        : ''
    }
    <div style="margin-top:1.1rem;border-top:1px solid var(--border-subtle);padding-top:1rem;">
      <div class="card-meta" style="margin-bottom:0.5rem;">
        <span class="tag">${escapeHtml(ev.category)}</span>
        <span>📅 ${escapeHtml(formatDate(ev.event_date))}</span>
        ${ev.location ? `<span>📍 ${escapeHtml(ev.location)}</span>` : ''}
      </div>
      <p style="margin:0;white-space:pre-line;color:var(--ink-700);">${escapeHtml(ev.description)}</p>
    </div>
  `;

  openModal(ev.title, html);

  const updateGallerySlide = (newIdx) => {
    const total = state.galleryImages.length;
    state.galleryIndex = ((newIdx % total) + total) % total;
    const current = state.galleryImages[state.galleryIndex];
    document.getElementById('galleryMainImg').src = current.image_url;
    document.getElementById('galleryCaption').textContent = current.caption || '';
    document.querySelectorAll('#galleryThumbs .gallery-thumb').forEach((thumb, idx) => {
      thumb.classList.toggle('active', idx === state.galleryIndex);
    });
  };

  document.getElementById('galleryPrevBtn')?.addEventListener('click', () => {
    updateGallerySlide(state.galleryIndex - 1);
  });
  document.getElementById('galleryNextBtn')?.addEventListener('click', () => {
    updateGallerySlide(state.galleryIndex + 1);
  });
  document.querySelectorAll('#galleryThumbs .gallery-thumb').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      updateGallerySlide(Number(thumb.dataset.idx));
    });
  });
}

function openAchievementModal(ach) {
  const img = ach.image_url || '/assets/samples/achievement-trophy.svg';
  openModal(
    ach.title,
    `
    <div class="gallery-stage">
      <img src="${escapeHtml(img)}" alt="${escapeHtml(ach.title)}" />
    </div>
    <div class="card-meta" style="margin-bottom:0.75rem;">
      <span class="tag tag-gold">${escapeHtml(ach.category)}</span>
      <span class="tag">${escapeHtml(ach.year)}</span>
      ${ach.recipient ? `<span>🏆 ${escapeHtml(ach.recipient)}</span>` : ''}
      ${ach.achievement_date ? `<span>📅 ${escapeHtml(formatDate(ach.achievement_date))}</span>` : ''}
    </div>
    <p style="margin:0;white-space:pre-line;color:var(--ink-700);">${escapeHtml(ach.description)}</p>
  `
  );
}

function openImageLightbox(src, title) {
  openModal(
    title,
    `
    <div class="gallery-stage">
      <img src="${escapeHtml(src)}" alt="${escapeHtml(title)}" style="max-height:72vh;" />
    </div>
  `
  );
}

function bindEvents() {
  document.getElementById('currentYear').textContent = String(new Date().getFullYear());

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
  });

  const menuBtn = document.getElementById('mobileMenuBtn');
  const mainNav = document.getElementById('mainNav');
  menuBtn.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  // Event filters
  document.getElementById('eventCategoryChips').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    document.querySelectorAll('#eventCategoryChips .chip').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    state.eventCategory = btn.dataset.category;
    renderEvents();
  });
  document.getElementById('eventSearchInput').addEventListener('input', (e) => {
    state.eventSearch = e.target.value;
    renderEvents();
  });

  // Paper filters
  document.getElementById('paperSearchInput').addEventListener('input', (e) => {
    state.paperSearch = e.target.value;
    renderExamPapers();
  });
  document.getElementById('paperGradeFilter').addEventListener('change', (e) => {
    state.paperGrade = e.target.value;
    renderExamPapers();
  });
  document.getElementById('paperTermFilter').addEventListener('change', (e) => {
    state.paperTerm = e.target.value;
    renderExamPapers();
  });
  document.getElementById('paperMediumFilter').addEventListener('change', (e) => {
    state.paperMedium = e.target.value;
    renderExamPapers();
  });

  // Staff filters
  document.getElementById('staffCategoryChips').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    document.querySelectorAll('#staffCategoryChips .chip').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    state.staffCategory = btn.dataset.category;
    renderStaff();
  });
  document.getElementById('staffSearchInput').addEventListener('input', (e) => {
    state.staffSearch = e.target.value;
    renderStaff();
  });

  // Achievement filters
  document.getElementById('achCategoryChips').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    document.querySelectorAll('#achCategoryChips .chip').forEach((c) => c.classList.remove('active'));
    btn.classList.add('active');
    state.achCategory = btn.dataset.category;
    renderAchievements();
  });
  document.getElementById('achSearchInput').addEventListener('input', (e) => {
    state.achSearch = e.target.value;
    renderAchievements();
  });

  // Uniform Lightbox
  document.querySelectorAll('[data-lightbox-img]').forEach((el) => {
    el.addEventListener('click', () => {
      openImageLightbox(el.dataset.lightboxImg, el.dataset.lightboxTitle || 'School Image');
    });
  });

  // Modal close
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('detailModal').addEventListener('click', (e) => {
    if (e.target.id === 'detailModal') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

async function init() {
  bindEvents();
  try {
    const [profile, eventsRes, papersRes, staffRes, achRes] = await Promise.all([
      apiFetch('/api/school-profile'),
      apiFetch('/api/events'),
      apiFetch('/api/exam-papers'),
      apiFetch('/api/staff'),
      apiFetch('/api/achievements')
    ]);
    state.profile = profile;
    state.events = eventsRes.events || [];
    state.examPapers = papersRes.examPapers || [];
    state.staff = staffRes.staff || [];
    state.achievements = achRes.achievements || [];

    renderProfile();
    renderStats();
    renderEvents();
    populatePaperFilterOptions();
    renderExamPapers();
    renderStaff();
    renderAchievements();
  } catch (err) {
    showToast(err.message || 'Failed to load school data', true);
  }
}

init();
