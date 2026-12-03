
    (function () {
      'use strict';

      const CURRENT_ADMIN = {
        email: 'sec_admin@kpost.internal',
        role: 'SEC_AWARENESS_ADMIN'
      };

      const IT_DB_USERS = [
        { user_id: 8801, emp_code: 'KP-1042', full_name: 'Arjun Subramanian', email: 'arjun.s@kpost.internal', department: 'Logistics Operations' },
        { user_id: 8802, emp_code: 'KP-1189', full_name: 'Meenakshi Sundaram', email: 'meenakshi.s@kpost.internal', department: 'Enterprise IT' },
        { user_id: 8803, emp_code: 'KP-1204', full_name: 'Karthik Narayanan', email: 'karthik.n@kpost.internal', department: 'Finance & Billing' },
        { user_id: 8804, emp_code: 'KP-1315', full_name: 'Priya Dharshini', email: 'priya.d@kpost.internal', department: 'Customer Support' },
        { user_id: 8805, emp_code: 'KP-1402', full_name: 'Vikramaditya Menon', email: 'vikram.m@kpost.internal', department: 'Executive Leadership' },
        { user_id: 8806, emp_code: 'KP-1499', full_name: 'Divya Krishnan', email: 'divya.k@kpost.internal', department: 'Human Resources' },
        { user_id: 8807, emp_code: 'KP-1495', full_name: 'Abdul Basith', email: 'basith.k@kpost.internal', department: 'Human Resources' }
       
       
    ];

      let programs = [
        {
          awareness_id: 101,
          title: 'Annual Phishing & Social Engineering Defense',
          version_no: '2.4',
          description: 'Mandatory annual module covering spear-phishing indicators, BEC scams, QR code phishing, and KPOST incident reporting.',
          training_type: 'PHISHING',
          ppt_filename: 'KPOST_Phishing_Defense_v2.4_2026.pptx',
          ppt_object_path: 'gs://kpost-sec-awareness-prod/programs/2026/9f8a21_KPOST_Phishing_Defense_v2.4_2026.pptx',
          ppt_sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
          requires_quiz: 1,
          passing_score: 80,
          max_attempts: 3,
          requires_acknowledgement: 1,
          effective_from: '2026-01-15',
          due_days: 14,
          status: 'ACTIVE'
        },
        {
          awareness_id: 102,
          title: 'Customer PII & Data Privacy Handling Policy',
          version_no: '1.2',
          description: 'Guidelines for handling customer shipment manifests, national ID verification logs, and privacy compliance.',
          training_type: 'DATA_PRIVACY',
          ppt_filename: 'KPOST_Data_Privacy_Standards_v1.2.pptx',
          ppt_object_path: 'gs://kpost-sec-awareness-prod/programs/2026/4c1d88_KPOST_Data_Privacy_Standards_v1.2.pptx',
          ppt_sha256: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
          requires_quiz: 1,
          passing_score: 85,
          max_attempts: 3,
          requires_acknowledgement: 1,
          effective_from: '2026-02-01',
          due_days: 30,
          status: 'ACTIVE'
        },
        {
          awareness_id: 103,
          title: 'Executive Security Briefing: Zero-Trust Rollout',
          version_no: '1.0',
          description: 'Informational deck outlining hardware security key distribution and conditional access policies. No quiz required.',
          training_type: 'PASSWORD_HYGIENE',
          ppt_filename: 'KPOST_ZeroTrust_Briefing_2026.ppt',
          ppt_object_path: 'gs://kpost-sec-awareness-prod/programs/2026/7a01e2_KPOST_ZeroTrust_Briefing_2026.ppt',
          ppt_sha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
          requires_quiz: 0,
          passing_score: null,
          max_attempts: null,
          requires_acknowledgement: 1,
          effective_from: '2026-03-10',
          due_days: 7,
          status: 'ACTIVE'
        },
        {
          awareness_id: 104,
          title: 'Sorting Hub Physical Security & Clean-Desk Audit',
          version_no: '3.0-RC1',
          description: 'Draft curriculum covering badge tailgating prevention, visitor escorts, and workstation locking.',
          training_type: 'PHYSICAL_SECURITY',
          ppt_filename: 'KPOST_Physical_Security_v3.pptx',
          ppt_object_path: 'gs://kpost-sec-awareness-prod/programs/drafts/11b9f4_KPOST_Physical_Security_v3.pptx',
          ppt_sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
          requires_quiz: 1,
          passing_score: 75,
          max_attempts: 3,
          requires_acknowledgement: 1,
          effective_from: '2026-12-15',
          due_days: 21,
          status: 'DRAFT'
        }
      ];

      let questions = [
        {
          question_id: 5001,
          awareness_id: 101,
          question_text: 'You receive an urgent email from "IT-Support@kpost-verify-portal.com" asking you to re-validate your SSO password within 2 hours. What is the safest immediate action?',
          question_type: 'SINGLE',
          points: 2,
          display_order: 1,
          options: [
            { option_id: 9001, question_id: 5001, option_text: 'Click the link to inspect the SSL certificate', is_correct: 0, display_order: 1 },
            { option_id: 9002, question_id: 5001, option_text: 'Report via the KPOST Phish-Alert button without clicking links', is_correct: 1, display_order: 2 },
            { option_id: 9003, question_id: 5001, option_text: 'Reply asking the sender for their employee badge number', is_correct: 0, display_order: 3 }
          ]
        },
        {
          question_id: 5002,
          awareness_id: 101,
          question_text: 'KPOST Information Security staff will occasionally ask for your MFA one-time passcode over chat to troubleshoot login issues.',
          question_type: 'TRUE_FALSE',
          points: 1,
          display_order: 2,
          options: [
            { option_id: 9005, question_id: 5002, option_text: 'True', is_correct: 0, display_order: 1 },
            { option_id: 9006, question_id: 5002, option_text: 'False', is_correct: 1, display_order: 2 }
          ]
        },
        {
          question_id: 5003,
          awareness_id: 102,
          question_text: 'When exporting customer delivery manifests for internal reconciliation, which control is mandatory?',
          question_type: 'SINGLE',
          points: 2,
          display_order: 1,
          options: [
            { option_id: 9007, question_id: 5003, option_text: 'Save the CSV on your local desktop and delete after 30 days', is_correct: 0, display_order: 1 },
            { option_id: 9008, question_id: 5003, option_text: 'Mask non-essential PII columns and store in approved encrypted storage', is_correct: 1, display_order: 2 }
          ]
        }
      ];

      let assignments = [
        {
          assignment_id: 70001,
          awareness_id: 101,
          user_id: 8801,
          assignment_reason: 'ANNUAL',
          assigned_by: 'sec_admin@kpost.internal',
          assigned_at: '2026-11-10T08:00:00Z',
          due_date: '2026-11-24',
          status: 'COMPLETED',
          first_viewed_at: '2026-11-11T10:14:22Z',
          completed_at: '2026-11-11T10:39:05Z',
          exemption_reason: null,
          exempted_by: null,
          exempted_at: null
        },
        {
          assignment_id: 70002,
          awareness_id: 101,
          user_id: 8802,
          assignment_reason: 'NEW_EMPLOYEE',
          assigned_by: 'sec_admin@kpost.internal',
          assigned_at: '2026-11-22T09:30:00Z',
          due_date: '2026-12-06',
          status: 'IN_PROGRESS',
          first_viewed_at: '2026-11-25T15:02:11Z',
          completed_at: null,
          exemption_reason: null,
          exempted_by: null,
          exempted_at: null
        },
        {
          assignment_id: 70003,
          awareness_id: 102,
          user_id: 8803,
          assignment_reason: 'ROLE_CHANGE',
          assigned_by: 'sec_admin@kpost.internal',
          assigned_at: '2026-11-26T11:00:00Z',
          due_date: '2026-12-26',
          status: 'PENDING',
          first_viewed_at: null,
          completed_at: null,
          exemption_reason: null,
          exempted_by: null,
          exempted_at: null
        },
        {
          assignment_id: 70004,
          awareness_id: 101,
          user_id: 8804,
          assignment_reason: 'INCIDENT',
          assigned_by: 'soc_lead@kpost.internal',
          assigned_at: '2026-11-01T14:20:00Z',
          due_date: '2026-11-15',
          status: 'OVERDUE',
          first_viewed_at: '2026-11-03T09:11:00Z',
          completed_at: null,
          exemption_reason: null,
          exempted_by: null,
          exempted_at: null
        },
        {
          assignment_id: 70005,
          awareness_id: 103,
          user_id: 8805,
          assignment_reason: 'MANUAL',
          assigned_by: 'ciso_office@kpost.internal',
          assigned_at: '2026-11-18T16:00:00Z',
          due_date: '2026-11-25',
          status: 'EXEMPTED',
          first_viewed_at: null,
          completed_at: null,
          exemption_reason: 'Executive hardware token provisioned directly under CISO protocol #EXE-2026-09.',
          exempted_by: 'ciso_office@kpost.internal',
          exempted_at: '2026-11-19T11:45:00Z'
        },
        {
          assignment_id: 70006,
          awareness_id: 104,
          user_id: 8807,
          assignment_reason: 'MANUAL',
          assigned_by: 'ciso_office@kpost.internal',
          assigned_at: '2026-11-18T16:00:00Z',
          due_date: '2026-11-25',
          status: 'PENDING',
          first_viewed_at: null,
          completed_at: null,
          exemption_reason: 'Executive hardware token provisioned directly under CISO protocol #EXE-2026-09.',
          exempted_by: 'ciso_office@kpost.internal',
          exempted_at: '2026-11-19T11:45:00Z'
        }
      ];

      // ======================================================================
      // 2. UTILITY FUNCTIONS
      // ======================================================================
      function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function formatTimestamp(iso) {
        if (!iso) return '—';
        const d = new Date(iso);
        return d.toLocaleString('en-GB', {
          year: 'numeric',
          month: 'short',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        });
      }

      function addDays(dateStr, days) {
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return '';
        d.setDate(d.getDate() + Number(days || 0));
        return d.toISOString().split('T')[0];
      }

      async function computeSHA256(file) {
        const buffer = await file.arrayBuffer();
        const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
        const bytes = Array.from(new Uint8Array(hashBuffer));
        return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
      }

      function showToast(type, title, message) {
        const stack = document.getElementById('toast-stack');
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.innerHTML = `
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--navy-900);">${escapeHtml(title)}</div>
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${escapeHtml(message)}</div>
          </div>
          <button type="button" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:14px;">✕</button>
        `;
        el.querySelector('button').addEventListener('click', () => el.remove());
        stack.appendChild(el);
        setTimeout(() => {
          if (el.parentNode) el.remove();
        }, 4200);
      }

      function updateNavCounts() {
        document.getElementById('nav-count-programs').textContent = programs.length;
        document.getElementById('nav-count-questions').textContent = questions.length;
        document.getElementById('nav-count-assignments').textContent = assignments.length;
      }

      // ======================================================================
      // 3. NAVIGATION TABS
      // ======================================================================
      function switchTab(tabName) {
        document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        document.querySelectorAll('.screen-panel').forEach((panel) => {
          panel.classList.toggle('active', panel.id === `screen-${tabName}`);
        });
        document.getElementById('sidebar-nav').classList.remove('open');

        if (tabName === 'questions') {
          populateQuestionProgramDropdown();
          renderQuestionsWorkspace();
        } else if (tabName === 'assignments') {
          populateAssignmentProgramFilter();
          renderAssignmentsTable();
        }
      }

      document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      });

      document.getElementById('btn-mobile-menu').addEventListener('click', () => {
        document.getElementById('sidebar-nav').classList.toggle('open');
      });

      // ======================================================================
      // 4. SCREEN 1: AWARENESS PROGRAM MANAGEMENT
      // ======================================================================
      let drawerMode = 'create'; // 'create' | 'edit' | 'view'
      let editingProgramId = null;
      let currentPptMeta = { ppt_filename: '', ppt_object_path: '', ppt_sha256: '' };

      function renderProgramsTable() {
        const query = document.getElementById('prog-search').value.toLowerCase();
        const statusFilter = document.getElementById('prog-filter-status').value;
        const typeFilter = document.getElementById('prog-filter-type').value;

        const filtered = programs.filter((p) => {
          const matchQ =
            p.title.toLowerCase().includes(query) ||
            p.version_no.toLowerCase().includes(query) ||
            (p.ppt_filename && p.ppt_filename.toLowerCase().includes(query));
          const matchS = statusFilter === 'ALL' || p.status === statusFilter;
          const matchT = typeFilter === 'ALL' || p.training_type === typeFilter;
          return matchQ && matchS && matchT;
        });

        const tbody = document.getElementById('programs-tbody');
        if (filtered.length === 0) {
          tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-muted);">No awareness programs match the current filter criteria.</td></tr>`;
          return;
        }

        tbody.innerHTML = filtered
          .map((p) => {
            const qCount = questions.filter((q) => q.awareness_id === p.awareness_id).length;
            const quizHtml =
              p.requires_quiz === 1
                ? `<span class="badge badge-PENDING">Quiz: ≥${p.passing_score}% (${p.max_attempts}x)</span>
                   <button type="button" class="btn-jump-questions" data-id="${p.awareness_id}" style="background:none;border:none;color:var(--blue-600);font-size:11px;font-weight:600;cursor:pointer;text-decoration:underline;margin-left:4px;">[${qCount} Qs]</button>`
                : `<span class="badge badge-neutral">No Quiz (Deck Only)</span>`;

            return `
              <tr>
                <td style="max-width:290px;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="mono" style="font-size:11px;color:var(--text-light);">#${p.awareness_id}</span>
                    <strong style="color:var(--navy-900);">${escapeHtml(p.title)}</strong>
                    <span class="badge badge-PENDING mono">v${escapeHtml(p.version_no)}</span>
                  </div>
                  <div style="font-size:11px;color:var(--text-muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${escapeHtml(p.description)}
                  </div>
                </td>
                <td><span class="table-tag">${escapeHtml(p.training_type)}</span></td>
                <td>
                  <div style="font-weight:600;color:var(--navy-800);font-size:11.5px;">☁ ${escapeHtml(p.ppt_filename)}</div>
                  <span class="sha-pill" title="SHA-256: ${escapeHtml(p.ppt_sha256)}">SHA256: ${escapeHtml(p.ppt_sha256.slice(0, 12))}…</span>
                </td>
                <td>
                  <div>${quizHtml}</div>
                  <div style="font-size:11px;color:var(--text-muted);margin-top:3px;">
                    Ack Required: <strong>${p.requires_acknowledgement === 1 ? 'Yes (1)' : 'No (0)'}</strong>
                  </div>
                </td>
                <td style="font-size:11.5px;">
                  <div>From: <strong>${escapeHtml(p.effective_from)}</strong></div>
                  <div style="color:var(--text-muted);">Due SLA: ${p.due_days} days</div>
                </td>
                <td><span class="badge badge-${p.status}">${p.status}</span></td>
                <td style="text-align:right;white-space:nowrap;">
                  <button type="button" class="btn-ghost-icon btn-view-prog" data-id="${p.awareness_id}" title="View Program & Payload">👁</button>
                  <button type="button" class="btn-ghost-icon btn-edit-prog" data-id="${p.awareness_id}" title="Edit Program">✎</button>
                </td>
              </tr>
            `;
          })
          .join('');

        tbody.querySelectorAll('.btn-view-prog').forEach((btn) => {
          btn.addEventListener('click', () => openProgramDrawer('view', Number(btn.dataset.id)));
        });
        tbody.querySelectorAll('.btn-edit-prog').forEach((btn) => {
          btn.addEventListener('click', () => openProgramDrawer('edit', Number(btn.dataset.id)));
        });
        tbody.querySelectorAll('.btn-jump-questions').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedQuestionProgramId = Number(btn.dataset.id);
            switchTab('questions');
          });
        });
      }

      document.getElementById('prog-search').addEventListener('input', renderProgramsTable);
      document.getElementById('prog-filter-status').addEventListener('change', renderProgramsTable);
      document.getElementById('prog-filter-type').addEventListener('change', renderProgramsTable);

      // Drawer open/close & quiz toggle behavior
      function syncQuizInputsState() {
        const isReadOnly = drawerMode === 'view';
        const reqQuiz = document.getElementById('p-requires-quiz').checked;
        const passInput = document.getElementById('p-passing-score');
        const attInput = document.getElementById('p-max-attempts');

        document.getElementById('lbl-requires-quiz').textContent = `requires_quiz (${reqQuiz ? 1 : 0})`;
        document.getElementById('lbl-passing-score').classList.toggle('muted', !reqQuiz);
        document.getElementById('lbl-max-attempts').classList.toggle('muted', !reqQuiz);

        passInput.disabled = isReadOnly || !reqQuiz;
        attInput.disabled = isReadOnly || !reqQuiz;

        if (!reqQuiz) {
          passInput.value = '';
          passInput.placeholder = 'Disabled (requires_quiz=0)';
          attInput.value = '';
          attInput.placeholder = 'Disabled (requires_quiz=0)';
          document.getElementById('err-p-passing').textContent = '';
          document.getElementById('err-p-attempts').textContent = '';
        } else {
          passInput.placeholder = '80';
          attInput.placeholder = '3';
          if (!passInput.value) passInput.value = 80;
          if (!attInput.value) attInput.value = 3;
        }
        updateProgramJsonPreview();
      }

      document.getElementById('p-requires-quiz').addEventListener('change', syncQuizInputsState);
      document.getElementById('p-requires-ack').addEventListener('change', (e) => {
        document.getElementById('lbl-requires-ack').textContent = `Requires Ack (${e.target.checked ? 1 : 0})`;
        updateProgramJsonPreview();
      });

      function buildProgramPayloadObject() {
        const reqQuiz = document.getElementById('p-requires-quiz').checked ? 1 : 0;
        return {
          title: document.getElementById('p-title').value.trim(),
          version_no: document.getElementById('p-version').value.trim(),
          description: document.getElementById('p-desc').value.trim(),
          training_type: document.getElementById('p-type').value,
          ppt_filename: currentPptMeta.ppt_filename,
          ppt_object_path: currentPptMeta.ppt_object_path,
          ppt_sha256: currentPptMeta.ppt_sha256,
          requires_quiz: reqQuiz,
          passing_score: reqQuiz === 1 ? Number(document.getElementById('p-passing-score').value) : null,
          max_attempts: reqQuiz === 1 ? Number(document.getElementById('p-max-attempts').value) : null,
          requires_acknowledgement: document.getElementById('p-requires-ack').checked ? 1 : 0,
          effective_from: document.getElementById('p-effective').value,
          due_days: Number(document.getElementById('p-due-days').value),
          status: document.getElementById('p-status').value
        };
      }

      function updateProgramJsonPreview() {
        const endpoint =
          drawerMode === 'create'
            ? 'POST /api/v1/awareness-programs'
            : `PUT /api/v1/awareness-programs/${editingProgramId}`;
        const preview = {
          endpoint,
          headers: { Authorization: 'Bearer <KPOST_ADMIN_JWT>', 'Content-Type': 'application/json' },
          body: buildProgramPayloadObject()
        };
        document.getElementById('program-json-pre').textContent = JSON.stringify(preview, null, 2);
      }

      ['p-title', 'p-version', 'p-type', 'p-status', 'p-desc', 'p-passing-score', 'p-max-attempts', 'p-effective', 'p-due-days'].forEach((id) => {
        document.getElementById(id).addEventListener('input', updateProgramJsonPreview);
      });

      function openProgramDrawer(mode, programId = null) {
        drawerMode = mode;
        editingProgramId = programId;
        const isReadOnly = mode === 'view';

        // Clear errors
        ['err-p-title', 'err-p-version', 'err-p-ppt', 'err-p-passing', 'err-p-attempts', 'err-p-effective', 'err-p-duedays'].forEach((id) => {
          document.getElementById(id).textContent = '';
        });
        document.getElementById('ppt-upload-progress').style.display = 'none';

        // Reset sub-tab to form
        document.querySelectorAll('.overlay-tab[data-dtab]').forEach((t) => t.classList.toggle('active', t.dataset.dtab === 'form'));
        document.getElementById('program-form').style.display = 'flex';
        document.getElementById('program-json-view').style.display = 'none';

        const prog = programId ? programs.find((p) => p.awareness_id === programId) : null;

        document.getElementById('drawer-title').textContent =
          mode === 'create'
            ? 'Create New Awareness Program'
            : mode === 'edit'
            ? `Edit Program #${programId}`
            : `Inspect Program #${programId}`;

        document.getElementById('drawer-endpoint').textContent =
          mode === 'create' ? 'POST /api/v1/awareness-programs' : `PUT /api/v1/awareness-programs/${programId}`;

        document.getElementById('btn-drawer-switch-edit').style.display = isReadOnly ? 'inline-flex' : 'none';
        document.getElementById('btn-submit-program').style.display = isReadOnly ? 'none' : 'inline-flex';
        document.getElementById('btn-cancel-drawer').textContent = isReadOnly ? 'Close' : 'Cancel';
        document.getElementById('ppt-dropzone').style.display = isReadOnly ? 'none' : 'block';

        if (prog) {
          document.getElementById('p-title').value = prog.title;
          document.getElementById('p-version').value = prog.version_no;
          document.getElementById('p-type').value = prog.training_type;
          document.getElementById('p-status').value = prog.status;
          document.getElementById('p-desc').value = prog.description;
          document.getElementById('p-requires-quiz').checked = prog.requires_quiz === 1;
          document.getElementById('p-passing-score').value = prog.passing_score ?? '';
          document.getElementById('p-max-attempts').value = prog.max_attempts ?? '';
          document.getElementById('p-requires-ack').checked = prog.requires_acknowledgement === 1;
          document.getElementById('lbl-requires-ack').textContent = `Requires Ack (${prog.requires_acknowledgement})`;
          document.getElementById('p-effective').value = prog.effective_from;
          document.getElementById('p-due-days').value = prog.due_days;
          currentPptMeta = {
            ppt_filename: prog.ppt_filename,
            ppt_object_path: prog.ppt_object_path,
            ppt_sha256: prog.ppt_sha256
          };
          const badge = document.getElementById('drawer-status-badge');
          badge.textContent = prog.status;
          badge.className = `badge badge-${prog.status}`;
        } else {
          document.getElementById('p-title').value = '';
          document.getElementById('p-version').value = '1.0';
          document.getElementById('p-type').value = 'PHISHING';
          document.getElementById('p-status').value = 'DRAFT';
          document.getElementById('p-desc').value = '';
          document.getElementById('p-requires-quiz').checked = true;
          document.getElementById('p-passing-score').value = 80;
          document.getElementById('p-max-attempts').value = 3;
          document.getElementById('p-requires-ack').checked = true;
          document.getElementById('lbl-requires-ack').textContent = 'Requires Ack (1)';
          document.getElementById('p-effective').value = new Date().toISOString().split('T')[0];
          document.getElementById('p-due-days').value = 14;
          currentPptMeta = { ppt_filename: '', ppt_object_path: '', ppt_sha256: '' };
          const badge = document.getElementById('drawer-status-badge');
          badge.textContent = 'DRAFT';
          badge.className = 'badge badge-DRAFT';
        }

        // Disable/enable fields for view mode
        ['p-title', 'p-version', 'p-type', 'p-status', 'p-desc', 'p-requires-quiz', 'p-requires-ack', 'p-effective', 'p-due-days'].forEach((id) => {
          document.getElementById(id).disabled = isReadOnly;
        });

        renderPptMetaBox();
        syncQuizInputsState();
        document.getElementById('program-drawer-backdrop').classList.add('open');
      }

      function renderPptMetaBox() {
        const box = document.getElementById('ppt-meta-box');
        if (!currentPptMeta.ppt_filename) {
          box.style.display = 'none';
          return;
        }
        box.style.display = 'flex';
        document.getElementById('readout-ppt-filename').textContent = currentPptMeta.ppt_filename;
        document.getElementById('readout-ppt-path').textContent = currentPptMeta.ppt_object_path;
        document.getElementById('readout-ppt-sha').textContent = currentPptMeta.ppt_sha256;
      }

      document.getElementById('btn-new-program').addEventListener('click', () => openProgramDrawer('create'));
      document.getElementById('btn-close-drawer').addEventListener('click', () => {
        document.getElementById('program-drawer-backdrop').classList.remove('open');
      });
      document.getElementById('btn-cancel-drawer').addEventListener('click', () => {
        document.getElementById('program-drawer-backdrop').classList.remove('open');
      });
      document.getElementById('btn-drawer-switch-edit').addEventListener('click', () => {
        if (editingProgramId) openProgramDrawer('edit', editingProgramId);
      });

      document.querySelectorAll('.overlay-tab[data-dtab]').forEach((tab) => {
        tab.addEventListener('click', () => {
          document.querySelectorAll('.overlay-tab[data-dtab]').forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');
          const showJson = tab.dataset.dtab === 'json';
          document.getElementById('program-form').style.display = showJson ? 'none' : 'flex';
          document.getElementById('program-json-view').style.display = showJson ? 'flex' : 'none';
          updateProgramJsonPreview();
        });
      });

      // PPT/PPTX File Upload + Web Crypto SHA-256 + GCS Signed URL Simulation
      document.getElementById('ppt-dropzone').addEventListener('click', () => {
        document.getElementById('ppt-file-input').click();
      });

      document.getElementById('ppt-file-input').addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        const ext = file.name.split('.').pop().toLowerCase();
        if (ext !== 'ppt' && ext !== 'pptx') {
          document.getElementById('err-p-ppt').textContent = 'Invalid file format. Only .ppt or .pptx files are permitted.';
          return;
        }
        document.getElementById('err-p-ppt').textContent = '';

        const progWrap = document.getElementById('ppt-upload-progress');
        const stepEl = document.getElementById('ppt-upload-step');
        const pctEl = document.getElementById('ppt-upload-pct');
        const barEl = document.getElementById('ppt-progress-bar');

        progWrap.style.display = 'flex';
        stepEl.textContent = 'Computing client-side WebCrypto SHA-256 hash...';
        pctEl.textContent = '25%';
        barEl.style.width = '25%';

        const sha256 = await computeSHA256(file);

        stepEl.textContent = 'Requesting GCS V4 Signed PUT URL from REST API...';
        pctEl.textContent = '60%';
        barEl.style.width = '60%';
        await new Promise((r) => setTimeout(r, 300));

        stepEl.textContent = 'Uploading presentation binary to Google Cloud Storage...';
        pctEl.textContent = '90%';
        barEl.style.width = '90%';
        await new Promise((r) => setTimeout(r, 300));

        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const objectPath = `gs://kpost-sec-awareness-prod/programs/${new Date().getFullYear()}/${sha256.slice(0, 8)}_${cleanName}`;

        currentPptMeta = {
          ppt_filename: file.name,
          ppt_object_path: objectPath,
          ppt_sha256: sha256
        };

        stepEl.textContent = 'GCS Upload & SHA-256 Digest Verified';
        pctEl.textContent = '100%';
        barEl.style.width = '100%';
        renderPptMetaBox();
        updateProgramJsonPreview();
      });

      // Validate & Save Program
      document.getElementById('btn-submit-program').addEventListener('click', () => {
        const payload = buildProgramPayloadObject();
        let valid = true;

        document.getElementById('err-p-title').textContent = payload.title ? '' : ((valid = false), 'Program title is required.');
        document.getElementById('err-p-version').textContent = payload.version_no ? '' : ((valid = false), 'Version number is required.');
        document.getElementById('err-p-ppt').textContent =
          payload.ppt_filename && payload.ppt_sha256 ? '' : ((valid = false), 'A .ppt or .pptx deck must be uploaded with SHA-256 verification.');

        if (payload.requires_quiz === 1) {
          document.getElementById('err-p-passing').textContent =
            payload.passing_score >= 1 && payload.passing_score <= 100 ? '' : ((valid = false), 'Enter 1–100.');
          document.getElementById('err-p-attempts').textContent =
            payload.max_attempts >= 1 && payload.max_attempts <= 10 ? '' : ((valid = false), 'Enter 1–10.');
        }

        document.getElementById('err-p-effective').textContent = payload.effective_from ? '' : ((valid = false), 'Effective date is required.');
        document.getElementById('err-p-duedays').textContent = payload.due_days >= 1 ? '' : ((valid = false), 'Due days must be ≥ 1.');

        if (!valid) return;

        if (drawerMode === 'create') {
          const newId = Math.max(100, ...programs.map((p) => p.awareness_id)) + 1;
          programs.unshift({ awareness_id: newId, ...payload });
          showToast('success', 'Program Created (201 Created)', `Created "${payload.title}" v${payload.version_no} (ID #${newId}).`);
        } else {
          programs = programs.map((p) => (p.awareness_id === editingProgramId ? { awareness_id: editingProgramId, ...payload } : p));
          showToast('success', 'Program Updated (200 OK)', `Updated "${payload.title}" v${payload.version_no}.`);
        }

        document.getElementById('program-drawer-backdrop').classList.remove('open');
        updateNavCounts();
        renderProgramsTable();
      });

      // ======================================================================
      // 5. SCREEN 2: AWARENESS QUESTION & OPTION MANAGEMENT (SAME SCREEN)
      // ======================================================================
      let selectedQuestionProgramId = programs[0].awareness_id;
      let editingQuestionId = null;
      let editorQuestionType = 'SINGLE';
      let editorOptions = [
        { tempId: 1, option_text: '', is_correct: 1 },
        { tempId: 2, option_text: '', is_correct: 0 }
      ];

      function populateQuestionProgramDropdown() {
        const sel = document.getElementById('question-program-select');
        sel.innerHTML = programs
          .map(
            (p) =>
              `<option value="${p.awareness_id}" ${p.awareness_id === selectedQuestionProgramId ? 'selected' : ''}>
                ${escapeHtml(p.title)} (v${escapeHtml(p.version_no)}) — [awareness_id: ${p.awareness_id}]
              </option>`
          )
          .join('');
      }

      document.getElementById('question-program-select').addEventListener('change', (e) => {
        selectedQuestionProgramId = Number(e.target.value);
        resetQuestionEditor();
        renderQuestionsWorkspace();
      });

      function resetQuestionEditor() {
        const progQs = questions.filter((q) => q.awareness_id === selectedQuestionProgramId);
        editingQuestionId = null;
        editorQuestionType = 'SINGLE';
        editorOptions = [
          { tempId: Date.now() + 1, option_text: '', is_correct: 1 },
          { tempId: Date.now() + 2, option_text: '', is_correct: 0 }
        ];

        document.getElementById('q-editor-title').textContent = 'Create New Question & Answer Options';
        document.getElementById('q-points').value = 1;
        document.getElementById('q-order').value = progQs.length + 1;
        document.getElementById('q-text').value = '';
        document.getElementById('q-form-error').style.display = 'none';
        document.getElementById('btn-cancel-q-edit').style.display = 'none';
        document.getElementById('btn-save-question').textContent = 'Save Question & Options';

        syncQuestionTypeButtons();
        renderOptionRows();
      }

      function syncQuestionTypeButtons() {
        document.querySelectorAll('.type-pill-btn[data-qtype]').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.qtype === editorQuestionType);
        });
        document.getElementById('btn-add-option').style.display = editorQuestionType === 'SINGLE' ? 'inline-flex' : 'none';
      }

      document.querySelectorAll('.type-pill-btn[data-qtype]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextType = btn.dataset.qtype;
          if (nextType === 'MULTIPLE') return; // Disabled
          editorQuestionType = nextType;
          if (nextType === 'TRUE_FALSE') {
            editorOptions = [
              { tempId: 1, option_text: 'True', is_correct: 1 },
              { tempId: 2, option_text: 'False', is_correct: 0 }
            ];
          } else if (
            nextType === 'SINGLE' &&
            editorOptions.length === 2 &&
            editorOptions[0].option_text === 'True' &&
            editorOptions[1].option_text === 'False'
          ) {
            editorOptions = [
              { tempId: Date.now() + 1, option_text: '', is_correct: 1 },
              { tempId: Date.now() + 2, option_text: '', is_correct: 0 }
            ];
          }
          syncQuestionTypeButtons();
          renderOptionRows();
        });
      });

      function renderOptionRows() {
        const container = document.getElementById('options-rows-container');
        const isTF = editorQuestionType === 'TRUE_FALSE';

        container.innerHTML = editorOptions
          .map(
            (opt, idx) => `
            <div class="option-row ${opt.is_correct === 1 ? 'correct' : ''}">
              <input type="radio" name="q-correct-radio" ${opt.is_correct === 1 ? 'checked' : ''} data-tid="${opt.tempId}" title="Mark as single correct answer" />
              <span class="mono" style="font-size:11px;color:var(--text-light);width:22px;">#${idx + 1}</span>
              <input type="text" value="${escapeHtml(opt.option_text)}" ${isTF ? 'readonly' : ''} data-tid="${opt.tempId}" placeholder="Answer option ${idx + 1} text..." />
              ${opt.is_correct === 1 ? '<span class="badge badge-ACTIVE">CORRECT (1)</span>' : ''}
              ${
                !isTF
                  ? `<button type="button" class="btn-ghost-icon danger btn-del-opt" data-tid="${opt.tempId}" ${editorOptions.length <= 2 ? 'disabled' : ''} title="Remove option">✕</button>`
                  : ''
              }
            </div>
          `
          )
          .join('');

        container.querySelectorAll('input[type="radio"]').forEach((radio) => {
          radio.addEventListener('change', () => {
            const tid = Number(radio.dataset.tid);
            editorOptions = editorOptions.map((o) => ({ ...o, is_correct: o.tempId === tid ? 1 : 0 }));
            renderOptionRows();
          });
        });

        container.querySelectorAll('input[type="text"]').forEach((inp) => {
          inp.addEventListener('input', () => {
            const tid = Number(inp.dataset.tid);
            const target = editorOptions.find((o) => o.tempId === tid);
            if (target) target.option_text = inp.value;
          });
        });

        container.querySelectorAll('.btn-del-opt').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (editorOptions.length <= 2) return;
            const tid = Number(btn.dataset.tid);
            editorOptions = editorOptions.filter((o) => o.tempId !== tid);
            if (!editorOptions.some((o) => o.is_correct === 1) && editorOptions.length > 0) {
              editorOptions[0].is_correct = 1;
            }
            renderOptionRows();
          });
        });
      }

      document.getElementById('btn-add-option').addEventListener('click', () => {
        if (editorQuestionType !== 'SINGLE') return;
        editorOptions.push({ tempId: Date.now() + Math.random(), option_text: '', is_correct: 0 });
        renderOptionRows();
      });

      document.getElementById('btn-reset-question').addEventListener('click', () => {
        resetQuestionEditor();
        renderQuestionsWorkspace();
      });
      document.getElementById('btn-cancel-q-edit').addEventListener('click', () => {
        resetQuestionEditor();
        renderQuestionsWorkspace();
      });

      function renderQuestionsWorkspace() {
        const prog = programs.find((p) => p.awareness_id === selectedQuestionProgramId);
        const progQs = questions
          .filter((q) => q.awareness_id === selectedQuestionProgramId)
          .sort((a, b) => a.display_order - b.display_order);

        document.getElementById('question-noquiz-warning').style.display =
          prog && prog.requires_quiz === 0 ? 'block' : 'none';
        document.getElementById('q-list-heading').textContent = `Program Questions (${progQs.length})`;
        document.getElementById('q-list-sub').textContent = `awareness_id = ${selectedQuestionProgramId}`;
        document.getElementById('q-editor-target-id').textContent = `submits awareness_id: ${selectedQuestionProgramId}`;

        const listEl = document.getElementById('questions-list-container');
        if (progQs.length === 0) {
          listEl.innerHTML = `<div style="padding:28px;text-align:center;color:var(--text-muted);font-size:12px;">No questions authored for this program yet.</div>`;
          return;
        }

        listEl.innerHTML = progQs
          .map((q) => {
            const correctOpt = q.options.find((o) => o.is_correct === 1);
            const isSelected = editingQuestionId === q.question_id;
            return `
              <div class="q-list-item ${isSelected ? 'selected' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="badge" style="background:var(--navy-900);color:#fff;">Q${q.display_order}</span>
                    <span class="mono" style="font-size:11px;color:var(--text-light);">#${q.question_id}</span>
                    <span class="badge ${q.question_type === 'TRUE_FALSE' ? 'badge-EXEMPTED' : 'badge-PENDING'}">${q.question_type}</span>
                    <span style="font-size:11px;color:var(--text-muted);">${q.points} pt(s)</span>
                  </div>
                  <div>
                    <button type="button" class="btn-ghost-icon btn-edit-q" data-qid="${q.question_id}" title="Edit Question & Options">✎</button>
                    <button type="button" class="btn-ghost-icon danger btn-del-q" data-qid="${q.question_id}" title="Delete Question">✕</button>
                  </div>
                </div>
                <div style="font-weight:600;color:var(--navy-900);margin-top:6px;">${escapeHtml(q.question_text)}</div>
                <div style="margin-top:6px;padding-top:6px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;font-size:11px;">
                  <span style="color:var(--text-muted);">${q.options.length} options</span>
                  <span style="color:var(--green-text);font-weight:600;">✓ ${escapeHtml(correctOpt ? correctOpt.option_text : '')}</span>
                </div>
              </div>
            `;
          })
          .join('');

        listEl.querySelectorAll('.btn-edit-q').forEach((btn) => {
          btn.addEventListener('click', () => {
            const qid = Number(btn.dataset.qid);
            const q = questions.find((item) => item.question_id === qid);
            if (!q) return;
            editingQuestionId = q.question_id;
            editorQuestionType = q.question_type;
            editorOptions = q.options.map((o, i) => ({
              tempId: o.option_id || i + 1,
              option_id: o.option_id,
              option_text: o.option_text,
              is_correct: o.is_correct
            }));
            document.getElementById('q-editor-title').textContent = `Editing Question #${q.question_id} & Options`;
            document.getElementById('q-points').value = q.points;
            document.getElementById('q-order').value = q.display_order;
            document.getElementById('q-text').value = q.question_text;
            document.getElementById('q-form-error').style.display = 'none';
            document.getElementById('btn-cancel-q-edit').style.display = 'inline-flex';
            document.getElementById('btn-save-question').textContent = 'Update Question & Options';
            syncQuestionTypeButtons();
            renderOptionRows();
            renderQuestionsWorkspace();
          });
        });

        listEl.querySelectorAll('.btn-del-q').forEach((btn) => {
          btn.addEventListener('click', () => {
            const qid = Number(btn.dataset.qid);
            questions = questions.filter((q) => q.question_id !== qid);
            if (editingQuestionId === qid) resetQuestionEditor();
            updateNavCounts();
            renderProgramsTable();
            renderQuestionsWorkspace();
            showToast('warning', 'Question Deleted', `Removed question_id=${qid} and its options.`);
          });
        });
      }

      // Sequential Two-Step Save: Question First -> Obtain question_id -> Save Options
      document.getElementById('question-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('q-form-error');
        errEl.style.display = 'none';

        const qText = document.getElementById('q-text').value.trim();
        const points = Number(document.getElementById('q-points').value) || 1;
        const order = Number(document.getElementById('q-order').value) || 1;

        if (!qText) {
          errEl.textContent = 'Question prompt (question_text) is required.';
          errEl.style.display = 'block';
          return;
        }
        if (editorOptions.length < 2 || editorOptions.some((o) => !o.option_text.trim())) {
          errEl.textContent = 'At least 2 non-empty answer options are required.';
          errEl.style.display = 'block';
          return;
        }
        const correctCount = editorOptions.filter((o) => o.is_correct === 1).length;
        if (correctCount !== 1) {
          errEl.textContent = 'Validation Failed: Exactly one option must be marked correct (is_correct = 1).';
          errEl.style.display = 'block';
          return;
        }

        const isNew = editingQuestionId === null;
        const step1Req = {
          awareness_id: selectedQuestionProgramId,
          question_text: qText,
          question_type: editorQuestionType,
          points,
          display_order: order
        };

        const obtainedQuestionId = isNew
          ? Math.max(5000, ...questions.map((q) => q.question_id)) + 1
          : editingQuestionId;

        const savedOptions = editorOptions.map((o, i) => ({
          option_id: o.option_id || Math.floor(9100 + Math.random() * 800 + i),
          question_id: obtainedQuestionId,
          option_text: o.option_text.trim(),
          is_correct: o.is_correct,
          display_order: i + 1
        }));

        const step2Req = {
          question_id: obtainedQuestionId,
          options: savedOptions.map(({ option_text, is_correct, display_order }) => ({
            option_text,
            is_correct,
            display_order
          }))
        };

        // Render Sequential Execution Trace
        const traceConsole = document.getElementById('q-trace-console');
        const traceGrid = document.getElementById('q-trace-grid');
        traceConsole.style.display = 'block';
        traceGrid.innerHTML = `
          <div class="trace-card">
            <div style="font-size:11px;font-weight:700;color:#60a5fa;">STEP 1: Persist awareness_question (${isNew ? '201 Created' : '200 OK'})</div>
            <pre>${escapeHtml(`${isNew ? 'POST' : 'PUT'} /api/v1/awareness-programs/${selectedQuestionProgramId}/questions\n${JSON.stringify(step1Req, null, 2)}`)}</pre>
            <div style="font-size:10px;color:#34d399;margin-top:6px;">↳ Returned question_id: ${obtainedQuestionId}</div>
          </div>
          <div class="trace-card">
            <div style="font-size:11px;font-weight:700;color:#60a5fa;">STEP 2: Persist awareness_question_option (200 OK)</div>
            <pre>${escapeHtml(`PUT /api/v1/awareness-questions/${obtainedQuestionId}/options\n${JSON.stringify(step2Req, null, 2)}`)}</pre>
            <div style="font-size:10px;color:#34d399;margin-top:6px;">↳ Saved ${savedOptions.length} options bound to question_id=${obtainedQuestionId}</div>
          </div>
        `;

        const fullQuestion = {
          question_id: obtainedQuestionId,
          ...step1Req,
          options: savedOptions
        };

        if (isNew) {
          questions.push(fullQuestion);
          showToast('success', 'Question & Options Saved', `Step 1 created question_id=${obtainedQuestionId}; Step 2 saved ${savedOptions.length} options.`);
        } else {
          questions = questions.map((q) => (q.question_id === obtainedQuestionId ? fullQuestion : q));
          showToast('success', 'Question & Options Updated', `Updated question_id=${obtainedQuestionId} and synced options.`);
        }

        updateNavCounts();
        renderProgramsTable();
        resetQuestionEditor();
        renderQuestionsWorkspace();
      });

      document.getElementById('btn-clear-trace').addEventListener('click', () => {
        document.getElementById('q-trace-console').style.display = 'none';
      });

      // ======================================================================
      // 6. SCREEN 3: AWARENESS ASSIGNMENT MANAGEMENT
      // ======================================================================
      let selectedNewAssignUserIds = [];
      let activeEditAssignmentId = null;

      function populateAssignmentProgramFilter() {
        const sel = document.getElementById('assign-filter-program');
        const current = sel.value || 'ALL';
        sel.innerHTML =
          `<option value="ALL">All Programs</option>` +
          programs
            .map((p) => `<option value="${p.awareness_id}" ${String(p.awareness_id) === current ? 'selected' : ''}>${escapeHtml(p.title)} (v${escapeHtml(p.version_no)})</option>`)
            .join('');
      }

      function renderAssignmentsTable() {
        const q = document.getElementById('assign-search').value.toLowerCase();
        const progFilter = document.getElementById('assign-filter-program').value;
        const statusFilter = document.getElementById('assign-filter-status').value;

        const rows = assignments
          .map((a) => ({
            ...a,
            program: programs.find((p) => p.awareness_id === a.awareness_id),
            user: IT_DB_USERS.find((u) => u.user_id === a.user_id)
          }))
          .filter((r) => {
            const matchP = progFilter === 'ALL' || r.awareness_id === Number(progFilter);
            const matchS = statusFilter === 'ALL' || r.status === statusFilter;
            const matchQ =
              !q ||
              String(r.user_id).includes(q) ||
              (r.user &&
                (r.user.full_name.toLowerCase().includes(q) ||
                  r.user.emp_code.toLowerCase().includes(q) ||
                  r.user.department.toLowerCase().includes(q)));
            return matchP && matchS && matchQ;
          });

        const tbody = document.getElementById('assignments-tbody');
        if (rows.length === 0) {
          tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-muted);">No assignments match your filter criteria.</td></tr>`;
          return;
        }

        tbody.innerHTML = rows
          .map(
            (r) => `
            <tr>
              <td class="mono" style="font-size:11px;color:var(--text-light);">#${r.assignment_id}</td>
              <td>
                <div style="font-weight:600;color:var(--navy-900);">${escapeHtml(r.user ? r.user.full_name : 'Unknown')}</div>
                <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">
                  <span class="table-tag">user_id: ${r.user_id}</span>
                  <span>• ${escapeHtml(r.user ? r.user.emp_code : '')}</span>
                  <span>• ${escapeHtml(r.user ? r.user.department : '')}</span>
                </div>
              </td>
              <td style="max-width:210px;">
                <div style="font-weight:600;color:var(--navy-800);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escapeHtml(r.program ? r.program.title : 'Program #' + r.awareness_id)}
                </div>
                <div class="mono" style="font-size:11px;color:var(--blue-700);">v${escapeHtml(r.program ? r.program.version_no : '?')} (ID: ${r.awareness_id})</div>
              </td>
              <td><span class="table-tag">${escapeHtml(r.assignment_reason)}</span></td>
              <td class="mono" style="font-size:11.5px;">${escapeHtml(r.due_date)}</td>
              <td><span class="badge badge-${r.status}">${r.status}</span></td>
              <td style="font-size:11px;color:var(--text-muted);">
                <div>Viewed: <span class="mono" style="color:var(--navy-800);">${formatTimestamp(r.first_viewed_at)}</span></div>
                <div>Done: <span class="mono" style="color:var(--navy-800);">${formatTimestamp(r.completed_at)}</span></div>
              </td>
              <td style="text-align:right;white-space:nowrap;">
                <button type="button" class="btn-ghost-icon btn-view-assign" data-aid="${r.assignment_id}" title="View Assignment Audit">👁</button>
                <button type="button" class="btn-ghost-icon btn-edit-assign" data-aid="${r.assignment_id}" title="Edit / Manage Exemption">✎</button>
              </td>
            </tr>
          `
          )
          .join('');

        tbody.querySelectorAll('.btn-view-assign').forEach((btn) => {
          btn.addEventListener('click', () => openEditAssignmentModal('view', Number(btn.dataset.aid)));
        });
        tbody.querySelectorAll('.btn-edit-assign').forEach((btn) => {
          btn.addEventListener('click', () => openEditAssignmentModal('edit', Number(btn.dataset.aid)));
        });
      }

      document.getElementById('assign-search').addEventListener('input', renderAssignmentsTable);
      document.getElementById('assign-filter-program').addEventListener('change', renderAssignmentsTable);
      document.getElementById('assign-filter-status').addEventListener('change', renderAssignmentsTable);

      // Create Assignment Modal
      function renderAssignUserChecklist() {
        const q = document.getElementById('ac-user-search').value.toLowerCase();
        const filtered = IT_DB_USERS.filter(
          (u) =>
            u.full_name.toLowerCase().includes(q) ||
            u.emp_code.toLowerCase().includes(q) ||
            u.department.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q)
        );

        document.getElementById('ac-selected-ids').textContent = `user_ids: [${selectedNewAssignUserIds.join(', ')}]`;
        const listEl = document.getElementById('ac-user-list');

        listEl.innerHTML = filtered
          .map((u) => {
            const checked = selectedNewAssignUserIds.includes(u.user_id);
            return `
              <label class="user-check-row ${checked ? 'checked' : ''}">
                <div style="display:flex;align-items:center;gap:8px;">
                  <input type="checkbox" ${checked ? 'checked' : ''} data-uid="${u.user_id}" />
                  <div>
                    <div style="font-weight:600;color:var(--navy-900);">${escapeHtml(u.full_name)} <span style="font-weight:400;color:var(--text-muted);">(${escapeHtml(u.emp_code)})</span></div>
                    <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(u.department)} • ${escapeHtml(u.email)}</div>
                  </div>
                </div>
                <span class="table-tag">user_id: ${u.user_id}</span>
              </label>
            `;
          })
          .join('');

        listEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
          cb.addEventListener('change', () => {
            const uid = Number(cb.dataset.uid);
            if (cb.checked) {
              if (!selectedNewAssignUserIds.includes(uid)) selectedNewAssignUserIds.push(uid);
            } else {
              selectedNewAssignUserIds = selectedNewAssignUserIds.filter((id) => id !== uid);
            }
            renderAssignUserChecklist();
          });
        });
      }

      function updateCreateAssignDueDate() {
        const pid = Number(document.getElementById('ac-program').value);
        const prog = programs.find((p) => p.awareness_id === pid);
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('ac-due-date').textContent = prog ? addDays(today, prog.due_days) : '—';
      }

      document.getElementById('btn-open-assign-modal').addEventListener('click', () => {
        selectedNewAssignUserIds = [];
        document.getElementById('ac-user-search').value = '';
        document.getElementById('assign-create-error').style.display = 'none';

        const activeProgs = programs.filter((p) => p.status !== 'ARCHIVED');
        document.getElementById('ac-program').innerHTML = activeProgs
          .map((p) => `<option value="${p.awareness_id}">${escapeHtml(p.title)} (v${escapeHtml(p.version_no)}) — SLA: ${p.due_days}d</option>`)
          .join('');

        updateCreateAssignDueDate();
        renderAssignUserChecklist();
        document.getElementById('assign-create-backdrop').classList.add('open');
      });

      document.getElementById('ac-program').addEventListener('change', updateCreateAssignDueDate);
      document.getElementById('ac-user-search').addEventListener('input', renderAssignUserChecklist);
      document.getElementById('btn-close-assign-create').addEventListener('click', () => {
        document.getElementById('assign-create-backdrop').classList.remove('open');
      });
      document.getElementById('btn-cancel-assign-create').addEventListener('click', () => {
        document.getElementById('assign-create-backdrop').classList.remove('open');
      });

      document.getElementById('btn-submit-assign-create').addEventListener('click', () => {
        const errEl = document.getElementById('assign-create-error');
        if (selectedNewAssignUserIds.length === 0) {
          errEl.textContent = 'Select at least one employee from it_db.users.';
          errEl.style.display = 'block';
          return;
        }

        const awarenessId = Number(document.getElementById('ac-program').value);
        const reason = document.getElementById('ac-reason').value;
        const dueDate = document.getElementById('ac-due-date').textContent;
        const nowIso = new Date().toISOString();

        selectedNewAssignUserIds.forEach((uid, idx) => {
          assignments.unshift({
            assignment_id: Math.max(70000, ...assignments.map((a) => a.assignment_id)) + 1 + idx,
            awareness_id: awarenessId,
            user_id: uid,
            assignment_reason: reason,
            assigned_by: CURRENT_ADMIN.email,
            assigned_at: nowIso,
            due_date: dueDate,
            status: 'PENDING',
            first_viewed_at: null,
            completed_at: null,
            exemption_reason: null,
            exempted_by: null,
            exempted_at: null
          });
        });

        document.getElementById('assign-create-backdrop').classList.remove('open');
        updateNavCounts();
        renderAssignmentsTable();
        showToast('success', `Created ${selectedNewAssignUserIds.length} Assignment(s)`, 'Initialized status=PENDING and stored user_id references only.');
      });

      // View / Edit (Exempt) Assignment Modal
      function openEditAssignmentModal(mode, assignmentId) {
        activeEditAssignmentId = assignmentId;
        const isReadOnly = mode === 'view';
        const rec = assignments.find((a) => a.assignment_id === assignmentId);
        if (!rec) return;

        const prog = programs.find((p) => p.awareness_id === rec.awareness_id);
        const user = IT_DB_USERS.find((u) => u.user_id === rec.user_id);

        document.getElementById('assign-edit-title').textContent = isReadOnly
          ? `Assignment Audit #${rec.assignment_id}`
          : `Manage Assignment #${rec.assignment_id}`;
        document.getElementById('ae-endpoint').textContent = `PATCH /api/v1/awareness-assignments/${rec.assignment_id}`;

        const badge = document.getElementById('ae-status-badge');
        badge.textContent = rec.status;
        badge.className = `badge badge-${rec.status}`;

        document.getElementById('btn-ae-switch-edit').style.display =
          isReadOnly && rec.status !== 'COMPLETED' ? 'inline-flex' : 'none';
        document.getElementById('btn-save-assign-edit').style.display =
          !isReadOnly && rec.status !== 'COMPLETED' ? 'inline-flex' : 'none';

        document.getElementById('ae-emp-name').textContent = user ? user.full_name : 'Unknown';
        document.getElementById('ae-emp-meta').textContent = `user_id: ${rec.user_id} (${user ? user.emp_code : ''})`;
        document.getElementById('ae-prog-title').textContent = prog ? prog.title : `Program #${rec.awareness_id}`;
        document.getElementById('ae-prog-meta').textContent = `Reason: ${rec.assignment_reason} • Due: ${rec.due_date}`;

        document.getElementById('ae-ro-viewed').textContent = formatTimestamp(rec.first_viewed_at);
        document.getElementById('ae-ro-completed').textContent = formatTimestamp(rec.completed_at);
        document.getElementById('ae-ro-exempted-by').textContent = rec.exempted_by || '—';
        document.getElementById('ae-ro-exempted-at').textContent = formatTimestamp(rec.exempted_at);

        const sel = document.getElementById('ae-status-select');
        sel.value = rec.status;
        sel.disabled = isReadOnly || rec.status === 'COMPLETED';

        const reasonTa = document.getElementById('ae-exemption-reason');
        reasonTa.value = rec.exemption_reason || '';
        reasonTa.disabled = isReadOnly;

        document.getElementById('ae-error').style.display = 'none';
        document.getElementById('ae-exemption-box').style.display = rec.status === 'EXEMPTED' ? 'flex' : 'none';
        document.getElementById('assign-edit-backdrop').classList.add('open');
      }

      document.getElementById('ae-status-select').addEventListener('change', (e) => {
        document.getElementById('ae-error').style.display = 'none';
        document.getElementById('ae-exemption-box').style.display = e.target.value === 'EXEMPTED' ? 'flex' : 'none';
      });

      document.getElementById('btn-ae-switch-edit').addEventListener('click', () => {
        if (activeEditAssignmentId) openEditAssignmentModal('edit', activeEditAssignmentId);
      });

      document.getElementById('btn-close-assign-edit').addEventListener('click', () => {
        document.getElementById('assign-edit-backdrop').classList.remove('open');
      });
      document.getElementById('btn-cancel-assign-edit').addEventListener('click', () => {
        document.getElementById('assign-edit-backdrop').classList.remove('open');
      });

      document.getElementById('btn-save-assign-edit').addEventListener('click', () => {
        const rec = assignments.find((a) => a.assignment_id === activeEditAssignmentId);
        if (!rec) return;

        const nextStatus = document.getElementById('ae-status-select').value;
        const reasonText = document.getElementById('ae-exemption-reason').value.trim();
        const errEl = document.getElementById('ae-error');

        if (nextStatus === 'COMPLETED' && rec.status !== 'COMPLETED') {
          errEl.textContent = 'Forbidden: COMPLETED status cannot be manually forced by an administrator.';
          errEl.style.display = 'block';
          return;
        }

        if (nextStatus === 'EXEMPTED' && !reasonText) {
          errEl.textContent = 'Exemption justification (exemption_reason) is required when setting status to EXEMPTED.';
          errEl.style.display = 'block';
          return;
        }

        const nowIso = new Date().toISOString();
        const newlyExempted = nextStatus === 'EXEMPTED' && rec.status !== 'EXEMPTED';

        assignments = assignments.map((a) => {
          if (a.assignment_id !== rec.assignment_id) return a;
          return {
            ...a,
            status: nextStatus,
            exemption_reason: nextStatus === 'EXEMPTED' ? reasonText : null,
            exempted_by: nextStatus === 'EXEMPTED' ? (newlyExempted ? CURRENT_ADMIN.email : a.exempted_by || CURRENT_ADMIN.email) : null,
            exempted_at: nextStatus === 'EXEMPTED' ? (newlyExempted ? nowIso : a.exempted_at || nowIso) : null
          };
        });

        document.getElementById('assign-edit-backdrop').classList.remove('open');
        renderAssignmentsTable();
        showToast('success', `Assignment #${rec.assignment_id} Updated`, `Status saved as ${nextStatus}.`);
      });

      // ======================================================================
      // 7. COPY API SPEC BUTTON & INITIAL RENDER
      // ======================================================================
      document.getElementById('btn-copy-spec').addEventListener('click', () => {
        const text = document.getElementById('api-models-pre').textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text);
        }
        showToast('success', 'Copied to Clipboard', 'JSON request/response models copied.');
      });

      updateNavCounts();
      renderProgramsTable();
      populateQuestionProgramDropdown();
      resetQuestionEditor();
      renderQuestionsWorkspace();
      populateAssignmentProgramFilter();
      renderAssignmentsTable();
    })();
  