(() => {
  'use strict';

  const STORE_KEY = 'baghYadgiri.classroom.v3';
  const TEACHER_USERNAME = 'faridian';
  const TEACHER_PASSWORD = '1404'; // رمز آزمایشی؛ برای انتشار عمومی باید احراز هویت سمت سرور جایگزین شود.
  const MAX_FILE_BYTES = 1.5 * 1024 * 1024;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  const starterResources = [
    { id: 'seed-math-1', title: 'کاربرگ ارزش مکانی و عددنویسی', subject: 'ریاضی', description: 'تمرین خواندن و نوشتن عددهای چندرقمی و ارزش مکانی رقم‌ها.', createdAt: '2026-12-01', demoContent: 'کاربرگ ریاضی چهارم\n\n۱) عدد ۴۵۲٬۳۱۸ را به حروف بنویس.\n۲) ارزش مکانی رقم ۵ در عدد بالا چیست؟\n۳) عددی بنویس که ۶ صد‌هزار، ۲ هزار و ۸ دهگان داشته باشد.' },
    { id: 'seed-persian-1', title: 'تمرین هم‌معنی و متضاد واژه‌ها', subject: 'فارسی', description: 'مرور واژه‌های هم‌معنی و متضاد با چند تمرین کوتاه.', createdAt: '2026-12-02', demoContent: 'تمرین فارسی چهارم\n\n۱) برای واژه‌های شجاع، آرام و زیبا یک هم‌معنی بنویس.\n۲) متضاد روشن، آغاز و نزدیک را بنویس.\n۳) با یکی از واژه‌ها جمله بساز.' },
    { id: 'seed-math-2', title: 'مرور ضرب و تقسیم', subject: 'ریاضی', description: 'چند پرسش برای مرور ضرب و تقسیم و حل مسئله.', createdAt: '2026-12-03', demoContent: 'تمرین ریاضی چهارم\n\n۱) ۷ × ۸ = ؟\n۲) ۹۶ ÷ ۸ = ؟\n۳) اگر ۶ بسته مداد و در هر بسته ۱۲ مداد باشد، چند مداد داریم؟' },
    { id: 'seed-persian-2', title: 'کارگاه جمله‌سازی و املا', subject: 'فارسی', description: 'تمرین جمله‌سازی، نشانه‌گذاری و درست‌نویسی.', createdAt: '2026-12-04', demoContent: 'کارگاه فارسی چهارم\n\n۱) با واژه‌های دوستی، تلاش و دانایی جمله بساز.\n۲) در یک بند سه‌جمله‌ای، از نشانه‌های نقطه و ویرگول استفاده کن.\n۳) یک بار متن خود را با دقت بازخوانی کن.' }
  ];

  function initialStore() {
    return { resources: starterResources, videos: [], assignments: [], students: [], submissions: [], messages: [] };
  }
  function readStore() {
    try {
      const saved = localStorage.getItem(STORE_KEY);
      if (!saved) return initialStore();
      const parsed = JSON.parse(saved);
      const base = initialStore();
      return { ...base, ...parsed, resources: Array.isArray(parsed.resources) ? parsed.resources : base.resources,
        videos: Array.isArray(parsed.videos) ? parsed.videos : [], assignments: Array.isArray(parsed.assignments) ? parsed.assignments : [],
        students: Array.isArray(parsed.students) ? parsed.students : [], submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
        messages: Array.isArray(parsed.messages) ? parsed.messages : [] };
    } catch (error) {
      console.warn('ذخیره محلی قابل خواندن نیست:', error);
      return initialStore();
    }
  }
  let store = readStore();
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); return true; }
    catch (error) { notify('فضای ذخیره مرورگر کافی نیست؛ فایل کوچک‌تری انتخاب کن.'); return false; }
  }
  function uid(prefix = 'item') { return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; }
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }
  function faDate(value) {
    if (!value) return 'تعیین نشده';
    const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
    if (Number.isNaN(date.getTime())) return escapeHTML(value);
    return new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  }
  let toastTimer;
  function notify(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2800);
  }
  function fileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      if (!file) return resolve(null);
      if (file.size > MAX_FILE_BYTES) return reject(new Error('حجم فایل باید کمتر از ۱٫۵ مگابایت باشد.'));
      const reader = new FileReader();
      reader.onload = () => resolve({ name: file.name, type: file.type || 'application/octet-stream', data: reader.result, size: file.size });
      reader.onerror = () => reject(new Error('خواندن فایل با مشکل روبه‌رو شد.'));
      reader.readAsDataURL(file);
    });
  }
  function downloadData(file, fallbackTitle) {
    if (file?.data) {
      const link = document.createElement('a'); link.href = file.data; link.download = file.name || 'class-file';
      document.body.appendChild(link); link.click(); link.remove(); return;
    }
    const resource = store.resources.find(item => item.id === fallbackTitle);
    const text = resource?.demoContent || 'باغ یادگیری | خانم فریدیان\n\nاین فایل نمونه برای نمایش قابلیت دانلود آماده شده است.';
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = `${(resource?.title || 'تمرین-باغ-یادگیری').replace(/[\\/:*?"<>|]/g, '-')}.txt`;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }
  function setYear() {
    const node = $('#currentYear');
    if (node) node.textContent = new Intl.NumberFormat('fa-IR').format(new Date().getFullYear());
  }

  // منوی همبرگری مشترک میان همه صفحه‌ها
  function setupDrawer() {
    const toggle = $('#menuToggle'), drawer = $('#menuDrawer'), backdrop = $('#drawerBackdrop'), close = $('#drawerClose');
    if (!toggle || !drawer || !backdrop) return;
    const open = () => { drawer.classList.add('is-open'); backdrop.classList.add('is-visible'); toggle.classList.add('is-open'); toggle.setAttribute('aria-expanded', 'true'); drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; };
    const shut = () => { drawer.classList.remove('is-open'); backdrop.classList.remove('is-visible'); toggle.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); drawer.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; };
    toggle.addEventListener('click', () => drawer.classList.contains('is-open') ? shut() : open());
    close?.addEventListener('click', shut);
    backdrop.addEventListener('click', shut);
    drawer.addEventListener('click', event => { if (event.target.closest('a')) shut(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') shut(); });
  }

  // کتابخانه جزوه‌ها
  function resourceCard(item, compact = false) {
    const subjectClass = item.subject === 'ریاضی' ? 'math' : 'persian';
    const icon = item.subject === 'ریاضی' ? '➗' : '📖';
    return `<article class="${compact ? 'resource-mini-card' : 'resource-card'}">
      <div class="resource-card-top"><span class="file-type-icon">${icon}</span><span class="resource-badge">${escapeHTML(item.subject || 'آموزشی')}</span></div>
      <h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.description || 'منبع آموزشی کلاس چهارم')}</p>
      <div class="resource-meta"><span>پایه چهارم</span><span>${faDate(item.createdAt)}</span></div>
      <button class="resource-action" type="button" data-download-resource="${escapeHTML(item.id)}">دریافت جزوه <span>↓</span></button>
    </article>`;
  }
  function renderResources(containerId = 'resourceGrid', filter = 'all', search = '') {
    const container = $(`#${containerId}`); if (!container) return;
    const normalized = search.trim().toLocaleLowerCase('fa');
    const list = store.resources.filter(item => (filter === 'all' || item.subject === filter) && (!normalized || `${item.title} ${item.description} ${item.subject}`.toLocaleLowerCase('fa').includes(normalized)));
    if (containerId === 'resourceGrid') {
      const count = $('#resourceCount'); if (count) count.textContent = `${new Intl.NumberFormat('fa-IR').format(list.length)} منبع`;
    }
    container.innerHTML = list.length ? list.map(item => resourceCard(item, containerId === 'homeResources')).join('') : '<div class="resource-empty">موردی پیدا نشد. عبارت دیگری جست‌وجو کن.</div>';
  }
  function initResources() {
    if ($('#resourceGrid')) {
      let filter = 'all';
      const hash = location.hash;
      if (hash === '#math') filter = 'ریاضی'; if (hash === '#persian') filter = 'فارسی';
      $$('.filter-chip').forEach(button => button.classList.toggle('is-active', button.dataset.filter === filter));
      renderResources('resourceGrid', filter, '');
      $('#resourceFilters')?.addEventListener('click', event => {
        const button = event.target.closest('[data-filter]'); if (!button) return;
        filter = button.dataset.filter; $$('.filter-chip').forEach(item => item.classList.toggle('is-active', item === button));
        renderResources('resourceGrid', filter, $('#resourceSearch')?.value || '');
      });
      $('#resourceSearch')?.addEventListener('input', event => renderResources('resourceGrid', filter, event.target.value));
    }
    renderResources('homeResources', 'all', '');
  }

  // ویدیوهای آپارات: فقط دامنه و مسیرهای مجاز پذیرفته می‌شوند.
  function safeAparatEmbed(input) {
    if (!input) return null;
    let raw = input.trim();
    const iframeSrc = raw.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (iframeSrc) raw = iframeSrc[1];
    if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
    let url;
    try { url = new URL(raw); } catch { return null; }
    if (!/(^|\.)aparat\.com$/i.test(url.hostname)) return null;
    const path = url.pathname;
    if (/\/video\/video\/embed\/videohash\/[a-zA-Z0-9_-]+/.test(path)) return `${url.origin}${path}`;
    let match = path.match(/\/v\/([a-zA-Z0-9_-]+)/) || path.match(/\/video\/([a-zA-Z0-9_-]+)\/?$/);
    if (!match) return null;
    return `https://www.aparat.com/video/video/embed/videohash/${match[1]}`;
  }
  function renderVideos() {
    const grid = $('#videoGrid'); if (!grid) return;
    const empty = $('#videoEmpty');
    if (!store.videos.length) { grid.innerHTML = ''; if (empty) empty.hidden = false; return; }
    if (empty) empty.hidden = true;
    grid.innerHTML = store.videos.map(video => `<article class="video-card"><div class="video-frame"><iframe src="${escapeHTML(video.embed)}" title="${escapeHTML(video.title)}" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><div class="video-info"><h3>${escapeHTML(video.title)}</h3><p>${escapeHTML(video.description || 'ویدیوی آموزشی پایه چهارم')}</p></div></article>`).join('');
  }

  // بازی‌ها و آزمون‌های کوتاه
  const gameSets = {
    math: { title: 'شکارچی جواب‌ها', questions: [
      { q: '۷ × ۶ = ؟', options: ['۳۶', '۴۲', '۴۸'], answer: '۴۲', explain: '۷ گروه ۶تایی برابر با ۴۲ می‌شود.' },
      { q: '۳۵ + ۲۷ = ؟', options: ['۵۲', '۶۲', '۶۴'], answer: '۶۲', explain: '۳۵ + ۲۰ می‌شود ۵۵ و با ۷ می‌شود ۶۲.' },
      { q: '۹۰ − ۳۸ = ؟', options: ['۵۲', '۵۸', '۶۲'], answer: '۵۲', explain: '۹۰ منهای ۳۰ می‌شود ۶۰ و منهای ۸ می‌شود ۵۲.' },
      { q: 'یک‌چهارمِ ۲۰ چند است؟', options: ['۴', '۵', '۱۰'], answer: '۵', explain: '۲۰ را به ۴ قسمت مساوی تقسیم می‌کنیم؛ هر قسمت ۵ است.' }
    ]},
    persian: { title: 'واژه‌یاب دانا', questions: [
      { q: 'هم‌معنی «شاد» کدام است؟', options: ['غمگین', 'خوشحال', 'خسته'], answer: 'خوشحال', explain: 'شاد و خوشحال هم‌معنی هستند.' },
      { q: 'متضاد «آغاز» چیست؟', options: ['شروع', 'پایان', 'ادامه'], answer: 'پایان', explain: 'آغاز یعنی شروع و متضاد آن پایان است.' },
      { q: 'کدام واژه درست نوشته شده است؟', options: ['مسعول', 'مسئول', 'مسوولل'], answer: 'مسئول', explain: 'املای درست این واژه «مسئول» است.' },
      { q: 'هم‌معنی «کوشش» کدام است؟', options: ['تلاش', 'استراحت', 'نگرانی'], answer: 'تلاش', explain: 'کوشش و تلاش معنای یکسانی دارند.' }
    ]},
    quiz: { title: 'ستاره‌ی دانایی', questions: [
      { q: 'کدام عدد بر ۲ بخش‌پذیر است؟', options: ['۳۵', '۴۸', '۵۷'], answer: '۴۸', explain: 'عددهای زوج بر ۲ بخش‌پذیرند؛ ۴۸ عددی زوج است.' },
      { q: 'مفرد «کتاب‌ها» چیست؟', options: ['کتاب', 'کتابی', 'کتابچه'], answer: 'کتاب', explain: 'پسوند «ها» نشانه جمع است؛ با برداشتن آن «کتاب» می‌ماند.' },
      { q: 'حاصل ۸ × ۹ کدام است؟', options: ['۶۳', '۷۲', '۸۱'], answer: '۷۲', explain: '۸ ضربدر ۹ برابر با ۷۲ است.' }
    ]}
  };
  function startGame(kind) {
    const stage = $('#gameStage'); if (!stage) return;
    const game = gameSets[kind] || gameSets.quiz;
    let index = 0, score = 0, locked = false;
    function draw() {
      if (index >= game.questions.length) {
        stage.innerHTML = `<div class="stage-head"><h3>${escapeHTML(game.title)}</h3><span class="stage-count">پایان بازی</span></div><div class="stage-question">${new Intl.NumberFormat('fa-IR').format(score)} از ${new Intl.NumberFormat('fa-IR').format(game.questions.length)} پاسخ درست! 🏅</div><p class="stage-feedback">${score === game.questions.length ? 'فوق‌العاده بود! همه پاسخ‌ها درست بودند.' : 'آفرین به تلاشت! با تمرین بیشتر قوی‌تر می‌شوی.'}</p><div style="text-align:center;margin-top:12px"><button class="btn btn-primary" type="button" id="gameReplay">بازی دوباره</button></div>`;
        $('#gameReplay')?.addEventListener('click', () => startGame(kind)); return;
      }
      locked = false; const item = game.questions[index];
      const progress = Math.round(index / game.questions.length * 100);
      stage.innerHTML = `<div class="stage-head"><h3>${escapeHTML(game.title)}</h3><span class="stage-count">پرسش ${new Intl.NumberFormat('fa-IR').format(index + 1)} از ${new Intl.NumberFormat('fa-IR').format(game.questions.length)}</span></div><div class="stage-progress"><span style="width:${progress}%"></span></div><div class="stage-question">${escapeHTML(item.q)}</div><div class="stage-options">${item.options.map(option => `<button class="stage-option" type="button" data-game-answer="${escapeHTML(option)}">${escapeHTML(option)}</button>`).join('')}</div><div class="stage-feedback" id="stageFeedback"></div>`;
      $$('[data-game-answer]', stage).forEach(button => button.addEventListener('click', () => {
        if (locked) return; locked = true;
        const correct = button.dataset.gameAnswer === item.answer; if (correct) score++;
        $$('[data-game-answer]', stage).forEach(option => { option.disabled = true; if (option.dataset.gameAnswer === item.answer) { option.style.borderColor = '#7ac2a4'; option.style.background = '#eff9f3'; } });
        const feedback = $('#stageFeedback'); feedback.textContent = `${correct ? 'آفرین! ' : `پاسخ درست «${item.answer}» است. `}${item.explain}`;
        const next = document.createElement('button'); next.className = 'btn btn-soft'; next.type = 'button'; next.textContent = index === game.questions.length - 1 ? 'دیدن نتیجه' : 'پرسش بعدی'; next.style.display = 'flex'; next.style.margin = '13px auto 0';
        next.addEventListener('click', () => { index++; draw(); }); stage.appendChild(next);
      }));
    }
    stage.hidden = false; draw(); stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // پنل دانش‌آموز
  function activeStudent() {
    const code = sessionStorage.getItem('baghStudentCode');
    return code ? store.students.find(student => student.code === code) : null;
  }
  function generateStudentCode() {
    let code;
    do { code = `BF-${Math.floor(100000 + Math.random() * 900000)}`; }
    while (store.students.some(student => student.code === code));
    return code;
  }
  function renderStudentDashboard() {
    const dash = $('#studentDashboard'); if (!dash) return;
    const student = activeStudent();
    if (!student) { dash.hidden = true; $('#studentLoginForm')?.removeAttribute('hidden'); $('#studentRegisterForm')?.setAttribute('hidden', ''); return; }
    $('#studentLoginForm')?.setAttribute('hidden', ''); $('#studentRegisterForm')?.setAttribute('hidden', ''); dash.hidden = false;
    const studentSubs = store.submissions.filter(sub => sub.studentCode === student.code);
    const tasks = store.assignments;
    dash.innerHTML = `<div class="student-dash-head"><div><h3>سلام ${escapeHTML(student.name)} 🌟</h3><p>کد دانش‌آموزی: ${escapeHTML(student.code)} · ${escapeHTML(student.className)}</p></div><button class="mini-action" type="button" id="studentLogout">خروج</button></div><div class="assignment-list">${tasks.length ? tasks.map(task => {
      const submission = studentSubs.find(sub => sub.assignmentId === task.id);
      return `<article class="assignment-card"><h4>${escapeHTML(task.title)} ${submission ? '✓' : '📌'}</h4><p>${escapeHTML(task.description)}</p><div class="assignment-meta">${escapeHTML(task.subject)} · مهلت: ${faDate(task.dueDate)}</div>${submission ? `<div class="submission-status">${submission.feedback ? `بازخورد معلم: ${escapeHTML(submission.feedback)}` : submission.reviewed ? 'پاسخ شما بررسی شده است.' : 'پاسخ ثبت شد؛ در انتظار بررسی معلم.'}</div>${submission.file?.name ? `<p class="assignment-meta">فایل پیوست‌شده: ${escapeHTML(submission.file.name)}</p>` : ''}` : `<form class="portal-submit" data-submit-assignment="${escapeHTML(task.id)}"><label>پاسخت را بنویس یا فایل تمرینت را پیوست کن</label><textarea name="answer" rows="3" maxlength="1800" placeholder="پاسخ من..."></textarea><input type="file" name="attachment" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"><button class="btn btn-primary btn-small" type="submit">ارسال تکلیف</button><small class="form-note">حداکثر حجم فایل: ۱٫۵ مگابایت</small></form>`}</article>`;
    }).join('') : '<div class="admin-empty">هنوز تکلیفی ثبت نشده است. به‌زودی تکالیف تازه اینجا قرار می‌گیرند.</div>'}</div><div class="submission-status">تعداد پاسخ‌های ارسال‌شده: ${new Intl.NumberFormat('fa-IR').format(studentSubs.length)}</div>`;
  }
  function initStudentPage() {
    if (!$('#studentLoginForm')) return;
    renderStudentDashboard();
    $$('[data-student-tab]').forEach(tab => tab.addEventListener('click', () => {
      $$('[data-student-tab]').forEach(item => item.classList.toggle('is-active', item === tab));
      $('#studentLoginForm').hidden = tab.dataset.studentTab !== 'login';
      $('#studentRegisterForm').hidden = tab.dataset.studentTab !== 'register';
      $('#studentDashboard').hidden = true;
    }));
  }

  // پنل معلم و ابزارهای مدیریت
  function isTeacherLoggedIn() { return sessionStorage.getItem('baghTeacherSession') === 'active'; }
  function renderAdminStats() {
    const target = $('#dashboardStats'); if (!target) return;
    const stats = [ ['جزوه‌ها', store.resources.length], ['ویدیوها', store.videos.length], ['دانش‌آموزان', store.students.length], ['پاسخ‌های ثبت‌شده', store.submissions.length] ];
    target.innerHTML = stats.map(([label, count]) => `<div class="stat-card"><span>${label}</span><b>${new Intl.NumberFormat('fa-IR').format(count)}</b></div>`).join('');
  }
  function adminPanelHead(title, description) { return `<div class="admin-panel-head"><div><h3>${title}</h3><p>${description}</p></div></div>`; }
  function adminEmpty(text) { return `<div class="admin-empty">${text}</div>`; }
  function renderAdminTab(tabName = 'overview') {
    const target = $('#adminContent'); if (!target) return;
    $$('.dashboard-tab').forEach(button => button.classList.toggle('is-active', button.dataset.adminTab === tabName));
    renderAdminStats();
    if (tabName === 'overview') {
      const recent = [...store.assignments].slice(0, 4);
      target.innerHTML = `${adminPanelHead('نمای کلی کلاس', 'وضعیت کلی محتوای آموزشی و آخرین تکالیف ثبت‌شده')}<div class="dashboard-stats"><div class="stat-card"><span>تکالیف فعال</span><b>${new Intl.NumberFormat('fa-IR').format(store.assignments.length)}</b></div><div class="stat-card"><span>پیام‌های دریافتی</span><b>${new Intl.NumberFormat('fa-IR').format(store.messages.length)}</b></div></div><h4 style="font-size:12px;color:var(--navy)">آخرین تکالیف</h4><div class="admin-list">${recent.length ? recent.map(task => `<div class="admin-list-item"><div><h4>${escapeHTML(task.title)}</h4><p>${escapeHTML(task.subject)} · مهلت ${faDate(task.dueDate)}</p></div></div>`).join('') : adminEmpty('هنوز تکلیفی تعریف نشده است.')}</div>`;
    } else if (tabName === 'resources') {
      target.innerHTML = `${adminPanelHead('مدیریت جزوه‌ها', 'فایل آموزشی را اضافه کن تا در کتابخانه دانش‌آموزان نمایش داده شود.')}<form class="admin-form" id="adminResourceForm"><div><label for="adminResourceTitle">عنوان جزوه</label><input id="adminResourceTitle" name="title" required maxlength="90" placeholder="مثلاً تمرین کسرها"></div><div><label for="adminResourceSubject">درس</label><select id="adminResourceSubject" name="subject"><option>ریاضی</option><option>فارسی</option></select></div><div class="field-full"><label for="adminResourceDescription">توضیح کوتاه</label><input id="adminResourceDescription" name="description" maxlength="180" placeholder="توضیح درباره محتوای جزوه"></div><div class="field-full"><label for="adminResourceFile">انتخاب فایل (اختیاری)</label><input id="adminResourceFile" name="file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.txt"></div><div class="field-full"><small class="form-note" style="text-align:right">برای نمونه محلی، حجم فایل حداکثر ۱٫۵ مگابایت باشد. در نسخه نهایی فایل‌ها باید روی فضای ذخیره‌سازی سرور قرار بگیرند.</small></div><button class="btn btn-primary btn-small" type="submit">افزودن جزوه +</button></form><div class="admin-list">${store.resources.length ? store.resources.map(item => `<div class="admin-list-item"><div><h4>${escapeHTML(item.title)}</h4><p>${escapeHTML(item.subject)} · ${item.file?.name ? escapeHTML(item.file.name) : 'جزوه نمونه داخلی'}</p></div><div class="admin-item-actions"><button class="mini-action" data-download-resource="${escapeHTML(item.id)}" type="button">دانلود</button><button class="mini-action danger" data-delete-resource="${escapeHTML(item.id)}" type="button">حذف</button></div></div>`).join('') : adminEmpty('هنوز جزوه‌ای ثبت نشده است.')}</div>`;
    } else if (tabName === 'videos') {
      target.innerHTML = `${adminPanelHead('مدیریت ویدیوها', 'لینک ویدیوی آپارات یا نشانی Embed آن را وارد کن.')}<form class="admin-form" id="adminVideoForm"><div><label for="adminVideoTitle">عنوان ویدیو</label><input id="adminVideoTitle" name="title" required maxlength="90" placeholder="مثلاً آموزش ضرب چندرقمی"></div><div><label for="adminVideoUrl">لینک یا کد Embed آپارات</label><input id="adminVideoUrl" name="url" required placeholder="https://www.aparat.com/v/..."></div><div class="field-full"><label for="adminVideoDescription">توضیح کوتاه (اختیاری)</label><input id="adminVideoDescription" name="description" maxlength="180" placeholder="موضوع ویدیو"></div><button class="btn btn-primary btn-small" type="submit">افزودن ویدیو +</button></form><div class="admin-list">${store.videos.length ? store.videos.map(video => `<div class="admin-list-item"><div><h4>${escapeHTML(video.title)}</h4><p>${escapeHTML(video.description || 'ویدیوی آپارات')}</p></div><div class="admin-item-actions"><button class="mini-action danger" data-delete-video="${escapeHTML(video.id)}" type="button">حذف</button></div></div>`).join('') : adminEmpty('هنوز ویدیویی اضافه نشده است.')}</div>`;
    } else if (tabName === 'assignments') {
      target.innerHTML = `${adminPanelHead('تعریف تکلیف جدید', 'تکلیف ثبت‌شده در پنل همه دانش‌آموزان نمایش داده می‌شود.')}<form class="admin-form" id="adminAssignmentForm"><div><label for="adminTaskTitle">عنوان تکلیف</label><input id="adminTaskTitle" name="title" required maxlength="90" placeholder="مثلاً حل تمرین صفحه ۴۲"></div><div><label for="adminTaskSubject">درس</label><select id="adminTaskSubject" name="subject"><option>ریاضی</option><option>فارسی</option></select></div><div class="field-full"><label for="adminTaskDescription">دستور انجام تکلیف</label><textarea id="adminTaskDescription" name="description" required maxlength="600" placeholder="توضیح تکلیف را بنویس..."></textarea></div><div><label for="adminTaskDue">مهلت تحویل</label><input id="adminTaskDue" name="dueDate" type="date" required></div><button class="btn btn-primary btn-small" type="submit">ثبت تکلیف +</button></form><div class="admin-list">${store.assignments.length ? store.assignments.map(task => `<div class="admin-list-item"><div><h4>${escapeHTML(task.title)}</h4><p>${escapeHTML(task.subject)} · مهلت ${faDate(task.dueDate)} · ${escapeHTML(task.description)}</p></div><div class="admin-item-actions"><button class="mini-action danger" type="button" data-delete-assignment="${escapeHTML(task.id)}">حذف</button></div></div>`).join('') : adminEmpty('هنوز تکلیفی ثبت نشده است.')}</div>`;
    } else if (tabName === 'students') {
      target.innerHTML = `${adminPanelHead('فهرست دانش‌آموزان', 'دانش‌آموزانی که در همین مرورگر ثبت‌نام کرده‌اند.')}<div class="admin-list">${store.students.length ? store.students.map(student => `<div class="admin-list-item"><div><h4>${escapeHTML(student.name)}</h4><p>${escapeHTML(student.className)} · کد: <b>${escapeHTML(student.code)}</b></p></div><div class="admin-item-actions"><span class="resource-badge">${new Intl.NumberFormat('fa-IR').format(store.submissions.filter(sub => sub.studentCode === student.code).length)} پاسخ</span></div></div>`).join('') : adminEmpty('هنوز دانش‌آموزی ثبت‌نام نکرده است.')}</div>`;
    } else if (tabName === 'submissions') {
      target.innerHTML = `${adminPanelHead('پاسخ‌های دانش‌آموزان', 'پاسخ را بخوان، در صورت نیاز فایل را دریافت کن و بازخورد بده.')}<div class="admin-list">${store.submissions.length ? [...store.submissions].reverse().map(sub => { const student = store.students.find(row => row.code === sub.studentCode); const task = store.assignments.find(row => row.id === sub.assignmentId); return `<article class="submission-admin-card"><h4>${escapeHTML(task?.title || 'تکلیف حذف‌شده')}</h4><p>دانش‌آموز: ${escapeHTML(student?.name || sub.studentCode)} · ${faDate(sub.submittedAt)}</p><p>پاسخ: ${escapeHTML(sub.answer || 'پاسخ نوشتاری ثبت نشده است.')}</p>${sub.file?.name ? `<p>فایل: ${escapeHTML(sub.file.name)} <button class="mini-action" type="button" data-download-submission="${escapeHTML(sub.id)}">دریافت فایل</button></p>` : ''}<form class="feedback-form" data-feedback-form="${escapeHTML(sub.id)}"><input name="feedback" maxlength="250" value="${escapeHTML(sub.feedback || '')}" placeholder="بازخورد کوتاه برای دانش‌آموز..."><button type="submit">ثبت بازخورد</button></form></article>`; }).join('') : adminEmpty('هنوز پاسخی از دانش‌آموزان دریافت نشده است.')}</div>`;
    } else if (tabName === 'messages') {
      target.innerHTML = `${adminPanelHead('پیام‌های دریافتی', 'پیام‌های ثبت‌شده از طریق فرم تماس سایت.')}<div class="admin-list">${store.messages.length ? [...store.messages].reverse().map(message => `<article class="message-admin-card"><h4>${escapeHTML(message.subject)}</h4><small>${escapeHTML(message.name)} · ${escapeHTML(message.role)} · ${faDate(message.createdAt)}</small><p>${escapeHTML(message.message)}</p></article>`).join('') : adminEmpty('پیامی ثبت نشده است.')}</div>`;
    }
  }
  function initTeacherPage() {
    if (!$('#teacherLoginForm')) return;
    const loginCard = $('#teacherLoginCard'), dashboard = $('#teacherDashboard');
    function updateView() { const logged = isTeacherLoggedIn(); loginCard.hidden = logged; dashboard.hidden = !logged; if (logged) renderAdminTab('overview'); }
    updateView();
    $('#teacherLoginForm').addEventListener('submit', event => {
      event.preventDefault();
      const username = $('#teacherUsername').value.trim(); const password = $('#teacherPassword').value;
      if (username === TEACHER_USERNAME && password === TEACHER_PASSWORD) { sessionStorage.setItem('baghTeacherSession', 'active'); event.target.reset(); updateView(); notify('با موفقیت وارد پنل معلم شدید.'); }
      else notify('نام کاربری یا رمز عبور درست نیست.');
    });
    $('#teacherLogout')?.addEventListener('click', () => { sessionStorage.removeItem('baghTeacherSession'); updateView(); notify('از پنل معلم خارج شدید.'); });
    $$('.dashboard-sidebar').forEach(sidebar => sidebar.addEventListener('click', event => { const button = event.target.closest('[data-admin-tab]'); if (button) renderAdminTab(button.dataset.adminTab); }));
  }

  // فرم‌ها و عملیات‌های پویا
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (form.id === 'studentLoginForm') {
      event.preventDefault();
      const code = $('#studentCode').value.trim().toUpperCase();
      const student = store.students.find(item => item.code.toUpperCase() === code);
      if (!student) { notify('این کد پیدا نشد؛ ابتدا ثبت‌نام کن یا کد را بررسی کن.'); return; }
      sessionStorage.setItem('baghStudentCode', student.code); renderStudentDashboard(); notify(`خوش آمدی ${student.name}!`); return;
    }
    if (form.id === 'studentRegisterForm') {
      event.preventDefault();
      const name = $('#studentName').value.trim(); const className = $('#studentClass').value;
      if (!name || !className) { notify('نام و کلاس را کامل وارد کن.'); return; }
      const student = { id: uid('student'), name, className, code: generateStudentCode(), createdAt: new Date().toISOString() };
      store.students.push(student);
      if (!saveStore()) { store.students = store.students.filter(item => item.id !== student.id); return; }
      sessionStorage.setItem('baghStudentCode', student.code);
      const dash = $('#studentDashboard'); dash.hidden = false; $('#studentLoginForm').hidden = true; $('#studentRegisterForm').hidden = true;
      dash.innerHTML = `<div class="student-dash-head"><div><h3>ثبت‌نامت انجام شد، ${escapeHTML(student.name)}! 🎉</h3><p>این کد را برای ورودهای بعدی یادداشت کن.</p></div></div><div class="code-reveal"><small>کد اختصاصی دانش‌آموزی شما</small><b>${escapeHTML(student.code)}</b></div><p class="form-note">با این کد می‌توانی از همین مرورگر وارد پنل شوی. برای استفاده در چند دستگاه، سامانه باید به سرور متصل شود.</p><button class="btn btn-primary btn-block" id="continueToStudentPanel" type="button">رفتن به پنل من</button>`;
      $('#continueToStudentPanel')?.addEventListener('click', renderStudentDashboard);
      form.reset(); notify('ثبت‌نام با موفقیت انجام شد.'); return;
    }
    if (form.matches('[data-submit-assignment]')) {
      event.preventDefault(); const student = activeStudent(); if (!student) { notify('ابتدا وارد حساب دانش‌آموزی شو.'); return; }
      const assignmentId = form.dataset.submitAssignment;
      const already = store.submissions.some(sub => sub.assignmentId === assignmentId && sub.studentCode === student.code);
      if (already) { notify('این تکلیف قبلاً ارسال شده است.'); return; }
      const answer = form.elements.answer.value.trim(); const inputFile = form.elements.attachment;
      if (!answer && !inputFile.files.length) { notify('پاسخ بنویس یا یک فایل پیوست کن.'); return; }
      try {
        const file = await fileAsDataURL(inputFile.files[0]);
        store.submissions.push({ id: uid('submission'), assignmentId, studentCode: student.code, answer, file, submittedAt: new Date().toISOString(), reviewed: false, feedback: '' });
        if (saveStore()) { renderStudentDashboard(); notify('پاسخت برای خانم فریدیان ثبت شد.'); }
      } catch (error) { notify(error.message); }
      return;
    }
    if (form.id === 'adminResourceForm') {
      event.preventDefault();
      try {
        const file = await fileAsDataURL($('#adminResourceFile').files[0]);
        store.resources.unshift({ id: uid('resource'), title: $('#adminResourceTitle').value.trim(), subject: $('#adminResourceSubject').value, description: $('#adminResourceDescription').value.trim(), file, createdAt: new Date().toISOString() });
        if (saveStore()) { renderAdminTab('resources'); notify('جزوه به کتابخانه اضافه شد.'); }
      } catch (error) { notify(error.message); }
      return;
    }
    if (form.id === 'adminVideoForm') {
      event.preventDefault();
      const embed = safeAparatEmbed($('#adminVideoUrl').value);
      if (!embed) { notify('لینک معتبر آپارات یا کد Embed آپارات وارد کن.'); return; }
      store.videos.unshift({ id: uid('video'), title: $('#adminVideoTitle').value.trim(), description: $('#adminVideoDescription').value.trim(), embed, createdAt: new Date().toISOString() });
      if (saveStore()) { renderAdminTab('videos'); notify('ویدیو به بخش آموزشی اضافه شد.'); }
      return;
    }
    if (form.id === 'adminAssignmentForm') {
      event.preventDefault();
      store.assignments.unshift({ id: uid('task'), title: $('#adminTaskTitle').value.trim(), subject: $('#adminTaskSubject').value, description: $('#adminTaskDescription').value.trim(), dueDate: $('#adminTaskDue').value, createdAt: new Date().toISOString() });
      if (saveStore()) { renderAdminTab('assignments'); notify('تکلیف برای دانش‌آموزان ثبت شد.'); }
      return;
    }
    if (form.matches('[data-feedback-form]')) {
      event.preventDefault(); const item = store.submissions.find(sub => sub.id === form.dataset.feedbackForm);
      if (!item) return;
      item.feedback = form.elements.feedback.value.trim(); item.reviewed = true;
      if (saveStore()) { renderAdminTab('submissions'); notify('بازخورد برای دانش‌آموز ثبت شد.'); }
      return;
    }
    if (form.id === 'contactForm') {
      event.preventDefault();
      store.messages.push({ id: uid('message'), name: $('#contactName').value.trim(), role: $('#contactRole').value, subject: $('#contactSubject').value.trim(), message: $('#contactMessage').value.trim(), createdAt: new Date().toISOString() });
      if (saveStore()) { form.reset(); notify('پیامت ثبت شد. سپاس از اینکه با ما در ارتباطی.'); }
    }
  });

  document.addEventListener('click', event => {
    const download = event.target.closest('[data-download-resource]');
    if (download) { const resource = store.resources.find(item => item.id === download.dataset.downloadResource); if (resource) downloadData(resource.file, resource.id); }
    const game = event.target.closest('[data-game]'); if (game) startGame(game.dataset.game);
    const logout = event.target.closest('#studentLogout'); if (logout) { sessionStorage.removeItem('baghStudentCode'); renderStudentDashboard(); notify('از پنل دانش‌آموز خارج شدی.'); }
    const deleteResource = event.target.closest('[data-delete-resource]');
    if (deleteResource) { store.resources = store.resources.filter(item => item.id !== deleteResource.dataset.deleteResource); if (saveStore()) { renderAdminTab('resources'); notify('جزوه حذف شد.'); } }
    const deleteVideo = event.target.closest('[data-delete-video]');
    if (deleteVideo) { store.videos = store.videos.filter(item => item.id !== deleteVideo.dataset.deleteVideo); if (saveStore()) { renderAdminTab('videos'); notify('ویدیو حذف شد.'); } }
    const deleteAssignment = event.target.closest('[data-delete-assignment]');
    if (deleteAssignment) { const id = deleteAssignment.dataset.deleteAssignment; store.assignments = store.assignments.filter(item => item.id !== id); if (saveStore()) { renderAdminTab('assignments'); notify('تکلیف حذف شد.'); } }
    const downloadSubmission = event.target.closest('[data-download-submission]');
    if (downloadSubmission) { const sub = store.submissions.find(item => item.id === downloadSubmission.dataset.downloadSubmission); if (sub?.file) downloadData(sub.file, sub.file.name); }
  });

  // آماده‌سازی صفحه جاری
  document.addEventListener('DOMContentLoaded', () => {
    setYear(); setupDrawer(); initResources(); renderVideos(); initStudentPage(); initTeacherPage();
    if ($('#gameStage')) $$('.game-start').forEach(button => button.addEventListener('click', () => startGame(button.dataset.game)));
  });
})();
