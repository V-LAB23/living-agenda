/**
 * LIVING AGENDA V2.0
 * PHASE 3.7E.1
 * AGENDA EDITOR
 *
 * Authenticated add agenda form.
 * Actual database validation.
 * Production commit remains disabled.
 */

(() => {

  'use strict';

  const logoutButton =
    document.getElementById('logout');

  if (!logoutButton) return;

  if (
    document.getElementById('agenda-editor')
  ) return;


  /* ======================================
     01. STYLES
  ====================================== */

  const style = document.createElement('style');

  style.textContent = `

    #agenda-editor {
      margin: 20px 0;
      padding: 20px 0;
      border-top: 1px solid rgba(255,255,255,.12);
    }

    #agenda-editor summary {
      cursor: pointer;
      padding: 14px;
      border-radius: 10px;
      background: #3d4439;
      font-weight: 700;
      font-size: 14px;
    }

    #agenda-editor form {
      display: grid;
      gap: 14px;
      padding-top: 20px;
    }

    #agenda-editor fieldset {
      border: 0;
      padding: 0;
      margin: 0;
      min-width: 0;
      display: grid;
      gap: 14px;
    }

    #agenda-editor label {
      display: grid;
      gap: 7px;
      font-size: 12px;
      text-align: left;
    }

    #agenda-editor input:not([type="checkbox"]),
    #agenda-editor textarea {
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      padding: 12px;
      border: 1px solid #495146;
      border-radius: 9px;
      background: #30362d;
      color: #f3f5f0;
      font: inherit;
      color-scheme: dark;
    }

    #agenda-editor textarea {
      resize: vertical;
      min-height: 80px;
    }

    #agenda-editor input:focus,
    #agenda-editor textarea:focus {
      outline: 2px solid #a4e8be;
      outline-offset: 1px;
    }

    #agenda-editor .ae-time-grid {
      display: grid;
      grid-template-columns:
        repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    #agenda-editor .ae-checkbox {
      display: flex;
      gap: 10px;
      align-items: center;
    }

    #agenda-editor input[type="checkbox"] {
      accent-color: #a4e8be;
      width: 17px;
      height: 17px;
    }

    #agenda-editor button {
      width: 100%;
      padding: 14px;
      border: 0;
      border-radius: 10px;
      background: #a4e8be;
      color: #183a26;
      font-weight: 700;
      cursor: pointer;
    }

    #agenda-editor button:disabled {
      opacity: .5;
      cursor: not-allowed;
    }

    #agenda-editor .ae-caption {
      font-size: 10px;
      letter-spacing: 1.5px;
      opacity: .65;
      margin-bottom: 12px;
    }

    #agenda-editor .ae-note {
      font-size: 11px;
      line-height: 1.6;
      opacity: .65;
      text-align: center;
    }

    #agenda-editor-output {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      font-size: 12px;
      line-height: 1.7;
      padding: 14px;
      border-radius: 10px;
      background: rgba(0,0,0,.18);
      text-align: left;
    }

    @media(max-width: 340px) {
      #agenda-editor .ae-time-grid {
        grid-template-columns: 1fr;
      }
    }

  `;

  document.head.appendChild(style);


  /* ======================================
     02. FORM INTERFACE
  ====================================== */

  const panel =
    document.createElement('section');

  panel.id = 'agenda-editor';

  panel.innerHTML = `

    <div class="ae-caption">
      AGENDA MANAGEMENT
    </div>

    <details id="ae-details">

      <summary>
        + Tambah Agenda
      </summary>

      <form id="ae-form">

        <fieldset id="ae-fields">

          <label>
            Nama kegiatan

            <textarea
              name="title"
              placeholder="Masukkan nama kegiatan"
              maxlength="500"
              required
            ></textarea>
          </label>

          <label>
            Tanggal kegiatan

            <input
              type="date"
              name="startDate"
              required
            >
          </label>

          <div class="ae-time-grid">

            <label>
              Jam mulai

              <input
                type="time"
                name="startTime"
                required
              >
            </label>

            <label>
              Jam selesai

              <input
                type="time"
                name="endTime"
                required
              >
            </label>

          </div>

          <label>
            Lokasi

            <input
              type="text"
              name="location"
              maxlength="300"
              placeholder="Lokasi kegiatan"
            >
          </label>

          <label>
            Instansi

            <input
              type="text"
              name="instansi"
              maxlength="300"
              placeholder="Nama instansi"
            >
          </label>

          <label class="ae-checkbox">

            <input
              type="checkbox"
              name="urgent"
            >

            Agenda prioritas

          </label>

        </fieldset>

        <button
          type="submit"
          id="ae-submit"
        >
          Validasi Agenda
        </button>

        <div class="ae-note">
          Penyimpanan produksi belum diaktifkan.
          Form ini hanya memvalidasi transaksi.
        </div>

        <div
          id="agenda-editor-output"
          role="status"
          aria-live="polite"
          hidden
        ></div>

      </form>

    </details>

  `;

  logoutButton.before(panel);


  /* ======================================
     03. REFERENCES
  ====================================== */

  const form =
    panel.querySelector('#ae-form');

  const fields =
    panel.querySelector('#ae-fields');

  const submit =
    panel.querySelector('#ae-submit');

  const output =
    panel.querySelector('#agenda-editor-output');

  let running = false;


  /* ======================================
     04. DEFAULT VALUES
  ====================================== */

  function jakartaDate(date) {

    const parts =
      new Intl.DateTimeFormat('en-CA', {

        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'

      }).formatToParts(date);

    const get = type =>
      parts.find(p => p.type === type).value;

    return [
      get('year'),
      get('month'),
      get('day')
    ].join('-');

  }

  form.elements.namedItem('startDate').value =
    jakartaDate(new Date());

  form.elements.namedItem('startTime').value =
    '08:00';

  form.elements.namedItem('endTime').value =
    '10:00';


  /* ======================================
     05. UTILITIES
  ====================================== */

  function assert(condition, code) {

    if (!condition) {
      throw new Error(code);
    }

  }

  function show(message, success) {

    output.hidden = false;

    output.textContent = message;

    output.style.color = success
      ? '#a4e8be'
      : '#ed7777';

  }

  function safeError(error) {

    const code =
      String(error && error.message || '');

    const messages = {

      SESSION_EXPIRED:
        'Sesi telah berakhir. Silakan login kembali.',

      SESSION_REQUIRED:
        'Silakan login terlebih dahulu.',

      INVALID_TITLE:
        'Nama kegiatan wajib diisi.',

      INVALID_TIME_RANGE:
        'Jam selesai harus setelah jam mulai.',

      RATE_LIMIT_EXCEEDED:
        'Terlalu banyak permintaan. Coba kembali nanti.',

      INVALID_PREFLIGHT_RESPONSE:
        'Respons validasi database tidak sesuai.',

      PRODUCTION_WRITE_DISABLED:
        'Penulisan produksi masih terkunci.',

      INTERNAL_SERVER_ERROR:
        'Validasi gagal karena kesalahan server.'

    };

    return messages[code] ||

      (
        /^[A-Z0-9_]{1,80}$/.test(code)
          ? code
          : 'VALIDATION_FAILED'
      );

  }


  /* ======================================
     06. FORM PAYLOAD
  ====================================== */

  function getPayload() {

    const data = new FormData(form);

    const payload = {

      title:
        String(data.get('title') || '').trim(),

      location:
        String(data.get('location') || '').trim(),

      instansi:
        String(data.get('instansi') || '').trim(),

      startDate:
        String(data.get('startDate') || ''),

      startTime:
        String(data.get('startTime') || ''),

      endTime:
        String(data.get('endTime') || ''),

      urgent:
        data.get('urgent') === 'on'

    };

    assert(
      payload.title.length > 0,
      'INVALID_TITLE'
    );

    assert(
      payload.endTime > payload.startTime,
      'INVALID_TIME_RANGE'
    );

    return payload;

  }


  /* ======================================
     07. FORM CHANGE
  ====================================== */

  form.addEventListener('input', () => {

    if (running) return;

    output.hidden = true;

    output.textContent = '';

  });


  /* ======================================
     08. AUTHENTICATED PREFLIGHT
  ====================================== */

  form.addEventListener('submit', async event => {

    event.preventDefault();

    if (running || state.busy) return;

    if (!state.session) {

      show('Silakan login terlebih dahulu.', false);

      return;

    }

    const currentSession = state.session;

    let payload;

    try {

      payload = getPayload();

      assert(

        currentSession.expiresAt > nowSeconds(),

        'SESSION_EXPIRED'

      );

    } catch (error) {

      show(safeError(error), false);

      return;

    }

    const requestId =
      crypto.randomUUID();

    running = true;

    state.busy = true;

    fields.disabled = true;

    submit.disabled = true;

    submit.textContent =
      'Memvalidasi agenda...';

    try {

      refreshControls();

      output.hidden = false;

      output.textContent =
        'Menghubungkan ke database...';

      output.style.color =
        '#a4e8be';

      const result = await api(

        'MUTATION_PREFLIGHT',

        {

          sessionToken:
            currentSession.token,

          requestId: requestId,

          payload: payload

        }

      );

      assert(

        state.session === currentSession &&

        currentSession.expiresAt >
          nowSeconds(),

        'SESSION_EXPIRED'

      );

      assert(

        result.validated === true &&

        result.requestId === requestId &&

        result.action === 'ADD_AGENDA' &&

        result.agendaChanges === 1 &&

        result.auditOperations === 1 &&

        result.receiptOperations === 1 &&

        result.productionWriteEnabled === false &&

        result.commitExecuted === false,

        'INVALID_PREFLIGHT_RESPONSE'

      );

      show(

        [
          'VALIDASI BERHASIL',
          '',
          'Kegiatan: ' + payload.title,
          'Tanggal: ' + payload.startDate,
          'Waktu: ' + payload.startTime +
            ' - ' + payload.endTime,
          'Lokasi: ' + (payload.location || '-'),
          'Instansi: ' + (payload.instansi || '-'),
          'Prioritas: ' +
            (payload.urgent ? 'Ya' : 'Tidak'),
          '',
          'Validasi database: PASS',
          'Audit transaction: PASS',
          'Transaction receipt: PASS',
          '',
          'AGENDA BELUM DISIMPAN.'
        ].join('\n'),

        true

      );

    } catch (error) {

      show(

        'VALIDASI GAGAL\n\n' +
        safeError(error),

        false

      );

    } finally {

      running = false;

      state.busy = false;

      fields.disabled = false;

      submit.disabled = false;

      submit.textContent =
        'Validasi Agenda';

      refreshControls();

    }

  });

})();
