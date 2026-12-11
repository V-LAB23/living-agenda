/**
 * LIVING AGENDA V2.0
 * PHASE 3.7D.4
 * LIVE HTTP MUTATION TEST
 *
 * Real authenticated browser session.
 * Preflight only. No production writes.
 */

(() => {

  'use strict';

  const logoutButton =
    document.getElementById('logout');

  if (!logoutButton) return;

  if (
    document.getElementById('mutation-live-test')
  ) return;


  /* ======================================
     TEST PANEL
  ====================================== */

  const panel = document.createElement('section');

  panel.id = 'mutation-live-test';

  panel.style.cssText = `
    margin-top: 20px;
    margin-bottom: 20px;
    padding-top: 20px;
    border-top: 1px solid rgba(255,255,255,.12);
  `;

  const label = document.createElement('div');

  label.textContent = 'SECURE MUTATION API';

  label.style.cssText = `
    font-size: 10px;
    letter-spacing: 2px;
    font-weight: 700;
    opacity: .7;
    margin-bottom: 12px;
  `;


  const button = document.createElement('button');

  button.id = 'mutation-live-test-button';

  button.className = 'action-button';

  button.type = 'button';

  button.textContent = 'Uji Mutation API';

  button.style.width = '100%';


  const output = document.createElement('pre');

  output.style.cssText = `
    display: none;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-size: 11px;
    line-height: 1.8;
    text-align: left;
    margin: 14px 0 0;
    padding: 14px;
    border-radius: 10px;
    background: rgba(0,0,0,.15);
    color: #A4E8BE;
  `;

  output.setAttribute('aria-live', 'polite');

  panel.append(label, button, output);

  logoutButton.before(panel);


  /* ======================================
     UTILITIES
  ====================================== */

  function requireCondition(condition, code) {

    if (!condition) {
      throw new Error(code);
    }

  }


  function jakartaDate(value) {

    const parts = new Intl.DateTimeFormat(
      'en-CA',
      {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }
    ).formatToParts(value);

    const get = type =>
      parts.find(part => part.type === type).value;

    return [
      get('year'),
      get('month'),
      get('day')
    ].join('-');

  }


  async function expectError(callback, expected) {

    let received = null;

    try {

      await callback();

    } catch (error) {

      received = String(error.message || '');

    }

    requireCondition(
      received !== null,
      'UNEXPECTED_SUCCESS'
    );

    requireCondition(
      received === expected,
      received || 'UNKNOWN_ERROR'
    );

    return expected;

  }


  function safeError(error) {

    const code = String(
      error && error.message || ''
    );

    return /^[A-Z0-9_]{1,80}$/.test(code)
      ? code
      : 'MUTATION_TEST_FAILED';

  }


  /* ======================================
     LIVE TEST
  ====================================== */

  let running = false;

  button.addEventListener('click', async () => {

    if (running || state.busy) return;

    if (!state.session) {

      output.style.display = 'block';
      output.textContent = 'Silakan login dahulu.';
      output.style.color = '#ED6B70';

      return;

    }

    const currentSession = state.session;

    running = true;
    state.busy = true;

    refreshControls();

    button.disabled = true;

    button.textContent = 'Menguji API...';

    output.style.display = 'block';

    output.style.color = '#A4E8BE';

    const results = [];

    let initialAgendaCount = null;


    function assertSession() {

      requireCondition(

        state.session === currentSession &&

        currentSession.expiresAt >
          nowSeconds(),

        'SESSION_EXPIRED'

      );

    }


    function render() {

      output.textContent = results.map(item =>

        (item.passed ? 'PASS' : 'FAIL') +

        ' | ' + item.name +

        '\n' + item.detail

      ).join('\n\n');

    }


    async function test(name, callback) {

      output.textContent +=
        '\n\nMemeriksa ' + name + '...';

      try {

        assertSession();

        const detail = await callback();

        assertSession();

        results.push({

          name: name,

          passed: true,

          detail: detail

        });

      } catch (error) {

        results.push({

          name: name,

          passed: false,

          detail: safeError(error)

        });

      }

      render();

    }


    function makePayload() {

      return {

        title:
          'TEST MUTATION - DO NOT SAVE',

        location:
          'Ruang Pengujian',

        instansi:
          'BIRO PEREKONOMIAN',

        startDate: jakartaDate(
          new Date(Date.now() + 86400000)
        ),

        startTime: '10:00',

        endTime: '11:00',

        urgent: false

      };

    }


    async function readDashboard() {

      assertSession();

      const response = await api(
        'READ_DASHBOARD',
        {

          sessionToken: currentSession.token,

          payload: {

            date: jakartaDate(new Date())

          }

        }
      );

      requireCondition(

        response.action === 'READ_DASHBOARD' &&

        Number.isInteger(
          response.data?.health?.totalAgenda
        ),

        'INVALID_READ_RESPONSE'

      );

      return response.data.health.totalAgenda;

    }


    try {

      output.textContent =
        'Memulai live authenticated test...';


      /* TEST 01 - EXISTING READ API */

      await test('READ API', async () => {

        initialAgendaCount =
          await readDashboard();

        return 'Total agenda: ' +
          initialAgendaCount;

      });


      /* TEST 02 - AUTHENTICATED PREFLIGHT */

      await test('MUTATION_PREFLIGHT', async () => {

        const requestId =
          crypto.randomUUID();

        const result = await api(
          'MUTATION_PREFLIGHT',
          {

            sessionToken:
              currentSession.token,

            requestId: requestId,

            payload: makePayload()

          }
        );

        requireCondition(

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

        return (
          'Validasi transaksi berhasil.\n' +
          'Agenda, audit dan receipt siap.\n' +
          'Tidak ada commit database.'
        );

      });


      /* TEST 03 - MISSING SESSION */

      await test('SESSION PROTECTION', async () => {

        await expectError(

          () => api(
            'MUTATION_PREFLIGHT',
            {

              sessionToken: '',

              requestId:
                crypto.randomUUID(),

              payload: makePayload()

            }
          ),

          'SESSION_REQUIRED'

        );

        return 'Permintaan tanpa sesi ditolak.';

      });


      /* TEST 04 - PRODUCTION WRITE LOCK
         Deliberately invalid request.
         Cannot authorize a real commit.
      */

      await test('PRODUCTION WRITE LOCK', async () => {

        await expectError(

          () => api(
            'MUTATION_COMMIT',
            {

              sessionToken: '',

              requestId: 'INVALID',

              payload: {}

            }
          ),

          'PRODUCTION_WRITE_DISABLED'

        );

        return 'Penulisan produksi masih terkunci.';

      });


      /* TEST 05 - DATABASE COUNT */

      await test('DATABASE CONSISTENCY', async () => {

        const finalCount =
          await readDashboard();

        requireCondition(
          Number.isInteger(initialAgendaCount),
          'INITIAL_READ_NOT_AVAILABLE'
        );

        requireCondition(
          finalCount === initialAgendaCount,
          'AGENDA_COUNT_CHANGED'
        );

        return (

          'Sebelum: ' + initialAgendaCount +

          '\nSesudah: ' + finalCount

        );

      });


      const passed =
        results.filter(item => item.passed).length;

      output.textContent +=

        '\n\nLIVE HTTP MUTATION: ' +

        passed + '/5 PASS';

      output.style.color =
        passed === 5
          ? '#A4E8BE'
          : '#ED6B70';


    } finally {

      running = false;

      state.busy = false;

      refreshControls();

      button.disabled = false;

      button.textContent =
        'Uji Mutation API';

    }

  });

})();
