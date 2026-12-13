(function () {
  'use strict';

  const CURRENT_ADMIN = {
    email: 'sec_admin@kpost.internal',
    role: 'SEC_AWARENESS_ADMIN'
  };

  // ======================================================================
  // 1A. API ENDPOINTS, AUTH TOKEN & LOGIN GUARD
  // ======================================================================
  const API_ORIGIN = 'https://internal-api-pilot-417010098988.us-east1.run.app';
  const LOGIN_PAGE_URL = 'login.html';
  const REQUIRE_LOGIN_REDIRECT = false; // Token illama local-aa test panna false; login strict panna true vaikkalaam

  // Manual override venum na mattum inga token podunga; illana login page save panna localStorage token edukkum
  const MANUAL_TOKEN = '';

  const PROGRAMS_API = `${API_ORIGIN}/awareness-programs`;
  const CREATE_PROGRAM_WITH_PPT_API = `${API_ORIGIN}/awareness-programs/create-with-ppt`;

  const QUESTIONS_API = `${API_ORIGIN}/awareness-question`;
  const QUESTION_WITH_OPTIONS_API = `${API_ORIGIN}/awareness-question/with-options`;
  const ALL_QUESTIONS_WITH_OPTIONS_API = `${API_ORIGIN}/awareness-question/with-options/Get-All`;

  const ASSIGNMENTS_API = `${API_ORIGIN}/awareness-assignment`;

  // Optional Accounts / GetUsers endpoint (leave '' if not hosted separately)
  const GET_USERS_API = '';

  function isValidToken(val) {
    if (typeof val !== 'string') return false;
    const cleaned = val.trim();
    return Boolean(cleaned && cleaned !== 'undefined' && cleaned !== 'null');
  }

  function resolveToken() {
    const candidates = [MANUAL_TOKEN];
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
        return await fetch(url, {
          cache: 'no-store',
          ...options
        });
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((res) => setTimeout(res, 300));
        }
      }
    }
    throw lastError;
  }

  function extractList(data, keys = ['items', 'data', 'rows', 'programs', 'questions', 'assignments', 'users']) {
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
      'nav.adminScreens': 'Administration Screens',
      'nav.programs': '1. Awareness Programs',
      'nav.questions': '2. Question & Option Bank',
      'nav.assignments': '3. User Assignments',
      'nav.archSpecs': 'Architecture & Specs',
      'nav.specs': '4. API Contracts & Guide',
      'sidebar.securityTitle': '🔒 Security Boundary',
      'sidebar.securityDesc': 'Browser never connects directly to MySQL. Employee lookups query read-only <code style="color:#93c5fd;">it_db.users</code> API proxy and store integer <code style="color:#93c5fd;">user_id</code> only.',
      'common.actions': 'Actions',
      'common.close': 'Close',
      'common.cancel': 'Cancel',
      'common.cancelEdit': 'Cancel Edit',
      'common.yes': 'Yes (1)',
      'common.no': 'No (0)',
      'common.unknown': 'Unknown',
      'status.ACTIVE': 'ACTIVE',
      'status.DRAFT': 'DRAFT',
      'status.ARCHIVED': 'ARCHIVED',
      'status.PENDING': 'PENDING',
      'status.IN_PROGRESS': 'IN_PROGRESS',
      'status.COMPLETED': 'COMPLETED',
      'status.OVERDUE': 'OVERDUE',
      'status.EXEMPTED': 'EXEMPTED',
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
      's1.dueSlaDays': 'Due SLA: {days} days',
      's1.viewTitle': 'View Program & Payload',
      's1.editTitle': 'Edit Program',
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
      's2.seqHint': 'Sequential Save: 1. Persist Question → get <code>question_id</code> → 2. Persist Options',
      's2.traceTitle': '▶ REST Persistence Trace',
      's2.clearLog': 'Clear Log',
      's2.listHeading': 'Program Questions ({count})',
      's2.listSub': 'awareness_id = {id}',
      's2.editorTargetId': 'submits awareness_id: {id}',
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
      's2.traceStep1Sub': '↳ Returned question_id: {id}',
      's2.traceStep2': 'STEP 2: Persist awareness_question_option (200 OK)',
      's2.traceStep2Sub': '↳ Saved {count} options bound to question_id={id}',
      's2.toastSavedTitle': 'Question & Options Saved',
      's2.toastSavedMsg': 'Created question_id={id} with {count} options.',
      's2.toastUpdatedTitle': 'Question & Options Updated',
      's2.toastUpdatedMsg': 'Updated question_id={id}.',
      's2.toastDeletedTitle': 'Question Deleted',
      's2.toastDeletedMsg': 'Removed question_id={id} and its options.',
      's3.title': 'Awareness Assignment Management',
      's3.desc': 'Assign programs to employees from <code>it_db.users</code> (persisting <code>user_id</code> only). Manage exemptions while enforcing system-controlled completion states.',
      's3.btnAssign': '+ Assign Training',
      's3.searchPlaceholder': 'Search employee name, KP code, department, or user_id...',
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
      's4.title': 'REST API Contracts & Architecture Implementation Guide',
      's4.tag': 'Backend Integration Spec',
      's4.desc': 'Standard request/response models, Google Cloud Storage upload sequence, and MySQL database isolation rules.',
      's4.c1Title': '1. Zero Direct MySQL Access',
      's4.c1Desc': 'The browser communicates strictly via authenticated HTTPS REST endpoints. Cross-database employee lookup queries read-only <code>it_db.users</code> on the API server and persists integer <code>user_id</code> foreign keys only in <code>awareness_assignment</code>.',
      's4.c2Title': '2. Multipart PPT Upload & SHA-256 Flow',
      's4.c2Desc': 'Client computes SHA-256 via <code>crypto.subtle.digest(\'SHA-256\', buf)</code> and submits program fields + file via <code>POST /awareness-programs/create-with-ppt</code> (multipart/form-data).',
      's4.c3Title': '3. Server-Enforced State Invariants',
      's4.c3Desc': 'Backend rejects manual <code>COMPLETED</code> updates, sets quiz thresholds when <code>requires_quiz=1</code>, and records exemptions via <code>PATCH /awareness-assignment/{id}/exempt</code>.',
      's4.colMethod': 'HTTP Method',
      's4.colEndpoint': 'Endpoint',
      's4.colTable': 'Target Table',
      's4.colRules': 'Validation & Execution Rules',
      's4.rule1': 'Creates program + uploads PPT via <code>POST /awareness-programs/create-with-ppt</code>; updates fields via <code>PATCH /awareness-programs/{id}</code>.',
      's4.rule2': 'Creates question + options via <code>POST /awareness-question/with-options</code> and returns generated <code>questionId</code>.',
      's4.rule3': 'Updates question fields via <code>PATCH /awareness-question/{id}</code>; deletes via <code>DELETE /awareness-question/with-options/{id}</code>.',
      's4.rule4': 'Retrieves employee records from Accounts / GetUsers (<code>employeeId</code>, <code>employeeName</code>, <code>civilId</code>).',
      's4.rule5': 'Creates via <code>POST /awareness-assignment</code>; updates via <code>PATCH /awareness-assignment/{id}</code>; exempts via <code>PATCH /awareness-assignment/{id}/exempt</code>.',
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
      'drawer.dropSub': 'Computes SHA-256 digest in browser and uploads with program via multipart/form-data',
      'drawer.quizRulesTitle': 'Assessment & Quiz Rules',
      'drawer.quizRulesSub': 'When <code>requires_quiz = 0</code>, passing score &amp; max attempts are disabled and nulled.',
      'drawer.passingScore': 'Passing Score (%)',
      'drawer.maxAttempts': 'Max Attempts (Default 3)',
      'drawer.ackSub': 'Digital policy sign-off',
      'drawer.effectiveLabel': 'Effective From <span class="req">*</span>',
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
      'drawer.stepSha': 'Computing client-side WebCrypto SHA-256 hash...',
      'drawer.stepSignedUrl': 'Preparing multipart/form-data payload...',
      'drawer.stepUploading': 'Uploading presentation file with program...',
      'drawer.stepDone': 'SHA-256 Digest Computed & Ready',
      'drawer.errTitleReq': 'Program title is required.',
      'drawer.errVersionReq': 'Version number is required.',
      'drawer.errPptReq': 'A .ppt or .pptx deck must be selected for new program creation.',
      'drawer.errPassingRange': 'Enter 1–100.',
      'drawer.errAttemptsRange': 'Enter 1–10.',
      'drawer.errEffectiveReq': 'Effective date is required.',
      'drawer.errDueDaysMin': 'Due days must be ≥ 1.',
      'drawer.toastCreatedTitle': 'Program Created (201 Created)',
      'drawer.toastCreatedMsg': 'Created "{title}" v{version} (ID #{id}).',
      'drawer.toastUpdatedTitle': 'Program Updated (200 OK)',
      'drawer.toastUpdatedMsg': 'Updated "{title}" v{version}.',
      'ac.title': 'Assign Security Awareness Training',
      'ac.programLabel': 'Awareness Program (<code>awareness_program</code>) <span class="req">*</span>',
      'ac.empLookupLabel': 'Employee Lookup (<code>it_db.users</code>) <span class="req">*</span>',
      'ac.empSearchPlaceholder': 'Filter by employee name, KP code, email, or department...',
      'ac.piiNote': 'Persists integer <code>user_id</code> foreign key only; employee PII remains isolated in <code>it_db.users</code>.',
      'ac.reasonLabel': 'Assignment Reason <span class="req">*</span>',
      'ac.initialStatus': 'Initial Status',
      'ac.initialStatusVal': '🔒 PENDING',
      'ac.dueDate': 'Calculated Due Date',
      'ac.submitBtn': 'Create Assignment(s)',
      'ac.progSlaOpt': '{title} (v{version}) — SLA: {days}d',
      'ac.errNoUser': 'Select at least one employee from it_db.users.',
      'ac.toastCreatedTitle': 'Created {count} Assignment(s)',
      'ac.toastCreatedMsg': 'Initialized status=PENDING and stored user_id references only.',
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
      'ae.exemptionNote': 'Saving sets <code>exempted_by = "sec_admin@kpost.internal"</code> and server UTC <code>exempted_at</code> automatically.',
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
      'nav.adminScreens': 'شاشات الإدارة',
      'nav.programs': '1. برامج التوعية',
      'nav.questions': '2. بنك الأسئلة والخيارات',
      'nav.assignments': '3. تعيينات المستخدمين',
      'nav.archSpecs': 'البنية والمواصفات',
      'nav.specs': '4. عقود API والدليل',
      'sidebar.securityTitle': '🔒 الحدود الأمنية',
      'sidebar.securityDesc': 'لا يتصل المتصفح مباشرة بـ MySQL مطلقًا. تستعلم عمليات البحث عن الموظفين عبر وكيل API للقراءة فقط <code style="color:#93c5fd;">it_db.users</code> وتخزن <code style="color:#93c5fd;">user_id</code> الرقمي فقط.',
      'common.actions': 'الإجراءات',
      'common.close': 'إغلاق',
      'common.cancel': 'إلغاء',
      'common.cancelEdit': 'إلغاء التعديل',
      'common.yes': 'نعم (1)',
      'common.no': 'لا (0)',
      'common.unknown': 'غير معروف',
      'status.ACTIVE': 'نشط',
      'status.DRAFT': 'مسودة',
      'status.ARCHIVED': 'مؤرشف',
      'status.PENDING': 'قيد الانتظار',
      'status.IN_PROGRESS': 'قيد التنفيذ',
      'status.COMPLETED': 'مكتمل',
      'status.OVERDUE': 'متأخر',
      'status.EXEMPTED': 'معفى',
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
      's1.dueSlaDays': 'مهلة الاستحقاق: {days} يومًا',
      's1.viewTitle': 'عرض البرنامج والحمولة',
      's1.editTitle': 'تعديل البرنامج',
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
      's2.seqHint': 'حفظ متسلسل: 1. حفظ السؤال ← استلام <code>question_id</code> ← 2. حفظ الخيارات',
      's2.traceTitle': '▶ تتبع الحفظ عبر REST',
      's2.clearLog': 'مسح السجل',
      's2.listHeading': 'أسئلة البرنامج ({count})',
      's2.listSub': 'awareness_id = {id}',
      's2.editorTargetId': 'يرسل awareness_id: {id}',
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
      's2.traceStep1Sub': '↳ تم إرجاع question_id: {id}',
      's2.traceStep2': 'الخطوة 2: حفظ awareness_question_option (200 OK)',
      's2.traceStep2Sub': '↳ تم حفظ {count} خيارات مرتبطة بـ question_id={id}',
      's2.toastSavedTitle': 'تم حفظ السؤال والخيارات',
      's2.toastSavedMsg': 'تم إنشاء question_id={id} مع {count} خيارات.',
      's2.toastUpdatedTitle': 'تم تحديث السؤال والخيارات',
      's2.toastUpdatedMsg': 'تم تحديث question_id={id}.',
      's2.toastDeletedTitle': 'تم حذف السؤال',
      's2.toastDeletedMsg': 'تمت إزالة question_id={id} وخياراته.',
      's3.title': 'إدارة تعيينات التوعية',
      's3.desc': 'تعيين البرامج للموظفين من <code>it_db.users</code> (مع حفظ <code>user_id</code> فقط). إدارة الإعفاءات مع فرض حالات الإكمال التي يتحكم بها النظام.',
      's3.btnAssign': '+ تعيين تدريب',
      's3.searchPlaceholder': 'ابحث باسم الموظف أو رمز KP أو القسم أو user_id...',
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
      's4.title': 'عقود REST API ودليل تنفيذ البنية',
      's4.tag': 'مواصفات التكامل الخلفي',
      's4.desc': 'نماذج الطلب/الاستجابة القياسية، وتسلسل الرفع عبر الروابط الموقعة لـ Google Cloud Storage، وقواعد عزل قاعدة بيانات MySQL.',
      's4.c1Title': '1. حظر الوصول المباشر إلى MySQL',
      's4.c1Desc': 'يتواصل المتصفح حصريًا عبر نقاط نهاية HTTPS REST المصادق عليها. تستعلم عمليات البحث عن الموظفين من <code>it_db.users</code> للقراءة فقط على خادم API وتخزن المفاتيح الأجنبية الرقمية <code>user_id</code> فقط في <code>awareness_assignment</code>.',
      's4.c2Title': '2. تدفق الرابط الموقّع لـ GCS وSHA-256',
      's4.c2Desc': 'يحسب العميل بصمة SHA-256 عبر <code>crypto.subtle.digest(\'SHA-256\', buf)</code> ويرفع الملف مع البرنامج عبر <code>POST /awareness-programs/create-with-ppt</code>.',
      's4.c3Title': '3. ثوابت الحالة المفروضة من الخادم',
      's4.c3Desc': 'يرفض الخادم التحديثات اليدوية إلى <code>COMPLETED</code>، ويضبط إعدادات الاختبار عندما يكون <code>requires_quiz=1</code>، ويسجل الإعفاء عبر <code>PATCH /awareness-assignment/{id}/exempt</code>.',
      's4.colMethod': 'طريقة HTTP',
      's4.colEndpoint': 'نقطة النهاية',
      's4.colTable': 'الجدول المستهدف',
      's4.colRules': 'قواعد التحقق والتنفيذ',
      's4.rule1': 'ينشئ البرنامج ويرفع ملف العرض عبر <code>POST /awareness-programs/create-with-ppt</code>؛ ويحدث الحقول عبر <code>PATCH /awareness-programs/{id}</code>.',
      's4.rule2': 'ينشئ السؤال والخيارات عبر <code>POST /awareness-question/with-options</code> ويعيد <code>questionId</code>.',
      's4.rule3': 'يحدث حقول السؤال عبر <code>PATCH /awareness-question/{id}</code>؛ ويحذف عبر <code>DELETE /awareness-question/with-options/{id}</code>.',
      's4.rule4': 'يجلب بيانات الموظفين من Accounts / GetUsers (<code>employeeId</code> و<code>employeeName</code> و<code>civilId</code>).',
      's4.rule5': 'ينشئ عبر <code>POST /awareness-assignment</code>؛ ويحدث عبر <code>PATCH /awareness-assignment/{id}</code>؛ ويعفي عبر <code>PATCH /awareness-assignment/{id}/exempt</code>.',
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
      'drawer.dropSub': 'يحسب بصمة SHA-256 في المتصفح ويرفع مع البرنامج بصيغة multipart/form-data',
      'drawer.quizRulesTitle': 'قواعد التقييم والاختبار',
      'drawer.quizRulesSub': 'عندما يكون <code>requires_quiz = 0</code>، يتم تعطيل درجة النجاح والحد الأقصى للمحاولات وتصفيرهما إلى null.',
      'drawer.passingScore': 'درجة النجاح (%)',
      'drawer.maxAttempts': 'الحد الأقصى للمحاولات (الافتراضي 3)',
      'drawer.ackSub': 'التوقيع الرقمي على السياسة',
      'drawer.effectiveLabel': 'ساري اعتبارًا من <span class="req">*</span>',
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
      'drawer.stepSha': 'جارٍ حساب بصمة WebCrypto SHA-256 على جانب العميل...',
      'drawer.stepSignedUrl': 'جارٍ تجهيز بيانات multipart/form-data...',
      'drawer.stepUploading': 'جارٍ رفع ملف العرض التقديمي مع البرنامج...',
      'drawer.stepDone': 'تم حساب بصمة SHA-256 وجاهز للرفع',
      'drawer.errTitleReq': 'عنوان البرنامج مطلوب.',
      'drawer.errVersionReq': 'رقم الإصدار مطلوب.',
      'drawer.errPptReq': 'يجب اختيار ملف .ppt أو .pptx عند إنشاء برنامج جديد.',
      'drawer.errPassingRange': 'أدخل قيمة بين 1 و100.',
      'drawer.errAttemptsRange': 'أدخل قيمة بين 1 و10.',
      'drawer.errEffectiveReq': 'تاريخ السريان مطلوب.',
      'drawer.errDueDaysMin': 'يجب أن تكون أيام الاستحقاق ≥ 1.',
      'drawer.toastCreatedTitle': 'تم إنشاء البرنامج (201 Created)',
      'drawer.toastCreatedMsg': 'تم إنشاء "{title}" إصدار {version} (المعرّف #{id}).',
      'drawer.toastUpdatedTitle': 'تم تحديث البرنامج (200 OK)',
      'drawer.toastUpdatedMsg': 'تم تحديث "{title}" إصدار {version}.',
      'ac.title': 'تعيين تدريب التوعية الأمنية',
      'ac.programLabel': 'برنامج التوعية (<code>awareness_program</code>) <span class="req">*</span>',
      'ac.empLookupLabel': 'البحث عن الموظفين (<code>it_db.users</code>) <span class="req">*</span>',
      'ac.empSearchPlaceholder': 'تصفية حسب اسم الموظف أو رمز KP أو البريد الإلكتروني أو القسم...',
      'ac.piiNote': 'يخزن المفتاح الأجنبي الرقمي <code>user_id</code> فقط؛ تبقى البيانات الشخصية للموظف معزولة في <code>it_db.users</code>.',
      'ac.reasonLabel': 'سبب التعيين <span class="req">*</span>',
      'ac.initialStatus': 'الحالة الأولية',
      'ac.initialStatusVal': '🔒 قيد الانتظار (PENDING)',
      'ac.dueDate': 'تاريخ الاستحقاق المحسوب',
      'ac.submitBtn': 'إنشاء التعيينات',
      'ac.progSlaOpt': '{title} (v{version}) — المهلة: {days} يوم',
      'ac.errNoUser': 'اختر موظفًا واحدًا على الأقل من it_db.users.',
      'ac.toastCreatedTitle': 'تم إنشاء {count} تعيين(ات)',
      'ac.toastCreatedMsg': 'تمت التهيئة بحالة PENDING وتخزين مراجع user_id فقط.',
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
      'ae.exemptionNote': 'يضبط الحفظ <code>exempted_by = "sec_admin@kpost.internal"</code> والطابع الزمني UTC <code>exempted_at</code> تلقائيًا.',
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

  function normalizeUserRecord(u) {
    const uid = Number(u.user_id ?? u.employeeId ?? u.employee_id ?? u.userId ?? u.id ?? 0);
    const name = u.full_name ?? u.employeeName ?? u.employee_name ?? u.name ?? 'Unknown';
    const civil = u.civilId ?? u.civil_id ?? '';
    const empCode = u.emp_code ?? u.employeeCode ?? u.employee_code ?? (civil ? `CID-${civil}` : `EMP-${uid}`);
    const dept = u.department ?? u.deptName ?? u.dept_name ?? 'General';
    const email = u.email ?? '';
    return {
      user_id: uid,
      emp_code: String(empCode),
      full_name: String(name),
      email: String(email),
      department: String(dept)
    };
  }

  function normalizeProgramRecord(p) {
    const id = Number(p.awareness_id ?? p.awarenessId ?? p.id ?? 0);
    const reqQuizBool =
      typeof p.requiresQuiz === 'boolean' ? p.requiresQuiz : Number(p.requires_quiz ?? 1) === 1;
    const reqAckBool =
      typeof p.requiresAcknowledgement === 'boolean'
        ? p.requiresAcknowledgement
        : Number(p.requires_acknowledgement ?? 1) === 1;
    const rawStatus = String(p.status || 'DRAFT').toUpperCase();
    const mappedStatus =
      rawStatus === 'ACTIVE' || rawStatus === 'DRAFT' || rawStatus === 'ARCHIVED' ? rawStatus : 'ACTIVE';
    const rawType = String(p.training_type ?? p.trainingType ?? 'PHISHING').toUpperCase();
    const validTypes = ['PHISHING', 'DATA_PRIVACY', 'PASSWORD_HYGIENE', 'MALWARE', 'PHYSICAL_SECURITY', 'COMPLIANCE'];
    const mappedType = validTypes.includes(rawType) ? rawType : 'PHISHING';

    return {
      awareness_id: id,
      title: p.title || '',
      version_no: String(p.version_no ?? p.versionNo ?? '1.0'),
      description: p.description || '',
      training_type: mappedType,
      ppt_filename: p.ppt_filename ?? p.pptFileName ?? '',
      ppt_object_path: p.ppt_object_path ?? p.pptBucketPath ?? '',
      ppt_sha256: p.ppt_sha256 ?? p.pptHash ?? '',
      requires_quiz: reqQuizBool ? 1 : 0,
      passing_score: reqQuizBool ? (p.passing_score ?? p.passingScore ?? 80) : null,
      max_attempts: reqQuizBool ? (p.max_attempts ?? p.maxAttempts ?? 3) : null,
      requires_acknowledgement: reqAckBool ? 1 : 0,
      effective_from: String(p.effective_from ?? p.effectiveFrom ?? new Date().toISOString().split('T')[0]).split('T')[0],
      due_days: Number(p.due_days ?? p.dueDays ?? 14) || 14,
      status: mappedStatus
    };
  }

  function normalizeQuestionRecord(q) {
    const rawOpts = Array.isArray(q.options)
      ? q.options
      : Array.isArray(q.awarenessQuestionOptions)
      ? q.awarenessQuestionOptions
      : [];
    const qId = Number(q.question_id ?? q.questionId ?? q.id ?? 0);
    return {
      question_id: qId,
      awareness_id: Number(q.awareness_id ?? q.awarenessId ?? selectedQuestionProgramId),
      question_text: q.question_text ?? q.questionText ?? '',
      question_type:
        String(q.question_type ?? q.questionType ?? 'SINGLE').toUpperCase() === 'TRUE_FALSE' ? 'TRUE_FALSE' : 'SINGLE',
      points: Number(q.points ?? 1) || 1,
      display_order: Number(q.display_order ?? q.displayOrder ?? 1) || 1,
      options: rawOpts.map((o, idx) => ({
        option_id: Number(o.option_id ?? o.optionId ?? o.id ?? 9000 + idx),
        question_id: qId,
        option_text: o.option_text ?? o.optionText ?? '',
        is_correct:
          typeof o.isCorrect === 'boolean' ? (o.isCorrect ? 1 : 0) : Number(o.is_correct ?? 0) === 1 ? 1 : 0,
        display_order: Number(o.display_order ?? o.displayOrder ?? idx + 1)
      }))
    };
  }

  function normalizeAssignmentRecord(a = {}) {
    const rawStatus = String(a.status ?? a.assignmentStatus ?? '').trim().toUpperCase();
    const validStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE', 'EXEMPTED'];
    const status = validStatuses.includes(rawStatus) ? rawStatus : 'PENDING';
    const userId = Number(a.user_id ?? a.employeeId ?? a.employee_id ?? a.userId ?? 0);

    return {
      assignment_id: Number(a.assignment_id ?? a.assignmentId ?? a.id ?? 0),
      awareness_id: Number(a.awareness_id ?? a.awarenessId ?? a.programId ?? 0),
      user_id: userId,
      assignment_reason: String(a.assignment_reason ?? a.assignmentReason ?? 'ANNUAL').toUpperCase(),
      assigned_by: a.assigned_by ?? a.assignedBy ?? CURRENT_ADMIN.email,
      assigned_at: a.assigned_at ?? a.assignedAt ?? new Date().toISOString(),
      due_date: String(a.due_date ?? a.dueAt ?? '').split('T')[0],
      status,
      first_viewed_at: a.first_viewed_at ?? a.firstViewedAt ?? null,
      completed_at: a.completed_at ?? a.completedAt ?? null,
      exemption_reason: a.exemption_reason ?? a.exemptionReason ?? null,
      exempted_by: a.exempted_by ?? a.exemptedBy ?? null,
      exempted_at: a.exempted_at ?? a.exemptedAt ?? null
    };
  }

  let IT_DB_USERS = [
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

  // --- Module 1 API: Awareness Program ---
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
      // Keep local state on transient network failure
    }
  }

  async function createProgramWithPptApi(payload, file) {
    try {
      const formData = new FormData();
      formData.append('Title', payload.title);
      formData.append('Description', payload.description || '');
      formData.append('VersionNo', payload.version_no);
      formData.append('TrainingType', payload.training_type);
      formData.append('RequiresQuiz', String(payload.requires_quiz === 1));
      if (payload.passing_score !== null && payload.passing_score !== undefined) {
        formData.append('PassingScore', String(payload.passing_score));
      }
      formData.append('RequiresAcknowledgement', String(payload.requires_acknowledgement === 1));
      formData.append('EffectiveFrom', `${payload.effective_from}T00:00:00.000Z`);
      formData.append('EffectiveTo', `${addDays(payload.effective_from, payload.due_days)}T23:59:59.000Z`);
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

      programs.unshift({
        awareness_id: newId,
        ...payload,
        title: created?.title && created.title !== 'string' ? created.title : payload.title,
        ppt_filename: created?.pptFileName || payload.ppt_filename,
        ppt_object_path: created?.pptBucketPath || payload.ppt_object_path,
        ppt_sha256: created?.pptHash || payload.ppt_sha256
      });

      showToast(
        'success',
        t('drawer.toastCreatedTitle'),
        t('drawer.toastCreatedMsg', { title: payload.title, version: payload.version_no, id: newId })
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
        passingScore: payload.passing_score,
        maxAttempts: payload.max_attempts,
        requiresAcknowledgement: payload.requires_acknowledgement === 1,
        effectiveFrom: payload.effective_from,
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
      programs = programs.map((p) =>
        p.awareness_id === programId ? { ...p, ...payload, ...(serverProg || {}) } : p
      );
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

  // --- Module 2 API: Awareness Question ---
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
    } catch (error) {
      const isAuthErr = String(error?.message || '').includes('401');
      return {
        questionId: fallbackQuestionId,
        options: fallbackOptions,
        statusCode: isAuthErr ? '201 Created (Local • Auth Token Needed)' : '201 Created (Local)'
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
      await safeFetch(`${QUESTION_WITH_OPTIONS_API}/${questionId}`, {
        method: 'DELETE',
        headers: buildHeaders(false)
      });
    } catch (_) {
      // Local delete still applies
    }
  }

  // --- Module 3 API: Awareness Assignment & Users ---
  async function getUsersApi(query = '') {
    if (!GET_USERS_API) return IT_DB_USERS;
    try {
      const url = query ? `${GET_USERS_API}?q=${encodeURIComponent(query)}` : GET_USERS_API;
      const response = await safeFetch(url, {
        method: 'GET',
        headers: buildHeaders(false)
      });
      if (!response.ok) return IT_DB_USERS;

      const data = await response.json();
      const rawList = Array.isArray(data) ? data : extractList(data);
      if (rawList.length > 0) {
        IT_DB_USERS = rawList.map(normalizeUserRecord);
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
        assignments = list.map(normalizeAssignmentRecord);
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
        assignedAt: nowIso,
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
        createdRecords.push({
          assignment_id: Number(
            aObj.assignmentId ?? aObj.assignment_id ?? Math.max(70000, ...assignments.map((a) => a.assignment_id)) + 1 + i
          ),
          awareness_id: awarenessId,
          user_id: uid,
          assignment_reason: aObj.assignmentReason || reason,
          assigned_by: CURRENT_ADMIN.email,
          assigned_at: aObj.assignedAt || nowIso,
          due_date: String(aObj.dueAt || dueDate).split('T')[0],
          status: aObj.status && String(aObj.status).trim() ? String(aObj.status).toUpperCase() : 'PENDING',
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

  async function patchAssignmentApi(assignmentId, nextStatus, fallbackRecord) {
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

    if (tabName === 'programs') {
      getProgramsApi();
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

  document.getElementById('btn-mobile-menu').addEventListener('click', () => {
    document.getElementById('sidebar-nav').classList.toggle('open');
  });

  // ======================================================================
  // 4. SCREEN 1: AWARENESS PROGRAM MANAGEMENT
  // ======================================================================
  let drawerMode = 'create';
  let editingProgramId = null;
  let selectedPptFile = null;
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
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-muted);">${escapeHtml(t('s1.empty'))}</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((p) => {
        const qCount = questions.filter((q) => q.awareness_id === p.awareness_id).length;
        const quizHtml =
          p.requires_quiz === 1
            ? `<span class="badge badge-PENDING">${escapeHtml(t('s1.quizBadge', { score: p.passing_score, attempts: p.max_attempts }))}</span>
               <button type="button" class="btn-jump-questions" data-id="${p.awareness_id}" style="background:none;border:none;color:var(--blue-600);font-size:11px;font-weight:600;cursor:pointer;text-decoration:underline;margin-inline-start:4px;">${escapeHtml(t('s1.qsLink', { count: qCount }))}</button>`
            : `<span class="badge badge-neutral">${escapeHtml(t('s1.noQuiz'))}</span>`;

        return `
          <tr>
            <td style="max-width:290px;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="mono ltr-inline" style="font-size:11px;color:var(--text-light);">#${p.awareness_id}</span>
                <strong style="color:var(--navy-900);">${escapeHtml(p.title)}</strong>
                <span class="badge badge-PENDING mono ltr-inline">v${escapeHtml(p.version_no)}</span>
              </div>
              <div style="font-size:11px;color:var(--text-muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${escapeHtml(p.description)}
              </div>
            </td>
            <td><span class="table-tag">${escapeHtml(t(`type.${p.training_type}`))}</span></td>
            <td>
              <div class="ltr-inline" style="font-weight:600;color:var(--navy-800);font-size:11.5px;">☁ ${escapeHtml(p.ppt_filename)}</div>
              <span class="sha-pill" title="SHA-256: ${escapeHtml(p.ppt_sha256)}">SHA256: ${escapeHtml((p.ppt_sha256 || '').slice(0, 12))}…</span>
            </td>
            <td>
              <div>${quizHtml}</div>
              <div style="font-size:11px;color:var(--text-muted);margin-top:3px;">
                ${escapeHtml(t('s1.ackRequired'))} <strong>${escapeHtml(p.requires_acknowledgement === 1 ? t('common.yes') : t('common.no'))}</strong>
              </div>
            </td>
            <td style="font-size:11.5px;">
              <div>${escapeHtml(t('s1.fromLabel'))} <strong class="ltr-inline">${escapeHtml(p.effective_from)}</strong></div>
              <div style="color:var(--text-muted);">${escapeHtml(t('s1.dueSlaDays', { days: p.due_days }))}</div>
            </td>
            <td><span class="badge badge-${p.status}">${escapeHtml(t(`status.${p.status}`))}</span></td>
            <td style="text-align:end;white-space:nowrap;">
              <button type="button" class="btn-ghost-icon btn-view-prog" data-id="${p.awareness_id}" title="${escapeHtml(t('s1.viewTitle'))}" aria-label="${escapeHtml(t('s1.viewTitle'))}">👁</button>
              <button type="button" class="btn-ghost-icon btn-edit-prog" data-id="${p.awareness_id}" title="${escapeHtml(t('s1.editTitle'))}" aria-label="${escapeHtml(t('s1.editTitle'))}">✎</button>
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

  function syncQuizInputsState() {
    const isReadOnly = drawerMode === 'view';
    const reqQuiz = document.getElementById('p-requires-quiz').checked;
    const passInput = document.getElementById('p-passing-score');
    const attInput = document.getElementById('p-max-attempts');

    document.getElementById('lbl-requires-quiz').textContent = t('drawer.reqQuiz', { val: reqQuiz ? 1 : 0 });
    document.getElementById('lbl-passing-score').classList.toggle('muted', !reqQuiz);
    document.getElementById('lbl-max-attempts').classList.toggle('muted', !reqQuiz);

    passInput.disabled = isReadOnly || !reqQuiz;
    attInput.disabled = isReadOnly || !reqQuiz;

    if (!reqQuiz) {
      passInput.value = '';
      passInput.placeholder = t('drawer.disabledPlaceholder');
      attInput.value = '';
      attInput.placeholder = t('drawer.disabledPlaceholder');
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
    document.getElementById('lbl-requires-ack').textContent = t('drawer.reqAck', { val: e.target.checked ? 1 : 0 });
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
        ? 'POST /awareness-programs/create-with-ppt'
        : `PATCH /awareness-programs/${editingProgramId}`;
    const hasToken = Boolean(resolveToken());
    const preview = {
      endpoint,
      headers: { Authorization: hasToken ? 'Bearer <ACCESS_TOKEN>' : 'None (No Token)' },
      body: buildProgramPayloadObject()
    };
    document.getElementById('program-json-pre').textContent = JSON.stringify(preview, null, 2);
  }

  ['p-title', 'p-version', 'p-type', 'p-status', 'p-desc', 'p-passing-score', 'p-max-attempts', 'p-effective', 'p-due-days'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateProgramJsonPreview);
  });

  function syncDrawerTranslations() {
    const isReadOnly = drawerMode === 'view';
    document.getElementById('drawer-title').textContent =
      drawerMode === 'create'
        ? t('drawer.titleCreate')
        : drawerMode === 'edit'
        ? t('drawer.titleEdit', { id: editingProgramId })
        : t('drawer.titleView', { id: editingProgramId });
    document.getElementById('btn-cancel-drawer').textContent = isReadOnly ? t('common.close') : t('common.cancel');
    const statusBadge = document.getElementById('drawer-status-badge');
    const rawStatus = document.getElementById('p-status').value || 'DRAFT';
    statusBadge.textContent = t(`status.${rawStatus}`);
    document.getElementById('lbl-requires-quiz').textContent = t('drawer.reqQuiz', {
      val: document.getElementById('p-requires-quiz').checked ? 1 : 0
    });
    document.getElementById('lbl-requires-ack').textContent = t('drawer.reqAck', {
      val: document.getElementById('p-requires-ack').checked ? 1 : 0
    });
    if (!document.getElementById('p-requires-quiz').checked) {
      document.getElementById('p-passing-score').placeholder = t('drawer.disabledPlaceholder');
      document.getElementById('p-max-attempts').placeholder = t('drawer.disabledPlaceholder');
    }
  }

  function openProgramDrawer(mode, programId = null) {
    drawerMode = mode;
    editingProgramId = programId;
    selectedPptFile = null;
    const isReadOnly = mode === 'view';

    ['err-p-title', 'err-p-version', 'err-p-ppt', 'err-p-passing', 'err-p-attempts', 'err-p-effective', 'err-p-duedays'].forEach((id) => {
      document.getElementById(id).textContent = '';
    });
    document.getElementById('ppt-upload-progress').style.display = 'none';

    document.querySelectorAll('.overlay-tab[data-dtab]').forEach((tab) => tab.classList.toggle('active', tab.dataset.dtab === 'form'));
    document.getElementById('program-form').style.display = 'flex';
    document.getElementById('program-json-view').style.display = 'none';

    const prog = programId ? programs.find((p) => p.awareness_id === programId) : null;

    document.getElementById('drawer-title').textContent =
      mode === 'create'
        ? t('drawer.titleCreate')
        : mode === 'edit'
        ? t('drawer.titleEdit', { id: programId })
        : t('drawer.titleView', { id: programId });

    document.getElementById('drawer-endpoint').textContent =
      mode === 'create' ? 'POST /awareness-programs/create-with-ppt' : `PATCH /awareness-programs/${programId}`;

    document.getElementById('btn-drawer-switch-edit').style.display = isReadOnly ? 'inline-flex' : 'none';
    document.getElementById('btn-submit-program').style.display = isReadOnly ? 'none' : 'inline-flex';
    document.getElementById('btn-cancel-drawer').textContent = isReadOnly ? t('common.close') : t('common.cancel');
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
      document.getElementById('lbl-requires-ack').textContent = t('drawer.reqAck', { val: prog.requires_acknowledgement });
      document.getElementById('p-effective').value = prog.effective_from;
      document.getElementById('p-due-days').value = prog.due_days;
      currentPptMeta = {
        ppt_filename: prog.ppt_filename,
        ppt_object_path: prog.ppt_object_path,
        ppt_sha256: prog.ppt_sha256
      };
      const badge = document.getElementById('drawer-status-badge');
      badge.textContent = t(`status.${prog.status}`);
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
      document.getElementById('lbl-requires-ack').textContent = t('drawer.reqAck', { val: 1 });
      document.getElementById('p-effective').value = new Date().toISOString().split('T')[0];
      document.getElementById('p-due-days').value = 14;
      currentPptMeta = { ppt_filename: '', ppt_object_path: '', ppt_sha256: '' };
      const badge = document.getElementById('drawer-status-badge');
      badge.textContent = t('status.DRAFT');
      badge.className = 'badge badge-DRAFT';
    }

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
      document.querySelectorAll('.overlay-tab[data-dtab]').forEach((tItem) => tItem.classList.remove('active'));
      tab.classList.add('active');
      const showJson = tab.dataset.dtab === 'json';
      document.getElementById('program-form').style.display = showJson ? 'none' : 'flex';
      document.getElementById('program-json-view').style.display = showJson ? 'flex' : 'none';
      updateProgramJsonPreview();
    });
  });

  document.getElementById('ppt-dropzone').addEventListener('click', () => {
    document.getElementById('ppt-file-input').click();
  });

  document.getElementById('ppt-file-input').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const ext = file.name.split('.').pop().toLowerCase();
    if (ext !== 'ppt' && ext !== 'pptx') {
      document.getElementById('err-p-ppt').textContent = t('drawer.errInvalidPpt');
      return;
    }
    document.getElementById('err-p-ppt').textContent = '';
    selectedPptFile = file;

    const progWrap = document.getElementById('ppt-upload-progress');
    const stepEl = document.getElementById('ppt-upload-step');
    const pctEl = document.getElementById('ppt-upload-pct');
    const barEl = document.getElementById('ppt-progress-bar');

    progWrap.style.display = 'flex';
    stepEl.textContent = t('drawer.stepSha');
    pctEl.textContent = '35%';
    barEl.style.width = '35%';

    const sha256 = await computeSHA256(file);

    stepEl.textContent = t('drawer.stepSignedUrl');
    pctEl.textContent = '75%';
    barEl.style.width = '75%';

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectPath = `gs://kpost-sec-awareness-prod/programs/${new Date().getFullYear()}/${sha256.slice(0, 8)}_${cleanName}`;

    currentPptMeta = {
      ppt_filename: file.name,
      ppt_object_path: objectPath,
      ppt_sha256: sha256
    };

    stepEl.textContent = t('drawer.stepDone');
    pctEl.textContent = '100%';
    barEl.style.width = '100%';
    renderPptMetaBox();
    updateProgramJsonPreview();
  });

  document.getElementById('btn-submit-program').addEventListener('click', async () => {
    const payload = buildProgramPayloadObject();
    let valid = true;

    document.getElementById('err-p-title').textContent = payload.title ? '' : ((valid = false), t('drawer.errTitleReq'));
    document.getElementById('err-p-version').textContent = payload.version_no ? '' : ((valid = false), t('drawer.errVersionReq'));
    if (drawerMode === 'create') {
      document.getElementById('err-p-ppt').textContent =
        payload.ppt_filename && selectedPptFile ? '' : ((valid = false), t('drawer.errPptReq'));
    }

    if (payload.requires_quiz === 1) {
      document.getElementById('err-p-passing').textContent =
        payload.passing_score >= 1 && payload.passing_score <= 100 ? '' : ((valid = false), t('drawer.errPassingRange'));
      document.getElementById('err-p-attempts').textContent =
        payload.max_attempts >= 1 && payload.max_attempts <= 10 ? '' : ((valid = false), t('drawer.errAttemptsRange'));
    }

    document.getElementById('err-p-effective').textContent = payload.effective_from ? '' : ((valid = false), t('drawer.errEffectiveReq'));
    document.getElementById('err-p-duedays').textContent = payload.due_days >= 1 ? '' : ((valid = false), t('drawer.errDueDaysMin'));

    if (!valid) return;

    if (drawerMode === 'create') {
      await createProgramWithPptApi(payload, selectedPptFile);
    } else {
      await patchProgramApi(editingProgramId, payload);
    }

    document.getElementById('program-drawer-backdrop').classList.remove('open');
    updateNavCounts();
    renderProgramsTable();
    populateQuestionProgramDropdown();
    populateAssignmentProgramFilter();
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

  document.getElementById('question-program-select').addEventListener('change', async (e) => {
    selectedQuestionProgramId = Number(e.target.value);
    resetQuestionEditor();
    renderQuestionsWorkspace();
    await getQuestionsApi(selectedQuestionProgramId);
  });

  function syncQuestionEditorTranslations() {
    document.getElementById('q-editor-title').textContent =
      editingQuestionId === null
        ? t('s2.editorCreateTitle')
        : t('s2.editorEditTitle', { id: editingQuestionId });
    document.getElementById('btn-save-question').textContent =
      editingQuestionId === null ? t('s2.btnSaveNew') : t('s2.btnSaveEdit');
  }

  function resetQuestionEditor() {
    const progQs = questions.filter((q) => q.awareness_id === selectedQuestionProgramId);
    editingQuestionId = null;
    editorQuestionType = 'SINGLE';
    editorOptions = [
      { tempId: Date.now() + 1, option_text: '', is_correct: 1 },
      { tempId: Date.now() + 2, option_text: '', is_correct: 0 }
    ];

    document.getElementById('q-editor-title').textContent = t('s2.editorCreateTitle');
    document.getElementById('q-points').value = 1;
    document.getElementById('q-order').value = progQs.length + 1;
    document.getElementById('q-text').value = '';
    document.getElementById('q-form-error').style.display = 'none';
    document.getElementById('btn-cancel-q-edit').style.display = 'none';
    document.getElementById('btn-save-question').textContent = t('s2.btnSaveNew');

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
      if (nextType === 'MULTIPLE') return;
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
      .map((opt, idx) => {
        const displayVal = isTF
          ? opt.option_text === 'True'
            ? t('qtype.tfTrue')
            : opt.option_text === 'False'
            ? t('qtype.tfFalse')
            : opt.option_text
          : opt.option_text;
        return `
          <div class="option-row ${opt.is_correct === 1 ? 'correct' : ''}">
            <input type="radio" name="q-correct-radio" ${opt.is_correct === 1 ? 'checked' : ''} data-tid="${opt.tempId}" title="${escapeHtml(t('s2.optRadioTitle'))}" />
            <span class="mono ltr-inline" style="font-size:11px;color:var(--text-light);width:22px;">#${idx + 1}</span>
            <input type="text" value="${escapeHtml(displayVal)}" ${isTF ? 'readonly' : ''} data-tid="${opt.tempId}" placeholder="${escapeHtml(t('s2.optPlaceholder', { num: idx + 1 }))}" />
            ${opt.is_correct === 1 ? `<span class="badge badge-ACTIVE">${escapeHtml(t('s2.optCorrectBadge'))}</span>` : ''}
            ${
              !isTF
                ? `<button type="button" class="btn-ghost-icon danger btn-del-opt" data-tid="${opt.tempId}" ${editorOptions.length <= 2 ? 'disabled' : ''} title="${escapeHtml(t('s2.optDelTitle'))}">✕</button>`
                : ''
            }
          </div>
        `;
      })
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
    document.getElementById('q-list-heading').textContent = t('s2.listHeading', { count: progQs.length });
    document.getElementById('q-list-sub').textContent = t('s2.listSub', { id: selectedQuestionProgramId });
    document.getElementById('q-editor-target-id').textContent = t('s2.editorTargetId', { id: selectedQuestionProgramId });

    const listEl = document.getElementById('questions-list-container');
    if (progQs.length === 0) {
      listEl.innerHTML = `<div style="padding:28px;text-align:center;color:var(--text-muted);font-size:12px;">${escapeHtml(t('s2.emptyList'))}</div>`;
      return;
    }

    listEl.innerHTML = progQs
      .map((q) => {
        const opts = Array.isArray(q.options) ? q.options : [];
        const correctOpt = opts.find((o) => o.is_correct === 1);
        const correctText = correctOpt
          ? q.question_type === 'TRUE_FALSE'
            ? correctOpt.option_text === 'True'
              ? t('qtype.tfTrue')
              : correctOpt.option_text === 'False'
              ? t('qtype.tfFalse')
              : correctOpt.option_text
            : correctOpt.option_text
          : '';
        const isSelected = editingQuestionId === q.question_id;
        return `
          <div class="q-list-item ${isSelected ? 'selected' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="badge ltr-inline" style="background:var(--navy-900);color:#fff;">Q${q.display_order}</span>
                <span class="mono ltr-inline" style="font-size:11px;color:var(--text-light);">#${q.question_id}</span>
                <span class="badge ${q.question_type === 'TRUE_FALSE' ? 'badge-EXEMPTED' : 'badge-PENDING'}">${escapeHtml(t(`qtype.${q.question_type}`))}</span>
                <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(t('s2.ptsUnit', { pts: q.points }))}</span>
              </div>
              <div>
                <button type="button" class="btn-ghost-icon btn-edit-q" data-qid="${q.question_id}" title="${escapeHtml(t('s2.editBtnTitle'))}" aria-label="${escapeHtml(t('s2.editBtnTitle'))}">✎</button>
                <button type="button" class="btn-ghost-icon danger btn-del-q" data-qid="${q.question_id}" title="${escapeHtml(t('s2.delBtnTitle'))}" aria-label="${escapeHtml(t('s2.delBtnTitle'))}">✕</button>
              </div>
            </div>
            <div style="font-weight:600;color:var(--navy-900);margin-top:6px;">${escapeHtml(q.question_text)}</div>
            <div style="margin-top:6px;padding-top:6px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;font-size:11px;">
              <span style="color:var(--text-muted);">${escapeHtml(t('s2.optionsCount', { count: opts.length }))}</span>
              <span style="color:var(--green-text);font-weight:600;">✓ ${escapeHtml(correctText)}</span>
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
        editorOptions = (q.options || []).map((o, i) => ({
          tempId: o.option_id || i + 1,
          option_id: o.option_id,
          option_text: o.option_text,
          is_correct: o.is_correct
        }));
        document.getElementById('q-editor-title').textContent = t('s2.editorEditTitle', { id: q.question_id });
        document.getElementById('q-points').value = q.points;
        document.getElementById('q-order').value = q.display_order;
        document.getElementById('q-text').value = q.question_text;
        document.getElementById('q-form-error').style.display = 'none';
        document.getElementById('btn-cancel-q-edit').style.display = 'inline-flex';
        document.getElementById('btn-save-question').textContent = t('s2.btnSaveEdit');
        syncQuestionTypeButtons();
        renderOptionRows();
        renderQuestionsWorkspace();
      });
    });

    listEl.querySelectorAll('.btn-del-q').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const qid = Number(btn.dataset.qid);
        await deleteQuestionWithOptionsApi(qid);
        questions = questions.filter((q) => q.question_id !== qid);
        if (editingQuestionId === qid) resetQuestionEditor();
        updateNavCounts();
        renderProgramsTable();
        renderQuestionsWorkspace();
        showToast('warning', t('s2.toastDeletedTitle'), t('s2.toastDeletedMsg', { id: qid }));
      });
    });
  }

  document.getElementById('question-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('q-form-error');
    errEl.style.display = 'none';

    const qText = document.getElementById('q-text').value.trim();
    const points = Number(document.getElementById('q-points').value) || 1;
    const order = Number(document.getElementById('q-order').value) || 1;

    if (!qText) {
      errEl.textContent = t('s2.errPromptReq');
      errEl.style.display = 'block';
      return;
    }
    if (editorOptions.length < 2 || editorOptions.some((o) => !o.option_text.trim())) {
      errEl.textContent = t('s2.errOptionsReq');
      errEl.style.display = 'block';
      return;
    }
    const correctCount = editorOptions.filter((o) => o.is_correct === 1).length;
    if (correctCount !== 1) {
      errEl.textContent = t('s2.errCorrectReq');
      errEl.style.display = 'block';
      return;
    }

    const isNew = editingQuestionId === null;
    const fallbackQuestionId = isNew
      ? Math.max(5000, ...questions.map((q) => q.question_id)) + 1
      : editingQuestionId;

    const fallbackOptions = editorOptions.map((o, i) => ({
      option_id: o.option_id || Math.floor(9100 + Math.random() * 800 + i),
      question_id: fallbackQuestionId,
      option_text: o.option_text.trim(),
      is_correct: o.is_correct,
      display_order: i + 1
    }));

    const traceConsole = document.getElementById('q-trace-console');
    const traceGrid = document.getElementById('q-trace-grid');

    if (isNew) {
      const reqBody = {
        awarenessId: selectedQuestionProgramId,
        questionText: qText,
        questionType: editorQuestionType,
        displayOrder: order,
        points,
        isActive: true,
        options: fallbackOptions.map((o) => ({
          optionText: o.option_text,
          displayOrder: o.display_order,
          isCorrect: o.is_correct === 1,
          isActive: true
        }))
      };

      const res = await createQuestionWithOptionsApi(reqBody, fallbackQuestionId, fallbackOptions);
      traceConsole.style.display = 'block';
      traceGrid.innerHTML = `
        <div class="trace-card">
          <div style="font-size:11px;font-weight:700;color:#60a5fa;">${escapeHtml(t('s2.traceStep1', { code: res.statusCode }))}</div>
          <pre>${escapeHtml(`POST /awareness-question/with-options\n${JSON.stringify(reqBody, null, 2)}`)}</pre>
          <div style="font-size:10px;color:#34d399;margin-top:6px;">${escapeHtml(t('s2.traceStep1Sub', { id: res.questionId }))}</div>
        </div>
        <div class="trace-card">
          <div style="font-size:11px;font-weight:700;color:#60a5fa;">${escapeHtml(t('s2.traceStep2'))}</div>
          <pre>${escapeHtml(`questionId: ${res.questionId}, options: ${res.options.length}`)}</pre>
          <div style="font-size:10px;color:#34d399;margin-top:6px;">${escapeHtml(t('s2.traceStep2Sub', { count: res.options.length, id: res.questionId }))}</div>
        </div>
      `;

      questions.push({
        question_id: res.questionId,
        awareness_id: selectedQuestionProgramId,
        question_text: qText,
        question_type: editorQuestionType,
        points,
        display_order: order,
        options: res.options
      });
      showToast('success', t('s2.toastSavedTitle'), t('s2.toastSavedMsg', { id: res.questionId, count: res.options.length }));
    } else {
      const code = await patchQuestionApi(editingQuestionId, qText);
      traceConsole.style.display = 'block';
      traceGrid.innerHTML = `
        <div class="trace-card">
          <div style="font-size:11px;font-weight:700;color:#60a5fa;">${escapeHtml(t('s2.traceStep1', { code }))}</div>
          <pre>${escapeHtml(`PATCH /awareness-question/${editingQuestionId}\n${JSON.stringify({ questionText: qText }, null, 2)}`)}</pre>
          <div style="font-size:10px;color:#34d399;margin-top:6px;">${escapeHtml(t('s2.traceStep1Sub', { id: editingQuestionId }))}</div>
        </div>
      `;

      questions = questions.map((q) =>
        q.question_id === editingQuestionId
          ? {
              ...q,
              question_text: qText,
              question_type: editorQuestionType,
              points,
              display_order: order,
              options: fallbackOptions
            }
          : q
      );
      showToast('success', t('s2.toastUpdatedTitle'), t('s2.toastUpdatedMsg', { id: editingQuestionId }));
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
  let activeEditAssignMode = 'view';

  function populateAssignmentProgramFilter() {
    const sel = document.getElementById('assign-filter-program');
    const current = sel.value || 'ALL';
    sel.innerHTML =
      `<option value="ALL">${escapeHtml(t('s3.allPrograms'))}</option>` +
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
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-muted);">${escapeHtml(t('s3.empty'))}</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map(
        (r) => `
          <tr>
            <td class="mono ltr-inline" style="font-size:11px;color:var(--text-light);">#${r.assignment_id}</td>
            <td>
              <div style="font-weight:600;color:var(--navy-900);">${escapeHtml(r.user ? r.user.full_name : t('common.unknown'))}</div>
              <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">
                <span class="table-tag ltr-inline">user_id: ${r.user_id}</span>
                <span>• ${escapeHtml(r.user ? r.user.emp_code : '')}</span>
                <span>• ${escapeHtml(r.user ? r.user.department : '')}</span>
              </div>
            </td>
            <td style="max-width:210px;">
              <div style="font-weight:600;color:var(--navy-800);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${escapeHtml(r.program ? r.program.title : 'Program #' + r.awareness_id)}
              </div>
              <div class="mono ltr-inline" style="font-size:11px;color:var(--blue-700);">v${escapeHtml(r.program ? r.program.version_no : '?')} (ID: ${r.awareness_id})</div>
            </td>
            <td><span class="table-tag">${escapeHtml(t(`reason.${r.assignment_reason}`))}</span></td>
            <td class="mono ltr-inline" style="font-size:11.5px;">${escapeHtml(r.due_date)}</td>
            <td><span class="badge badge-${r.status}">${escapeHtml(t(`status.${r.status}`))}</span></td>
            <td style="font-size:11px;color:var(--text-muted);">
              <div>${escapeHtml(t('s3.viewedLabel'))} <span class="mono ltr-inline" style="color:var(--navy-800);">${escapeHtml(formatTimestamp(r.first_viewed_at))}</span></div>
              <div>${escapeHtml(t('s3.doneLabel'))} <span class="mono ltr-inline" style="color:var(--navy-800);">${escapeHtml(formatTimestamp(r.completed_at))}</span></div>
            </td>
            <td style="text-align:end;white-space:nowrap;">
              <button type="button" class="btn-ghost-icon btn-view-assign" data-aid="${r.assignment_id}" title="${escapeHtml(t('s3.viewTitle'))}" aria-label="${escapeHtml(t('s3.viewTitle'))}">👁</button>
              <button type="button" class="btn-ghost-icon btn-edit-assign" data-aid="${r.assignment_id}" title="${escapeHtml(t('s3.editTitle'))}" aria-label="${escapeHtml(t('s3.editTitle'))}">✎</button>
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

  function renderAssignUserChecklist() {
    const q = document.getElementById('ac-user-search').value.toLowerCase();
    const filtered = IT_DB_USERS.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        u.emp_code.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        String(u.user_id).includes(q)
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

  function syncAssignModalTranslations() {
    const acProg = document.getElementById('ac-program');
    if (acProg && acProg.options.length > 0) {
      const prevVal = acProg.value;
      const activeProgs = programs.filter((p) => p.status !== 'ARCHIVED');
      acProg.innerHTML = activeProgs
        .map((p) => `<option value="${p.awareness_id}">${escapeHtml(t('ac.progSlaOpt', { title: p.title, version: p.version_no, days: p.due_days }))}</option>`)
        .join('');
      if (prevVal) acProg.value = prevVal;
    }
    if (activeEditAssignmentId && document.getElementById('assign-edit-backdrop').classList.contains('open')) {
      const rec = assignments.find((a) => a.assignment_id === activeEditAssignmentId);
      if (rec) {
        document.getElementById('assign-edit-title').textContent =
          activeEditAssignMode === 'view'
            ? t('ae.titleAudit', { id: rec.assignment_id })
            : t('ae.titleManage', { id: rec.assignment_id });
        document.getElementById('ae-status-badge').textContent = t(`status.${rec.status}`);
        document.getElementById('ae-prog-meta').textContent = t('ae.reasonDueMeta', {
          reason: t(`reason.${rec.assignment_reason}`),
          due: rec.due_date
        });
        document.getElementById('ae-ro-viewed').textContent = formatTimestamp(rec.first_viewed_at);
        document.getElementById('ae-ro-completed').textContent = formatTimestamp(rec.completed_at);
        document.getElementById('ae-ro-exempted-at').textContent = formatTimestamp(rec.exempted_at);
      }
    }
  }

  document.getElementById('btn-open-assign-modal').addEventListener('click', async () => {
    selectedNewAssignUserIds = [];
    document.getElementById('ac-user-search').value = '';
    document.getElementById('assign-create-error').style.display = 'none';

    const activeProgs = programs.filter((p) => p.status !== 'ARCHIVED');
    document.getElementById('ac-program').innerHTML = activeProgs
      .map((p) => `<option value="${p.awareness_id}">${escapeHtml(t('ac.progSlaOpt', { title: p.title, version: p.version_no, days: p.due_days }))}</option>`)
      .join('');

    updateCreateAssignDueDate();
    renderAssignUserChecklist();
    document.getElementById('assign-create-backdrop').classList.add('open');
    await getUsersApi('');
    renderAssignUserChecklist();
  });

  document.getElementById('ac-program').addEventListener('change', updateCreateAssignDueDate);
  document.getElementById('ac-user-search').addEventListener('input', async (e) => {
    await getUsersApi(e.target.value.trim());
    renderAssignUserChecklist();
  });
  document.getElementById('btn-close-assign-create').addEventListener('click', () => {
    document.getElementById('assign-create-backdrop').classList.remove('open');
  });
  document.getElementById('btn-cancel-assign-create').addEventListener('click', () => {
    document.getElementById('assign-create-backdrop').classList.remove('open');
  });

  document.getElementById('btn-submit-assign-create').addEventListener('click', async () => {
    const errEl = document.getElementById('assign-create-error');
    if (selectedNewAssignUserIds.length === 0) {
      errEl.textContent = t('ac.errNoUser');
      errEl.style.display = 'block';
      return;
    }

    const awarenessId = Number(document.getElementById('ac-program').value);
    const reason = document.getElementById('ac-reason').value;
    const dueDate = document.getElementById('ac-due-date').textContent;
    const nowIso = new Date().toISOString();
    const userIdsCopy = [...selectedNewAssignUserIds];

    await createAssignmentsApi(awarenessId, userIdsCopy, reason, dueDate, nowIso);

    document.getElementById('assign-create-backdrop').classList.remove('open');
    updateNavCounts();
    renderAssignmentsTable();
    showToast('success', t('ac.toastCreatedTitle', { count: userIdsCopy.length }), t('ac.toastCreatedMsg'));
  });

  function openEditAssignmentModal(mode, assignmentId) {
    activeEditAssignmentId = assignmentId;
    activeEditAssignMode = mode;
    const isReadOnly = mode === 'view';
    const rec = assignments.find((a) => a.assignment_id === assignmentId);
    if (!rec) return;

    const prog = programs.find((p) => p.awareness_id === rec.awareness_id);
    const user = IT_DB_USERS.find((u) => u.user_id === rec.user_id);

    document.getElementById('assign-edit-title').textContent = isReadOnly
      ? t('ae.titleAudit', { id: rec.assignment_id })
      : t('ae.titleManage', { id: rec.assignment_id });
    document.getElementById('ae-endpoint').textContent = `PATCH /awareness-assignment/${rec.assignment_id}`;

    const badge = document.getElementById('ae-status-badge');
    badge.textContent = t(`status.${rec.status}`);
    badge.className = `badge badge-${rec.status}`;

    document.getElementById('btn-ae-switch-edit').style.display =
      isReadOnly && rec.status !== 'COMPLETED' ? 'inline-flex' : 'none';
    document.getElementById('btn-save-assign-edit').style.display =
      !isReadOnly && rec.status !== 'COMPLETED' ? 'inline-flex' : 'none';

    document.getElementById('ae-emp-name').textContent = user ? user.full_name : t('common.unknown');
    document.getElementById('ae-emp-meta').textContent = `user_id: ${rec.user_id} (${user ? user.emp_code : ''})`;
    document.getElementById('ae-prog-title').textContent = prog ? prog.title : `Program #${rec.awareness_id}`;
    document.getElementById('ae-prog-meta').textContent = t('ae.reasonDueMeta', {
      reason: t(`reason.${rec.assignment_reason}`),
      due: rec.due_date
    });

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

  document.getElementById('btn-save-assign-edit').addEventListener('click', async () => {
    const rec = assignments.find((a) => a.assignment_id === activeEditAssignmentId);
    if (!rec) return;

    const nextStatus = document.getElementById('ae-status-select').value;
    const reasonText = document.getElementById('ae-exemption-reason').value.trim();
    const errEl = document.getElementById('ae-error');

    if (nextStatus === 'COMPLETED' && rec.status !== 'COMPLETED') {
      errEl.textContent = t('ae.errCompletedForbidden');
      errEl.style.display = 'block';
      return;
    }

    if (nextStatus === 'EXEMPTED' && !reasonText) {
      errEl.textContent = t('ae.errExemptionReq');
      errEl.style.display = 'block';
      return;
    }

    const nowIso = new Date().toISOString();
    const newlyExempted = nextStatus === 'EXEMPTED' && rec.status !== 'EXEMPTED';

    const updatedFallback = {
      status: nextStatus,
      exemption_reason: nextStatus === 'EXEMPTED' ? reasonText : null,
      exempted_by: nextStatus === 'EXEMPTED' ? (newlyExempted ? CURRENT_ADMIN.email : rec.exempted_by || CURRENT_ADMIN.email) : null,
      exempted_at: nextStatus === 'EXEMPTED' ? (newlyExempted ? nowIso : rec.exempted_at || nowIso) : null
    };

    if (nextStatus === 'EXEMPTED') {
      await exemptAssignmentApi(rec.assignment_id, reasonText, updatedFallback);
    } else {
      await patchAssignmentApi(rec.assignment_id, nextStatus, updatedFallback);
    }

    document.getElementById('assign-edit-backdrop').classList.remove('open');
    renderAssignmentsTable();
    showToast('success', t('ae.toastUpdatedTitle', { id: rec.assignment_id }), t('ae.toastUpdatedMsg', { status: t(`status.${nextStatus}`) }));
  });

  // ======================================================================
  // 7. COPY API SPEC BUTTON, LANGUAGE SWITCHER & INITIAL BOOTSTRAP
  // ======================================================================
  document.getElementById('btn-copy-spec').addEventListener('click', () => {
    const text = document.getElementById('api-models-pre').textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    }
    showToast('success', t('s4.toastCopiedTitle'), t('s4.toastCopiedMsg'));
  });

  document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLanguage(btn.dataset.lang, true);
    });
  });

  function bootstrapDashboard() {
    if (REQUIRE_LOGIN_REDIRECT && !resolveToken()) {
      window.location.href = LOGIN_PAGE_URL;
      return;
    }

    let savedLang = 'en';
    try {
      savedLang = localStorage.getItem(LANG_STORAGE_KEY) || 'en';
    } catch (_) {
      savedLang = 'en';
    }

    updateNavCounts();
    resetQuestionEditor();
    setLanguage(savedLang, false);
    getProgramsApi();
    getAssignmentsApi();
  }

  bootstrapDashboard();
})();