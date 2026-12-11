
/**
 * LIVING AGENDA V2.0
 * PHASE 3.6A - LIVE AGENDA VIEWER
 * Read-only frontend data engine
 */

(() => {
  'use strict';

  const VERSION = '1.0';
  const PAGE_SIZE = 30;

  const viewer = {
    session: null,
    date: '',
    offset: 0,
    total: 0,
    hasMore: false,
    busy: false,
    generation: 0
  };

  const account =
    document.getElementById('account-section');

  const logoutButton =
    document.getElementById('logout');

  if (!account || !logoutButton) return;

  if (document.getElementById('agenda-viewer')) {
    return;
  }


  /* =====================================
     01. TEMPORARY STYLES
  ===================================== */

  const style = document.createElement('style');

  style.textContent = `
    #agenda-viewer {
      margin: 24px 0 12px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      text-align: left;
    }

    .av-eyebrow {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 1.5px;
      color: var(--muted);
    }

    .av-title {
      font-family: Outfit, sans-serif;
      font-size: 25px;
      font-weight: 700;
      margin: 5px 0 16px;
    }

    .av-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin: 14px 0;
    }

    .av-stat {
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 13px;
      min-width: 0;
    }

    .av-stat-label {
      font-size: 10px;
      color: var(--muted);
    }

    .av-number {
      font-family: Outfit, sans-serif;
      font-size: 28px;
      font-weight: 700;
      color: var(--green-light);
      margin-top: 4px;
    }

    .av-controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 10px 0;
    }

    .av-button,
    .av-date {
      border: 1px solid var(--border);
      background: #343b33;
      color: var(--text);
      border-radius: 9px;
      padding: 10px;
      min-height: 40px;
      font: inherit;
      font-size: 12px;
    }

    .av-button {
      flex: 1;
      cursor: pointer;
    }

    .av-button:disabled {
      opacity: .4;
    }

    .av-date {
      width: 100%;
      color-scheme: dark;
    }

    .av-card {
      background: #30372f;
      border: 1px solid var(--border);
      border-radius: 13px;
      padding: 15px;
      margin-bottom: 10px;
      overflow-wrap: anywhere;
    }

    .av-card-time {
      color: var(--green-light);
      font-family: Outfit, sans-serif;
      font-weight: 600;
      font-size: 15px;
      margin-bottom: 7px;
    }

    .av-card-title {
      font-size: 14px;
      font-weight: 700;
      line-height: 1.5;
    }

    .av-meta {
      font-size: 11px;
      color: var(--muted);
      line-height: 1.7;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      margin-top: 6px;
    }

    .av-status {
      padding: 12px 0;
      font-size: 12px;
      color: var(--muted);
      line-height: 1.6;
    }

    .av-error {
      color: var(--red);
    }

    .av-detail {
      margin-top: 12px;
      border-top: 1px solid var(--border);
      padding-top: 10px;
    }

    .av-attendance {
      display: inline-block;
      font-size: 10px;
      font-weight: 700;
      padding: 6px 8px;
      margin-top: 9px;
      border-radius: 6px;
      background: var(--green-dark);
      color: var(--green-light);
    }
  `;

  document.head.appendChild(style);


  /* =====================================
     02. DOM UTILITIES
  ===================================== */

  function element(tag, className, content) {
    const el = document.createElement(tag);

    if (className) {
      el.className = className;
    }

    if (content !== undefined) {
      el.textContent = String(content);
    }

    return el;
  }

  function button(label, handler) {
    const el = element(
      'button',
      'av-button',
      label
    );

    el.type = 'button';
    el.addEventListener('click', handler);

    return el;
  }

  function formatNumber(value) {
    return Number.isFinite(value)
      ? new Intl.NumberFormat('id-ID').format(value)
      : '-';
  }

  function safeText(value, fallback = '-') {
    return typeof value === 'string' &&
      value.trim()
      ? value.trim()
      : fallback;
  }

  function safeError(error) {
    const code = String(error?.message || '');

    return /^[A-Z0-9_]{1,80}$/.test(code)
      ? code
      : 'REQUEST_FAILED';
  }


  /* =====================================
     03. DATE ENGINE - ASIA/JAKARTA
  ===================================== */

  function todayKey() {
    const parts = new Intl.DateTimeFormat(
      'en-CA',
      {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }
    ).formatToParts(new Date());

    const get = type =>
      parts.find(p => p.type === type).value;

    return [
      get('year'),
      get('month'),
      get('day')
    ].join('-');
  }

  function shiftDate(date, amount) {
    const value = new Date(
      date + 'T00:00:00Z'
    );

    value.setUTCDate(
      value.getUTCDate() + amount
    );

    return value.toISOString().slice(0, 10);
  }

  function formatDate(date) {
    return new Intl.DateTimeFormat(
      'id-ID',
      {
        timeZone: 'Asia/Jakarta',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }
    ).format(
      new Date(date + 'T00:00:00Z')
    );
  }


  /* =====================================
     04. VIEW CONSTRUCTION
  ===================================== */

  const root = element('section');

  root.id = 'agenda-viewer';
  root.hidden = true;

  root.append(
    element(
      'div',
      'av-eyebrow',
      'LIVE DATA · READ ONLY'
    ),
    element(
      'div',
      'av-title',
      'Agenda Pimpinan'
    )
  );

  const dateInput = element(
    'input',
    'av-date'
  );

  dateInput.type = 'date';
  dateInput.setAttribute(
    'aria-label',
    'Pilih tanggal agenda'
  );

  root.appendChild(dateInput);

  const controls = element(
    'div',
    'av-controls'
  );

  const todayButton = button(
    'Hari Ini',
    () => selectDate(todayKey())
  );

  const tomorrowButton = button(
    'Besok',
    () => selectDate(
      shiftDate(todayKey(), 1)
    )
  );

  const refreshButton = button(
    'Refresh',
    () => loadAgenda(true)
  );

  controls.append(
    todayButton,
    tomorrowButton,
    refreshButton
  );

  root.appendChild(controls);

  function stat(label) {
    const box = element('div', 'av-stat');

    const number = element(
      'div',
      'av-number',
      '-'
    );

    box.append(
      element(
        'div',
        'av-stat-label',
        label
      ),
      number
    );

    return { box, number };
  }

  const stats = element('div', 'av-grid');

  const databaseStat = stat(
    'DATABASE AGENDA'
  );

  const selectedStat = stat(
    'AGENDA TERPILIH'
  );

  stats.append(
    databaseStat.box,
    selectedStat.box
  );

  root.appendChild(stats);

  const dateLabel = element(
    'div',
    'av-meta'
  );

  const status = element(
    'div',
    'av-status'
  );

  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const list = element('div');

  root.append(
    dateLabel,
    status,
    list
  );

  const pagination = element(
    'div',
    'av-controls'
  );

  const previousButton = button(
    'Sebelumnya',
    () => {
      if (viewer.busy) return;

      viewer.offset = Math.max(
        0,
        viewer.offset - PAGE_SIZE
      );

      loadAgenda(false);
    }
  );

  const nextButton = button(
    'Selanjutnya',
    () => {
      if (viewer.busy || !viewer.hasMore) {
        return;
      }

      viewer.offset += PAGE_SIZE;

      loadAgenda(false);
    }
  );

  pagination.append(
    previousButton,
    nextButton
  );

  root.appendChild(pagination);

  const footer = element(
    'div',
    'av-meta',
    'Living Agenda Data Engine V' +
      VERSION + ' · Asia/Jakarta'
  );

  root.appendChild(footer);

  logoutButton.before(root);


  /* =====================================
     05. SESSION LIFECYCLE
  ===================================== */

  function usableSession() {
    return Boolean(
      state.session &&
      state.session.expiresAt > nowSeconds() &&
      !account.hidden &&
      document.getElementById(
        'session-check-result'
      )?.textContent.trim() === 'PASS'
    );
  }

  function current(generation) {
    return (
      usableSession() &&
      viewer.session &&
      viewer.session.token ===
        state.session.token &&
      viewer.generation === generation
    );
  }

  function setStatus(message, error = false) {
    status.textContent = message;

    status.classList.toggle(
      'av-error',
      error
    );
  }

  function updateControls() {
    const blocked =
      viewer.busy ||
      state.busy ||
      !usableSession();

    [
      dateInput,
      todayButton,
      tomorrowButton,
      refreshButton
    ].forEach(el => {
      el.disabled = blocked;
    });

    previousButton.disabled =
      blocked || viewer.offset === 0;

    nextButton.disabled =
      blocked || !viewer.hasMore;

    root.querySelectorAll(
      '[data-av-detail]'
    ).forEach(el => {
      el.disabled =
        blocked ||
        el.dataset.identityReady !== 'true';
    });
  }

  function resetViewer() {
    viewer.generation++;

    viewer.session = null;
    viewer.busy = false;
    viewer.offset = 0;
    viewer.total = 0;
    viewer.hasMore = false;

    root.hidden = true;

    list.replaceChildren();

    databaseStat.number.textContent = '-';
    selectedStat.number.textContent = '-';
    dateLabel.textContent = '';
    dateInput.value = '';
    status.textContent = '';
  }

  function syncSession() {
    if (!usableSession()) {
      resetViewer();
      return;
    }

    root.hidden = false;

    if (state.busy) {
      updateControls();
      return;
    }

    if (
      !viewer.session ||
      viewer.session.token !==
        state.session.token
    ) {
      resetViewer();

      viewer.session = state.session;
      viewer.date = todayKey();

      root.hidden = false;

      dateInput.value = viewer.date;

      loadAgenda(true);

      return;
    }

    updateControls();
  }


  /* =====================================
     06. AUTHENTICATED READ CLIENT
  ===================================== */

  async function read(
    action,
    payload,
    generation
  ) {
    if (!current(generation)) {
      throw new Error('SESSION_EXPIRED');
    }

    const result = await api(action, {
      sessionToken: state.session.token,
      payload
    });

    if (!current(generation)) {
      throw new Error('SESSION_EXPIRED');
    }

    if (
      !result ||
      result.action !== action ||
      !result.data ||
      typeof result.data !== 'object'
    ) {
      throw new Error(
        'INVALID_READ_RESPONSE'
      );
    }

    return result.data;
  }

  function handleReadError(error, generation) {
    if (!current(generation)) return;

    const code = safeError(error);

    const authErrors = [
      'SESSION_NOT_FOUND',
      'SESSION_EXPIRED',
      'INVALID_SESSION_TOKEN',
      'ACCOUNT_NOT_AUTHORIZED',
      'SECURE_SESSION_REQUIRED',
      'INVALID_SESSION_ROLE'
    ];

    if (authErrors.includes(code)) {
      resetViewer();
      clearSession();

      const statusText =
        document.getElementById('status-text');

      if (statusText) {
        statusText.textContent =
          'Sesi tidak valid. Silakan login kembali.';
      }

      return;
    }

    setStatus(
      'Gagal membaca data: ' + code +
      '. Silakan tekan Refresh.',
      true
    );
  }


  /* =====================================
     07. AGENDA CARD
  ===================================== */

  function agendaTime(item) {
    if (item.timeUnknown) {
      return 'Waktu belum ditentukan';
    }

    if (item.multipleTimes) {
      const sessions = Array.isArray(item.sessions)
        ? item.sessions
            .map(s => s?.startTime)
            .filter(Boolean)
        : [];

      if (sessions.length) {
        return sessions.join(' / ');
      }
    }

    if (
      typeof item.timeLabel === 'string' &&
      item.timeLabel.trim()
    ) {
      return item.timeLabel;
    }

    const start = safeText(
      item.startTime,
      'Waktu belum ditentukan'
    );

    if (item.openEnded) {
      return start + ' - selesai';
    }

    if (item.endTime) {
      return start + ' - ' + item.endTime +
        (item.estimatedEnd ? ' (estimasi)' : '');
    }

    return start;
  }

  function renderAgenda(item) {
    const card = element(
      'article',
      'av-card'
    );

    card.append(
      element(
        'div',
        'av-card-time',
        agendaTime(item)
      ),
      element(
        'div',
        'av-card-title',
        safeText(
          item.title,
          'Judul tidak tersedia'
        )
      ),
      element(
        'div',
        'av-meta',
        'Lokasi: ' + safeText(
          item.location,
          'Belum ditentukan'
        )
      )
    );

    if (item.plannedAttendance === true) {
      card.appendChild(
        element(
          'span',
          'av-attendance',
          'KABIRO DIJADWALKAN HADIR'
        )
      );
    }

    const detail = element(
      'div',
      'av-detail'
    );

    detail.hidden = true;

    const detailButton = button(
      'Lihat Detail',
      () => loadDetail(
        item,
        detail,
        detailButton
      )
    );

    detailButton.dataset.avDetail = 'true';

    detailButton.dataset.identityReady =
      String(
        item.identityReady === true &&
        Boolean(item.agendaId)
      );

    detailButton.style.width = '100%';
    detailButton.style.marginTop = '12px';

    card.append(
      detailButton,
      detail
    );

    return card;
  }


  /* =====================================
     08. AGENDA DETAIL
  ===================================== */

  async function loadDetail(
    item,
    panel,
    detailButton
  ) {
    if (viewer.busy || state.busy) return;

    if (!panel.hidden) {
      panel.hidden = true;
      panel.replaceChildren();

      detailButton.textContent =
        'Lihat Detail';

      return;
    }

    if (!item.identityReady || !item.agendaId) {
      return;
    }

    const generation = viewer.generation;

    viewer.busy = true;

    updateControls();

    panel.hidden = false;

    panel.textContent =
      'Memuat detail agenda...';

    detailButton.textContent =
      'Tutup Detail';

    try {
      const result = await read(
        'READ_AGENDA_DETAIL',
        { agendaId: item.agendaId },
        generation
      );

      const agenda = result.agenda;

      if (
        !agenda ||
        agenda.agendaId !== item.agendaId
      ) {
        throw new Error(
          'IDENTITY_MISMATCH'
        );
      }

      panel.replaceChildren();

      const fields = [
        ['Instansi', agenda.instansi],
        ['Lokasi', agenda.location],
        ['Disposisi', agenda.disposisi],
        ['Pendamping', agenda.pendamping],
        ['Catatan', agenda.officialNote]
      ];

      fields.forEach(([label, value]) => {
        panel.appendChild(
          element(
            'div',
            'av-meta',
            label + ': ' + safeText(value)
          )
        );
      });

    } catch (error) {
      if (current(generation)) {
        panel.textContent =
          'Detail tidak dapat dimuat.';

        handleReadError(error, generation);
      }

    } finally {
      if (current(generation)) {
        viewer.busy = false;

        updateControls();
      }
    }
  }


  /* =====================================
     09. LOAD ACTUAL DATABASE
  ===================================== */

  async function loadAgenda(
    includeDashboard = true
  ) {
    if (
      !usableSession() ||
      viewer.busy ||
      state.busy
    ) return;

    const generation = ++viewer.generation;

    viewer.busy = true;

    list.replaceChildren();

    viewer.hasMore = false;

    selectedStat.number.textContent = '-';

    if (includeDashboard) {
      databaseStat.number.textContent = '-';
    }

    dateLabel.textContent =
      formatDate(viewer.date);

    setStatus('Memuat agenda aktual...');

    updateControls();

    try {
      if (includeDashboard) {
        const dashboard = await read(
          'READ_DASHBOARD',
          { date: viewer.date },
          generation
        );

        if (
          !Number.isInteger(
            dashboard.health?.totalAgenda
          )
        ) {
          throw new Error(
            'INVALID_DASHBOARD'
          );
        }

        databaseStat.number.textContent =
          formatNumber(
            dashboard.health.totalAgenda
          );
      }

      const result = await read(
        'READ_AGENDA',
        {
          startDate: viewer.date,
          endDate: viewer.date,
          offset: viewer.offset,
          limit: PAGE_SIZE
        },
        generation
      );

      if (
        !Array.isArray(result.agenda) ||
        !Number.isInteger(result.total) ||
        result.total < 0 ||
        result.returned !== result.agenda.length
      ) {
        throw new Error(
          'INVALID_AGENDA_RESPONSE'
        );
      }

      viewer.total = result.total;

      viewer.hasMore =
        result.hasMore === true;

      selectedStat.number.textContent =
        formatNumber(viewer.total);

      if (result.agenda.length === 0) {
        setStatus(
          'Tidak ada agenda pada halaman ini.'
        );

      } else {
        result.agenda.forEach(item => {
          list.appendChild(
            renderAgenda(item)
          );
        });

        setStatus(
          'Menampilkan ' +
          (viewer.offset + 1) +
          '-' +
          (
            viewer.offset +
            result.agenda.length
          ) +
          ' dari ' +
          viewer.total +
          ' agenda.'
        );
      }

    } catch (error) {
      if (current(generation)) {
        list.replaceChildren();

        viewer.hasMore = false;

        handleReadError(
          error,
          generation
        );
      }

    } finally {
      if (current(generation)) {
        viewer.busy = false;

        updateControls();
      }
    }
  }


  /* =====================================
     10. DATE SELECTION
  ===================================== */

  function selectDate(date) {
    if (
      viewer.busy ||
      state.busy ||
      !usableSession() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) return;

    viewer.date = date;
    viewer.offset = 0;

    dateInput.value = date;

    loadAgenda(true);
  }

  dateInput.addEventListener(
    'change',
    () => selectDate(dateInput.value)
  );


  /* =====================================
     11. AUTOMATIC SESSION INTEGRATION
  ===================================== */

  const observer = new MutationObserver(
    syncSession
  );

  observer.observe(account, {
    attributes: true,
    attributeFilter: ['hidden']
  });

  observer.observe(
    document.getElementById('check-session'),
    {
      attributes: true,
      attributeFilter: ['disabled']
    }
  );

  observer.observe(
    document.getElementById(
      'session-check-result'
    ),
    {
      childList: true,
      characterData: true,
      subtree: true
    }
  );

  window.addEventListener(
    'pagehide',
    resetViewer
  );

  syncSession();

})();
