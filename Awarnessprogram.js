(function () {
  'use strict';

  const CURRENT_ADMIN = {
    email: 'sec_admin@kpost.internal',
    role: 'SEC_AWARENESS_ADMIN'
  };

  // ======================================================================
  // 1A. API ENDPOINTS, AUTH TOKEN & SESSION GUARD
  // ======================================================================
  const API_ORIGIN = window.KPOST_API_BASE_URL || 'https://internal-api-pilot-417010098988.us-east1.run.app';
  const EMPLOYEE_LOOKUP_PATH = window.KPOST_EMPLOYEE_LOOKUP_PATH || '/api/Internal/Account/GetUsers';
  const LOGIN_PAGE_URL = 'Login.html';
  const REQUIRE_LOGIN_REDIRECT = true;

  // Program Endpoints (1.1 - 1.5)
  const PROGRAMS_API = `${API_ORIGIN}/awareness-programs`;
  const CREATE_PROGRAM_WITH_PPT_API = `${API_ORIGIN}/awareness-programs/create-with-ppt`;

  // Question Endpoints (2.1 - 2.7)
  const QUESTIONS_API = `${API_ORIGIN}/awareness-question`;
  const QUESTION_WITH_OPTIONS_API = `${API_ORIGIN}/awareness-question/with-options`;
  const ALL_QUESTIONS_WITH_OPTIONS_API = `${API_ORIGIN}/awareness-question/with-options/Get-All`;

  // Assignment Endpoints (3.1 - 3.6)
  const ASSIGNMENTS_API = `${API_ORIGIN}/awareness-assignment`;

  // Employee Lookup Endpoint (Section 4: Accounts / GetUsers)
  const GET_USERS_API = `${API_ORIGIN}${EMPLOYEE_LOOKUP_PATH}`;

  function isValidToken(val) {
    if (typeof val !== 'string') return false;
    const cleaned = val.trim();
    return Boolean(cleaned && cleaned !== 'undefined' && cleaned !== 'null');
  }

  function resolveToken() {
    const candidates = [];
    try {
      const keys = ['accessToken', 'kpost_token', 'token', 'jwt'];
      keys.forEach((k) => {
        const lsVal = localStorage.getItem(k);
        if (lsVal === 'undefined' || lsVal === 'null') {
          localStorage.removeItem(k);
        } else if (lsVal) {
          candidates.push(lsVal);
        }

        const ssVal = sessionStorage.getItem(k);
        if (ssVal === 'undefined' || ssVal === 'null') {
          sessionStorage.removeItem(k);
        } else if (ssVal) {
          candidates.push(ssVal);
        }
      });
    } catch (_) {
      // Ignore storage access restrictions
    }

    for (const raw of candidates) {
      if (isValidToken(raw)) {
        return raw.trim();
      }
    }
    return '';
  }

  function clearSessionAndRedirect() {
    try {
      ['accessToken', 'kpost_token', 'refreshToken', 'token', 'jwt', 'kpost_user_email'].forEach((k) => {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      });
    } catch (_) {
      // Ignore storage errors
    }
    window.location.href = LOGIN_PAGE_URL;
  }

  function buildHeaders(isJson = true) {
    const headers = {};
    if (isJson) headers['Content-Type'] = 'application/json';
    const token = resolveToken();
    if (token) {
      headers['Authorization'] = token.toLowerCase().startsWith('bearer ') ? token : `Bearer ${token}`;
    }
    return headers;
  }

  async function safeFetch(url, options = {}, retries = 1) {
    let lastError;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        const response = await fetch(url, {
          cache: 'no-store',
          ...options
        });
        if (response.status === 401 && REQUIRE_LOGIN_REDIRECT) {
          clearSessionAndRedirect();
          throw new Error('HTTP 401 Unauthorized');
        }
        return response;
      } catch (err) {
        lastError = err;
        if (String(err?.message || '').includes('401')) throw err;
        if (attempt < retries) {
          await new Promise((res) => setTimeout(res, 300));
        }
      }
    }
    throw lastError;
  }

  function extractList(data, keys = ['items', 'data', 'rows', 'result', 'programs', 'questions', 'assignments', 'users']) {
    if (Array.isArray(data)) return data;
    for (const key of keys) {
      if (data && Array.isArray(data[key])) return data[key];
    }
    return [];
  }

  // ======================================================================
  // 1B. BILINGUAL I18N DICTIONARY & LANGUAGE ENGINE (EN / AR)
  // ======================================================================
  const LANG_STORAGE_KEY = 'kpost_awareness_lang';
  let currentLang = 'en';

  const I18N = {
    en: {
      'doc.title': 'KPOST Security Awareness Training System — Admin Console',
      'lang.switcherLabel': 'Language switcher',
      'topbar.toggleNav': 'Toggle navigation',
      'topbar.brandTitle': 'KPOST Security Awareness Admin',
      'topbar.apiMode': 'REST API MODE',
      'topbar.brandSub': 'Information Security Governance & Compliance Console',
      'topbar.dbGuard': 'Zero Direct MySQL • API Gateway Only',
      'topbar.logout': 'Sign Out',
      'nav.adminScreens': 'Administration Screens',
      'nav.programs': '1. Awareness Programs',
      'nav.questions': '2. Question & Option Bank',
      'nav.assignments': '3. User Assignments',
      'nav.archSpecs': 'Architecture & Specs',
      'nav.specs': '4. API Contracts & Guide',
      'sidebar.securityTitle': '🔒 Security Boundary',
      'sidebar.securityDesc': 'Browser never connects directly to MySQL. Employee lookups query read-only <code style="color:#93c5fd;">Accounts / GetUsers</code> API proxy and store integer <code style="color:#93c5fd;">employeeId</code> only.',
      'common.actions': 'Actions',
      'common.close': 'Close',
      'common.cancel': 'Cancel',
      'common.cancelEdit': 'Cancel Edit',
      'common.yes': 'Yes (1)',
      'common.no': 'No (0)',
      'common.unknown': 'Unknown',
      'status.ACTIVE': 'ACTIVE',
      'status.DRAFT': 'DRAFT',
      'status.CLOSED': 'CLOSED',
      'status.ARCHIVED': 'ARCHIVED',
      'status.PENDING': 'PENDING',
      'status.IN_PROGRESS': 'IN_PROGRESS',
      'status.COMPLETED': 'COMPLETED',
      'status.OVERDUE': 'OVERDUE',
      'status.EXEMPTED': 'EXEMPTED',
      'type.ANNUAL': 'ANNUAL',
      'type.NEW_EMPLOYEE': 'NEW_EMPLOYEE',
      'type.SPECIAL': 'SPECIAL',
      'type.REMEDIAL': 'REMEDIAL',
      'type.PHISHING': 'PHISHING',
      'type.DATA_PRIVACY': 'DATA_PRIVACY',
      'type.PASSWORD_HYGIENE': 'PASSWORD_HYGIENE',
      'type.MALWARE': 'MALWARE',
      'type.PHYSICAL_SECURITY': 'PHYSICAL_SECURITY',
      'type.COMPLIANCE': 'COMPLIANCE',
      'reason.ANNUAL': 'ANNUAL',
      'reason.NEW_EMPLOYEE': 'NEW_EMPLOYEE',
      'reason.ROLE_CHANGE': 'ROLE_CHANGE',
      'reason.INCIDENT': 'INCIDENT',
      'reason.MANUAL': 'MANUAL',
      'qtype.SINGLE': 'SINGLE',
      'qtype.TRUE_FALSE': 'TRUE_FALSE',
      'qtype.MULTIPLE': '🔒 MULTIPLE',
      'qtype.tfTrue': 'True',
      'qtype.tfFalse': 'False',
      's1.title': 'Awareness Program Management',
      's1.desc': 'Manage training curricula, upload PPT/PPTX decks to Google Cloud Storage with client-side SHA-256 verification, and configure quiz/acknowledgement thresholds.',
      's1.btnNew': '+ New Awareness Program',
      's1.searchPlaceholder': 'Search by title, version, or PPT filename...',
      's1.filterStatusAria': 'Filter by status',
      's1.filterTypeAria': 'Filter by training type',
      's1.allStatuses': 'All Statuses',
      's1.allTypes': 'All Training Types',
      's1.colTitle': 'ID / Program Title',
      's1.colType': 'Training Type',
      's1.colDeck': 'GCS Deck & SHA-256',
      's1.colQuiz': 'Quiz & Acknowledgement',
      's1.colSchedule': 'Schedule & SLA',
      's1.colStatus': 'Status',
      's1.empty': 'No awareness programs match the current filter criteria.',
      's1.quizBadge': 'Quiz: ≥{score}% ({attempts}x)',
      's1.qsLink': '[{count} Qs]',
      's1.noQuiz': 'No Quiz (Deck Only)',
      's1.ackRequired': 'Ack Required:',
      's1.fromLabel': 'From:',
      's1.toLabel': 'To:',
      's1.dueSlaDays': 'Due SLA: {days} days',
      's1.viewTitle': 'View Program & Payload',
      's1.editTitle': 'Edit Program',
      's1.delTitle': 'Delete Program',
      's1.confirmDelete': 'Delete awareness program #{id} ("{title}")? Note: Related assignments or questions may block deletion.',
      's1.toastDeletedTitle': 'Program Deleted',
      's1.toastDeletedMsg': 'Deleted awareness program #{id}.',
      's1.toastDeleteBlockedTitle': 'Deletion Blocked',
      's1.toastDeleteBlockedMsg': 'Cannot delete program #{id}: related questions or assignments exist.',
      's2.title': 'Question & Answer Option Management',
      's2.desc': 'Unified authoring screen: select a program, manage question items on the left, and configure single-correct options on the right.',
      's2.targetProgram': 'Target Program:',
      's2.noQuizWarning': '<strong>Warning:</strong> Selected program has <code>requires_quiz = 0</code>. Questions saved here remain stored, but learners will skip assessment until <code>requires_quiz = 1</code> is enabled on Screen 1.',
      's2.btnNewQ': '+ New Question',
      's2.qTypeLabel': 'Question Type <span class="req">*</span>',
      's2.multipleDisabled': 'MULTIPLE choice is disabled in v1',
      's2.points': 'Points',
      's2.order': 'Order',
      's2.qPromptLabel': 'Question Prompt (<code>question_text</code>) <span class="req">*</span>',
      's2.qPromptPlaceholder': 'Enter the security awareness question prompt...',
      's2.optionsHeading': 'Answer Options (<code>awareness_question_option</code>)',
      's2.optionsSub': 'Select the radio button for the <strong>single</strong> correct option (<code>is_correct = 1</code>).',
      's2.btnAddOpt': '+ Add Option',
      's2.seqHint': 'Atomic Endpoint: <code>POST /awareness-question/with-options</code> persists question &amp; options together.',
      's2.traceTitle': '▶ REST Persistence Trace',
      's2.clearLog': 'Clear Log',
      's2.listHeading': 'Program Questions ({count})',
      's2.listSub': 'awareness_id = {id}',
      's2.editorTargetId': 'submits awarenessId: {id}',
      's2.editorCreateTitle': 'Create New Question & Answer Options',
      's2.editorEditTitle': 'Editing Question #{id} & Options',
      's2.btnSaveNew': 'Save Question & Options',
      's2.btnSaveEdit': 'Update Question & Options',
      's2.emptyList': 'No questions authored for this program yet.',
      's2.ptsUnit': '{pts} pt(s)',
      's2.optionsCount': '{count} options',
      's2.editBtnTitle': 'Edit Question & Options',
      's2.delBtnTitle': 'Delete Question',
      's2.optRadioTitle': 'Mark as single correct answer',
      's2.optPlaceholder': 'Answer option {num} text...',
      's2.optCorrectBadge': 'CORRECT (1)',
      's2.optDelTitle': 'Remove option',
      's2.errPromptReq': 'Question prompt (question_text) is required.',
      's2.errOptionsReq': 'At least 2 non-empty answer options are required.',
      's2.errCorrectReq': 'Validation Failed: Exactly one option must be marked correct (is_correct = 1).',
      's2.traceStep1': 'STEP 1: Persist awareness_question ({code})',
      's2.traceStep1Sub': '↳ Returned questionId: {id}',
      's2.traceStep2': 'STEP 2: Bound awareness_question_option',
      's2.traceStep2Sub': '↳ Saved {count} options bound to questionId={id}',
      's2.toastSavedTitle': 'Question & Options Saved',
      's2.toastSavedMsg': 'Created questionId={id} with {count} options.',
      's2.toastUpdatedTitle': 'Question & Options Updated',
      's2.toastUpdatedMsg': 'Updated questionId={id}.',
      's2.toastDeletedTitle': 'Question Deleted',
      's2.toastDeletedMsg': 'Removed questionId={id} and its options.',
      's3.title': 'Awareness Assignment Management',
      's3.desc': 'Assign programs to employees from <code>it_db.users</code> (persisting <code>employeeId</code> / <code>user_id</code> only). Manage exemptions while enforcing system-controlled completion states.',
      's3.btnAssign': '+ Assign Training',
      's3.searchPlaceholder': 'Search employee name, Civil ID, department, or employeeId...',
      's3.filterProgramAria': 'Filter by program',
      's3.filterStatusAria': 'Filter by assignment status',
      's3.colId': 'Assign ID',
      's3.colEmployee': 'Employee (<code>user_id</code> FK)',
      's3.colProgram': 'Awareness Program',
      's3.colReason': 'Reason',
      's3.colDue': 'Due Date',
      's3.colStatus': 'Status',
      's3.colTimestamps': 'System Timestamps',
      's3.allPrograms': 'All Programs',
      's3.empty': 'No assignments match your filter criteria.',
      's3.viewedLabel': 'Viewed:',
      's3.doneLabel': 'Done:',
      's3.viewTitle': 'View Assignment Audit',
      's3.editTitle': 'Edit / Manage Exemption',
      's3.delTitle': 'Delete Assignment',
      's3.confirmDelete': 'Delete assignment #{id}? Confirm retention requirements before removing completed training history.',
      's3.toastDeletedTitle': 'Assignment Deleted',
      's3.toastDeletedMsg': 'Deleted assignment #{id}.',
      's4.title': 'REST API Contracts & Architecture Implementation Guide',
      's4.tag': '18 Documented Endpoints',
      's4.desc': 'Standard request/response models, multipart PPT upload flow, and MySQL database isolation rules.',
      's4.c1Title': '1. Zero Direct MySQL Access',
      's4.c1Desc': 'The browser communicates strictly via authenticated HTTPS REST endpoints. Cross-database employee lookup queries read-only <code>Accounts / GetUsers</code> and persists integer <code>employeeId</code> foreign keys only in <code>awareness_assignment</code>.',
      's4.c2Title': '2. Multipart PPT Upload & SHA-256 Flow',
      's4.c2Desc': 'Client computes SHA-256 via <code>crypto.subtle.digest(\'SHA-256\', buf)</code> and submits program fields + file via <code>POST /awareness-programs/create-with-ppt</code> (<code>multipart/form-data</code>).',
      's4.c3Title': '3. Server-Enforced State Invariants',
      's4.c3Desc': 'Backend rejects manual <code>COMPLETED</code> updates, sets <code>passing_score=NULL</code> and <code>max_attempts=NULL</code> when <code>requires_quiz=0</code>, and records exemptions via <code>PATCH /awareness-assignment/{id}/exempt</code>.',
      's4.colMethod': 'HTTP Method',
      's4.colEndpoint': 'Endpoint',
      's4.colTable': 'Target Table',
      's4.colRules': 'Validation & Execution Rules',
      's4.rule1': 'Creates program + uploads PPT via <code>POST /awareness-programs/create-with-ppt</code>; lists, updates via <code>PATCH</code>, or deletes via <code>DELETE</code>.',
      's4.rule2': 'Creates question + options atomically (<code>SINGLE</code> or <code>TRUE_FALSE</code>; <code>SUM(isCorrect) === 1</code>). Restrict <code>isCorrect</code> to admins.',
      's4.rule3': 'Retrieves basic question headers or updates <code>questionText</code> via <code>PATCH /awareness-question/{id}</code>.',
      's4.rule4': 'Returns <code>employeeId</code>, <code>employeeName</code>, and <code>civilId</code> for employee lookup.',
      's4.rule5': 'Initializes <code>PENDING</code>; supports <code>PATCH /{id}/exempt</code> with mandatory <code>reason</code>; blocks manual <code>COMPLETED</code>.',
      's4.copyBtn': 'Copy JSON Models',
      's4.toastCopiedTitle': 'Copied to Clipboard',
      's4.toastCopiedMsg': 'JSON request/response models copied.',
      'drawer.switchEdit': 'Switch to Edit',
      'drawer.tabForm': 'Program Configuration Form',
      'drawer.tabJson': 'REST JSON Payload Preview',
      'drawer.titleLabel': 'Program Title <span class="req">*</span>',
      'drawer.titlePlaceholder': 'e.g., Annual Phishing & Social Engineering Defense',
      'drawer.versionLabel': 'Version No <span class="req">*</span>',
      'drawer.typeLabel': 'Training Type',
      'drawer.statusLabel': 'Status',
      'drawer.descLabel': 'Description',
      'drawer.descPlaceholder': 'Describe training objectives and target employee audience...',
      'drawer.gcsLabel': 'Google Cloud Storage Deck Upload (<code>.ppt</code> / <code>.pptx</code>) <span class="req">*</span>',
      'drawer.autoSha': 'Auto WebCrypto SHA-256',
      'drawer.dropTitle': 'Click to select a <code style="color:var(--blue-700);">.ppt</code> or <code style="color:var(--blue-700);">.pptx</code> presentation file',
      'drawer.dropSub': 'Computes SHA-256 digest in browser and uploads with program via multipart/form-data (max 100MB)',
      'drawer.quizRulesTitle': 'Assessment & Quiz Rules',
      'drawer.quizRulesSub': 'When <code>requires_quiz = 0</code>, passing score &amp; max attempts are strictly disabled and nulled.',
      'drawer.passingScore': 'Passing Score (%)',
      'drawer.maxAttempts': 'Max Attempts (Default 3)',
      'drawer.ackSub': 'Digital policy sign-off',
      'drawer.effectiveLabel': 'Effective From <span class="req">*</span>',
      'drawer.effectiveToLabel': 'Effective To <span class="req">*</span>',
      'drawer.dueDaysLabel': 'Due Days (SLA) <span class="req">*</span>',
      'drawer.jsonCheck': '<strong>API Payload Check:</strong> Verify that <code>passing_score</code> and <code>max_attempts</code> serialize as <code>null</code> whenever <code>requires_quiz === 0</code>.',
      'drawer.saveBtn': 'Save Awareness Program',
      'drawer.titleCreate': 'Create New Awareness Program',
      'drawer.titleEdit': 'Edit Program #{id}',
      'drawer.titleView': 'Inspect Program #{id}',
      'drawer.reqQuiz': 'requires_quiz ({val})',
      'drawer.reqAck': 'Requires Ack ({val})',
      'drawer.disabledPlaceholder': 'Disabled (requires_quiz=0)',
      'drawer.errInvalidPpt': 'Invalid file format. Only .ppt or .pptx files are permitted.',
      'drawer.errFileTooLarge': 'File exceeds the 100MB upload limit.',
      'drawer.stepSha': 'Computing client-side WebCrypto SHA-256 hash...',
      'drawer.stepSignedUrl': 'Preparing multipart/form-data payload...',
      'drawer.stepUploading': 'Uploading presentation file with program...',
      'drawer.stepDone': 'SHA-256 Digest Computed & Ready',
      'drawer.errTitleReq': 'Program title is required.',
      'drawer.errVersionReq': 'Version number is required.',
      'drawer.errPptReq': 'A .ppt or .pptx deck must be selected for new program creation.',
      'drawer.errPassingRange': 'Enter 0–100.',
      'drawer.errAttemptsRange': 'Enter 1–10.',
      'drawer.errEffectiveReq': 'Effective start date is required.',
      'drawer.errEffectiveToReq': 'Effective end date must be on or after Effective From.',
      'drawer.errDueDaysMin': 'Due days must be ≥ 1.',
      'drawer.toastCreatedTitle': 'Program Created (201 Created)',
      'drawer.toastCreatedMsg': 'Created "{title}" v{version} (ID #{id}).',
      'drawer.toastUpdatedTitle': 'Program Updated (200 OK)',
      'drawer.toastUpdatedMsg': 'Updated "{title}" v{version}.',
      'ac.title': 'Assign Security Awareness Training',
      'ac.programLabel': 'Awareness Program (<code>awareness_program</code>) <span class="req">*</span>',
      'ac.empLookupLabel': 'Employee Lookup (<code>Accounts / GetUsers</code>) <span class="req">*</span>',
      'ac.empSearchPlaceholder': 'Filter by employee name, Civil ID, department, or employeeId...',
      'ac.piiNote': 'Persists integer <code>employeeId</code> (<code>user_id</code>) foreign key only; employee PII remains isolated in <code>it_db.users</code>.',
      'ac.reasonLabel': 'Assignment Reason <span class="req">*</span>',
      'ac.initialStatus': 'Initial Status',
      'ac.initialStatusVal': '🔒 PENDING',
      'ac.dueDate': 'Due Date',
      'ac.submitBtn': 'Create Assignment(s)',
      'ac.progSlaOpt': '{title} (v{version}) — SLA: {days}d',
      'ac.errNoUser': 'Select at least one employee from Accounts / GetUsers.',
      'ac.errDueDate': 'Due Date must be on or after today.',
      'ac.toastCreatedTitle': 'Created {count} Assignment(s)',
      'ac.toastCreatedMsg': 'Initialized status=PENDING and stored employeeId references only.',
      'ae.switchEdit': 'Edit / Exempt',
      'ae.assignedEmp': 'Assigned Employee',
      'ae.progReason': 'Program & Reason',
      'ae.auditHeading': '🔒 System-Controlled Audit & Telemetry Fields (Read-Only)',
      'ae.exemptedByLabel': 'exempted_by (system-generated):',
      'ae.exemptedAtLabel': 'exempted_at (system-generated):',
      'ae.statusLabel': 'Assignment Status',
      'ae.exemptedOpt': 'EXEMPTED (Requires exemption_reason)',
      'ae.completedOpt': 'COMPLETED — Locked (Cannot be manually forced by admin)',
      'ae.statusHint': 'Admins may grant <code>EXEMPTED</code> status with a documented reason, but cannot manually force <code>COMPLETED</code>.',
      'ae.exemptionLabel': 'Exemption Justification (<code>exemption_reason</code>) <span class="req">*</span>',
      'ae.exemptionPlaceholder': 'Provide policy waiver reference, executive approval ticket, or leave documentation...',
      'ae.exemptionNote': 'Saving calls <code>PATCH /awareness-assignment/{id}/exempt</code> and stamps server <code>exempted_by</code> and UTC <code>exempted_at</code>.',
      'ae.saveBtn': 'Save Changes',
      'ae.titleAudit': 'Assignment Audit #{id}',
      'ae.titleManage': 'Manage Assignment #{id}',
      'ae.reasonDueMeta': 'Reason: {reason} • Due: {due}',
      'ae.errCompletedForbidden': 'Forbidden: COMPLETED status cannot be manually forced by an administrator.',
      'ae.errExemptionReq': 'Exemption justification (exemption_reason) is required when setting status to EXEMPTED.',
      'ae.toastUpdatedTitle': 'Assignment #{id} Updated',
      'ae.toastUpdatedMsg': 'Status saved as {status}.'
    },
    ar: {
      'doc.title': 'نظام التدريب على التوعية الأمنية KPOST — وحدة تحكم المسؤول',
      'lang.switcherLabel': 'مبدّل اللغة',
      'topbar.toggleNav': 'تبديل قائمة التنقل',
      'topbar.brandTitle': 'إدارة التوعية الأمنية KPOST',
      'topbar.apiMode': 'وضع REST API',
      'topbar.brandSub': 'وحدة تحكم حوكمة أمن المعلومات والامتثال',
      'topbar.dbGuard': 'بدون اتصال مباشر بـ MySQL • بوابة API فقط',
      'topbar.logout': 'تسجيل الخروج',
      'nav.adminScreens': 'شاشات الإدارة',
      'nav.programs': '1. برامج التوعية',
      'nav.questions': '2. بنك الأسئلة والخيارات',
      'nav.assignments': '3. تعيينات المستخدمين',
      'nav.archSpecs': 'البنية والمواصفات',
      'nav.specs': '4. عقود API والدليل',
      'sidebar.securityTitle': '🔒 الحدود الأمنية',
      'sidebar.securityDesc': 'لا يتصل المتصفح مباشرة بـ MySQL مطلقًا. تستعلم عمليات البحث عن الموظفين عبر وكيل <code style="color:#93c5fd;">Accounts / GetUsers</code> وتخزن <code style="color:#93c5fd;">employeeId</code> الرقمي فقط.',
      'common.actions': 'الإجراءات',
      'common.close': 'إغلاق',
      'common.cancel': 'إلغاء',
      'common.cancelEdit': 'إلغاء التعديل',
      'common.yes': 'نعم (1)',
      'common.no': 'لا (0)',
      'common.unknown': 'غير معروف',
      'status.ACTIVE': 'نشط',
      'status.DRAFT': 'مسودة',
      'status.CLOSED': 'مغلق',
      'status.ARCHIVED': 'مؤرشف',
      'status.PENDING': 'قيد الانتظار',
      'status.IN_PROGRESS': 'قيد التنفيذ',
      'status.COMPLETED': 'مكتمل',
      'status.OVERDUE': 'متأخر',
      'status.EXEMPTED': 'معفى',
      'type.ANNUAL': 'سنوي',
      'type.NEW_EMPLOYEE': 'موظف جديد',
      'type.SPECIAL': 'خاص',
      'type.REMEDIAL': 'علاجي',
      'type.PHISHING': 'التصيد الاحتيالي',
      'type.DATA_PRIVACY': 'خصوصية البيانات',
      'type.PASSWORD_HYGIENE': 'أمان كلمات المرور',
      'type.MALWARE': 'البرمجيات الخبيثة',
      'type.PHYSICAL_SECURITY': 'الأمن المادي',
      'type.COMPLIANCE': 'الامتثال',
      'reason.ANNUAL': 'سنوي',
      'reason.NEW_EMPLOYEE': 'موظف جديد',
      'reason.ROLE_CHANGE': 'تغيير الدور',
      'reason.INCIDENT': 'حادثة أمنية',
      'reason.MANUAL': 'يدوي',
      'qtype.SINGLE': 'اختيار واحد',
      'qtype.TRUE_FALSE': 'صح / خطأ',
      'qtype.MULTIPLE': '🔒 متعدد الاختيارات',
      'qtype.tfTrue': 'صح',
      'qtype.tfFalse': 'خطأ',
      's1.title': 'إدارة برامج التوعية',
      's1.desc': 'إدارة المناهج التدريبية، ورفع عروض PPT/PPTX إلى Google Cloud Storage مع التحقق من بصمة SHA-256 على جانب العميل، وضبط حدود الاختبار والإقرار.',
      's1.btnNew': '+ برنامج توعية جديد',
      's1.searchPlaceholder': 'ابحث بالعنوان أو الإصدار أو اسم ملف العرض...',
      's1.filterStatusAria': 'تصفية حسب الحالة',
      's1.filterTypeAria': 'تصفية حسب نوع التدريب',
      's1.allStatuses': 'جميع الحالات',
      's1.allTypes': 'جميع أنواع التدريب',
      's1.colTitle': 'المعرّف / عنوان البرنامج',
      's1.colType': 'نوع التدريب',
      's1.colDeck': 'ملف GCS وبصمة SHA-256',
      's1.colQuiz': 'الاختبار والإقرار',
      's1.colSchedule': 'الجدول واتفاقية SLA',
      's1.colStatus': 'الحالة',
      's1.empty': 'لا توجد برامج توعية تطابق معايير التصفية الحالية.',
      's1.quizBadge': 'الاختبار: ≥{score}% ({attempts} محاولات)',
      's1.qsLink': '[{count} أسئلة]',
      's1.noQuiz': 'بدون اختبار (عرض فقط)',
      's1.ackRequired': 'الإقرار مطلوب:',
      's1.fromLabel': 'من:',
      's1.toLabel': 'إلى:',
      's1.dueSlaDays': 'مهلة الاستحقاق: {days} يومًا',
      's1.viewTitle': 'عرض البرنامج والحمولة',
      's1.editTitle': 'تعديل البرنامج',
      's1.delTitle': 'حذف البرنامج',
      's1.confirmDelete': 'هل تريد حذف برنامج التوعية #{id} ("{title}")؟ ملاحظة: قد تمنع التعيينات أو الأسئلة المرتبطة الحذف.',
      's1.toastDeletedTitle': 'تم حذف البرنامج',
      's1.toastDeletedMsg': 'تم حذف برنامج التوعية #{id}.',
      's1.toastDeleteBlockedTitle': 'تم حظر الحذف',
      's1.toastDeleteBlockedMsg': 'لا يمكن حذف البرنامج #{id} لوجود أسئلة أو تعيينات مرتبطة به.',
      's2.title': 'إدارة الأسئلة وخيارات الإجابة',
      's2.desc': 'شاشة تأليف موحدة: اختر برنامجًا، وأدر عناصر الأسئلة على الجانب، واضبط خيارات الإجابة الصحيحة الواحدة.',
      's2.targetProgram': 'البرنامج المستهدف:',
      's2.noQuizWarning': '<strong>تنبيه:</strong> البرنامج المحدد لديه <code>requires_quiz = 0</code>. ستبقى الأسئلة المحفوظة مخزنة، لكن المتدربين سيتجاوزون التقييم حتى يتم تفعيل <code>requires_quiz = 1</code> في الشاشة 1.',
      's2.btnNewQ': '+ سؤال جديد',
      's2.qTypeLabel': 'نوع السؤال <span class="req">*</span>',
      's2.multipleDisabled': 'الاختيار المتعدد معطّل في الإصدار 1',
      's2.points': 'النقاط',
      's2.order': 'الترتيب',
      's2.qPromptLabel': 'نص السؤال (<code>question_text</code>) <span class="req">*</span>',
      's2.qPromptPlaceholder': 'أدخل نص سؤال التوعية الأمنية...',
      's2.optionsHeading': 'خيارات الإجابة (<code>awareness_question_option</code>)',
      's2.optionsSub': 'حدد زر الاختيار للإجابة الصحيحة <strong>الوحيدة</strong> (<code>is_correct = 1</code>).',
      's2.btnAddOpt': '+ إضافة خيار',
      's2.seqHint': 'نقطة نهاية موحدة: <code>POST /awareness-question/with-options</code> تحفظ السؤال والخيارات معًا.',
      's2.traceTitle': '▶ تتبع الحفظ عبر REST',
      's2.clearLog': 'مسح السجل',
      's2.listHeading': 'أسئلة البرنامج ({count})',
      's2.listSub': 'awareness_id = {id}',
      's2.editorTargetId': 'يرسل awarenessId: {id}',
      's2.editorCreateTitle': 'إنشاء سؤال وخيارات إجابة جديدة',
      's2.editorEditTitle': 'تعديل السؤال #{id} والخيارات',
      's2.btnSaveNew': 'حفظ السؤال والخيارات',
      's2.btnSaveEdit': 'تحديث السؤال والخيارات',
      's2.emptyList': 'لم يتم تأليف أي أسئلة لهذا البرنامج بعد.',
      's2.ptsUnit': '{pts} نقطة',
      's2.optionsCount': '{count} خيارات',
      's2.editBtnTitle': 'تعديل السؤال والخيارات',
      's2.delBtnTitle': 'حذف السؤال',
      's2.optRadioTitle': 'تحديد كإجابة صحيحة وحيدة',
      's2.optPlaceholder': 'نص خيار الإجابة {num}...',
      's2.optCorrectBadge': 'صحيح (1)',
      's2.optDelTitle': 'إزالة الخيار',
      's2.errPromptReq': 'نص السؤال (question_text) مطلوب.',
      's2.errOptionsReq': 'مطلوب خيارا إجابة غير فارغين على الأقل.',
      's2.errCorrectReq': 'فشل التحقق: يجب تحديد خيار واحد فقط كإجابة صحيحة (is_correct = 1).',
      's2.traceStep1': 'الخطوة 1: حفظ awareness_question ({code})',
      's2.traceStep1Sub': '↳ تم إرجاع questionId: {id}',
      's2.traceStep2': 'الخطوة 2: ربط awareness_question_option',
      's2.traceStep2Sub': '↳ تم حفظ {count} خيارات مرتبطة بـ questionId={id}',
      's2.toastSavedTitle': 'تم حفظ السؤال والخيارات',
      's2.toastSavedMsg': 'تم إنشاء questionId={id} مع {count} خيارات.',
      's2.toastUpdatedTitle': 'تم تحديث السؤال والخيارات',
      's2.toastUpdatedMsg': 'تم تحديث questionId={id}.',
      's2.toastDeletedTitle': 'تم حذف السؤال',
      's2.toastDeletedMsg': 'تمت إزالة questionId={id} وخياراته.',
      's3.title': 'إدارة تعيينات التوعية',
      's3.desc': 'تعيين البرامج للموظفين من <code>it_db.users</code> (مع حفظ <code>employeeId</code> / <code>user_id</code> فقط). إدارة الإعفاءات مع فرض حالات الإكمال التي يتحكم بها النظام.',
      's3.btnAssign': '+ تعيين تدريب',
      's3.searchPlaceholder': 'ابحث باسم الموظف أو الرقم المدني أو القسم أو employeeId...',
      's3.filterProgramAria': 'تصفية حسب البرنامج',
      's3.filterStatusAria': 'تصفية حسب حالة التعيين',
      's3.colId': 'معرّف التعيين',
      's3.colEmployee': 'الموظف (<code>user_id</code> FK)',
      's3.colProgram': 'برنامج التوعية',
      's3.colReason': 'السبب',
      's3.colDue': 'تاريخ الاستحقاق',
      's3.colStatus': 'الحالة',
      's3.colTimestamps': 'الطوابع الزمنية للنظام',
      's3.allPrograms': 'جميع البرامج',
      's3.empty': 'لا توجد تعيينات تطابق معايير التصفية.',
      's3.viewedLabel': 'شوهد:',
      's3.doneLabel': 'أُكمل:',
      's3.viewTitle': 'عرض سجل تدقيق التعيين',
      's3.editTitle': 'تعديل / إدارة الإعفاء',
      's3.delTitle': 'حذف التعيين',
      's3.confirmDelete': 'هل تريد حذف التعيين #{id}؟ تأكد من متطلبات الاحتفاظ بالسجلات قبل حذف التدريبات المكتملة.',
      's3.toastDeletedTitle': 'تم حذف التعيين',
      's3.toastDeletedMsg': 'تم حذف التعيين #{id}.',
      's4.title': 'عقود REST API ودليل تنفيذ البنية',
      's4.tag': '18 نقطة نهاية موثقة',
      's4.desc': 'نماذج الطلب/الاستجابة القياسية، وتسلسل رفع الملفات، وقواعد عزل قاعدة بيانات MySQL.',
      's4.c1Title': '1. حظر الوصول المباشر إلى MySQL',
      's4.c1Desc': 'يتواصل المتصفح حصريًا عبر نقاط نهاية HTTPS REST المصادق عليها. تستعلم عمليات البحث عن الموظفين من <code>Accounts / GetUsers</code> للقراءة فقط وتخزن المفاتيح الأجنبية الرقمية <code>employeeId</code> فقط في <code>awareness_assignment</code>.',
      's4.c2Title': '2. رفع PPT متعدد الأجزاء وSHA-256',
      's4.c2Desc': 'يحسب العميل بصمة SHA-256 عبر <code>crypto.subtle.digest(\'SHA-256\', buf)</code> ويرفع الملف مع البرنامج عبر <code>POST /awareness-programs/create-with-ppt</code>.',
      's4.c3Title': '3. ثوابت الحالة المفروضة من الخادم',
      's4.c3Desc': 'يرفض الخادم التحديثات اليدوية إلى <code>COMPLETED</code>، ويضبط إعدادات الاختبار عندما يكون <code>requires_quiz=1</code>، ويسجل الإعفاء عبر <code>PATCH /awareness-assignment/{id}/exempt</code>.',
      's4.colMethod': 'طريقة HTTP',
      's4.colEndpoint': 'نقطة النهاية',
      's4.colTable': 'الجدول المستهدف',
      's4.colRules': 'قواعد التحقق والتنفيذ',
      's4.rule1': 'ينشئ البرنامج ويرفع ملف العرض عبر <code>POST /awareness-programs/create-with-ppt</code>؛ ويعرض ويحدث عبر <code>PATCH</code> أو يحذف عبر <code>DELETE</code>.',
      's4.rule2': 'ينشئ السؤال والخيارات بشكل موحد (<code>SINGLE</code> أو <code>TRUE_FALSE</code>؛ <code>SUM(isCorrect) === 1</code>).',
      's4.rule3': 'يجلب بيانات الأسئلة الأساسية أو يحدث <code>questionText</code> عبر <code>PATCH /awareness-question/{id}</code>.',
      's4.rule4': 'يجلب بيانات الموظفين من Accounts / GetUsers (<code>employeeId</code> و<code>employeeName</code> و<code>civilId</code>).',
      's4.rule5': 'ينشئ بحالة <code>PENDING</code>؛ ويدعم الإعفاء عبر <code>PATCH /{id}/exempt</code> مع سبب إلزامي؛ ويمنع فرض <code>COMPLETED</code> يدويًا.',
      's4.copyBtn': 'نسخ نماذج JSON',
      's4.toastCopiedTitle': 'تم النسخ إلى الحافظة',
      's4.toastCopiedMsg': 'تم نسخ نماذج طلبات واستجابات JSON.',
      'drawer.switchEdit': 'التبديل إلى التعديل',
      'drawer.tabForm': 'نموذج إعداد البرنامج',
      'drawer.tabJson': 'معاينة حمولة REST JSON',
      'drawer.titleLabel': 'عنوان البرنامج <span class="req">*</span>',
      'drawer.titlePlaceholder': 'مثال: التدريب السنوي على التصيد والهندسة الاجتماعية',
      'drawer.versionLabel': 'رقم الإصدار <span class="req">*</span>',
      'drawer.typeLabel': 'نوع التدريب',
      'drawer.statusLabel': 'الحالة',
      'drawer.descLabel': 'الوصف',
      'drawer.descPlaceholder': 'صف أهداف التدريب والفئة المستهدفة من الموظفين...',
      'drawer.gcsLabel': 'رفع العرض إلى Google Cloud Storage (<code>.ppt</code> / <code>.pptx</code>) <span class="req">*</span>',
      'drawer.autoSha': 'حساب SHA-256 تلقائيًا عبر WebCrypto',
      'drawer.dropTitle': 'انقر لاختيار ملف عرض تقديمي <code style="color:var(--blue-700);">.ppt</code> أو <code style="color:var(--blue-700);">.pptx</code>',
      'drawer.dropSub': 'يحسب بصمة SHA-256 في المتصفح ويرفع مع البرنامج بصيغة multipart/form-data (الحد الأقصى 100 ميجابايت)',
      'drawer.quizRulesTitle': 'قواعد التقييم والاختبار',
      'drawer.quizRulesSub': 'عندما يكون <code>requires_quiz = 0</code>، يتم تعطيل درجة النجاح والحد الأقصى للمحاولات وتصفيرهما إلى null.',
      'drawer.passingScore': 'درجة النجاح (%)',
      'drawer.maxAttempts': 'الحد الأقصى للمحاولات (الافتراضي 3)',
      'drawer.ackSub': 'التوقيع الرقمي على السياسة',
      'drawer.effectiveLabel': 'ساري اعتبارًا من <span class="req">*</span>',
      'drawer.effectiveToLabel': 'ساري حتى <span class="req">*</span>',
      'drawer.dueDaysLabel': 'أيام الاستحقاق (SLA) <span class="req">*</span>',
      'drawer.jsonCheck': '<strong>فحص حمولة API:</strong> تحقق من أن <code>passing_score</code> و<code>max_attempts</code> يتم تسلسلهما كـ <code>null</code> عندما يكون <code>requires_quiz === 0</code>.',
      'drawer.saveBtn': 'حفظ برنامج التوعية',
      'drawer.titleCreate': 'إنشاء برنامج توعية جديد',
      'drawer.titleEdit': 'تعديل البرنامج #{id}',
      'drawer.titleView': 'فحص البرنامج #{id}',
      'drawer.reqQuiz': 'requires_quiz ({val})',
      'drawer.reqAck': 'يتطلب إقرارًا ({val})',
      'drawer.disabledPlaceholder': 'معطّل (requires_quiz=0)',
      'drawer.errInvalidPpt': 'صيغة ملف غير صالحة. يُسمح فقط بملفات .ppt أو .pptx.',
      'drawer.errFileTooLarge': 'حجم الملف يتجاوز الحد الأقصى المسموح به (100 ميجابايت).',
      'drawer.stepSha': 'جارٍ حساب بصمة WebCrypto SHA-256 على جانب العميل...',
      'drawer.stepSignedUrl': 'جارٍ تجهيز بيانات multipart/form-data...',
      'drawer.stepUploading': 'جارٍ رفع ملف العرض التقديمي مع البرنامج...',
      'drawer.stepDone': 'تم حساب بصمة SHA-256 وجاهز للرفع',
      'drawer.errTitleReq': 'عنوان البرنامج مطلوب.',
      'drawer.errVersionReq': 'رقم الإصدار مطلوب.',
      'drawer.errPptReq': 'يجب اختيار ملف .ppt أو .pptx عند إنشاء برنامج جديد.',
      'drawer.errPassingRange': 'أدخل قيمة بين 0 و100.',
      'drawer.errAttemptsRange': 'أدخل قيمة بين 1 و10.',
      'drawer.errEffectiveReq': 'تاريخ بدء السريان مطلوب.',
      'drawer.errEffectiveToReq': 'يجب أن يكون تاريخ الانتهاء مساويًا أو لاحقًا لتاريخ البدء.',
      'drawer.errDueDaysMin': 'يجب أن تكون أيام الاستحقاق ≥ 1.',
      'drawer.toastCreatedTitle': 'تم إنشاء البرنامج (201 Created)',
      'drawer.toastCreatedMsg': 'تم إنشاء "{title}" إصدار {version} (المعرّف #{id}).',
      'drawer.toastUpdatedTitle': 'تم تحديث البرنامج (200 OK)',
      'drawer.toastUpdatedMsg': 'تم تحديث "{title}" إصدار {version}.',
      'ac.title': 'تعيين تدريب التوعية الأمنية',
      'ac.programLabel': 'برنامج التوعية (<code>awareness_program</code>) <span class="req">*</span>',
      'ac.empLookupLabel': 'البحث عن الموظفين (<code>Accounts / GetUsers</code>) <span class="req">*</span>',
      'ac.empSearchPlaceholder': 'تصفية حسب اسم الموظف أو الرقم المدني أو القسم أو employeeId...',
      'ac.piiNote': 'يخزن المفتاح الأجنبي الرقمي <code>employeeId</code> (<code>user_id</code>) فقط؛ تبقى البيانات الشخصية للموظف معزولة في <code>it_db.users</code>.',
      'ac.reasonLabel': 'سبب التعيين <span class="req">*</span>',
      'ac.initialStatus': 'الحالة الأولية',
      'ac.initialStatusVal': '🔒 قيد الانتظار (PENDING)',
      'ac.dueDate': 'تاريخ الاستحقاق',
      'ac.submitBtn': 'إنشاء التعيينات',
      'ac.progSlaOpt': '{title} (v{version}) — المهلة: {days} يوم',
      'ac.errNoUser': 'اختر موظفًا واحدًا على الأقل من Accounts / GetUsers.',
      'ac.errDueDate': 'يجب أن يكون تاريخ الاستحقاق اليوم أو بعده.',
      'ac.toastCreatedTitle': 'تم إنشاء {count} تعيين(ات)',
      'ac.toastCreatedMsg': 'تمت التهيئة بحالة PENDING وتخزين مراجع employeeId فقط.',
      'ae.switchEdit': 'تعديل / إعفاء',
      'ae.assignedEmp': 'الموظف المعيّن',
      'ae.progReason': 'البرنامج والسبب',
      'ae.auditHeading': '🔒 حقول التدقيق والقياس التي يتحكم بها النظام (للقراءة فقط)',
      'ae.exemptedByLabel': 'exempted_by (مُنشأ من النظام):',
      'ae.exemptedAtLabel': 'exempted_at (مُنشأ من النظام):',
      'ae.statusLabel': 'حالة التعيين',
      'ae.exemptedOpt': 'معفى EXEMPTED (يتطلب exemption_reason)',
      'ae.completedOpt': 'مكتمل COMPLETED — مقفل (لا يمكن فرضه يدويًا من المسؤول)',
      'ae.statusHint': 'يمكن للمسؤولين منح حالة <code>EXEMPTED</code> مع سبب موثق، ولكن لا يمكنهم فرض <code>COMPLETED</code> يدويًا.',
      'ae.exemptionLabel': 'مبرر الإعفاء (<code>exemption_reason</code>) <span class="req">*</span>',
      'ae.exemptionPlaceholder': 'أدخل مرجع الاستثناء أو تذكرة موافقة الإدارة أو مستند الإجازة...',
      'ae.exemptionNote': 'يستدعي الحفظ <code>PATCH /awareness-assignment/{id}/exempt</code> ويضبط <code>exempted_by</code> والطابع الزمني UTC <code>exempted_at</code> تلقائيًا.',
      'ae.saveBtn': 'حفظ التغييرات',
      'ae.titleAudit': 'تدقيق التعيين #{id}',
      'ae.titleManage': 'إدارة التعيين #{id}',
      'ae.reasonDueMeta': 'السبب: {reason} • الاستحقاق: {due}',
      'ae.errCompletedForbidden': 'ممنوع: لا يمكن للمسؤول فرض حالة COMPLETED يدويًا.',
      'ae.errExemptionReq': 'مبرر الإعفاء (exemption_reason) مطلوب عند تعيين الحالة إلى EXEMPTED.',
      'ae.toastUpdatedTitle': 'تم تحديث التعيين #{id}',
      'ae.toastUpdatedMsg': 'تم حفظ الحالة إلى {status}.'
    }
  };

  function t(key, vars = null) {
    const dict = I18N[currentLang] || I18N.en;
    let str = dict[key] !== undefined ? dict[key] : (I18N.en[key] !== undefined ? I18N.en[key] : key);
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
      });
    }
    return str;
  }

  function applyStaticTranslations() {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('doc.title');

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      const isActive = btn.dataset.lang === currentLang;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
      el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.setAttribute('title', t(el.dataset.i18nTitle));
    });
  }

  function setLanguage(lang, persist = true) {
    currentLang = lang === 'ar' ? 'ar' : 'en';
    if (persist) {
      try {
        localStorage.setItem(LANG_STORAGE_KEY, currentLang);
      } catch (_) {
        // Ignore storage errors
      }
    }
    applyStaticTranslations();
    renderProgramsTable();
    populateQuestionProgramDropdown();
    renderQuestionsWorkspace();
    syncQuestionEditorTranslations();
    populateAssignmentProgramFilter();
    renderAssignmentsTable();
    syncDrawerTranslations();
    syncAssignModalTranslations();
  }

  // ======================================================================
  // 1C. NORMALIZERS & FALLBACK DATA
  // ======================================================================
  function normalizeUserRecord(u) {
    const uid = Number(u.employeeId ?? u.employee_id ?? u.user_id ?? u.userId ?? u.id ?? 0);
    const name = u.employeeName ?? u.employee_name ?? u.full_name ?? u.fullName ?? u.userName ?? u.name ?? 'Unknown';
    const civil = u.civilId ?? u.civil_id ?? '';
    const empCode = u.emp_code ?? u.employeeCode ?? u.employee_code ?? (civil ? `CID-${civil}` : `EMP-${uid}`);
    const dept = u.department ?? u.deptName ?? u.dept_name ?? 'KPOST Staff';
    const email = u.email ?? u.emailAddress ?? '';
    return {
      user_id: uid,
      civil_id: String(civil),
      emp_code: String(empCode),
      full_name: String(name),
      email: String(email),
      department: String(dept)
    };
  }

  function normalizeProgramRecord(p) {
    const id = Number(p.awarenessId ?? p.awareness_id ?? p.id ?? 0);
    const reqQuizBool =
      typeof p.requiresQuiz === 'boolean' ? p.requiresQuiz : Number(p.requires_quiz ?? 1) === 1;
    const reqAckBool =
      typeof p.requiresAcknowledgement === 'boolean'
        ? p.requiresAcknowledgement
        : Number(p.requires_acknowledgement ?? 1) === 1;
    const rawStatus = String(p.status || 'DRAFT').toUpperCase();
    const mappedStatus = ['ACTIVE', 'DRAFT', 'CLOSED', 'ARCHIVED'].includes(rawStatus) ? rawStatus : 'ACTIVE';
    const rawType = String(p.trainingType ?? p.training_type ?? 'ANNUAL').toUpperCase();
    const validTypes = [
      'ANNUAL',
      'NEW_EMPLOYEE',
      'SPECIAL',
      'REMEDIAL',
      'PHISHING',
      'DATA_PRIVACY',
      'PASSWORD_HYGIENE',
      'MALWARE',
      'PHYSICAL_SECURITY',
      'COMPLIANCE'
    ];
    const mappedType = validTypes.includes(rawType) ? rawType : 'ANNUAL';

    const effFrom = String(p.effectiveFrom ?? p.effective_from ?? new Date().toISOString().split('T')[0]).split('T')[0];
    const effTo = String(p.effectiveTo ?? p.effective_to ?? addDays(effFrom, 14)).split('T')[0];

    return {
      awareness_id: id,
      title: p.title || '',
      version_no: String(p.versionNo ?? p.version_no ?? '1.0'),
      description: p.description || '',
      training_type: mappedType,
      ppt_filename: p.pptFileName ?? p.ppt_filename ?? '',
      ppt_object_path: p.pptBucketPath ?? p.ppt_object_path ?? '',
      ppt_sha256: p.pptHash ?? p.ppt_sha256 ?? '',
      requires_quiz: reqQuizBool ? 1 : 0,
      passing_score: reqQuizBool ? (p.passingScore ?? p.passing_score ?? 80) : null,
      max_attempts: reqQuizBool ? (p.maxAttempts ?? p.max_attempts ?? 3) : null,
      requires_acknowledgement: reqAckBool ? 1 : 0,
      effective_from: effFrom,
      effective_to: effTo,
      due_days: Number(p.dueDays ?? p.due_days ?? 14) || 14,
      status: mappedStatus
    };
  }

  function normalizeQuestionRecord(q) {
    const rawOpts = Array.isArray(q.options)
      ? q.options
      : Array.isArray(q.awarenessQuestionOptions)
      ? q.awarenessQuestionOptions
      : [];
    const qId = Number(q.questionId ?? q.question_id ?? q.id ?? 0);
    return {
      question_id: qId,
      awareness_id: Number(q.awarenessId ?? q.awareness_id ?? 0),
      question_text: q.questionText ?? q.question_text ?? '',
      question_type:
        String(q.questionType ?? q.question_type ?? 'SINGLE').toUpperCase() === 'TRUE_FALSE' ? 'TRUE_FALSE' : 'SINGLE',
      points: Number(q.points ?? 1) || 1,
      display_order: Number(q.displayOrder ?? q.display_order ?? 1) || 1,
      options: rawOpts.map((o, idx) => ({
        option_id: Number(o.optionId ?? o.option_id ?? o.id ?? 9000 + idx),
        question_id: qId,
        option_text: o.optionText ?? o.option_text ?? '',
        is_correct:
          typeof o.isCorrect === 'boolean' ? (o.isCorrect ? 1 : 0) : Number(o.is_correct ?? 0) === 1 ? 1 : 0,
        display_order: Number(o.displayOrder ?? o.display_order ?? idx + 1)
      }))
    };
  }

  function normalizeAssignmentRecord(a = {}, existingRecord = null) {
    const rawStatus = String(a.status ?? a.assignmentStatus ?? '').trim().toUpperCase();
    const validStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE', 'EXEMPTED'];
    const status = validStatuses.includes(rawStatus)
      ? rawStatus
      : existingRecord?.status || 'PENDING';

    const rawUid = Number(a.employeeId ?? a.employee_id ?? a.user_id ?? a.userId ?? 0);
    const userId = rawUid > 0 ? rawUid : (existingRecord?.user_id || 0);

    return {
      assignment_id: Number(a.assignmentId ?? a.assignment_id ?? a.id ?? existingRecord?.assignment_id ?? 0),
      awareness_id: Number(a.awarenessId ?? a.awareness_id ?? a.programId ?? existingRecord?.awareness_id ?? 0),
      user_id: userId,
      assignment_reason: String(a.assignmentReason ?? a.assignment_reason ?? existingRecord?.assignment_reason ?? 'ANNUAL').toUpperCase(),
      assigned_by: a.assignedBy ?? a.assigned_by ?? existingRecord?.assigned_by ?? CURRENT_ADMIN.email,
      assigned_at: a.assignedAt ?? a.assigned_at ?? existingRecord?.assigned_at ?? new Date().toISOString(),
      due_date: String(a.dueAt ?? a.due_date ?? existingRecord?.due_date ?? '').split('T')[0],
      status,
      first_viewed_at: a.firstViewedAt ?? a.first_viewed_at ?? existingRecord?.first_viewed_at ?? null,
      completed_at: a.completedAt ?? a.completed_at ?? existingRecord?.completed_at ?? null,
      exemption_reason: a.exemptionReason ?? a.exemption_reason ?? existingRecord?.exemption_reason ?? null,
      exempted_by: a.exemptedBy ?? a.exempted_by ?? existingRecord?.exempted_by ?? null,
      exempted_at: a.exemptedAt ?? a.exempted_at ?? existingRecord?.exempted_at ?? null
    };
  }

  let IT_DB_USERS = [
    { user_id: 125, civil_id: '123456789012', emp_code: 'CID-123456789012', full_name: 'Ahmed Ali', email: 'ahmed.ali@kpost.internal', department: 'Logistics Operations' },
    { user_id: 8801, civil_id: '289010112345', emp_code: 'KP-1042', full_name: 'Arjun Subramanian', email: 'arjun.s@kpost.internal', department: 'Logistics Operations' },
    { user_id: 8802, civil_id: '291051298765', emp_code: 'KP-1189', full_name: 'Meenakshi Sundaram', email: 'meenakshi.s@kpost.internal', department: 'Enterprise IT' },
    { user_id: 8803, civil_id: '288031445678', emp_code: 'KP-1204', full_name: 'Karthik Narayanan', email: 'karthik.n@kpost.internal', department: 'Finance & Billing' },
    { user_id: 8804, civil_id: '293082233445', emp_code: 'KP-1315', full_name: 'Priya Dharshini', email: 'priya.d@kpost.internal', department: 'Customer Support' },
    { user_id: 8805, civil_id: '285110998877', emp_code: 'KP-1402', full_name: 'Vikramaditya Menon', email: 'vikram.m@kpost.internal', department: 'Executive Leadership' }
  ];

  let programs = [
    {
      awareness_id: 101,
      title: 'Annual Phishing & Social Engineering Defense',
      version_no: '2.4',
      description: 'Mandatory annual module covering spear-phishing indicators, BEC scams, QR code phishing, and KPOST incident reporting.',
      training_type: 'ANNUAL',
      ppt_filename: 'KPOST_Phishing_Defense_v2.4_2026.pptx',
      ppt_object_path: 'gs://kpost-sec-awareness-prod/programs/2026/9f8a21_KPOST_Phishing_Defense_v2.4_2026.pptx',
      ppt_sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      requires_quiz: 1,
      passing_score: 80,
      max_attempts: 3,
      requires_acknowledgement: 1,
      effective_from: '2026-01-15',
      effective_to: '2026-12-31',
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
      effective_to: '2026-12-31',
      due_days: 30,
      status: 'ACTIVE'
    },
    {
      awareness_id: 103,
      title: 'Executive Security Briefing: Zero-Trust Rollout',
      version_no: '1.0',
      description: 'Informational deck outlining hardware security key distribution and conditional access policies. No quiz required.',
      training_type: 'SPECIAL',
      ppt_filename: 'KPOST_ZeroTrust_Briefing_2026.ppt',
      ppt_object_path: 'gs://kpost-sec-awareness-prod/programs/2026/7a01e2_KPOST_ZeroTrust_Briefing_2026.ppt',
      ppt_sha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
      requires_quiz: 0,
      passing_score: null,
      max_attempts: null,
      requires_acknowledgement: 1,
      effective_from: '2026-03-10',
      effective_to: '2026-12-31',
      due_days: 7,
      status: 'ACTIVE'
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
    }
  ];

  let assignments = [
    {
      assignment_id: 70001,
      awareness_id: 101,
      user_id: 125,
      assignment_reason: 'NEW_EMPLOYEE',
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
      assignment_reason: 'ANNUAL',
      assigned_by: 'sec_admin@kpost.internal',
      assigned_at: '2026-11-22T09:30:00Z',
      due_date: '2026-12-20',
      status: 'IN_PROGRESS',
      first_viewed_at: '2026-11-25T15:02:11Z',
      completed_at: null,
      exemption_reason: null,
      exempted_by: null,
      exempted_at: null
    }
  ];

  // ======================================================================
  // 2. UTILITY FUNCTIONS & API CALLS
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
    if (Number.isNaN(d.getTime())) return '—';
    const locale = currentLang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-GB';
    return d.toLocaleString(locale, {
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
    if (!stack) return;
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

  // --- Module 1 API: Awareness Program (Endpoints 1.1 - 1.5) ---
  async function getProgramsApi() {
    try {
      const response = await safeFetch(PROGRAMS_API, {
        method: 'GET',
        headers: buildHeaders(false)
      });
      if (!response.ok) return;

      const data = await response.json();
      const rawList = Array.isArray(data) ? data : extractList(data);
      const list =
        rawList.length > 0
          ? rawList
          : data && typeof data === 'object' && (data.awarenessId || data.awareness_id || data.id)
          ? [data]
          : [];

      if (list.length > 0 || Array.isArray(data)) {
        programs = list.map(normalizeProgramRecord);
        if (!programs.some((p) => p.awareness_id === selectedQuestionProgramId) && programs[0]) {
          selectedQuestionProgramId = programs[0].awareness_id;
        }
        updateNavCounts();
        renderProgramsTable();
        populateQuestionProgramDropdown();
        populateAssignmentProgramFilter();
      }
    } catch (_) {
      // Retain existing state on transient error
    }
  }

  async function createProgramWithPptApi(payload, file) {
    try {
      const formData = new FormData();
      formData.append('Title', payload.title);
      formData.append('Description', payload.description || '');
      formData.append('VersionNo', payload.version_no);
      formData.append('TrainingType', payload.training_type);
      formData.append('RequiresQuiz', payload.requires_quiz === 1 ? 'true' : 'false');
      if (payload.requires_quiz === 1 && payload.passing_score !== null) {
        formData.append('PassingScore', String(payload.passing_score));
      }
      formData.append('RequiresAcknowledgement', payload.requires_acknowledgement === 1 ? 'true' : 'false');
      formData.append('EffectiveFrom', `${payload.effective_from}T00:00:00.000Z`);
      formData.append('EffectiveTo', `${payload.effective_to}T23:59:59.000Z`);
      formData.append('Status', payload.status);
      if (file) {
        formData.append('File', file);
      }

      const response = await safeFetch(CREATE_PROGRAM_WITH_PPT_API, {
        method: 'POST',
        headers: buildHeaders(false),
        body: formData
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const created = await response.json().catch(() => ({}));
      const newId = Number(
        created?.awarenessId ?? created?.awareness_id ?? created?.id ?? Math.max(100, ...programs.map((p) => p.awareness_id)) + 1
      );

      const resolvedTitle = created?.title && created.title !== 'string' ? created.title : payload.title;

      programs.unshift({
        awareness_id: newId,
        ...payload,
        title: resolvedTitle,
        ppt_filename: created?.pptFileName || payload.ppt_filename,
        ppt_object_path: created?.pptBucketPath || payload.ppt_object_path,
        ppt_sha256: created?.pptHash || payload.ppt_sha256
      });

      showToast(
        'success',
        t('drawer.toastCreatedTitle'),
        t('drawer.toastCreatedMsg', { title: resolvedTitle, version: payload.version_no, id: newId })
      );
      return true;
    } catch (_) {
      const newId = Math.max(100, ...programs.map((p) => p.awareness_id)) + 1;
      programs.unshift({ awareness_id: newId, ...payload });
      showToast(
        'warning',
        t('drawer.toastCreatedTitle'),
        `${t('drawer.toastCreatedMsg', { title: payload.title, version: payload.version_no, id: newId })} (Local)`
      );
      return true;
    }
  }

  async function patchProgramApi(programId, payload) {
    try {
      const patchBody = {
        title: payload.title,
        versionNo: payload.version_no,
        description: payload.description,
        trainingType: payload.training_type,
        requiresQuiz: payload.requires_quiz === 1,
        passingScore: payload.requires_quiz === 1 ? payload.passing_score : null,
        maxAttempts: payload.requires_quiz === 1 ? payload.max_attempts : null,
        requiresAcknowledgement: payload.requires_acknowledgement === 1,
        effectiveFrom: `${payload.effective_from}T00:00:00`,
        effectiveTo: `${payload.effective_to}T23:59:59`,
        dueDays: payload.due_days,
        status: payload.status
      };

      const response = await safeFetch(`${PROGRAMS_API}/${programId}`, {
        method: 'PATCH',
        headers: buildHeaders(true),
        body: JSON.stringify(patchBody)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const updated = await response.json().catch(() => null);
      const serverProg = updated?.program ? normalizeProgramRecord(updated.program) : null;
      programs = programs.map((p) => {
        if (p.awareness_id !== programId) return p;
        const merged = { ...p, ...payload, ...(serverProg || {}) };
        if (!merged.ppt_filename) merged.ppt_filename = p.ppt_filename;
        if (!merged.ppt_object_path) merged.ppt_object_path = p.ppt_object_path;
        if (!merged.ppt_sha256) merged.ppt_sha256 = p.ppt_sha256;
        return merged;
      });
      showToast(
        'success',
        t('drawer.toastUpdatedTitle'),
        t('drawer.toastUpdatedMsg', { title: payload.title, version: payload.version_no })
      );
      return true;
    } catch (_) {
      programs = programs.map((p) => (p.awareness_id === programId ? { ...p, ...payload } : p));
      showToast(
        'warning',
        t('drawer.toastUpdatedTitle'),
        `${t('drawer.toastUpdatedMsg', { title: payload.title, version: payload.version_no })} (Local)`
      );
      return true;
    }
  }

  async function deleteProgramApi(programId) {
    try {
      const response = await safeFetch(`${PROGRAMS_API}/${programId}`, {
        method: 'DELETE',
        headers: buildHeaders(false)
      });
      if (!response.ok) {
        showToast('error', t('s1.toastDeleteBlockedTitle'), t('s1.toastDeleteBlockedMsg', { id: programId }));
        return false;
      }
      programs = programs.filter((p) => p.awareness_id !== programId);
      updateNavCounts();
      renderProgramsTable();
      populateQuestionProgramDropdown();
      populateAssignmentProgramFilter();
      showToast('success', t('s1.toastDeletedTitle'), t('s1.toastDeletedMsg', { id: programId }));
      return true;
    } catch (_) {
      programs = programs.filter((p) => p.awareness_id !== programId);
      updateNavCounts();
      renderProgramsTable();
      populateQuestionProgramDropdown();
      populateAssignmentProgramFilter();
      showToast('warning', t('s1.toastDeletedTitle'), `${t('s1.toastDeletedMsg', { id: programId })} (Local)`);
      return true;
    }
  }

  // --- Module 2 API: Awareness Question (Endpoints 2.1 - 2.7) ---
  async function getQuestionsApi(programId) {
    try {
      const response = await safeFetch(ALL_QUESTIONS_WITH_OPTIONS_API, {
        method: 'GET',
        headers: buildHeaders(false)
      });
      if (!response.ok) {
        renderQuestionsWorkspace();
        return;
      }

      const data = await response.json();
      const rawList = Array.isArray(data) ? data : extractList(data);
      const list =
        rawList.length > 0
          ? rawList
          : data && typeof data === 'object' && (data.questionId || data.question_id)
          ? [data]
          : [];

      const normalized = list
        .map(normalizeQuestionRecord)
        .filter((q) => !programId || q.awareness_id === programId || q.awareness_id === 0);

      questions = [
        ...questions.filter((q) => q.awareness_id !== programId),
        ...normalized.map((q) => ({ ...q, awareness_id: q.awareness_id || programId }))
      ];
      updateNavCounts();
      renderProgramsTable();
      renderQuestionsWorkspace();
    } catch (_) {
      renderQuestionsWorkspace();
    }
  }

  async function createQuestionWithOptionsApi(reqBody, fallbackQuestionId, fallbackOptions) {
    try {
      const response = await safeFetch(QUESTION_WITH_OPTIONS_API, {
        method: 'POST',
        headers: buildHeaders(true),
        body: JSON.stringify(reqBody)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const created = await response.json().catch(() => ({}));
      const obtainedId = Number(created?.questionId ?? created?.question_id ?? created?.id ?? fallbackQuestionId);
      return {
        questionId: obtainedId,
        options: fallbackOptions.map((o) => ({ ...o, question_id: obtainedId })),
        statusCode: '201 Created'
      };
    } catch (_) {
      return {
        questionId: fallbackQuestionId,
        options: fallbackOptions,
        statusCode: '201 Created (Local)'
      };
    }
  }

  async function patchQuestionApi(questionId, questionText) {
    try {
      const response = await safeFetch(`${QUESTIONS_API}/${questionId}`, {
        method: 'PATCH',
        headers: buildHeaders(true),
        body: JSON.stringify({ questionText })
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return '200 OK';
    } catch (_) {
      return '200 OK (Local)';
    }
  }

  async function deleteQuestionWithOptionsApi(questionId) {
    try {
      const response = await safeFetch(`${QUESTION_WITH_OPTIONS_API}/${questionId}`, {
        method: 'DELETE',
        headers: buildHeaders(false)
      });
      return response.ok;
    } catch (_) {
      return false;
    }
  }

  // --- Module 3 API: Awareness Assignment & Users (Endpoints 3.1 - 3.6 + GetUsers) ---
  async function getUsersApi(query = '') {
    if (!GET_USERS_API) return IT_DB_USERS;
    try {
      const url = query ? `${GET_USERS_API}?search=${encodeURIComponent(query)}` : GET_USERS_API;
      const response = await safeFetch(url, {
        method: 'GET',
        headers: buildHeaders(false)
      });
      if (!response.ok) return IT_DB_USERS;

      const data = await response.json();
      const rawList = Array.isArray(data) ? data : extractList(data);
      if (rawList.length > 0) {
        IT_DB_USERS = rawList.map(normalizeUserRecord).filter((u) => u.user_id > 0);
      }
      return IT_DB_USERS;
    } catch (_) {
      return IT_DB_USERS;
    }
  }

  async function getAssignmentsApi() {
    try {
      const response = await safeFetch(ASSIGNMENTS_API, {
        method: 'GET',
        headers: buildHeaders(false)
      });
      if (!response.ok) {
        renderAssignmentsTable();
        return;
      }

      const data = await response.json();
      const rawList = Array.isArray(data) ? data : extractList(data);
      const list =
        rawList.length > 0
          ? rawList
          : data && typeof data === 'object' && (data.assignmentId || data.assignment_id)
          ? [data]
          : [];

      if (list.length > 0 || Array.isArray(data)) {
        const existingById = new Map(assignments.map((item) => [item.assignment_id, item]));
        assignments = list.map((raw) => {
          const aid = Number(raw.assignmentId ?? raw.assignment_id ?? raw.id ?? 0);
          return normalizeAssignmentRecord(raw, existingById.get(aid) || null);
        });
        updateNavCounts();
        renderAssignmentsTable();
      }
    } catch (_) {
      renderAssignmentsTable();
    }
  }

  async function createAssignmentsApi(awarenessId, userIds, reason, dueDate, nowIso) {
    const createdRecords = [];

    for (let i = 0; i < userIds.length; i += 1) {
      const uid = userIds[i];
      const reqBody = {
        awarenessId,
        employeeId: uid,
        assignmentReason: reason,
        assignedAt: nowIso.replace('Z', ''),
        dueAt: `${dueDate}T23:59:59`,
        status: 'PENDING'
      };

      try {
        const response = await safeFetch(ASSIGNMENTS_API, {
          method: 'POST',
          headers: buildHeaders(true),
          body: JSON.stringify(reqBody)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const resData = await response.json().catch(() => ({}));
        const aObj = resData?.assignment || {};
        const resolvedUid = Number(aObj.employeeId ?? aObj.employee_id ?? 0) > 0 ? Number(aObj.employeeId) : uid;
        const resolvedStatus =
          aObj.status && String(aObj.status).trim() ? String(aObj.status).toUpperCase() : 'PENDING';

        createdRecords.push({
          assignment_id: Number(
            aObj.assignmentId ?? aObj.assignment_id ?? Math.max(70000, ...assignments.map((a) => a.assignment_id)) + 1 + i
          ),
          awareness_id: awarenessId,
          user_id: resolvedUid,
          assignment_reason: aObj.assignmentReason || reason,
          assigned_by: CURRENT_ADMIN.email,
          assigned_at: aObj.assignedAt || nowIso,
          due_date: String(aObj.dueAt || dueDate).split('T')[0],
          status: resolvedStatus,
          first_viewed_at: aObj.firstViewedAt || null,
          completed_at: aObj.completedAt || null,
          exemption_reason: aObj.exemptionReason || null,
          exempted_by: aObj.exemptedBy || null,
          exempted_at: aObj.exemptedAt || null
        });
      } catch (_) {
        createdRecords.push({
          assignment_id: Math.max(70000, ...assignments.map((a) => a.assignment_id)) + 1 + i,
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
      }
    }

    assignments = [...createdRecords, ...assignments];
  }

  async function exemptAssignmentApi(assignmentId, reasonText, fallbackRecord) {
    try {
      const response = await safeFetch(`${ASSIGNMENTS_API}/${assignmentId}/exempt`, {
        method: 'PATCH',
        headers: buildHeaders(true),
        body: JSON.stringify({ reason: reasonText })
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const resData = await response.json().catch(() => ({}));
      const aObj = resData?.assignment || {};
      assignments = assignments.map((a) =>
        a.assignment_id === assignmentId
          ? {
              ...a,
              ...fallbackRecord,
              status: 'EXEMPTED',
              exemption_reason: aObj.exemptionReason || reasonText,
              exempted_by: aObj.exemptedBy ? String(aObj.exemptedBy) : fallbackRecord.exempted_by,
              exempted_at: aObj.exemptedAt || fallbackRecord.exempted_at
            }
          : a
      );
    } catch (_) {
      assignments = assignments.map((a) => (a.assignment_id === assignmentId ? { ...a, ...fallbackRecord } : a));
    }
  }

  async function patchAssignmentApi(assignmentId, fallbackRecord) {
    try {
      await safeFetch(`${ASSIGNMENTS_API}/${assignmentId}`, {
        method: 'PATCH',
        headers: buildHeaders(true),
        body: JSON.stringify({
          awarenessId: fallbackRecord.awareness_id,
          assignmentReason: fallbackRecord.assignment_reason || 'ANNUAL'
        })
      });
    } catch (_) {
      // Fallback local state below
    }
    assignments = assignments.map((a) => (a.assignment_id === assignmentId ? { ...a, ...fallbackRecord } : a));
  }

  async function deleteAssignmentApi(assignmentId) {
    try {
      const response = await safeFetch(`${ASSIGNMENTS_API}/${assignmentId}`, {
        method: 'DELETE',
        headers: buildHeaders(false)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      assignments = assignments.filter((a) => a.assignment_id !== assignmentId);
      updateNavCounts();
      renderAssignmentsTable();
      showToast('success', t('s3.toastDeletedTitle'), t('s3.toastDeletedMsg', { id: assignmentId }));
    } catch (_) {
      assignments = assignments.filter((a) => a.assignment_id !== assignmentId);
      updateNavCounts();
      renderAssignmentsTable();
      showToast('warning', t('s3.toastDeletedTitle'), `${t('s3.toastDeletedMsg', { id: assignmentId })} (Local)`);
    }
  }

  // ======================================================================
  // 3. TAB NAVIGATION
  // ======================================================================
  const sidebarNav = document.getElementById('sidebar-nav');
  const mobileMenuBtn = document.getElementById('btn-mobile-menu');

  function switchTab(tabName) {
    document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.screen-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `screen-${tabName}`);
    });
    sidebarNav.classList.remove('open');

    if (tabName === 'programs') {
      renderProgramsTable();
    } else if (tabName === 'questions') {
      populateQuestionProgramDropdown();
      renderQuestionsWorkspace();
      getQuestionsApi(selectedQuestionProgramId);
    } else if (tabName === 'assignments') {
      populateAssignmentProgramFilter();
      renderAssignmentsTable();
      getAssignmentsApi();
    }
  }

  document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  mobileMenuBtn.addEventListener('click', () => {
    sidebarNav.classList.toggle('open');
  });

  // ======================================================================
  // 4. SCREEN 1: AWARENESS PROGRAM MANAGEMENT (`awareness_program`)
  // ======================================================================
  const programsTbody = document.getElementById('programs-tbody');
  const progSearchInput = document.getElementById('prog-search');
  const progFilterStatus = document.getElementById('prog-filter-status');
  const progFilterType = document.getElementById('prog-filter-type');

  function renderProgramsTable() {
    const q = (progSearchInput.value || '').trim().toLowerCase();
    const statusFilter = progFilterStatus.value;
    const typeFilter = progFilterType.value;

    const filtered = programs.filter((p) => {
      const matchesQ =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.version_no.toLowerCase().includes(q) ||
        (p.ppt_filename || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
      const matchesType = typeFilter === 'ALL' || p.training_type === typeFilter;
      return matchesQ && matchesStatus && matchesType;
    });

    if (filtered.length === 0) {
      programsTbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center;padding:28px;color:var(--text-muted);">
            ${escapeHtml(t('s1.empty'))}
          </td>
        </tr>
      `;
      return;
    }

    programsTbody.innerHTML = filtered
      .map((p) => {
        const qCount = questions.filter((item) => item.awareness_id === p.awareness_id).length;
        const shaShort = p.ppt_sha256 ? `${p.ppt_sha256.slice(0, 14)}…` : '—';
        const ackLabel =
          p.requires_acknowledgement === 1
            ? `<strong style="color:var(--green-text);">${escapeHtml(t('common.yes'))}</strong>`
            : `<span style="color:var(--text-muted);">${escapeHtml(t('common.no'))}</span>`;

        const quizBlock =
          p.requires_quiz === 1
            ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                 <span class="badge badge-PENDING">${escapeHtml(t('s1.quizBadge', { score: p.passing_score ?? 80, attempts: p.max_attempts ?? 3 }))}</span>
                 <button type="button" class="btn-jump-questions" data-id="${p.awareness_id}" style="background:none;border:none;color:var(--blue-700);font-size:11px;font-weight:700;cursor:pointer;text-decoration:underline;">
                   ${escapeHtml(t('s1.qsLink', { count: qCount }))}
                 </button>
               </div>`
            : `<span class="badge badge-neutral">${escapeHtml(t('s1.noQuiz'))}</span>`;

        return `
          <tr>
            <td>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="mono ltr-inline" style="font-size:11px;color:var(--text-light);">#${p.awareness_id}</span>
                <strong style="color:var(--navy-900);">${escapeHtml(p.title)}</strong>
                <span class="table-tag ltr-inline">v${escapeHtml(p.version_no)}</span>
              </div>
              <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;max-width:340px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${escapeHtml(p.description || '')}
              </div>
            </td>
            <td>
              <span class="badge badge-neutral">${escapeHtml(t(`type.${p.training_type}`))}</span>
            </td>
            <td>
              <div style="font-weight:600;color:var(--navy-800);" dir="ltr">${escapeHtml(p.ppt_filename || '—')}</div>
              <div class="sha-pill" title="SHA-256: ${escapeHtml(p.ppt_sha256 || '')}">SHA256: ${escapeHtml(shaShort)}</div>
            </td>
            <td>
              ${quizBlock}
              <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">
                ${escapeHtml(t('s1.ackRequired'))} ${ackLabel}
              </div>
            </td>
            <td>
              <div class="mono" style="font-size:11px;">${escapeHtml(t('s1.fromLabel'))} <span dir="ltr">${escapeHtml(p.effective_from)}</span></div>
              <div class="mono" style="font-size:11px;color:var(--text-muted);">${escapeHtml(t('s1.toLabel'))} <span dir="ltr">${escapeHtml(p.effective_to || '—')}</span></div>
              <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${escapeHtml(t('s1.dueSlaDays', { days: p.due_days }))}</div>
            </td>
            <td>
              <span class="badge badge-${escapeHtml(p.status)}">${escapeHtml(t(`status.${p.status}`))}</span>
            </td>
            <td style="text-align:end;white-space:nowrap;">
              <button type="button" class="btn-ghost-icon btn-view-prog" data-id="${p.awareness_id}" title="${escapeHtml(t('s1.viewTitle'))}">👁</button>
              <button type="button" class="btn-ghost-icon btn-edit-prog" data-id="${p.awareness_id}" title="${escapeHtml(t('s1.editTitle'))}">✎</button>
              <button type="button" class="btn-ghost-icon danger btn-del-prog" data-id="${p.awareness_id}" title="${escapeHtml(t('s1.delTitle'))}">🗑</button>
            </td>
          </tr>
        `;
      })
      .join('');

    programsTbody.querySelectorAll('.btn-jump-questions').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedQuestionProgramId = Number(btn.dataset.id);
        switchTab('questions');
      });
    });

    programsTbody.querySelectorAll('.btn-view-prog').forEach((btn) => {
      btn.addEventListener('click', () => openProgramDrawer('view', Number(btn.dataset.id)));
    });

    programsTbody.querySelectorAll('.btn-edit-prog').forEach((btn) => {
      btn.addEventListener('click', () => openProgramDrawer('edit', Number(btn.dataset.id)));
    });

    programsTbody.querySelectorAll('.btn-del-prog').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.id);
        const prog = programs.find((item) => item.awareness_id === id);
        if (!prog) return;
        const confirmed = window.confirm(t('s1.confirmDelete', { id, title: prog.title }));
        if (!confirmed) return;
        await deleteProgramApi(id);
      });
    });
  }

  progSearchInput.addEventListener('input', renderProgramsTable);
  progFilterStatus.addEventListener('change', renderProgramsTable);
  progFilterType.addEventListener('change', renderProgramsTable);

  // ======================================================================
  // 5. PROGRAM SLIDE-OVER DRAWER (CREATE / EDIT / VIEW + SHA-256 UPLOAD)
  // ======================================================================
  const drawerBackdrop = document.getElementById('program-drawer-backdrop');
  const drawerTitleEl = document.getElementById('drawer-title');
  const drawerStatusBadge = document.getElementById('drawer-status-badge');
  const drawerEndpointEl = document.getElementById('drawer-endpoint');
  const btnDrawerSwitchEdit = document.getElementById('btn-drawer-switch-edit');
  const programForm = document.getElementById('program-form');
  const programJsonView = document.getElementById('program-json-view');
  const programJsonPre = document.getElementById('program-json-pre');
  const btnSubmitProgram = document.getElementById('btn-submit-program');
  const btnCancelDrawer = document.getElementById('btn-cancel-drawer');

  const pTitle = document.getElementById('p-title');
  const pVersion = document.getElementById('p-version');
  const pType = document.getElementById('p-type');
  const pStatus = document.getElementById('p-status');
  const pDesc = document.getElementById('p-desc');
  const pRequiresQuiz = document.getElementById('p-requires-quiz');
  const lblRequiresQuiz = document.getElementById('lbl-requires-quiz');
  const pPassingScore = document.getElementById('p-passing-score');
  const pMaxAttempts = document.getElementById('p-max-attempts');
  const lblPassingScore = document.getElementById('lbl-passing-score');
  const lblMaxAttempts = document.getElementById('lbl-max-attempts');
  const pRequiresAck = document.getElementById('p-requires-ack');
  const lblRequiresAck = document.getElementById('lbl-requires-ack');
  const pDueDays = document.getElementById('p-due-days');
  const pEffective = document.getElementById('p-effective');
  const pEffectiveTo = document.getElementById('p-effective-to');

  const pptDropzone = document.getElementById('ppt-dropzone');
  const pptFileInput = document.getElementById('ppt-file-input');
  const pptUploadProgress = document.getElementById('ppt-upload-progress');
  const pptUploadStep = document.getElementById('ppt-upload-step');
  const pptUploadPct = document.getElementById('ppt-upload-pct');
  const pptProgressBar = document.getElementById('ppt-progress-bar');
  const pptMetaBox = document.getElementById('ppt-meta-box');

  let drawerMode = 'create';
  let editingProgramId = null;
  let currentPptMeta = { ppt_filename: '', ppt_object_path: '', ppt_sha256: '' };
  let currentSelectedPptFile = null;

  function clearDrawerErrors() {
    ['err-p-title', 'err-p-version', 'err-p-ppt', 'err-p-passing', 'err-p-attempts', 'err-p-effective', 'err-p-effective-to', 'err-p-duedays'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = '';
    });
  }

  function syncQuizConstraintUI() {
    const enabled = pRequiresQuiz.checked;
    lblRequiresQuiz.textContent = t('drawer.reqQuiz', { val: enabled ? 1 : 0 });

    if (enabled) {
      pPassingScore.disabled = drawerMode === 'view';
      pMaxAttempts.disabled = drawerMode === 'view';
      lblPassingScore.classList.remove('muted');
      lblMaxAttempts.classList.remove('muted');
      if (pPassingScore.value === '') pPassingScore.value = 80;
      if (pMaxAttempts.value === '') pMaxAttempts.value = 3;
      pPassingScore.placeholder = '0-100';
      pMaxAttempts.placeholder = '3';
    } else {
      pPassingScore.value = '';
      pMaxAttempts.value = '';
      pPassingScore.disabled = true;
      pMaxAttempts.disabled = true;
      lblPassingScore.classList.add('muted');
      lblMaxAttempts.classList.add('muted');
      pPassingScore.placeholder = t('drawer.disabledPlaceholder');
      pMaxAttempts.placeholder = t('drawer.disabledPlaceholder');
      document.getElementById('err-p-passing').textContent = '';
      document.getElementById('err-p-attempts').textContent = '';
    }
    updateProgramJsonPreview();
  }

  function buildCurrentProgramPayload() {
    const reqQuiz = pRequiresQuiz.checked ? 1 : 0;
    const effFrom = pEffective.value || new Date().toISOString().split('T')[0];
    const effTo = pEffectiveTo.value || addDays(effFrom, Number(pDueDays.value) || 14);
    return {
      title: pTitle.value.trim(),
      version_no: pVersion.value.trim(),
      description: pDesc.value.trim(),
      training_type: pType.value,
      ppt_filename: currentPptMeta.ppt_filename,
      ppt_object_path: currentPptMeta.ppt_object_path,
      ppt_sha256: currentPptMeta.ppt_sha256,
      requires_quiz: reqQuiz,
      passing_score: reqQuiz === 1 ? Number(pPassingScore.value) : null,
      max_attempts: reqQuiz === 1 ? Number(pMaxAttempts.value) : null,
      requires_acknowledgement: pRequiresAck.checked ? 1 : 0,
      effective_from: effFrom,
      effective_to: effTo,
      due_days: Number(pDueDays.value) || 14,
      status: pStatus.value
    };
  }

  function updateProgramJsonPreview() {
    const payload = buildCurrentProgramPayload();
    programJsonPre.textContent = JSON.stringify(payload, null, 2);
    drawerStatusBadge.className = `badge badge-${payload.status}`;
    drawerStatusBadge.textContent = t(`status.${payload.status}`);
  }

  function renderPptMetaBox() {
    if (currentPptMeta.ppt_filename) {
      pptMetaBox.style.display = 'flex';
      document.getElementById('readout-ppt-filename').textContent = currentPptMeta.ppt_filename;
      document.getElementById('readout-ppt-path').textContent = currentPptMeta.ppt_object_path;
      document.getElementById('readout-ppt-sha').textContent = currentPptMeta.ppt_sha256;
    } else {
      pptMetaBox.style.display = 'none';
    }
  }

  function syncDrawerTranslations() {
    if (!drawerBackdrop.classList.contains('open')) return;
    if (drawerMode === 'create') {
      drawerTitleEl.textContent = t('drawer.titleCreate');
    } else if (drawerMode === 'edit') {
      drawerTitleEl.textContent = t('drawer.titleEdit', { id: editingProgramId });
    } else {
      drawerTitleEl.textContent = t('drawer.titleView', { id: editingProgramId });
    }
    lblRequiresAck.textContent = t('drawer.reqAck', { val: pRequiresAck.checked ? 1 : 0 });
    btnCancelDrawer.textContent = drawerMode === 'view' ? t('common.close') : t('common.cancel');
    syncQuizConstraintUI();
  }

  function openProgramDrawer(mode, programId = null) {
    drawerMode = mode;
    editingProgramId = programId;
    currentSelectedPptFile = null;
    clearDrawerErrors();
    pptUploadProgress.style.display = 'none';

    document.querySelectorAll('.overlay-tab[data-dtab]').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.dtab === 'form');
    });
    programForm.style.display = 'flex';
    programJsonView.style.display = 'none';

    const today = new Date().toISOString().split('T')[0];

    if (mode === 'create') {
      drawerTitleEl.textContent = t('drawer.titleCreate');
      drawerEndpointEl.textContent = 'POST /awareness-programs/create-with-ppt';
      btnDrawerSwitchEdit.style.display = 'none';
      btnSubmitProgram.style.display = 'inline-flex';
      btnCancelDrawer.textContent = t('common.cancel');

      pTitle.value = '';
      pVersion.value = '1.0';
      pType.value = 'ANNUAL';
      pStatus.value = 'DRAFT';
      pDesc.value = '';
      pRequiresQuiz.checked = true;
      pPassingScore.value = 80;
      pMaxAttempts.value = 3;
      pRequiresAck.checked = true;
      pDueDays.value = 14;
      pEffective.value = today;
      pEffectiveTo.value = addDays(today, 14);
      currentPptMeta = { ppt_filename: '', ppt_object_path: '', ppt_sha256: '' };
    } else {
      const prog = programs.find((item) => item.awareness_id === programId);
      if (!prog) return;

      drawerTitleEl.textContent =
        mode === 'edit' ? t('drawer.titleEdit', { id: prog.awareness_id }) : t('drawer.titleView', { id: prog.awareness_id });
      drawerEndpointEl.textContent =
        mode === 'edit' ? `PATCH /awareness-programs/${prog.awareness_id}` : `GET /awareness-programs/${prog.awareness_id}`;
      btnDrawerSwitchEdit.style.display = mode === 'view' ? 'inline-flex' : 'none';
      btnSubmitProgram.style.display = mode === 'view' ? 'none' : 'inline-flex';
      btnCancelDrawer.textContent = mode === 'view' ? t('common.close') : t('common.cancel');

      pTitle.value = prog.title;
      pVersion.value = prog.version_no;
      pType.value = prog.training_type;
      pStatus.value = prog.status;
      pDesc.value = prog.description || '';
      pRequiresQuiz.checked = prog.requires_quiz === 1;
      pPassingScore.value = prog.passing_score !== null ? prog.passing_score : '';
      pMaxAttempts.value = prog.max_attempts !== null ? prog.max_attempts : '';
      pRequiresAck.checked = prog.requires_acknowledgement === 1;
      pDueDays.value = prog.due_days;
      pEffective.value = prog.effective_from;
      pEffectiveTo.value = prog.effective_to || addDays(prog.effective_from, prog.due_days);
      currentPptMeta = {
        ppt_filename: prog.ppt_filename,
        ppt_object_path: prog.ppt_object_path,
        ppt_sha256: prog.ppt_sha256
      };
    }

    const isReadOnly = mode === 'view';
    [pTitle, pVersion, pType, pStatus, pDesc, pRequiresQuiz, pRequiresAck, pEffective, pEffectiveTo, pDueDays].forEach((el) => {
      el.disabled = isReadOnly;
    });
    pptDropzone.style.display = isReadOnly ? 'none' : 'block';

    lblRequiresAck.textContent = t('drawer.reqAck', { val: pRequiresAck.checked ? 1 : 0 });
    renderPptMetaBox();
    syncQuizConstraintUI();
    drawerBackdrop.classList.add('open');
  }

  function closeProgramDrawer() {
    drawerBackdrop.classList.remove('open');
  }

  document.getElementById('btn-new-program').addEventListener('click', () => openProgramDrawer('create'));
  document.getElementById('btn-close-drawer').addEventListener('click', closeProgramDrawer);
  btnCancelDrawer.addEventListener('click', closeProgramDrawer);
  btnDrawerSwitchEdit.addEventListener('click', () => openProgramDrawer('edit', editingProgramId));

  document.querySelectorAll('.overlay-tab[data-dtab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.overlay-tab[data-dtab]').forEach((item) => item.classList.remove('active'));
      tab.classList.add('active');
      const isJson = tab.dataset.dtab === 'json';
      programForm.style.display = isJson ? 'none' : 'flex';
      programJsonView.style.display = isJson ? 'flex' : 'none';
      if (isJson) updateProgramJsonPreview();
    });
  });

  pRequiresQuiz.addEventListener('change', syncQuizConstraintUI);
  pRequiresAck.addEventListener('change', () => {
    lblRequiresAck.textContent = t('drawer.reqAck', { val: pRequiresAck.checked ? 1 : 0 });
    updateProgramJsonPreview();
  });

  [pTitle, pVersion, pType, pStatus, pDesc, pPassingScore, pMaxAttempts, pEffective, pEffectiveTo, pDueDays].forEach((el) => {
    el.addEventListener('input', updateProgramJsonPreview);
    el.addEventListener('change', updateProgramJsonPreview);
  });

  pptDropzone.addEventListener('click', () => {
    if (drawerMode !== 'view') pptFileInput.click();
  });

  pptFileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    document.getElementById('err-p-ppt').textContent = '';

    const ext = file.name.split('.').pop().toLowerCase();
    if (ext !== 'ppt' && ext !== 'pptx') {
      document.getElementById('err-p-ppt').textContent = t('drawer.errInvalidPpt');
      pptFileInput.value = '';
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      document.getElementById('err-p-ppt').textContent = t('drawer.errFileTooLarge');
      pptFileInput.value = '';
      return;
    }

    currentSelectedPptFile = file;
    pptUploadProgress.style.display = 'flex';
    pptUploadStep.textContent = t('drawer.stepSha');
    pptUploadPct.textContent = '35%';
    pptProgressBar.style.width = '35%';

    const sha256 = await computeSHA256(file);

    pptUploadStep.textContent = t('drawer.stepSignedUrl');
    pptUploadPct.textContent = '70%';
    pptProgressBar.style.width = '70%';
    await new Promise((r) => setTimeout(r, 140));

    pptUploadStep.textContent = t('drawer.stepDone');
    pptUploadPct.textContent = '100%';
    pptProgressBar.style.width = '100%';

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const year = new Date().getFullYear();
    currentPptMeta = {
      ppt_filename: file.name,
      ppt_object_path: `gs://kpost-sec-awareness-prod/programs/${year}/${sha256.slice(0, 8)}_${safeName}`,
      ppt_sha256: sha256
    };

    renderPptMetaBox();
    updateProgramJsonPreview();
    pptFileInput.value = '';
  });

  btnSubmitProgram.addEventListener('click', async () => {
    clearDrawerErrors();
    const payload = buildCurrentProgramPayload();
    let hasError = false;

    if (!payload.title) {
      document.getElementById('err-p-title').textContent = t('drawer.errTitleReq');
      hasError = true;
    }
    if (!payload.version_no) {
      document.getElementById('err-p-version').textContent = t('drawer.errVersionReq');
      hasError = true;
    }
    if (drawerMode === 'create' && (!currentSelectedPptFile || !payload.ppt_filename)) {
      document.getElementById('err-p-ppt').textContent = t('drawer.errPptReq');
      hasError = true;
    }
    if (payload.requires_quiz === 1) {
      if (Number.isNaN(payload.passing_score) || payload.passing_score < 0 || payload.passing_score > 100) {
        document.getElementById('err-p-passing').textContent = t('drawer.errPassingRange');
        hasError = true;
      }
      if (Number.isNaN(payload.max_attempts) || payload.max_attempts < 1 || payload.max_attempts > 10) {
        document.getElementById('err-p-attempts').textContent = t('drawer.errAttemptsRange');
        hasError = true;
      }
    }
    if (!payload.effective_from) {
      document.getElementById('err-p-effective').textContent = t('drawer.errEffectiveReq');
      hasError = true;
    }
    if (!payload.effective_to || payload.effective_to < payload.effective_from) {
      document.getElementById('err-p-effective-to').textContent = t('drawer.errEffectiveToReq');
      hasError = true;
    }
    if (payload.due_days < 1) {
      document.getElementById('err-p-duedays').textContent = t('drawer.errDueDaysMin');
      hasError = true;
    }

    if (hasError) return;

    btnSubmitProgram.disabled = true;
    try {
      if (drawerMode === 'create') {
        await createProgramWithPptApi(payload, currentSelectedPptFile);
      } else if (drawerMode === 'edit') {
        await patchProgramApi(editingProgramId, payload);
      }

      updateNavCounts();
      renderProgramsTable();
      populateQuestionProgramDropdown();
      populateAssignmentProgramFilter();
      closeProgramDrawer();
    } finally {
      btnSubmitProgram.disabled = false;
    }
  });

  // ======================================================================
  // 6. SCREEN 2: UNIFIED QUESTION & OPTION BANK
  // ======================================================================
  let selectedQuestionProgramId = 101;
  let editingQuestionId = null;
  let currentQuestionType = 'SINGLE';
  let draftOptions = [];

  const questionProgramSelect = document.getElementById('question-program-select');
  const questionNoQuizWarning = document.getElementById('question-noquiz-warning');
  const questionsListContainer = document.getElementById('questions-list-container');
  const qListHeading = document.getElementById('q-list-heading');
  const qListSub = document.getElementById('q-list-sub');
  const qEditorTitle = document.getElementById('q-editor-title');
  const qEditorTargetId = document.getElementById('q-editor-target-id');
  const qFormError = document.getElementById('q-form-error');
  const qPointsInput = document.getElementById('q-points');
  const qOrderInput = document.getElementById('q-order');
  const qTextInput = document.getElementById('q-text');
  const optionsRowsContainer = document.getElementById('options-rows-container');
  const btnAddOption = document.getElementById('btn-add-option');
  const btnCancelQEdit = document.getElementById('btn-cancel-q-edit');
  const btnSaveQuestion = document.getElementById('btn-save-question');
  const qTraceConsole = document.getElementById('q-trace-console');
  const qTraceGrid = document.getElementById('q-trace-grid');

  function populateQuestionProgramDropdown() {
    if (!programs.some((p) => p.awareness_id === selectedQuestionProgramId) && programs[0]) {
      selectedQuestionProgramId = programs[0].awareness_id;
    }

    questionProgramSelect.innerHTML = programs
      .map((p) => {
        const count = questions.filter((q) => q.awareness_id === p.awareness_id).length;
        return `<option value="${p.awareness_id}">#${p.awareness_id} — ${escapeHtml(p.title)} (v${escapeHtml(p.version_no)}) [${count} Qs]</option>`;
      })
      .join('');

    questionProgramSelect.value = String(selectedQuestionProgramId);
    const activeProg = programs.find((p) => p.awareness_id === selectedQuestionProgramId);
    questionNoQuizWarning.style.display = activeProg && activeProg.requires_quiz === 0 ? 'block' : 'none';
  }

  function resetQuestionEditor() {
    editingQuestionId = null;
    currentQuestionType = 'SINGLE';
    const progQs = questions.filter((q) => q.awareness_id === selectedQuestionProgramId);

    qEditorTitle.textContent = t('s2.editorCreateTitle');
    qEditorTargetId.textContent = t('s2.editorTargetId', { id: selectedQuestionProgramId });
    btnSaveQuestion.textContent = t('s2.btnSaveNew');
    btnCancelQEdit.style.display = 'none';
    qFormError.style.display = 'none';

    qTextInput.value = '';
    qPointsInput.value = 1;
    qOrderInput.value = progQs.length + 1;

    draftOptions = [
      { option_text: '', is_correct: 1 },
      { option_text: '', is_correct: 0 },
      { option_text: '', is_correct: 0 },
      { option_text: '', is_correct: 0 }
    ];

    syncQuestionTypePills();
    renderDraftOptions();
    renderQuestionsWorkspace();
  }

  function syncQuestionEditorTranslations() {
    qEditorTitle.textContent = editingQuestionId
      ? t('s2.editorEditTitle', { id: editingQuestionId })
      : t('s2.editorCreateTitle');
    qEditorTargetId.textContent = t('s2.editorTargetId', { id: selectedQuestionProgramId });
    btnSaveQuestion.textContent = editingQuestionId ? t('s2.btnSaveEdit') : t('s2.btnSaveNew');

    if (currentQuestionType === 'TRUE_FALSE' && draftOptions.length === 2) {
      draftOptions[0].option_text = t('qtype.tfTrue');
      draftOptions[1].option_text = t('qtype.tfFalse');
    }
    renderDraftOptions();
  }

  function loadQuestionIntoEditor(questionId) {
    const q = questions.find((item) => item.question_id === questionId);
    if (!q) return;

    editingQuestionId = q.question_id;
    currentQuestionType = q.question_type;
    qEditorTitle.textContent = t('s2.editorEditTitle', { id: q.question_id });
    qEditorTargetId.textContent = t('s2.editorTargetId', { id: q.awareness_id });
    btnSaveQuestion.textContent = t('s2.btnSaveEdit');
    btnCancelQEdit.style.display = 'inline-flex';
    qFormError.style.display = 'none';

    qTextInput.value = q.question_text;
    qPointsInput.value = q.points;
    qOrderInput.value = q.display_order;
    draftOptions = q.options.map((opt) => ({
      option_id: opt.option_id,
      option_text: opt.option_text,
      is_correct: opt.is_correct
    }));

    syncQuestionTypePills();
    renderDraftOptions();
    renderQuestionsWorkspace();
  }

  function syncQuestionTypePills() {
    document.querySelectorAll('.type-pill-btn[data-qtype]').forEach((btn) => {
      if (!btn.disabled) {
        btn.classList.toggle('active', btn.dataset.qtype === currentQuestionType);
      }
    });
    btnAddOption.style.display = currentQuestionType === 'TRUE_FALSE' ? 'none' : 'inline-flex';
  }

  function renderDraftOptions() {
    const isTF = currentQuestionType === 'TRUE_FALSE';
    optionsRowsContainer.innerHTML = draftOptions
      .map((opt, idx) => {
        const checked = opt.is_correct === 1 ? 'checked' : '';
        const rowClass = opt.is_correct === 1 ? 'option-row correct' : 'option-row';
        const removeBtn =
          !isTF && draftOptions.length > 2
            ? `<button type="button" class="btn-ghost-icon danger btn-remove-opt" data-idx="${idx}" title="${escapeHtml(t('s2.optDelTitle'))}">✕</button>`
            : '';
        const correctTag =
          opt.is_correct === 1
            ? `<span class="badge badge-ACTIVE" style="font-size:10px;">${escapeHtml(t('s2.optCorrectBadge'))}</span>`
            : '';

        return `
          <div class="${rowClass}">
            <input type="radio" name="correct_option_radio" ${checked} data-idx="${idx}" title="${escapeHtml(t('s2.optRadioTitle'))}" />
            <span class="mono ltr-inline" style="font-size:11px;color:var(--text-light);width:18px;">${idx + 1}.</span>
            <input type="text" class="opt-text-input" data-idx="${idx}" value="${escapeHtml(opt.option_text)}" placeholder="${escapeHtml(t('s2.optPlaceholder', { num: idx + 1 }))}" ${isTF ? 'readonly' : ''} />
            ${correctTag}
            ${removeBtn}
          </div>
        `;
      })
      .join('');

    optionsRowsContainer.querySelectorAll('input[type="radio"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const chosenIdx = Number(radio.dataset.idx);
        draftOptions = draftOptions.map((o, idx) => ({
          ...o,
          is_correct: idx === chosenIdx ? 1 : 0
        }));
        renderDraftOptions();
      });
    });

    optionsRowsContainer.querySelectorAll('.opt-text-input').forEach((input) => {
      input.addEventListener('input', () => {
        const idx = Number(input.dataset.idx);
        if (draftOptions[idx]) draftOptions[idx].option_text = input.value;
      });
    });

    optionsRowsContainer.querySelectorAll('.btn-remove-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        if (draftOptions.length <= 2) return;
        const wasCorrect = draftOptions[idx].is_correct === 1;
        draftOptions.splice(idx, 1);
        if (wasCorrect && draftOptions[0]) draftOptions[0].is_correct = 1;
        renderDraftOptions();
      });
    });
  }

  function renderQuestionsWorkspace() {
    const progQs = questions
      .filter((q) => q.awareness_id === selectedQuestionProgramId)
      .sort((a, b) => a.display_order - b.display_order);

    qListHeading.textContent = t('s2.listHeading', { count: progQs.length });
    qListSub.textContent = t('s2.listSub', { id: selectedQuestionProgramId });
    qEditorTargetId.textContent = t('s2.editorTargetId', { id: selectedQuestionProgramId });

    if (progQs.length === 0) {
      questionsListContainer.innerHTML = `
        <div style="padding:28px 16px;text-align:center;color:var(--text-muted);font-size:12px;">
          ${escapeHtml(t('s2.emptyList'))}
        </div>
      `;
      return;
    }

    questionsListContainer.innerHTML = progQs
      .map((q) => {
        const isSelected = editingQuestionId === q.question_id;
        return `
          <div class="q-list-item ${isSelected ? 'selected' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                <span class="mono ltr-inline" style="font-size:11px;font-weight:700;color:var(--blue-700);">Q${q.display_order}</span>
                <span class="badge badge-neutral">${escapeHtml(t(`qtype.${q.question_type}`))}</span>
                <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(t('s2.ptsUnit', { pts: q.points }))}</span>
              </div>
              <div style="display:flex;gap:3px;">
                <button type="button" class="btn-ghost-icon btn-edit-q" data-qid="${q.question_id}" title="${escapeHtml(t('s2.editBtnTitle'))}">✎</button>
                <button type="button" class="btn-ghost-icon danger btn-del-q" data-qid="${q.question_id}" title="${escapeHtml(t('s2.delBtnTitle'))}">🗑</button>
              </div>
            </div>
            <div style="font-size:12px;font-weight:500;color:var(--navy-900);margin-top:6px;">
              ${escapeHtml(q.question_text)}
            </div>
            <div class="mono" style="font-size:10.5px;color:var(--text-light);margin-top:5px;">
              <span dir="ltr">question_id: #${q.question_id}</span> • ${escapeHtml(t('s2.optionsCount', { count: q.options.length }))}
            </div>
          </div>
        `;
      })
      .join('');

    questionsListContainer.querySelectorAll('.btn-edit-q').forEach((btn) => {
      btn.addEventListener('click', () => loadQuestionIntoEditor(Number(btn.dataset.qid)));
    });

    questionsListContainer.querySelectorAll('.btn-del-q').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const qid = Number(btn.dataset.qid);
        await deleteQuestionWithOptionsApi(qid);
        questions = questions.filter((item) => item.question_id !== qid);
        if (editingQuestionId === qid) resetQuestionEditor();
        updateNavCounts();
        renderProgramsTable();
        populateQuestionProgramDropdown();
        renderQuestionsWorkspace();
        showToast('warning', t('s2.toastDeletedTitle'), t('s2.toastDeletedMsg', { id: qid }));
      });
    });
  }

  questionProgramSelect.addEventListener('change', () => {
    selectedQuestionProgramId = Number(questionProgramSelect.value);
    const activeProg = programs.find((p) => p.awareness_id === selectedQuestionProgramId);
    questionNoQuizWarning.style.display = activeProg && activeProg.requires_quiz === 0 ? 'block' : 'none';
    resetQuestionEditor();
    getQuestionsApi(selectedQuestionProgramId);
  });

  document.querySelectorAll('.type-pill-btn[data-qtype]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const nextType = btn.dataset.qtype;
      currentQuestionType = nextType;
      if (nextType === 'TRUE_FALSE') {
        draftOptions = [
          { option_text: t('qtype.tfTrue'), is_correct: 1 },
          { option_text: t('qtype.tfFalse'), is_correct: 0 }
        ];
      } else if (draftOptions.length === 2 && draftOptions[0].option_text === t('qtype.tfTrue')) {
        draftOptions = [
          { option_text: '', is_correct: 1 },
          { option_text: '', is_correct: 0 },
          { option_text: '', is_correct: 0 },
          { option_text: '', is_correct: 0 }
        ];
      }
      syncQuestionTypePills();
      renderDraftOptions();
    });
  });

  btnAddOption.addEventListener('click', () => {
    if (currentQuestionType === 'TRUE_FALSE') return;
    draftOptions.push({ option_text: '', is_correct: 0 });
    renderDraftOptions();
  });

  document.getElementById('btn-reset-question').addEventListener('click', resetQuestionEditor);
  btnCancelQEdit.addEventListener('click', resetQuestionEditor);
  document.getElementById('btn-clear-trace').addEventListener('click', () => {
    qTraceConsole.style.display = 'none';
  });

  document.getElementById('question-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    qFormError.style.display = 'none';

    const promptText = qTextInput.value.trim();
    const cleanedOptions = draftOptions
      .map((o) => ({ ...o, option_text: (o.option_text || '').trim() }))
      .filter((o) => o.option_text.length > 0);

    if (!promptText) {
      qFormError.textContent = t('s2.errPromptReq');
      qFormError.style.display = 'block';
      return;
    }

    if (cleanedOptions.length < 2) {
      qFormError.textContent = t('s2.errOptionsReq');
      qFormError.style.display = 'block';
      return;
    }

    const correctCount = cleanedOptions.reduce((sum, o) => sum + (o.is_correct === 1 ? 1 : 0), 0);
    if (correctCount !== 1) {
      qFormError.textContent = t('s2.errCorrectReq');
      qFormError.style.display = 'block';
      return;
    }

    const pointsVal = Number(qPointsInput.value) || 1;
    const orderVal = Number(qOrderInput.value) || 1;
    const fallbackQuestionId = editingQuestionId || Math.max(5000, ...questions.map((q) => q.question_id)) + 1;
    let nextOptId = Math.max(9000, ...questions.flatMap((q) => q.options.map((o) => o.option_id))) + 1;

    const fallbackOptions = cleanedOptions.map((o, idx) => ({
      option_id: o.option_id || nextOptId++,
      question_id: fallbackQuestionId,
      option_text: o.option_text,
      is_correct: o.is_correct,
      display_order: idx + 1
    }));

    const atomicApiRequest = {
      awarenessId: selectedQuestionProgramId,
      questionText: promptText,
      questionType: currentQuestionType,
      displayOrder: orderVal,
      points: pointsVal,
      isActive: true,
      options: cleanedOptions.map((o, idx) => ({
        optionText: o.option_text,
        displayOrder: idx + 1,
        isCorrect: o.is_correct === 1,
        isActive: true
      }))
    };

    btnSaveQuestion.disabled = true;
    try {
      let obtainedQuestionId = fallbackQuestionId;
      let savedOptions = fallbackOptions;
      let step1Status = '200 OK';

      if (editingQuestionId) {
        step1Status = await patchQuestionApi(editingQuestionId, promptText);
        questions = questions.map((item) =>
          item.question_id === editingQuestionId
            ? {
                ...item,
                question_text: promptText,
                question_type: currentQuestionType,
                points: pointsVal,
                display_order: orderVal,
                options: fallbackOptions
              }
            : item
        );
        showToast('success', t('s2.toastUpdatedTitle'), t('s2.toastUpdatedMsg', { id: obtainedQuestionId }));
      } else {
        const res = await createQuestionWithOptionsApi(atomicApiRequest, fallbackQuestionId, fallbackOptions);
        obtainedQuestionId = res.questionId;
        savedOptions = res.options;
        step1Status = res.statusCode;

        questions.push({
          question_id: obtainedQuestionId,
          awareness_id: selectedQuestionProgramId,
          question_text: promptText,
          question_type: currentQuestionType,
          points: pointsVal,
          display_order: orderVal,
          options: savedOptions
        });
        showToast(
          'success',
          t('s2.toastSavedTitle'),
          t('s2.toastSavedMsg', { id: obtainedQuestionId, count: savedOptions.length })
        );
      }

      qTraceConsole.style.display = 'block';
      qTraceGrid.innerHTML = `
        <div class="trace-card">
          <div style="font-size:11px;font-weight:700;color:#93c5fd;">${escapeHtml(t('s2.traceStep1', { code: step1Status }))}</div>
          <div style="font-size:10.5px;color:#34d399;margin-top:2px;">${escapeHtml(t('s2.traceStep1Sub', { id: obtainedQuestionId }))}</div>
          <pre>${escapeHtml(JSON.stringify(atomicApiRequest, null, 2))}</pre>
        </div>
        <div class="trace-card">
          <div style="font-size:11px;font-weight:700;color:#93c5fd;">${escapeHtml(t('s2.traceStep2'))}</div>
          <div style="font-size:10.5px;color:#34d399;margin-top:2px;">${escapeHtml(t('s2.traceStep2Sub', { count: savedOptions.length, id: obtainedQuestionId }))}</div>
          <pre>${escapeHtml(JSON.stringify(savedOptions, null, 2))}</pre>
        </div>
      `;

      updateNavCounts();
      renderProgramsTable();
      populateQuestionProgramDropdown();
      resetQuestionEditor();
    } finally {
      btnSaveQuestion.disabled = false;
    }
  });

  // ======================================================================
  // 7. SCREEN 3: AWARENESS ASSIGNMENT MANAGEMENT (`awareness_assignment`)
  // ======================================================================
  const assignmentsTbody = document.getElementById('assignments-tbody');
  const assignSearchInput = document.getElementById('assign-search');
  const assignFilterProgram = document.getElementById('assign-filter-program');
  const assignFilterStatus = document.getElementById('assign-filter-status');

  function populateAssignmentProgramFilter() {
    const current = assignFilterProgram.value || 'ALL';
    assignFilterProgram.innerHTML =
      `<option value="ALL">${escapeHtml(t('s3.allPrograms'))}</option>` +
      programs
        .map((p) => `<option value="${p.awareness_id}">#${p.awareness_id} — ${escapeHtml(p.title)} (v${escapeHtml(p.version_no)})</option>`)
        .join('');
    assignFilterProgram.value = current;
  }

  function renderAssignmentsTable() {
    const q = (assignSearchInput.value || '').trim().toLowerCase();
    const progFilter = assignFilterProgram.value || 'ALL';
    const statusFilter = assignFilterStatus.value || 'ALL';

    const filtered = assignments.filter((a) => {
      const user = IT_DB_USERS.find((u) => u.user_id === a.user_id);
      const prog = programs.find((p) => p.awareness_id === a.awareness_id);
      const matchesProg = progFilter === 'ALL' || String(a.awareness_id) === progFilter;
      const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
      const matchesQ =
        !q ||
        String(a.user_id).includes(q) ||
        (user &&
          (user.full_name.toLowerCase().includes(q) ||
            user.civil_id.toLowerCase().includes(q) ||
            user.emp_code.toLowerCase().includes(q) ||
            user.department.toLowerCase().includes(q))) ||
        (prog && prog.title.toLowerCase().includes(q));
      return matchesProg && matchesStatus && matchesQ;
    });

    if (filtered.length === 0) {
      assignmentsTbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center;padding:28px;color:var(--text-muted);">
            ${escapeHtml(t('s3.empty'))}
          </td>
        </tr>
      `;
      return;
    }

    assignmentsTbody.innerHTML = filtered
      .map((a) => {
        const user = IT_DB_USERS.find((u) => u.user_id === a.user_id);
        const prog = programs.find((p) => p.awareness_id === a.awareness_id);
        const reasonKey = `reason.${a.assignment_reason}`;
        const reasonText = I18N.en[reasonKey] ? t(reasonKey) : a.assignment_reason;

        return `
          <tr>
            <td class="mono ltr-inline" style="color:var(--text-muted);">#${a.assignment_id}</td>
            <td>
              <div style="font-weight:700;color:var(--navy-900);">${escapeHtml(user ? user.full_name : `${t('common.unknown')} #${a.user_id}`)}</div>
              <div class="mono" style="font-size:11px;color:var(--text-muted);">
                <span dir="ltr">employeeId: ${a.user_id}</span> • <span dir="ltr">CivilID: ${escapeHtml(user ? user.civil_id || user.emp_code : '—')}</span>
              </div>
              <div style="font-size:11px;color:var(--text-light);">${escapeHtml(user ? user.department : '')}</div>
            </td>
            <td>
              <div style="font-weight:600;color:var(--navy-800);">${escapeHtml(prog ? prog.title : `#${a.awareness_id}`)}</div>
              <div class="mono ltr-inline" style="font-size:10.5px;color:var(--text-muted);">awareness_id: ${a.awareness_id}</div>
            </td>
            <td>
              <span class="badge badge-neutral">${escapeHtml(reasonText)}</span>
            </td>
            <td class="mono ltr-inline" style="font-size:11.5px;">${escapeHtml(a.due_date || '—')}</td>
            <td>
              <span class="badge badge-${escapeHtml(a.status)}">${escapeHtml(t(`status.${a.status}`))}</span>
            </td>
            <td style="font-size:11px;color:var(--text-muted);">
              <div>${escapeHtml(t('s3.viewedLabel'))} <span class="mono ltr-inline">${escapeHtml(formatTimestamp(a.first_viewed_at))}</span></div>
              <div>${escapeHtml(t('s3.doneLabel'))} <span class="mono ltr-inline">${escapeHtml(formatTimestamp(a.completed_at))}</span></div>
            </td>
            <td style="text-align:end;white-space:nowrap;">
              <button type="button" class="btn-ghost-icon btn-view-assign" data-aid="${a.assignment_id}" title="${escapeHtml(t('s3.viewTitle'))}">👁</button>
              <button type="button" class="btn-ghost-icon btn-edit-assign" data-aid="${a.assignment_id}" title="${escapeHtml(t('s3.editTitle'))}">✎</button>
              <button type="button" class="btn-ghost-icon danger btn-del-assign" data-aid="${a.assignment_id}" title="${escapeHtml(t('s3.delTitle'))}">🗑</button>
            </td>
          </tr>
        `;
      })
      .join('');

    assignmentsTbody.querySelectorAll('.btn-view-assign').forEach((btn) => {
      btn.addEventListener('click', () => openAssignEditModal('view', Number(btn.dataset.aid)));
    });

    assignmentsTbody.querySelectorAll('.btn-edit-assign').forEach((btn) => {
      btn.addEventListener('click', () => openAssignEditModal('edit', Number(btn.dataset.aid)));
    });

    assignmentsTbody.querySelectorAll('.btn-del-assign').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const aid = Number(btn.dataset.aid);
        const confirmed = window.confirm(t('s3.confirmDelete', { id: aid }));
        if (!confirmed) return;
        await deleteAssignmentApi(aid);
      });
    });
  }

  assignSearchInput.addEventListener('input', renderAssignmentsTable);
  assignFilterProgram.addEventListener('change', renderAssignmentsTable);
  assignFilterStatus.addEventListener('change', renderAssignmentsTable);

  // --- Create Assignment Modal (`it_db.users` read-only search) ---
  const assignCreateBackdrop = document.getElementById('assign-create-backdrop');
  const acProgramSelect = document.getElementById('ac-program');
  const acUserSearch = document.getElementById('ac-user-search');
  const acUserList = document.getElementById('ac-user-list');
  const acSelectedIdsLabel = document.getElementById('ac-selected-ids');
  const acReasonSelect = document.getElementById('ac-reason');
  const acDueDateInput = document.getElementById('ac-due-date-input');
  const acError = document.getElementById('assign-create-error');

  let selectedUserIds = new Set();

  function renderUserChecklist() {
    const q = (acUserSearch.value || '').trim().toLowerCase();
    const filteredUsers = IT_DB_USERS.filter(
      (u) =>
        !q ||
        u.full_name.toLowerCase().includes(q) ||
        u.civil_id.toLowerCase().includes(q) ||
        u.emp_code.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        String(u.user_id).includes(q)
    );

    acSelectedIdsLabel.textContent = `employeeIds: [${Array.from(selectedUserIds).join(', ')}]`;

    acUserList.innerHTML = filteredUsers
      .map((u) => {
        const isChecked = selectedUserIds.has(u.user_id);
        return `
          <label class="user-check-row ${isChecked ? 'checked' : ''}">
            <div style="display:flex;align-items:center;gap:8px;">
              <input type="checkbox" value="${u.user_id}" ${isChecked ? 'checked' : ''} />
              <div>
                <div style="font-weight:600;color:var(--navy-900);">${escapeHtml(u.full_name)}</div>
                <div style="font-size:11px;color:var(--text-muted);">
                  ${escapeHtml(u.department)} • <span dir="ltr">CivilID: ${escapeHtml(u.civil_id || u.emp_code)}</span>
                </div>
              </div>
            </div>
            <span class="mono ltr-inline" style="font-size:10.5px;color:var(--text-muted);">employeeId: ${u.user_id}</span>
          </label>
        `;
      })
      .join('');

    acUserList.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const uid = Number(cb.value);
        if (cb.checked) selectedUserIds.add(uid);
        else selectedUserIds.delete(uid);
        renderUserChecklist();
      });
    });
  }

  function updateAcDueDateFromProgram() {
    const prog = programs.find((p) => p.awareness_id === Number(acProgramSelect.value));
    const days = prog ? prog.due_days : 14;
    const due = new Date();
    due.setDate(due.getDate() + days);
    acDueDateInput.value = due.toISOString().split('T')[0];
  }

  async function openAssignCreateModal() {
    selectedUserIds = new Set();
    acUserSearch.value = '';
    acReasonSelect.value = 'ANNUAL';
    acError.style.display = 'none';

    const assignablePrograms = programs.filter((p) => p.status === 'ACTIVE');
    const pool = assignablePrograms.length > 0 ? assignablePrograms : programs;

    acProgramSelect.innerHTML = pool
      .map((p) => `<option value="${p.awareness_id}">${escapeHtml(t('ac.progSlaOpt', { title: p.title, version: p.version_no, days: p.due_days }))}</option>`)
      .join('');

    updateAcDueDateFromProgram();
    renderUserChecklist();
    assignCreateBackdrop.classList.add('open');

    await getUsersApi();
    renderUserChecklist();
  }

  document.getElementById('btn-open-assign-modal').addEventListener('click', openAssignCreateModal);
  document.getElementById('btn-close-assign-create').addEventListener('click', () => assignCreateBackdrop.classList.remove('open'));
  document.getElementById('btn-cancel-assign-create').addEventListener('click', () => assignCreateBackdrop.classList.remove('open'));
  acProgramSelect.addEventListener('change', updateAcDueDateFromProgram);
  acUserSearch.addEventListener('input', renderUserChecklist);

  document.getElementById('btn-submit-assign-create').addEventListener('click', async () => {
    acError.style.display = 'none';
    const awarenessId = Number(acProgramSelect.value);
    const reason = acReasonSelect.value;
    const dueDate = acDueDateInput.value;
    const today = new Date().toISOString().split('T')[0];

    if (selectedUserIds.size === 0) {
      acError.textContent = t('ac.errNoUser');
      acError.style.display = 'block';
      return;
    }

    if (!dueDate || dueDate < today) {
      acError.textContent = t('ac.errDueDate');
      acError.style.display = 'block';
      return;
    }

    const nowIso = new Date().toISOString();
    const userIdsArr = Array.from(selectedUserIds);
    const submitBtn = document.getElementById('btn-submit-assign-create');
    submitBtn.disabled = true;

    try {
      await createAssignmentsApi(awarenessId, userIdsArr, reason, dueDate, nowIso);
      updateNavCounts();
      renderAssignmentsTable();
      assignCreateBackdrop.classList.remove('open');
      showToast('success', t('ac.toastCreatedTitle', { count: userIdsArr.length }), t('ac.toastCreatedMsg'));
    } finally {
      submitBtn.disabled = false;
    }
  });

  // --- View / Edit (Exempt) Assignment Modal ---
  const assignEditBackdrop = document.getElementById('assign-edit-backdrop');
  const assignEditTitle = document.getElementById('assign-edit-title');
  const aeStatusBadge = document.getElementById('ae-status-badge');
  const aeEndpoint = document.getElementById('ae-endpoint');
  const btnAeSwitchEdit = document.getElementById('btn-ae-switch-edit');
  const aeReasonSelect = document.getElementById('ae-reason-select');
  const aeStatusSelect = document.getElementById('ae-status-select');
  const aeExemptionBox = document.getElementById('ae-exemption-box');
  const aeExemptionReason = document.getElementById('ae-exemption-reason');
  const aeError = document.getElementById('ae-error');
  const btnSaveAssignEdit = document.getElementById('btn-save-assign-edit');
  const btnCancelAssignEdit = document.getElementById('btn-cancel-assign-edit');

  let aeMode = 'view';
  let editingAssignmentId = null;

  function syncExemptionBoxVisibility() {
    aeExemptionBox.style.display = aeStatusSelect.value === 'EXEMPTED' ? 'flex' : 'none';
  }

  function syncAssignModalTranslations() {
    if (assignCreateBackdrop.classList.contains('open')) {
      const prevVal = acProgramSelect.value;
      const assignablePrograms = programs.filter((p) => p.status === 'ACTIVE');
      const pool = assignablePrograms.length > 0 ? assignablePrograms : programs;
      acProgramSelect.innerHTML = pool
        .map((p) => `<option value="${p.awareness_id}">${escapeHtml(t('ac.progSlaOpt', { title: p.title, version: p.version_no, days: p.due_days }))}</option>`)
        .join('');
      if (prevVal) acProgramSelect.value = prevVal;
      renderUserChecklist();
    }

    if (assignEditBackdrop.classList.contains('open') && editingAssignmentId) {
      const a = assignments.find((item) => item.assignment_id === editingAssignmentId);
      if (!a) return;
      const user = IT_DB_USERS.find((u) => u.user_id === a.user_id);
      assignEditTitle.textContent = aeMode === 'view' ? t('ae.titleAudit', { id: a.assignment_id }) : t('ae.titleManage', { id: a.assignment_id });
      aeStatusBadge.textContent = t(`status.${a.status}`);
      document.getElementById('ae-emp-name').textContent = user ? user.full_name : `${t('common.unknown')} #${a.user_id}`;
      const reasonKey = `reason.${a.assignment_reason}`;
      const reasonText = I18N.en[reasonKey] ? t(reasonKey) : a.assignment_reason;
      document.getElementById('ae-prog-meta').textContent = t('ae.reasonDueMeta', { reason: reasonText, due: a.due_date || '—' });
      btnCancelAssignEdit.textContent = aeMode === 'view' ? t('common.close') : t('common.cancel');
    }
  }

  function openAssignEditModal(mode, assignmentId) {
    aeMode = mode;
    editingAssignmentId = assignmentId;
    aeError.style.display = 'none';

    const a = assignments.find((item) => item.assignment_id === assignmentId);
    if (!a) return;
    const user = IT_DB_USERS.find((u) => u.user_id === a.user_id);
    const prog = programs.find((p) => p.awareness_id === a.awareness_id);

    assignEditTitle.textContent = mode === 'view' ? t('ae.titleAudit', { id: a.assignment_id }) : t('ae.titleManage', { id: a.assignment_id });
    aeStatusBadge.className = `badge badge-${a.status}`;
    aeStatusBadge.textContent = t(`status.${a.status}`);
    aeEndpoint.textContent =
      mode === 'view' ? `GET /awareness-assignment/${a.assignment_id}` : `PATCH /awareness-assignment/${a.assignment_id}`;

    btnAeSwitchEdit.style.display = mode === 'view' && a.status !== 'COMPLETED' ? 'inline-flex' : 'none';
    btnSaveAssignEdit.style.display = mode === 'view' ? 'none' : 'inline-flex';
    btnCancelAssignEdit.textContent = mode === 'view' ? t('common.close') : t('common.cancel');

    document.getElementById('ae-emp-name').textContent = user ? user.full_name : `${t('common.unknown')} #${a.user_id}`;
    document.getElementById('ae-emp-meta').textContent = `employeeId: ${a.user_id} • CivilID: ${user ? user.civil_id || user.emp_code : '—'}`;
    document.getElementById('ae-prog-title').textContent = prog ? `${prog.title} (v${prog.version_no})` : `#${a.awareness_id}`;
    const reasonKey = `reason.${a.assignment_reason}`;
    const reasonText = I18N.en[reasonKey] ? t(reasonKey) : a.assignment_reason;
    document.getElementById('ae-prog-meta').textContent = t('ae.reasonDueMeta', { reason: reasonText, due: a.due_date || '—' });

    document.getElementById('ae-ro-viewed').textContent = formatTimestamp(a.first_viewed_at);
    document.getElementById('ae-ro-completed').textContent = formatTimestamp(a.completed_at);
    document.getElementById('ae-ro-exempted-by').textContent = a.exempted_by || '—';
    document.getElementById('ae-ro-exempted-at').textContent = formatTimestamp(a.exempted_at);

    aeReasonSelect.value = a.assignment_reason || 'ANNUAL';
    aeStatusSelect.value = a.status;
    aeExemptionReason.value = a.exemption_reason || '';

    const isReadOnly = mode === 'view' || a.status === 'COMPLETED';
    aeReasonSelect.disabled = isReadOnly;
    aeStatusSelect.disabled = isReadOnly;
    aeExemptionReason.disabled = isReadOnly;

    syncExemptionBoxVisibility();
    assignEditBackdrop.classList.add('open');
  }

  document.getElementById('btn-close-assign-edit').addEventListener('click', () => assignEditBackdrop.classList.remove('open'));
  btnCancelAssignEdit.addEventListener('click', () => assignEditBackdrop.classList.remove('open'));
  btnAeSwitchEdit.addEventListener('click', () => openAssignEditModal('edit', editingAssignmentId));
  aeStatusSelect.addEventListener('change', syncExemptionBoxVisibility);

  btnSaveAssignEdit.addEventListener('click', async () => {
    aeError.style.display = 'none';
    const nextReason = aeReasonSelect.value;
    const nextStatus = aeStatusSelect.value;
    const reasonText = (aeExemptionReason.value || '').trim();

    if (nextStatus === 'COMPLETED') {
      aeError.textContent = t('ae.errCompletedForbidden');
      aeError.style.display = 'block';
      return;
    }

    if (nextStatus === 'EXEMPTED' && !reasonText) {
      aeError.textContent = t('ae.errExemptionReq');
      aeError.style.display = 'block';
      return;
    }

    const currentItem = assignments.find((a) => a.assignment_id === editingAssignmentId);
    if (!currentItem) return;

    const updatedItem = {
      ...currentItem,
      assignment_reason: nextReason,
      status: nextStatus,
      exemption_reason: nextStatus === 'EXEMPTED' ? reasonText : null,
      exempted_by: nextStatus === 'EXEMPTED' ? (currentItem.exempted_by || CURRENT_ADMIN.email) : null,
      exempted_at: nextStatus === 'EXEMPTED' ? (currentItem.exempted_at || new Date().toISOString()) : null
    };

    btnSaveAssignEdit.disabled = true;
    try {
      if (nextStatus === 'EXEMPTED') {
        await exemptAssignmentApi(editingAssignmentId, reasonText, updatedItem);
      } else {
        await patchAssignmentApi(editingAssignmentId, updatedItem);
      }

      renderAssignmentsTable();
      assignEditBackdrop.classList.remove('open');
      showToast('success', t('ae.toastUpdatedTitle', { id: editingAssignmentId }), t('ae.toastUpdatedMsg', { status: t(`status.${nextStatus}`) }));
    } finally {
      btnSaveAssignEdit.disabled = false;
    }
  });

  // ======================================================================
  // 8. SCREEN 4 SPEC COPY & INITIAL BOOTSTRAP
  // ======================================================================
  document.getElementById('btn-copy-spec').addEventListener('click', () => {
    const code = document.getElementById('api-models-pre').textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code);
    }
    showToast('success', t('s4.toastCopiedTitle'), t('s4.toastCopiedMsg'));
  });

  document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang, true));
  });

  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', clearSessionAndRedirect);
  }

  let savedLang = 'en';
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'ar' || stored === 'en') savedLang = stored;
    const savedEmail = localStorage.getItem('kpost_user_email') || sessionStorage.getItem('kpost_user_email');
    if (savedEmail) {
      CURRENT_ADMIN.email = savedEmail;
      const topbarEmailEl = document.getElementById('topbar-admin-email');
      if (topbarEmailEl) topbarEmailEl.textContent = savedEmail;
    }
  } catch (_) {
    // Ignore storage access errors
  }

  setLanguage(savedLang, false);
  updateNavCounts();

  // Enforce login session & load live API records
  const activeToken = resolveToken();
  if (!activeToken && REQUIRE_LOGIN_REDIRECT) {
    clearSessionAndRedirect();
  } else {
    getProgramsApi();
    getQuestionsApi(selectedQuestionProgramId);
    getUsersApi();
    getAssignmentsApi();
  }
})();