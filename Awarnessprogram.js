 (function () {
  'use strict';

  function resolveCurrentAdmin() {
    try {
      const civilId =
        sessionStorage.getItem('kpost_user_civilid') ||
        localStorage.getItem('kpost_user_civilid') ||
        '';
      const email =
        sessionStorage.getItem('kpost_user_email') ||
        localStorage.getItem('kpost_user_email') ||
        '';
      return {
        email: email || civilId || 'ADMIN',
        civilId: civilId || '',
        role: 'SEC_AWARENESS_ADMIN'
      };
    } catch (_) {
      return {
        email: 'ADMIN',
        civilId: '',
        role: 'SEC_AWARENESS_ADMIN'
      };
    }
  }

  const CURRENT_ADMIN = resolveCurrentAdmin();

  // ======================================================================
  // 1A. API ENDPOINTS, AUTH TOKEN & SESSION GUARD
  // ======================================================================
  const API_ORIGIN = window.KPOST_API_BASE_URL || 'https://internal-api-pilot-417010098988.us-east1.run.app';
  const EMPLOYEE_LOOKUP_PATH = window.KPOST_EMPLOYEE_LOOKUP_PATH || '/api/Internal/Account/GetUsers';
  const LOGIN_PAGE_URL = 'Login.html';
  const REQUIRE_LOGIN_REDIRECT = true;

  const PROGRAMS_API = `${API_ORIGIN}/awareness-programs`;
  const CREATE_PROGRAM_WITH_PPT_API = `${API_ORIGIN}/awareness-programs/create-with-ppt`;

  const QUESTIONS_API = `${API_ORIGIN}/awareness-question`;
  const QUESTION_WITH_OPTIONS_API = `${API_ORIGIN}/awareness-question/with-options`;
  const ALL_QUESTIONS_WITH_OPTIONS_API = `${API_ORIGIN}/awareness-question/with-options/Get-All`;

  const ASSIGNMENTS_API = `${API_ORIGIN}/awareness-assignment`;
  const GET_USERS_API = `${API_ORIGIN}${EMPLOYEE_LOOKUP_PATH}`;

  // Clean SVG Icons for Action Buttons
  const ICON_EDIT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`;
  const ICON_DELETE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>`;

  function isValidToken(val) {
    if (typeof val !== 'string') return false;
    const cleaned = val.trim();
    return Boolean(cleaned && cleaned !== 'undefined' && cleaned !== 'null' && cleaned !== 'COOKIE_SESSION');
  }

  function resolveToken() {
    const candidates = [];
    try {
      const keys = ['accessToken', 'kpost_token', 'token', 'jwt'];
      keys.forEach((k) => {
        const lsVal = localStorage.getItem(k);
        if (lsVal === 'undefined' || lsVal === 'null' || lsVal === 'COOKIE_SESSION') {
          localStorage.removeItem(k);
        } else if (lsVal) {
          candidates.push(lsVal);
        }

        const ssVal = sessionStorage.getItem(k);
        if (ssVal === 'undefined' || ssVal === 'null' || ssVal === 'COOKIE_SESSION') {
          sessionStorage.removeItem(k);
        } else if (ssVal) {
          candidates.push(ssVal);
        }
      });
    } catch (_) {}

    for (const raw of candidates) {
      if (isValidToken(raw)) {
        return raw.trim();
      }
    }
    return '';
  }

  function clearSessionAndRedirect() {
    try {
      ['accessToken', 'kpost_token', 'refreshToken', 'token', 'jwt', 'kpost_user_civilid', 'kpost_user_email'].forEach((k) => {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      });
    } catch (_) {}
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
          throw new Error('Unauthorized');
        }
        return response;
      } catch (err) {
        lastError = err;
        if (String(err?.message || '').includes('Unauthorized')) throw err;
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
      'topbar.brandSub': 'Information Security Governance & Compliance Console',
      'topbar.logout': 'Sign Out',
      'nav.adminScreens': 'Administration Screens',
      'nav.programs': '1. Awareness Programs',
      'nav.questions': '2. Question & Option Bank',
      'nav.assignments': '3. User Assignments',
      'common.actions': 'Actions',
      'common.close': 'Close',
      'common.cancel': 'Cancel',
      'common.delete': 'Delete',
      'common.cancelEdit': 'Cancel Edit',
      'common.yes': 'Yes',
      'common.no': 'No',
      'common.unknown': 'Unknown',
      'ctx.view': 'View Details',
      'ctx.edit': 'Edit',
      'ctx.delete': 'Delete',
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
      's1.desc': 'Manage training curricula, upload presentation decks, and configure quiz and acknowledgement settings. Right-click any row for quick actions.',
      's1.btnNew': '+ New Awareness Program',
      's1.searchPlaceholder': 'Search by title, version, or presentation file...',
      's1.filterStatusAria': 'Filter by status',
      's1.filterTypeAria': 'Filter by training type',
      's1.allStatuses': 'All Statuses',
      's1.allTypes': 'All Training Types',
      's1.colId': 'ID',
      's1.colTitle': 'Program Title',
      's1.colType': 'Training Type',
      's1.colDeck': 'Presentation File',
      's1.colQuiz': 'Quiz & Acknowledgement',
      's1.colSchedule': 'Schedule & SLA',
      's1.colStatus': 'Status',
      's1.empty': 'No awareness programs found.',
      's1.quizBadge': 'Quiz: ≥{score}% ({attempts}x)',
      's1.qsLink': '[{count} Qs]',
      's1.noQuiz': 'No Quiz (Deck Only)',
      's1.ackRequired': 'Ack Required:',
      's1.fromLabel': 'From:',
      's1.toLabel': 'To:',
      's1.dueSlaDays': 'Due SLA: {days} days',
      's1.editTitle': 'Edit Program',
      's1.delTitle': 'Delete Program',
      's1.confirmDeleteTitle': 'Delete Program',
      's1.confirmDelete': 'Are you sure you want to delete awareness program "{title}"? Related assignments or questions may block deletion.',
      's1.toastDeletedTitle': 'Program Deleted',
      's1.toastDeletedMsg': 'Deleted awareness program #{id}.',
      's1.toastDeleteBlockedTitle': 'Deletion Blocked',
      's1.toastDeleteBlockedMsg': 'Cannot delete program #{id}: related questions or assignments exist.',
      's2.title': 'Question & Answer Option Management',
      's2.desc': 'Select a program, manage question items on the left, and configure answer options on the right.',
      's2.targetProgram': 'Target Program:',
      's2.allPrograms': 'All Programs',
      's2.activeLabel': 'Active Question (Visible in employee quiz)',
      's2.inactiveBadge': 'INACTIVE',
      's2.noQuizWarning': '<strong>Warning:</strong> Selected program does not have quizzes enabled. Learners will skip assessment until quizzes are enabled for this program.',
      's2.btnNewQ': '+ New Question',
      's2.qTypeLabel': 'Question Type <span class="req">*</span>',
      's2.multipleDisabled': 'Multiple choice is currently disabled',
      's2.points': 'Points',
      's2.order': 'Order',
      's2.qPromptLabel': 'Question Prompt <span class="req">*</span>',
      's2.qPromptPlaceholder': 'Enter the security awareness question prompt...',
      's2.optionsHeading': 'Answer Options',
      's2.optionsSub': 'Select the radio button for the <strong>single</strong> correct option (max 4 options for SINGLE).',
      's2.optionsEditLocked': 'Options cannot be modified while editing an existing question. To change options, delete and recreate the question.',
      's2.btnAddOpt': '+ Add Option',
      's2.listHeading': 'Program Questions ({count})',
      's2.allListHeading': 'All Questions ({count})',
      's2.editorCreateTitle': 'Create New Question & Answer Options',
      's2.editorEditTitle': 'Editing Question #{id}',
      's2.btnSaveNew': 'Save Question & Options',
      's2.btnSaveEdit': 'Update Question',
      's2.emptyList': 'No questions authored for this program yet.',
      's2.ptsUnit': '{pts} pt(s)',
      's2.optionsCount': '{count} options',
      's2.editBtnTitle': 'Edit Question',
      's2.delBtnTitle': 'Delete Question',
      's2.confirmDeleteTitle': 'Delete Question',
      's2.confirmDelete': 'Are you sure you want to delete question #{id} and its answer options?',
      's2.optRadioTitle': 'Mark as single correct answer',
      's2.optPlaceholder': 'Answer option {num} text...',
      's2.optCorrectBadge': 'CORRECT',
      's2.optDelTitle': 'Remove option',
      's2.errSelectProgram': 'Please select a specific target program before creating a new question.',
      's2.errPromptReq': 'Question prompt is required.',
      's2.errOptionsReq': 'At least 2 non-empty answer options are required.',
      's2.errMaxOptions': 'SINGLE questions support a maximum of 4 answer options.',
      's2.errCorrectReq': 'Please mark exactly one option as correct.',
      's2.toastSavedTitle': 'Question & Options Saved',
      's2.toastSavedMsg': 'Question saved with {count} options.',
      's2.toastUpdatedTitle': 'Question Updated',
      's2.toastUpdatedMsg': 'Updated question #{id}.',
      's2.toastDeletedTitle': 'Question Deleted',
      's2.toastDeletedMsg': 'Removed question #{id} and its options.',
      's3.title': 'Awareness Assignment Management',
      's3.desc': 'Assign training programs to employees and manage exemptions. Right-click any row for quick actions.',
      's3.btnExport': '⬇ Export CSV',
      's3.btnAssign': '+ Assign Training',
      's3.searchPlaceholder': 'Search employee name, Civil ID, or department...',
      's3.filterProgramAria': 'Filter by program',
      's3.filterStatusAria': 'Filter by assignment status',
      's3.colId': 'ID',
      's3.colEmployee': 'Employee',
      's3.colProgram': 'Awareness Program',
      's3.colReason': 'Reason',
      's3.colDue': 'Due Date',
      's3.colStatus': 'Status',
      's3.colTimestamps': 'Activity',
      's3.allPrograms': 'All Programs',
      's3.empty': 'No assignments found.',
      's3.viewedLabel': 'Viewed:',
      's3.doneLabel': 'Done:',
      's3.editTitle': 'Edit / Manage Exemption',
      's3.delTitle': 'Delete Assignment',
      's3.confirmDeleteTitle': 'Delete Assignment',
      's3.confirmDelete': 'Are you sure you want to delete assignment #{id}? Confirm retention requirements before removing completed training history.',
      's3.toastDeletedTitle': 'Assignment Deleted',
      's3.toastDeletedMsg': 'Deleted assignment #{id}.',
      's3.toastExportEmptyTitle': 'Nothing to Export',
      's3.toastExportEmptyMsg': 'There are no assignments matching the current filters.',
      's3.toastExportDoneTitle': 'Export Complete',
      's3.toastExportDoneMsg': 'Exported {count} assignment(s) to CSV.',
      'drawer.switchEdit': 'Switch to Edit',
      'drawer.titleLabel': 'Program Title <span class="req">*</span>',
      'drawer.titlePlaceholder': 'e.g., Annual Phishing & Social Engineering Defense',
      'drawer.versionLabel': 'Version No <span class="req">*</span>',
      'drawer.typeLabel': 'Training Type',
      'drawer.statusLabel': 'Status',
      'drawer.descLabel': 'Description',
      'drawer.descPlaceholder': 'Describe training objectives and target employee audience...',
      'drawer.gcsLabel': 'Presentation Deck Upload (<code>.pptx</code> only) <span class="req">*</span>',
      'drawer.dropTitle': 'Click to select a .pptx presentation file',
      'drawer.dropSub': 'Supported format: .pptx only (max 100MB)',
      'drawer.editPptReadonly': 'Deck replacement is disabled when editing an existing program.',
      'drawer.passingScore': 'Passing Score (%)',
      'drawer.maxAttempts': 'Max Attempts (Default 3)',
      'drawer.effectiveLabel': 'Effective From <span class="req">*</span>',
      'drawer.effectiveToLabel': 'Effective To <span class="req">*</span>',
      'drawer.dueDaysLabel': 'Due Days (SLA) <span class="req">*</span>',
      'drawer.saveBtn': 'Save Awareness Program',
      'drawer.titleCreate': 'Create New Awareness Program',
      'drawer.titleEdit': 'Edit Program #{id}',
      'drawer.titleView': 'Program Details #{id}',
      'drawer.reqQuiz': 'Require Quiz',
      'drawer.reqAck': 'Require Acknowledgement',
      'drawer.disabledPlaceholder': 'Disabled',
      'drawer.errInvalidPpt': 'Invalid file format. Only .pptx files are allowed.',
      'drawer.errFileTooLarge': 'File exceeds the 100MB upload limit.',
      'drawer.stepProcessing': 'Processing presentation file...',
      'drawer.stepDone': 'Ready to upload',
      'drawer.errTitleReq': 'Program title is required.',
      'drawer.errVersionReq': 'Version number is required.',
      'drawer.errPptReq': 'A .pptx deck must be selected for new program creation.',
      'drawer.errPassingRange': 'Enter 0–100.',
      'drawer.errAttemptsRange': 'Enter 1–10.',
      'drawer.errEffectiveReq': 'Effective start date is required.',
      'drawer.errEffectiveToReq': 'Effective end date must be on or after Effective From.',
      'drawer.errDueDaysMin': 'Due days must be ≥ 1.',
      'drawer.toastCreatedTitle': 'Program Created',
      'drawer.toastCreatedMsg': 'Created "{title}" v{version}.',
      'drawer.toastUpdatedTitle': 'Program Updated',
      'drawer.toastUpdatedMsg': 'Updated "{title}" v{version}.',
      'ac.title': 'Assign Security Awareness Training',
      'ac.programLabel': 'Awareness Program <span class="req">*</span>',
      'ac.empLookupLabel': 'Select Employees <span class="req">*</span>',
      'ac.empSearchPlaceholder': 'Filter by employee name, Civil ID, or department...',
      'ac.selectedCount': '{count} selected',
      'ac.reasonLabel': 'Assignment Reason <span class="req">*</span>',
      'ac.dueDate': 'Due Date',
      'ac.submitBtn': 'Create Assignment(s)',
      'ac.progSlaOpt': '{title} (v{version}) — SLA: {days}d',
      'ac.errNoUser': 'Select at least one employee.',
      'ac.errDueDate': 'Due Date must be on or after today.',
      'ac.toastCreatedTitle': 'Created {count} Assignment(s)',
      'ac.toastCreatedMsg': 'Training assignments created successfully.',
      'ae.switchEdit': 'Edit / Exempt',
      'ae.firstViewedLabel': 'First Viewed:',
      'ae.completedLabel': 'Completed:',
      'ae.exemptedByLabel': 'Exempted By:',
      'ae.exemptedAtLabel': 'Exempted At:',
      'ae.statusLabel': 'Assignment Status',
      'ae.exemptedOpt': 'EXEMPTED (Requires justification)',
      'ae.completedOpt': 'COMPLETED — Locked',
      'ae.exemptionLabel': 'Exemption Justification <span class="req">*</span>',
      'ae.exemptionPlaceholder': 'Provide policy waiver reference, approval ticket, or leave documentation...',
      'ae.saveBtn': 'Save Changes',
      'ae.titleAudit': 'Assignment Details #{id}',
      'ae.titleManage': 'Manage Assignment #{id}',
      'ae.reasonDueMeta': 'Reason: {reason} • Due: {due}',
      'ae.errCompletedForbidden': 'COMPLETED status cannot be manually set by an administrator.',
      'ae.errExemptionReq': 'Exemption justification is required when setting status to EXEMPTED.',
      'ae.toastUpdatedTitle': 'Assignment #{id} Updated',
      'ae.toastUpdatedMsg': 'Status saved as {status}.'
    },
    ar: {
      'doc.title': 'نظام التدريب على التوعية الأمنية KPOST — وحدة تحكم المسؤول',
      'lang.switcherLabel': 'مبدّل اللغة',
      'topbar.toggleNav': 'تبديل قائمة التنقل',
      'topbar.brandTitle': 'إدارة التوعية الأمنية KPOST',
      'topbar.brandSub': 'وحدة تحكم حوكمة أمن المعلومات والامتثال',
      'topbar.logout': 'تسجيل الخروج',
      'nav.adminScreens': 'شاشات الإدارة',
      'nav.programs': '1. برامج التوعية',
      'nav.questions': '2. بنك الأسئلة والخيارات',
      'nav.assignments': '3. تعيينات المستخدمين',
      'common.actions': 'الإجراءات',
      'common.close': 'إغلاق',
      'common.cancel': 'إلغاء',
      'common.delete': 'حذف',
      'common.cancelEdit': 'إلغاء التعديل',
      'common.yes': 'نعم',
      'common.no': 'لا',
      'common.unknown': 'غير معروف',
      'ctx.view': 'عرض التفاصيل',
      'ctx.edit': 'تعديل',
      'ctx.delete': 'حذف',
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
      's1.desc': 'إدارة المناهج التدريبية ورفع العروض التقديمية وضبط إعدادات الاختبار والإقرار.',
      's1.btnNew': '+ برنامج توعية جديد',
      's1.searchPlaceholder': 'ابحث بالعنوان أو الإصدار أو اسم ملف العرض...',
      's1.filterStatusAria': 'تصفية حسب الحالة',
      's1.filterTypeAria': 'تصفية حسب نوع التدريب',
      's1.allStatuses': 'جميع الحالات',
      's1.allTypes': 'جميع أنواع التدريب',
      's1.colId': 'المعرّف',
      's1.colTitle': 'عنوان البرنامج',
      's1.colType': 'نوع التدريب',
      's1.colDeck': 'ملف العرض',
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
      's1.editTitle': 'تعديل البرنامج',
      's1.delTitle': 'حذف البرنامج',
      's1.confirmDeleteTitle': 'حذف البرنامج',
      's1.confirmDelete': 'هل تريد حذف برنامج التوعية "{title}"؟ قد تمنع التعيينات أو الأسئلة المرتبطة الحذف.',
      's1.toastDeletedTitle': 'تم حذف البرنامج',
      's1.toastDeletedMsg': 'تم حذف برنامج التوعية #{id}.',
      's1.toastDeleteBlockedTitle': 'تم حظر الحذف',
      's1.toastDeleteBlockedMsg': 'لا يمكن حذف البرنامج #{id} لوجود أسئلة أو تعيينات مرتبطة به.',
      's2.title': 'إدارة الأسئلة وخيارات الإجابة',
      's2.desc': 'اختر برنامجًا، وأدر عناصر الأسئلة على الجانب، واضبط خيارات الإجابة الصحيحة.',
      's2.targetProgram': 'البرنامج المستهدف:',
      's2.allPrograms': 'جميع البرامج',
      's2.noQuizWarning': '<strong>تنبيه:</strong> البرنامج المحدد لا يتضمن اختبارًا. سيتجاوز المتدربون التقييم حتى يتم تفعيل الاختبار لهذا البرنامج.',
      's2.btnNewQ': '+ سؤال جديد',
      's2.qTypeLabel': 'نوع السؤال <span class="req">*</span>',
      's2.multipleDisabled': 'الاختيار المتعدد معطّل حاليًا',
      's2.points': 'النقاط',
      's2.order': 'الترتيب',
      's2.qPromptLabel': 'نص السؤال <span class="req">*</span>',
      's2.qPromptPlaceholder': 'أدخل نص سؤال التوعية الأمنية...',
      's2.optionsHeading': 'خيارات الإجابة',
      's2.optionsSub': 'حدد زر الاختيار للإجابة الصحيحة <strong>الوحيدة</strong> (بحد أقصى 4 خيارات).',
      's2.optionsEditLocked': 'لا يمكن تعديل الخيارات أثناء تعديل سؤال موجود. لتغيير الخيارات، احذف السؤال وأعد إنشاءه.',
      's2.btnAddOpt': '+ إضافة خيار',
      's2.listHeading': 'أسئلة البرنامج ({count})',
      's2.allListHeading': 'جميع الأسئلة ({count})',
      's2.activeLabel': 'سؤال نشط (مرئي في اختبار الموظفين)',
      's2.inactiveBadge': 'غير نشط',
      's2.editorCreateTitle': 'إنشاء سؤال وخيارات إجابة جديدة',
      's2.editorEditTitle': 'تعديل السؤال #{id}',
      's2.btnSaveNew': 'حفظ السؤال والخيارات',
      's2.btnSaveEdit': 'تحديث السؤال',
      's2.emptyList': 'لم يتم تأليف أي أسئلة لهذا البرنامج بعد.',
      's2.ptsUnit': '{pts} نقطة',
      's2.optionsCount': '{count} خيارات',
      's2.editBtnTitle': 'تعديل السؤال',
      's2.delBtnTitle': 'حذف السؤال',
      's2.confirmDeleteTitle': 'حذف السؤال',
      's2.confirmDelete': 'هل أنت متأكد من حذف السؤال #{id} وخياراته؟',
      's2.optRadioTitle': 'تحديد كإجابة صحيحة وحيدة',
      's2.optPlaceholder': 'نص خيار الإجابة {num}...',
      's2.optCorrectBadge': 'صحيح',
      's2.optDelTitle': 'إزالة الخيار',
      's2.errSelectProgram': 'يرجى اختيار برنامج محدد قبل إنشاء سؤال جديد.',
      's2.errPromptReq': 'نص السؤال مطلوب.',
      's2.errOptionsReq': 'مطلوب خيارا إجابة غير فارغين على الأقل.',
      's2.errMaxOptions': 'الأسئلة من نوع اختيار واحد تدعم بحد أقصى 4 خيارات.',
      's2.errCorrectReq': 'يرجى تحديد خيار واحد فقط كإجابة صحيحة.',
      's2.toastSavedTitle': 'تم حفظ السؤال والخيارات',
      's2.toastSavedMsg': 'تم حفظ السؤال مع {count} خيارات.',
      's2.toastUpdatedTitle': 'تم تحديث السؤال',
      's2.toastUpdatedMsg': 'تم تحديث السؤال #{id}.',
      's2.toastDeletedTitle': 'تم حذف السؤال',
      's2.toastDeletedMsg': 'تمت إزالة السؤال #{id} وخياراته.',
      's3.title': 'إدارة تعيينات التوعية',
      's3.desc': 'تعيين البرامج التدريبية للموظفين وإدارة الإعفاءات.',
      's3.btnExport': '⬇ تصدير CSV',
      's3.btnAssign': '+ تعيين تدريب',
      's3.searchPlaceholder': 'ابحث باسم الموظف أو الرقم المدني أو القسم...',
      's3.filterProgramAria': 'تصفية حسب البرنامج',
      's3.filterStatusAria': 'تصفية حسب حالة التعيين',
      's3.colId': 'المعرّف',
      's3.colEmployee': 'الموظف',
      's3.colProgram': 'برنامج التوعية',
      's3.colReason': 'السبب',
      's3.colDue': 'تاريخ الاستحقاق',
      's3.colStatus': 'الحالة',
      's3.colTimestamps': 'النشاط',
      's3.allPrograms': 'جميع البرامج',
      's3.empty': 'لا توجد تعيينات تطابق معايير التصفية.',
      's3.viewedLabel': 'شوهد:',
      's3.doneLabel': 'أُكمل:',
      's3.editTitle': 'تعديل / إدارة الإعفاء',
      's3.delTitle': 'حذف التعيين',
      's3.confirmDeleteTitle': 'حذف التعيين',
      's3.confirmDelete': 'هل تريد حذف التعيين #{id}؟ تأكد من متطلبات الاحتفاظ بالسجلات قبل حذف التدريبات المكتملة.',
      's3.toastDeletedTitle': 'تم حذف التعيين',
      's3.toastDeletedMsg': 'تم حذف التعيين #{id}.',
      's3.toastExportEmptyTitle': 'لا توجد بيانات للتصدير',
      's3.toastExportEmptyMsg': 'لا توجد تعيينات تطابق معايير التصفية الحالية.',
      's3.toastExportDoneTitle': 'اكتمل التصدير',
      's3.toastExportDoneMsg': 'تم تصدير {count} تعيين(ات) إلى ملف CSV.',
      'drawer.switchEdit': 'التبديل إلى التعديل',
      'drawer.titleLabel': 'عنوان البرنامج <span class="req">*</span>',
      'drawer.titlePlaceholder': 'مثال: التدريب السنوي على التصيد والهندسة الاجتماعية',
      'drawer.versionLabel': 'رقم الإصدار <span class="req">*</span>',
      'drawer.typeLabel': 'نوع التدريب',
      'drawer.statusLabel': 'الحالة',
      'drawer.descLabel': 'الوصف',
      'drawer.descPlaceholder': 'صف أهداف التدريب والفئة المستهدفة من الموظفين...',
      'drawer.gcsLabel': 'رفع العرض التقديمي (<code>.pptx</code> فقط) <span class="req">*</span>',
      'drawer.dropTitle': 'انقر لاختيار ملف عرض تقديمي .pptx',
      'drawer.dropSub': 'الصيغة المدعومة: .pptx فقط (الحد الأقصى 100 ميجابايت)',
      'drawer.editPptReadonly': 'تم تعطيل استبدال العرض التقديمي أثناء تعديل برنامج موجود.',
      'drawer.passingScore': 'درجة النجاح (%)',
      'drawer.maxAttempts': 'الحد الأقصى للمحاولات (الافتراضي 3)',
      'drawer.effectiveLabel': 'ساري اعتبارًا من <span class="req">*</span>',
      'drawer.effectiveToLabel': 'ساري حتى <span class="req">*</span>',
      'drawer.dueDaysLabel': 'أيام الاستحقاق (SLA) <span class="req">*</span>',
      'drawer.saveBtn': 'حفظ برنامج التوعية',
      'drawer.titleCreate': 'إنشاء برنامج توعية جديد',
      'drawer.titleEdit': 'تعديل البرنامج #{id}',
      'drawer.titleView': 'تفاصيل البرنامج #{id}',
      'drawer.reqQuiz': 'تفعيل الاختبار',
      'drawer.reqAck': 'يتطلب إقرارًا',
      'drawer.disabledPlaceholder': 'معطّل',
      'drawer.errInvalidPpt': 'صيغة ملف غير صالحة. يُسمح فقط بملفات .pptx.',
      'drawer.errFileTooLarge': 'حجم الملف يتجاوز الحد الأقصى المسموح به (100 ميجابايت).',
      'drawer.stepProcessing': 'جارٍ تجهيز ملف العرض التقديمي...',
      'drawer.stepDone': 'جاهز للرفع',
      'drawer.errTitleReq': 'عنوان البرنامج مطلوب.',
      'drawer.errVersionReq': 'رقم الإصدار مطلوب.',
      'drawer.errPptReq': 'يجب اختيار ملف .pptx عند إنشاء برنامج جديد.',
      'drawer.errPassingRange': 'أدخل قيمة بين 0 و100.',
      'drawer.errAttemptsRange': 'أدخل قيمة بين 1 و10.',
      'drawer.errEffectiveReq': 'تاريخ بدء السريان مطلوب.',
      'drawer.errEffectiveToReq': 'يجب أن يكون تاريخ الانتهاء مساويًا أو لاحقًا لتاريخ البدء.',
      'drawer.errDueDaysMin': 'يجب أن تكون أيام الاستحقاق ≥ 1.',
      'drawer.toastCreatedTitle': 'تم إنشاء البرنامج',
      'drawer.toastCreatedMsg': 'تم إنشاء "{title}" إصدار {version}.',
      'drawer.toastUpdatedTitle': 'تم تحديث البرنامج',
      'drawer.toastUpdatedMsg': 'تم تحديث "{title}" إصدار {version}.',
      'ac.title': 'تعيين تدريب التوعية الأمنية',
      'ac.programLabel': 'برنامج التوعية <span class="req">*</span>',
      'ac.empLookupLabel': 'اختر الموظفين <span class="req">*</span>',
      'ac.empSearchPlaceholder': 'تصفية حسب اسم الموظف أو الرقم المدني أو القسم...',
      'ac.selectedCount': 'تم اختيار {count}',
      'ac.reasonLabel': 'سبب التعيين <span class="req">*</span>',
      'ac.dueDate': 'تاريخ الاستحقاق',
      'ac.submitBtn': 'إنشاء التعيينات',
      'ac.progSlaOpt': '{title} (v{version}) — المهلة: {days} يوم',
      'ac.errNoUser': 'اختر موظفًا واحدًا على الأقل.',
      'ac.errDueDate': 'يجب أن يكون تاريخ الاستحقاق اليوم أو بعده.',
      'ac.toastCreatedTitle': 'تم إنشاء {count} تعيين(ات)',
      'ac.toastCreatedMsg': 'تم إنشاء تعيينات التدريب بنجاح.',
      'ae.switchEdit': 'تعديل / إعفاء',
      'ae.firstViewedLabel': 'أول مشاهدة:',
      'ae.completedLabel': 'تاريخ الإكمال:',
      'ae.exemptedByLabel': 'تم الإعفاء بواسطة:',
      'ae.exemptedAtLabel': 'تاريخ الإفاء:',
      'ae.statusLabel': 'حالة التعيين',
      'ae.exemptedOpt': 'معفى (يتطلب مبررًا)',
      'ae.completedOpt': 'مكتمل — مقفل',
      'ae.exemptionLabel': 'مبرر الإعفاء <span class="req">*</span>',
      'ae.exemptionPlaceholder': 'أدخل مرجع الاستثناء أو تذكرة الموافقة أو مستند الإجازة...',
      'ae.saveBtn': 'حفظ التغييرات',
      'ae.titleAudit': 'تفاصيل التعيين #{id}',
      'ae.titleManage': 'إدارة التعيين #{id}',
      'ae.reasonDueMeta': 'السبب: {reason} • الاستحقاق: {due}',
      'ae.errCompletedForbidden': 'لا يمكن للمسؤول فرض حالة COMPLETED يدويًا.',
      'ae.errExemptionReq': 'مبرر الإعفاء مطلوب عند تعيين الحالة إلى EXEMPTED.',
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

    const ctxViewLbl = document.getElementById('ctx-view-label');
    const ctxEditLbl = document.getElementById('ctx-edit-label');
    const ctxDelLbl = document.getElementById('ctx-delete-label');
    if (ctxViewLbl) ctxViewLbl.textContent = t('ctx.view');
    if (ctxEditLbl) ctxEditLbl.textContent = t('ctx.edit');
    if (ctxDelLbl) ctxDelLbl.textContent = t('ctx.delete');
  }

  function setLanguage(lang, persist = true) {
    currentLang = lang === 'ar' ? 'ar' : 'en';
    if (persist) {
      try {
        localStorage.setItem(LANG_STORAGE_KEY, currentLang);
      } catch (_) {}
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
  // 1C. CUSTOM DELETE CONFIRMATION MODAL & CONTEXT MENU
  // ======================================================================
  const confirmDeleteBackdrop = document.getElementById('confirm-delete-backdrop');
  const confirmDeleteTitle = document.getElementById('confirm-delete-title');
  const confirmDeleteMessage = document.getElementById('confirm-delete-message');
  const btnProceedConfirmDelete = document.getElementById('btn-proceed-confirm-delete');
  const btnCancelConfirmDelete = document.getElementById('btn-cancel-confirm-delete');
  const btnCloseConfirmDelete = document.getElementById('btn-close-confirm-delete');

  let pendingDeleteCallback = null;

  function openConfirmDeleteModal(title, message, onConfirm) {
    confirmDeleteTitle.textContent = title;
    confirmDeleteMessage.textContent = message;
    pendingDeleteCallback = onConfirm;
    confirmDeleteBackdrop.classList.add('open');
  }

  function closeConfirmDeleteModal() {
    confirmDeleteBackdrop.classList.remove('open');
    pendingDeleteCallback = null;
  }

  btnCloseConfirmDelete.addEventListener('click', closeConfirmDeleteModal);
  btnCancelConfirmDelete.addEventListener('click', closeConfirmDeleteModal);
  btnProceedConfirmDelete.addEventListener('click', async () => {
    const fn = pendingDeleteCallback;
    closeConfirmDeleteModal();
    if (typeof fn === 'function') {
      await fn();
    }
  });

  // Right-Click Context Menu
  const contextMenu = document.getElementById('row-context-menu');
  const ctxViewBtn = document.getElementById('ctx-view');
  const ctxEditBtn = document.getElementById('ctx-edit');
  const ctxDeleteBtn = document.getElementById('ctx-delete');

  let activeContextTarget = null;

  function closeContextMenu() {
    if (contextMenu) contextMenu.classList.remove('open');
    document.querySelectorAll('tr.ctx-active').forEach((r) => r.classList.remove('ctx-active'));
    activeContextTarget = null;
  }

  document.addEventListener('click', (e) => {
    if (contextMenu && !contextMenu.contains(e.target)) closeContextMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeContextMenu();
      closeConfirmDeleteModal();
    }
  });

  if (ctxViewBtn) {
    ctxViewBtn.addEventListener('click', () => {
      if (!activeContextTarget) return;
      const { type, id } = activeContextTarget;
      closeContextMenu();
      if (type === 'program') openProgramDrawer('view', id);
      else if (type === 'assignment') openAssignEditModal('view', id);
    });
  }

  if (ctxEditBtn) {
    ctxEditBtn.addEventListener('click', () => {
      if (!activeContextTarget) return;
      const { type, id } = activeContextTarget;
      closeContextMenu();
      if (type === 'program') openProgramDrawer('edit', id);
      else if (type === 'assignment') openAssignEditModal('edit', id);
    });
  }

  if (ctxDeleteBtn) {
    ctxDeleteBtn.addEventListener('click', () => {
      if (!activeContextTarget) return;
      const { type, id } = activeContextTarget;
      closeContextMenu();
      if (type === 'program') {
        const prog = programs.find((item) => item.awareness_id === id);
        if (!prog) return;
        openConfirmDeleteModal(
          t('s1.confirmDeleteTitle'),
          t('s1.confirmDelete', { title: prog.title }),
          () => deleteProgramApi(id)
        );
      } else if (type === 'assignment') {
        openConfirmDeleteModal(
          t('s3.confirmDeleteTitle'),
          t('s3.confirmDelete', { id }),
          () => deleteAssignmentApi(id)
        );
      }
    });
  }

  // ======================================================================
  // 1D. NORMALIZERS & PRODUCTION STATE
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
      is_active: typeof q.isActive === 'boolean' ? q.isActive : Number(q.is_active ?? 1) === 1,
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

  let IT_DB_USERS = [];
  let programs = [];
  let questions = [];
  let assignments = [];

  // ======================================================================
  // 2. UTILITY FUNCTIONS & REST API CALLS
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
        <div style="font-size:12.5px;font-weight:700;color:var(--navy-900);">${escapeHtml(title)}</div>
        <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${escapeHtml(message)}</div>
      </div>
      <button type="button" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:14px;">✕</button>
    `;
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 4500);
  }

function renderTableLoading(tbodyEl, colspan, message = 'Loading...') {
    if (!tbodyEl) return;
    tbodyEl.innerHTML = `
      <tr>
        <td colspan="${colspan}">
          <div class="loading-state-box">
            <div class="spinner-ring" aria-hidden="true"></div>
            <span>${escapeHtml(message)}</span>
          </div>
        </td>
      </tr>
    `;
  }

  function renderListLoading(containerEl, message = 'Loading...') {
    if (!containerEl) return;
    containerEl.innerHTML = `
      <div class="loading-state-box">
        <div class="spinner-ring" aria-hidden="true"></div>
        <span>${escapeHtml(message)}</span>
      </div>
    `;
  }

  // --- Programs ---
  async function getProgramsApi() {
    renderTableLoading(programsTbody, 8, 'Loading awareness programs...');
    try {
      const response = await safeFetch(PROGRAMS_API, {
        method: 'GET',
        headers: buildHeaders(false)
      });
      if (!response.ok) throw new Error('Unable to load programs.');

      const data = await response.json();
      const rawList = Array.isArray(data) ? data : extractList(data);
      const list =
        rawList.length > 0
          ? rawList
          : data && typeof data === 'object' && (data.awarenessId || data.awareness_id || data.id)
          ? [data]
          : [];

      programs = list.map(normalizeProgramRecord);
      renderProgramsTable();
      populateQuestionProgramDropdown();
      populateAssignmentProgramFilter();
    } catch (_) {
      showToast('error', 'Load Failed', 'Could not load awareness programs. Please try again.');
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
      if (payload.requires_quiz === 1) {
        if (payload.passing_score !== null) {
          formData.append('PassingScore', String(payload.passing_score));
        }
        if (payload.max_attempts !== null) {
          formData.append('MaxAttempts', String(payload.max_attempts));
        }
      }
      formData.append('RequiresAcknowledgement', payload.requires_acknowledgement === 1 ? 'true' : 'false');
      formData.append('EffectiveFrom', `${payload.effective_from}T00:00:00.000Z`);
      formData.append('EffectiveTo', `${payload.effective_to}T23:59:59.000Z`);
      formData.append('DueDays', String(payload.due_days));
      formData.append('Status', payload.status);
      if (file) {
        formData.append('File', file);
      }

      const response = await safeFetch(CREATE_PROGRAM_WITH_PPT_API, {
        method: 'POST',
        headers: buildHeaders(false),
        body: formData
      });
      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        throw new Error(errBody?.message || errBody?.title || 'Could not create program.');
      }

      const created = await response.json().catch(() => ({}));
      const resolvedTitle = created?.title && created.title !== 'string' ? created.title : payload.title;

      await getProgramsApi();

      showToast(
        'success',
        t('drawer.toastCreatedTitle'),
        t('drawer.toastCreatedMsg', { title: resolvedTitle, version: payload.version_no })
      );
      return true;
    } catch (err) {
      showToast('error', 'Creation Failed', err.message || 'Unable to save program.');
      return false;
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
      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        throw new Error(errBody?.message || errBody?.title || 'Could not update program.');
      }

      await getProgramsApi();
      showToast(
        'success',
        t('drawer.toastUpdatedTitle'),
        t('drawer.toastUpdatedMsg', { title: payload.title, version: payload.version_no })
      );
      return true;
    } catch (err) {
      showToast('error', 'Update Failed', err.message || 'Unable to update program.');
      return false;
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
      renderProgramsTable();
      populateQuestionProgramDropdown();
      populateAssignmentProgramFilter();
      showToast('success', t('s1.toastDeletedTitle'), t('s1.toastDeletedMsg', { id: programId }));
      return true;
    } catch (_) {
      showToast('error', t('s1.toastDeleteBlockedTitle'), 'Unable to delete program.');
      return false;
    }
  }

  // --- Questions ---
  async function getQuestionsApi() {
    renderListLoading(questionsListContainer, 'Loading questions...');
    try {
      const response = await safeFetch(ALL_QUESTIONS_WITH_OPTIONS_API, {
        method: 'GET',
        headers: buildHeaders(false)
      });
      if (!response.ok) throw new Error('Unable to load questions.');

      const data = await response.json();
      const rawList = Array.isArray(data) ? data : extractList(data);
      const list =
        rawList.length > 0
          ? rawList
          : data && typeof data === 'object' && (data.questionId || data.question_id)
          ? [data]
          : [];

      questions = list.map(normalizeQuestionRecord);
      renderProgramsTable();
      populateQuestionProgramDropdown();
      renderQuestionsWorkspace();
    } catch (_) {
      showToast('error', 'Load Failed', 'Could not load questions.');
      renderQuestionsWorkspace();
    }
  }

  async function createQuestionWithOptionsApi(reqBody) {
    const response = await safeFetch(QUESTION_WITH_OPTIONS_API, {
      method: 'POST',
      headers: buildHeaders(true),
      body: JSON.stringify(reqBody)
    });
    if (!response.ok) {
      const errBody = await response.json().catch(() => null);
      throw new Error(errBody?.message || errBody?.title || 'Could not save question.');
    }
    const created = await response.json().catch(() => ({}));
    return Number(created?.questionId ?? created?.question_id ?? created?.id ?? 0);
  }

  async function patchQuestionApi(questionId, patchPayload) {
    const response = await safeFetch(`${QUESTIONS_API}/${questionId}`, {
      method: 'PATCH',
      headers: buildHeaders(true),
      body: JSON.stringify(patchPayload)
    });
    if (!response.ok) {
      const errBody = await response.json().catch(() => null);
      throw new Error(errBody?.message || errBody?.title || 'Could not update question.');
    }
    return true;
  }

  async function deleteQuestionWithOptionsApi(questionId) {
    const response = await safeFetch(`${QUESTION_WITH_OPTIONS_API}/${questionId}`, {
      method: 'DELETE',
      headers: buildHeaders(false)
    });
    if (!response.ok) {
      const errBody = await response.json().catch(() => null);
      throw new Error(errBody?.message || 'Cannot delete question: submitted quiz answers may exist.');
    }
    return true;
  }

  // --- Assignments & Users ---
  async function getUsersApi(query = '') {
    try {
      const url = query ? `${GET_USERS_API}?search=${encodeURIComponent(query)}` : GET_USERS_API;
      const response = await safeFetch(url, {
        method: 'GET',
        headers: buildHeaders(false)
      });
      if (!response.ok) throw new Error('Unable to load employees.');

      const data = await response.json();
      const rawList = Array.isArray(data) ? data : extractList(data);
      IT_DB_USERS = rawList.map(normalizeUserRecord).filter((u) => u.user_id > 0);
      return IT_DB_USERS;
    } catch (_) {
      showToast('error', 'Load Failed', 'Could not load employee directory.');
      return IT_DB_USERS;
    }
  }

  async function getAssignmentsApi() {
    renderTableLoading(assignmentsTbody, 8, 'Loading assignments...');
    try {
      const response = await safeFetch(ASSIGNMENTS_API, {
        method: 'GET',
        headers: buildHeaders(false)
      });
      if (!response.ok) throw new Error('Unable to load assignments.');

      const data = await response.json();
      const rawList = Array.isArray(data) ? data : extractList(data);
      const list =
        rawList.length > 0
          ? rawList
          : data && typeof data === 'object' && (data.assignmentId || data.assignment_id)
          ? [data]
          : [];

      const existingById = new Map(assignments.map((item) => [item.assignment_id, item]));
      assignments = list.map((raw) => {
        const aid = Number(raw.assignmentId ?? raw.assignment_id ?? raw.id ?? 0);
        return normalizeAssignmentRecord(raw, existingById.get(aid) || null);
      });
      renderAssignmentsTable();
    } catch (_) {
      showToast('error', 'Load Failed', 'Could not load training assignments.');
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

      const response = await safeFetch(ASSIGNMENTS_API, {
        method: 'POST',
        headers: buildHeaders(true),
        body: JSON.stringify(reqBody)
      });
      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        throw new Error(errBody?.message || errBody?.title || 'Could not create assignment for one or more selected employees.');
      }

      const resData = await response.json().catch(() => ({}));
      const aObj = resData?.assignment || {};
      const resolvedUid = Number(aObj.employeeId ?? aObj.employee_id ?? 0) > 0 ? Number(aObj.employeeId) : uid;
      const resolvedStatus =
        aObj.status && String(aObj.status).trim() ? String(aObj.status).toUpperCase() : 'PENDING';

      createdRecords.push({
        assignment_id: Number(aObj.assignmentId ?? aObj.assignment_id ?? 0),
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
    }

    assignments = [...createdRecords, ...assignments];
  }

  async function exemptAssignmentApi(assignmentId, reasonText, fallbackRecord) {
    const response = await safeFetch(`${ASSIGNMENTS_API}/${assignmentId}/exempt`, {
      method: 'PATCH',
      headers: buildHeaders(true),
      body: JSON.stringify({ reason: reasonText })
    });
    if (!response.ok) {
      const errBody = await response.json().catch(() => null);
      throw new Error(errBody?.message || errBody?.title || 'Could not save exemption.');
    }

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
  }

  async function patchAssignmentApi(assignmentId, fallbackRecord) {
    const response = await safeFetch(`${ASSIGNMENTS_API}/${assignmentId}`, {
      method: 'PATCH',
      headers: buildHeaders(true),
      body: JSON.stringify({
        awarenessId: fallbackRecord.awareness_id,
        assignmentReason: fallbackRecord.assignment_reason || 'ANNUAL'
      })
    });
    if (!response.ok) {
      const errBody = await response.json().catch(() => null);
      throw new Error(errBody?.message || errBody?.title || 'Could not update assignment.');
    }
    assignments = assignments.map((a) => (a.assignment_id === assignmentId ? { ...a, ...fallbackRecord } : a));
  }

  async function deleteAssignmentApi(assignmentId) {
    try {
      const response = await safeFetch(`${ASSIGNMENTS_API}/${assignmentId}`, {
        method: 'DELETE',
        headers: buildHeaders(false)
      });
      if (!response.ok) throw new Error('Delete failed.');
      assignments = assignments.filter((a) => a.assignment_id !== assignmentId);
      renderAssignmentsTable();
      showToast('success', t('s3.toastDeletedTitle'), t('s3.toastDeletedMsg', { id: assignmentId }));
    } catch (_) {
      showToast('error', 'Delete Failed', 'Unable to delete assignment.');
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
      getQuestionsApi();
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
  // 4. SCREEN 1: AWARENESS PROGRAM MANAGEMENT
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
        String(p.awareness_id).includes(q) ||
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
          <td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted);font-size:14px;">
            ${escapeHtml(t('s1.empty'))}
          </td>
        </tr>
      `;
      return;
    }

    programsTbody.innerHTML = filtered
      .map((p) => {
        const qCount = questions.filter((item) => item.awareness_id === p.awareness_id).length;
        const ackLabel =
          p.requires_acknowledgement === 1
            ? `<strong style="color:var(--green-text);">${escapeHtml(t('common.yes'))}</strong>`
            : `<span style="color:var(--text-muted);">${escapeHtml(t('common.no'))}</span>`;

        const quizBlock =
          p.requires_quiz === 1
            ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                 <span class="badge badge-PENDING">${escapeHtml(t('s1.quizBadge', { score: p.passing_score ?? 80, attempts: p.max_attempts ?? 3 }))}</span>
                 <button type="button" class="btn-jump-questions" data-id="${p.awareness_id}" style="background:none;border:none;color:var(--blue-700);font-size:12px;font-weight:700;cursor:pointer;text-decoration:underline;">
                   ${escapeHtml(t('s1.qsLink', { count: qCount }))}
                 </button>
               </div>`
            : `<span class="badge badge-neutral">${escapeHtml(t('s1.noQuiz'))}</span>`;

        return `
          <tr data-pid="${p.awareness_id}">
            <td class="mono ltr-inline col-id-cell">#${p.awareness_id}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="cell-primary">${escapeHtml(p.title)}</span>
                <span class="table-tag ltr-inline">v${escapeHtml(p.version_no)}</span>
              </div>
              <div class="cell-secondary" style="max-width:340px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${escapeHtml(p.description || '')}
              </div>
            </td>
            <td>
              <span class="badge badge-neutral">${escapeHtml(t(`type.${p.training_type}`))}</span>
            </td>
            <td>
              <div style="font-weight:600;color:var(--navy-800);font-size:13.5px;" dir="ltr">${escapeHtml(p.ppt_filename || '—')}</div>
            </td>
            <td>
              ${quizBlock}
              <div class="cell-secondary" style="margin-top:4px;">
                ${escapeHtml(t('s1.ackRequired'))} ${ackLabel}
              </div>
            </td>
            <td>
              <div class="mono" style="font-size:12.5px;">${escapeHtml(t('s1.fromLabel'))} <span dir="ltr">${escapeHtml(p.effective_from)}</span></div>
              <div class="mono" style="font-size:12px;color:var(--text-muted);">${escapeHtml(t('s1.toLabel'))} <span dir="ltr">${escapeHtml(p.effective_to || '—')}</span></div>
              <div class="cell-secondary">${escapeHtml(t('s1.dueSlaDays', { days: p.due_days }))}</div>
            </td>
            <td>
              <span class="badge badge-${escapeHtml(p.status)}">${escapeHtml(t(`status.${p.status}`))}</span>
            </td>
            <td class="col-actions-cell">
              <div class="action-btn-group">
                <button type="button" class="btn-ghost-icon btn-edit-prog" data-id="${p.awareness_id}" title="${escapeHtml(t('s1.editTitle'))}" aria-label="${escapeHtml(t('s1.editTitle'))}">${ICON_EDIT}</button>
                <button type="button" class="btn-ghost-icon danger btn-del-prog" data-id="${p.awareness_id}" title="${escapeHtml(t('s1.delTitle'))}" aria-label="${escapeHtml(t('s1.delTitle'))}">${ICON_DELETE}</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    programsTbody.querySelectorAll('tr[data-pid]').forEach((row) => {
      row.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.querySelectorAll('tr.ctx-active').forEach((r) => r.classList.remove('ctx-active'));
        row.classList.add('ctx-active');
        openProgramDrawer('view', Number(row.dataset.pid));
      });
    });

    programsTbody.querySelectorAll('.btn-jump-questions').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedQuestionProgramId = Number(btn.dataset.id);
        switchTab('questions');
      });
    });

    programsTbody.querySelectorAll('.btn-edit-prog').forEach((btn) => {
      btn.addEventListener('click', () => openProgramDrawer('edit', Number(btn.dataset.id)));
    });

    programsTbody.querySelectorAll('.btn-del-prog').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const prog = programs.find((item) => item.awareness_id === id);
        if (!prog) return;
        openConfirmDeleteModal(
          t('s1.confirmDeleteTitle'),
          t('s1.confirmDelete', { title: prog.title }),
          () => deleteProgramApi(id)
        );
      });
    });
  }

  progSearchInput.addEventListener('input', renderProgramsTable);
  progFilterStatus.addEventListener('change', renderProgramsTable);
  progFilterType.addEventListener('change', renderProgramsTable);

  // ======================================================================
  // 5. PROGRAM MODAL (CREATE / EDIT / VIEW)
  // ======================================================================
  const drawerBackdrop = document.getElementById('program-drawer-backdrop');
  const drawerTitleEl = document.getElementById('drawer-title');
  const drawerStatusBadge = document.getElementById('drawer-status-badge');
  const drawerActionsBar = document.getElementById('drawer-actions-bar');
  const btnDrawerSwitchEdit = document.getElementById('btn-drawer-switch-edit');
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
  const pptEditReadonlyNote = document.getElementById('ppt-edit-readonly-note');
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
    lblRequiresQuiz.textContent = t('drawer.reqQuiz');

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
    syncStatusBadge();
  }

  function syncStatusBadge() {
    const status = pStatus.value || 'DRAFT';
    drawerStatusBadge.className = `badge badge-${status}`;
    drawerStatusBadge.textContent = t(`status.${status}`);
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

  function renderPptMetaBox() {
    if (currentPptMeta.ppt_filename) {
      pptMetaBox.style.display = 'flex';
      document.getElementById('readout-ppt-filename').textContent = currentPptMeta.ppt_filename;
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
    lblRequiresAck.textContent = t('drawer.reqAck');
    btnCancelDrawer.textContent = drawerMode === 'view' ? t('common.close') : t('common.cancel');
    syncQuizConstraintUI();
  }

  function openProgramDrawer(mode, programId = null) {
    drawerMode = mode;
    editingProgramId = programId;
    currentSelectedPptFile = null;
    clearDrawerErrors();
    pptUploadProgress.style.display = 'none';

    const today = new Date().toISOString().split('T')[0];

    if (mode === 'create') {
      drawerTitleEl.textContent = t('drawer.titleCreate');
      drawerActionsBar.style.display = 'none';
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
      drawerActionsBar.style.display = mode === 'view' ? 'flex' : 'none';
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

    pptDropzone.style.display = mode === 'create' ? 'block' : 'none';
    if (pptEditReadonlyNote) {
      pptEditReadonlyNote.style.display = mode === 'edit' ? 'block' : 'none';
    }

    lblRequiresAck.textContent = t('drawer.reqAck');
    renderPptMetaBox();
    syncQuizConstraintUI();
    drawerBackdrop.classList.add('open');
  }

  function closeProgramDrawer() {
    drawerBackdrop.classList.remove('open');
    document.querySelectorAll('tr.ctx-active').forEach((r) => r.classList.remove('ctx-active'));
  }

  document.getElementById('btn-new-program').addEventListener('click', () => openProgramDrawer('create'));
  document.getElementById('btn-close-drawer').addEventListener('click', closeProgramDrawer);
  btnCancelDrawer.addEventListener('click', closeProgramDrawer);
  btnDrawerSwitchEdit.addEventListener('click', () => openProgramDrawer('edit', editingProgramId));

  pRequiresQuiz.addEventListener('change', syncQuizConstraintUI);
  pRequiresAck.addEventListener('change', () => {
    lblRequiresAck.textContent = t('drawer.reqAck');
  });
  pStatus.addEventListener('change', syncStatusBadge);

  pptDropzone.addEventListener('click', () => {
    if (drawerMode === 'create') pptFileInput.click();
  });

  // Strict .pptx ONLY validation
  pptFileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    document.getElementById('err-p-ppt').textContent = '';

    const ext = file.name.split('.').pop().toLowerCase();
    if (ext !== 'pptx') {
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
    pptUploadStep.textContent = t('drawer.stepProcessing');
    pptUploadPct.textContent = '50%';
    pptProgressBar.style.width = '50%';

    const sha256 = await computeSHA256(file);

    pptUploadStep.textContent = t('drawer.stepDone');
    pptUploadPct.textContent = '100%';
    pptProgressBar.style.width = '100%';

    currentPptMeta = {
      ppt_filename: file.name,
      ppt_object_path: '',
      ppt_sha256: sha256
    };

    renderPptMetaBox();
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
      let ok = false;
      if (drawerMode === 'create') {
        ok = await createProgramWithPptApi(payload, currentSelectedPptFile);
      } else if (drawerMode === 'edit') {
        ok = await patchProgramApi(editingProgramId, payload);
      }

      if (ok) {
        renderProgramsTable();
        populateQuestionProgramDropdown();
        populateAssignmentProgramFilter();
        closeProgramDrawer();
      }
    } finally {
      btnSubmitProgram.disabled = false;
    }
  });

  // ======================================================================
  // 6. SCREEN 2: UNIFIED QUESTION & OPTION BANK
  // ======================================================================
  const MAX_SINGLE_OPTIONS = 4;
  let selectedQuestionProgramId = 0; // 0 = All Programs
  let editingQuestionId = null;
  let currentQuestionType = 'SINGLE';
  let draftOptions = [];

  const qIsActiveInput = document.getElementById('q-is-active');
  const questionProgramSelect = document.getElementById('question-program-select');
  const questionNoQuizWarning = document.getElementById('question-noquiz-warning');
  const questionsListContainer = document.getElementById('questions-list-container');
  const qListHeading = document.getElementById('q-list-heading');
  const qEditorTitle = document.getElementById('q-editor-title');
  const qFormError = document.getElementById('q-form-error');
  const qPointsInput = document.getElementById('q-points');
  const qOrderInput = document.getElementById('q-order');
  const qTextInput = document.getElementById('q-text');
  const qOptionsSub = document.getElementById('q-options-sub');
  const optionsRowsContainer = document.getElementById('options-rows-container');
  const btnAddOption = document.getElementById('btn-add-option');
  const btnCancelQEdit = document.getElementById('btn-cancel-q-edit');
  const btnSaveQuestion = document.getElementById('btn-save-question');

  function populateQuestionProgramDropdown() {
    if (selectedQuestionProgramId !== 0 && !programs.some((p) => p.awareness_id === selectedQuestionProgramId)) {
      selectedQuestionProgramId = 0;
    }

    const allOption = `<option value="0">${escapeHtml(t('s2.allPrograms'))} [${questions.length} Qs]</option>`;
    const programOptions = programs
      .map((p) => {
        const count = questions.filter((q) => q.awareness_id === p.awareness_id).length;
        return `<option value="${p.awareness_id}">${escapeHtml(p.title)} (v${escapeHtml(p.version_no)}) [${count} Qs]</option>`;
      })
      .join('');

    questionProgramSelect.innerHTML = allOption + programOptions;
    questionProgramSelect.value = String(selectedQuestionProgramId);

    const activeProg = selectedQuestionProgramId !== 0
      ? programs.find((p) => p.awareness_id === selectedQuestionProgramId)
      : null;
    questionNoQuizWarning.style.display = activeProg && activeProg.requires_quiz === 0 ? 'block' : 'none';
  }

  function resetQuestionEditor() {
    editingQuestionId = null;
    currentQuestionType = 'SINGLE';
    const progQs = selectedQuestionProgramId === 0
      ? questions
      : questions.filter((q) => q.awareness_id === selectedQuestionProgramId);

    qEditorTitle.textContent = t('s2.editorCreateTitle');
    btnSaveQuestion.textContent = t('s2.btnSaveNew');
    btnCancelQEdit.style.display = 'none';
    qFormError.style.display = 'none';
    if (qOptionsSub) qOptionsSub.innerHTML = t('s2.optionsSub');
    if (qIsActiveInput) qIsActiveInput.checked = true;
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
    btnSaveQuestion.textContent = editingQuestionId ? t('s2.btnSaveEdit') : t('s2.btnSaveNew');
    if (qOptionsSub) {
      qOptionsSub.innerHTML = editingQuestionId ? t('s2.optionsEditLocked') : t('s2.optionsSub');
    }

    if (!editingQuestionId && currentQuestionType === 'TRUE_FALSE' && draftOptions.length === 2) {
      draftOptions[0].option_text = t('qtype.tfTrue');
      draftOptions[1].option_text = t('qtype.tfFalse');
    }
    syncQuestionTypePills();
    renderDraftOptions();
  }

  function loadQuestionIntoEditor(questionId) {
    const q = questions.find((item) => item.question_id === questionId);
    if (!q) return;

    editingQuestionId = q.question_id;
    currentQuestionType = q.question_type;
    qEditorTitle.textContent = t('s2.editorEditTitle', { id: q.question_id });
    btnSaveQuestion.textContent = t('s2.btnSaveEdit');
    btnCancelQEdit.style.display = 'inline-flex';
    qFormError.style.display = 'none';
    if (qOptionsSub) qOptionsSub.innerHTML = t('s2.optionsEditLocked');
    if (qIsActiveInput) qIsActiveInput.checked = q.is_active !== false;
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
    const isEdit = Boolean(editingQuestionId);
    document.querySelectorAll('.type-pill-btn[data-qtype]').forEach((btn) => {
      if (btn.dataset.qtype === 'MULTIPLE') return;
      btn.disabled = isEdit;
      btn.classList.toggle('active', btn.dataset.qtype === currentQuestionType);
    });
    const atLimit = currentQuestionType === 'SINGLE' && draftOptions.length >= MAX_SINGLE_OPTIONS;
    btnAddOption.style.display = isEdit || currentQuestionType === 'TRUE_FALSE' || atLimit ? 'none' : 'inline-flex';
  }

  function renderDraftOptions() {
    const isTF = currentQuestionType === 'TRUE_FALSE';
    const isEdit = Boolean(editingQuestionId);
    optionsRowsContainer.innerHTML = draftOptions
      .map((opt, idx) => {
        const checked = opt.is_correct === 1 ? 'checked' : '';
        const rowClass = opt.is_correct === 1 ? 'option-row correct' : 'option-row';
        const removeBtn =
          !isEdit && !isTF && draftOptions.length > 2
            ? `<button type="button" class="btn-ghost-icon danger btn-remove-opt" data-idx="${idx}" title="${escapeHtml(t('s2.optDelTitle'))}" style="width:28px;height:28px;">✕</button>`
            : '';
        const correctTag =
          opt.is_correct === 1
            ? `<span class="badge badge-ACTIVE" style="font-size:10px;">${escapeHtml(t('s2.optCorrectBadge'))}</span>`
            : '';

        return `
          <div class="${rowClass}">
            <input type="radio" name="correct_option_radio" ${checked} data-idx="${idx}" title="${escapeHtml(t('s2.optRadioTitle'))}" ${isEdit ? 'disabled' : ''} />
            <span class="mono ltr-inline" style="font-size:12px;color:var(--text-light);width:18px;">${idx + 1}.</span>
            <input type="text" class="opt-text-input" data-idx="${idx}" value="${escapeHtml(opt.option_text)}" placeholder="${escapeHtml(t('s2.optPlaceholder', { num: idx + 1 }))}" ${isTF || isEdit ? 'disabled' : ''} />
            ${correctTag}
            ${removeBtn}
          </div>
        `;
      })
      .join('');

    syncQuestionTypePills();

    if (isEdit) return;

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
    const isAll = selectedQuestionProgramId === 0;
    const progQs = (isAll
      ? [...questions]
      : questions.filter((q) => q.awareness_id === selectedQuestionProgramId)
    ).sort((a, b) => {
      if (isAll && a.awareness_id !== b.awareness_id) {
        return a.awareness_id - b.awareness_id;
      }
      return a.display_order - b.display_order;
    });

    qListHeading.textContent = isAll
      ? t('s2.allListHeading', { count: progQs.length })
      : t('s2.listHeading', { count: progQs.length });

    if (progQs.length === 0) {
      questionsListContainer.innerHTML = `
        <div style="padding:28px 16px;text-align:center;color:var(--text-muted);font-size:13px;">
          ${escapeHtml(t('s2.emptyList'))}
        </div>
      `;
      return;
    }

    questionsListContainer.innerHTML = progQs
      .map((q) => {
        const isSelected = editingQuestionId === q.question_id;
        const prog = programs.find((p) => p.awareness_id === q.awareness_id);
        const progTag = isAll && prog
          ? `<div style="font-size:11.5px;color:var(--primary-text);font-weight:600;margin-top:4px;">${escapeHtml(prog.title)}</div>`
          : '';
        const activeBadge = q.is_active === false
          ? `<span class="badge badge-CLOSED" style="font-size:10px;">${escapeHtml(t('s2.inactiveBadge'))}</span>`
          : '';

        return `
          <div class="q-list-item ${isSelected ? 'selected' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="mono ltr-inline" style="font-size:12px;font-weight:700;color:var(--blue-700);">Q${q.display_order}</span>
                <span class="badge badge-neutral">${escapeHtml(t(`qtype.${q.question_type}`))}</span>
                ${activeBadge}
                <span style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(t('s2.ptsUnit', { pts: q.points }))}</span>
              </div>
              <div class="action-btn-group">
                <button type="button" class="btn-ghost-icon btn-edit-q" data-qid="${q.question_id}" title="${escapeHtml(t('s2.editBtnTitle'))}" style="width:30px;height:30px;">${ICON_EDIT}</button>
                <button type="button" class="btn-ghost-icon danger btn-del-q" data-qid="${q.question_id}" title="${escapeHtml(t('s2.delBtnTitle'))}" style="width:30px;height:30px;">${ICON_DELETE}</button>
              </div>
            </div>
            ${progTag}
            <div style="font-size:13.5px;font-weight:600;color:var(--navy-900);margin-top:6px;">
              ${escapeHtml(q.question_text)}
            </div>
            <div style="font-size:11.5px;color:var(--text-light);margin-top:5px;">
              ${escapeHtml(t('s2.optionsCount', { count: q.options.length }))}
            </div>
          </div>
        `;
      })
      .join('');

    questionsListContainer.querySelectorAll('.btn-edit-q').forEach((btn) => {
      btn.addEventListener('click', () => loadQuestionIntoEditor(Number(btn.dataset.qid)));
    });

    questionsListContainer.querySelectorAll('.btn-del-q').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qid = Number(btn.dataset.qid);
        openConfirmDeleteModal(
          t('s2.confirmDeleteTitle'),
          t('s2.confirmDelete', { id: qid }),
          async () => {
            try {
              await deleteQuestionWithOptionsApi(qid);
              questions = questions.filter((item) => item.question_id !== qid);
              if (editingQuestionId === qid) resetQuestionEditor();
              renderProgramsTable();
              populateQuestionProgramDropdown();
              renderQuestionsWorkspace();
              showToast('warning', t('s2.toastDeletedTitle'), t('s2.toastDeletedMsg', { id: qid }));
            } catch (err) {
              showToast('error', 'Delete Blocked', err.message);
            }
          }
        );
      });
    });
  }

  questionProgramSelect.addEventListener('change', () => {
    selectedQuestionProgramId = Number(questionProgramSelect.value);
    const activeProg = selectedQuestionProgramId !== 0
      ? programs.find((p) => p.awareness_id === selectedQuestionProgramId)
      : null;
    questionNoQuizWarning.style.display = activeProg && activeProg.requires_quiz === 0 ? 'block' : 'none';
    resetQuestionEditor();
    getQuestionsApi();
  });

  document.querySelectorAll('.type-pill-btn[data-qtype]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled || editingQuestionId) return;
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
    if (currentQuestionType === 'TRUE_FALSE' || editingQuestionId) return;
    if (draftOptions.length >= MAX_SINGLE_OPTIONS) {
      qFormError.textContent = t('s2.errMaxOptions');
      qFormError.style.display = 'block';
      syncQuestionTypePills();
      return;
    }
    draftOptions.push({ option_text: '', is_correct: 0 });
    renderDraftOptions();
  });

  
  document.getElementById('btn-reset-question').addEventListener('click', () => {
  resetQuestionEditor();

  const editorPanel = document.querySelector('.q-editor-panel');
  if (editorPanel) {
    editorPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    // 2. Soft orange highlight flash
    editorPanel.style.transition = 'box-shadow 0.25s ease, border-color 0.25s ease';
    editorPanel.style.borderColor = '#fd7d0b';
    editorPanel.style.boxShadow = '0 0 0 3px rgba(253, 125, 11, 0.2)';
    setTimeout(() => {
      editorPanel.style.borderColor = '';
      editorPanel.style.boxShadow = '';
    }, 900);
  }

  if (qTextInput) {
    setTimeout(() => qTextInput.focus(), 120);
  }

  showToast('info', 'New Question Ready', 'Editor cleared. Enter your new question prompt.');
});

  btnCancelQEdit.addEventListener('click', resetQuestionEditor);

  document.getElementById('question-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    qFormError.style.display = 'none';

    const promptText = qTextInput.value.trim();

    if (!promptText) {
      qFormError.textContent = t('s2.errPromptReq');
      qFormError.style.display = 'block';
      return;
    }

    const pointsVal = Number(qPointsInput.value) || 1;
    const orderVal = Number(qOrderInput.value) || 1;
    const isActiveVal = qIsActiveInput ? qIsActiveInput.checked : true;

    btnSaveQuestion.disabled = true;
    try {
      if (editingQuestionId) {
        const patchBody = {
          questionText: promptText,
          points: pointsVal,
          displayOrder: orderVal,
          isActive: isActiveVal
        };
        await patchQuestionApi(editingQuestionId, patchBody);
        await getQuestionsApi();

        showToast('success', t('s2.toastUpdatedTitle'), t('s2.toastUpdatedMsg', { id: editingQuestionId }));
        resetQuestionEditor();
      } else {
        if (!selectedQuestionProgramId || selectedQuestionProgramId === 0) {
          qFormError.textContent = t('s2.errSelectProgram');
          qFormError.style.display = 'block';
          return;
        }

        const cleanedOptions = draftOptions
          .map((o) => ({ ...o, option_text: (o.option_text || '').trim() }))
          .filter((o) => o.option_text.length > 0);

        if (cleanedOptions.length < 2) {
          qFormError.textContent = t('s2.errOptionsReq');
          qFormError.style.display = 'block';
          return;
        }

        if (currentQuestionType === 'SINGLE' && cleanedOptions.length > MAX_SINGLE_OPTIONS) {
          qFormError.textContent = t('s2.errMaxOptions');
          qFormError.style.display = 'block';
          return;
        }

        const correctCount = cleanedOptions.reduce((sum, o) => sum + (o.is_correct === 1 ? 1 : 0), 0);
        if (correctCount !== 1) {
          qFormError.textContent = t('s2.errCorrectReq');
          qFormError.style.display = 'block';
          return;
        }

        const atomicApiRequest = {
          awarenessId: selectedQuestionProgramId,
          questionText: promptText,
          questionType: currentQuestionType,
          displayOrder: orderVal,
          points: pointsVal,
          isActive: isActiveVal,
          options: cleanedOptions.map((o, idx) => ({
            optionText: o.option_text,
            displayOrder: idx + 1,
            isCorrect: o.is_correct === 1,
            isActive: true
          }))
        };

        await createQuestionWithOptionsApi(atomicApiRequest);
        await getQuestionsApi();

        showToast(
          'success',
          t('s2.toastSavedTitle'),
          t('s2.toastSavedMsg', { count: cleanedOptions.length })
        );
        resetQuestionEditor();
      }
    } catch (err) {
      qFormError.textContent = err.message;
      qFormError.style.display = 'block';
    } finally {
      btnSaveQuestion.disabled = false;
    }
  });

  // ======================================================================
  // 7. SCREEN 3: AWARENESS ASSIGNMENT MANAGEMENT
  // ======================================================================
  const assignmentsTbody = document.getElementById('assignments-tbody');
  const assignSearchInput = document.getElementById('assign-search');
  const assignFilterProgram = document.getElementById('assign-filter-program');
  const assignFilterStatus = document.getElementById('assign-filter-status');
  const btnExportAssignments = document.getElementById('btn-export-assignments');

  function getFilteredAssignments() {
    const q = (assignSearchInput.value || '').trim().toLowerCase();
    const progFilter = assignFilterProgram.value || 'ALL';
    const statusFilter = assignFilterStatus.value || 'ALL';

    return assignments.filter((a) => {
      const user = IT_DB_USERS.find((u) => u.user_id === a.user_id);
      const prog = programs.find((p) => p.awareness_id === a.awareness_id);
      const matchesProg = progFilter === 'ALL' || String(a.awareness_id) === progFilter;
      const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
      const matchesQ =
        !q ||
        String(a.assignment_id).includes(q) ||
        String(a.user_id).includes(q) ||
        (user &&
          (user.full_name.toLowerCase().includes(q) ||
            user.civil_id.toLowerCase().includes(q) ||
            user.emp_code.toLowerCase().includes(q) ||
            user.department.toLowerCase().includes(q))) ||
        (prog && prog.title.toLowerCase().includes(q));
      return matchesProg && matchesStatus && matchesQ;
    });
  }

  function escapeCsvCell(val) {
    const str = String(val ?? '');
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportAssignmentsToCsv() {
    const filtered = getFilteredAssignments();
    if (filtered.length === 0) {
      showToast('warning', t('s3.toastExportEmptyTitle'), t('s3.toastExportEmptyMsg'));
      return;
    }

    const headers = [
      'Assignment ID',
      'Employee Name',
      'Civil ID',
      'Department',
      'Program Title',
      'Reason',
      'Due Date',
      'Status',
      'First Viewed At',
      'Completed At',
      'Exempted By',
      'Exempted At',
      'Exemption Reason'
    ];

    const rows = filtered.map((a) => {
      const user = IT_DB_USERS.find((u) => u.user_id === a.user_id);
      const prog = programs.find((p) => p.awareness_id === a.awareness_id);
      return [
        a.assignment_id,
        user ? user.full_name : `Unknown #${a.user_id}`,
        user ? user.civil_id || user.emp_code : '',
        user ? user.department : '',
        prog ? prog.title : `#${a.awareness_id}`,
        a.assignment_reason,
        a.due_date || '',
        a.status,
        a.first_viewed_at || '',
        a.completed_at || '',
        a.exempted_by || '',
        a.exempted_at || '',
        a.exemption_reason || ''
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().split('T')[0];
    link.href = url;
    link.download = `kpost-assignments-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast('success', t('s3.toastExportDoneTitle'), t('s3.toastExportDoneMsg', { count: filtered.length }));
  }

  if (btnExportAssignments) {
    btnExportAssignments.addEventListener('click', exportAssignmentsToCsv);
  }

  function populateAssignmentProgramFilter() {
    const current = assignFilterProgram.value || 'ALL';
    assignFilterProgram.innerHTML =
      `<option value="ALL">${escapeHtml(t('s3.allPrograms'))}</option>` +
      programs
        .map((p) => `<option value="${p.awareness_id}">${escapeHtml(p.title)} (v${escapeHtml(p.version_no)})</option>`)
        .join('');
    assignFilterProgram.value = current;
  }

  function renderAssignmentsTable() {
    const filtered = getFilteredAssignments();

    if (filtered.length === 0) {
      assignmentsTbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted);font-size:14px;">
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
          <tr data-aid="${a.assignment_id}">
            <td class="mono ltr-inline col-id-cell">#${a.assignment_id}</td>
            <td>
              <div class="cell-primary">${escapeHtml(user ? user.full_name : `${t('common.unknown')} #${a.user_id}`)}</div>
              <div class="mono cell-secondary">
                <span dir="ltr">Civil ID: ${escapeHtml(user ? user.civil_id || user.emp_code : '—')}</span>
              </div>
              <div style="font-size:12px;color:var(--text-light);">${escapeHtml(user ? user.department : '')}</div>
            </td>
            <td>
              <div style="font-weight:600;color:var(--navy-800);font-size:14px;">${escapeHtml(prog ? prog.title : `#${a.awareness_id}`)}</div>
            </td>
            <td>
              <span class="badge badge-neutral">${escapeHtml(reasonText)}</span>
            </td>
            <td class="mono ltr-inline" style="font-size:13px;font-weight:600;">${escapeHtml(a.due_date || '—')}</td>
            <td>
              <span class="badge badge-${escapeHtml(a.status)}">${escapeHtml(t(`status.${a.status}`))}</span>
            </td>
            <td style="font-size:12px;color:var(--text-muted);line-height:1.5;">
              <div>${escapeHtml(t('s3.viewedLabel'))} <span class="mono ltr-inline">${escapeHtml(formatTimestamp(a.first_viewed_at))}</span></div>
              <div>${escapeHtml(t('s3.doneLabel'))} <span class="mono ltr-inline">${escapeHtml(formatTimestamp(a.completed_at))}</span></div>
            </td>
            <td class="col-actions-cell">
              <div class="action-btn-group">
                <button type="button" class="btn-ghost-icon btn-edit-assign" data-aid="${a.assignment_id}" title="${escapeHtml(t('s3.editTitle'))}" aria-label="${escapeHtml(t('s3.editTitle'))}">${ICON_EDIT}</button>
                <button type="button" class="btn-ghost-icon danger btn-del-assign" data-aid="${a.assignment_id}" title="${escapeHtml(t('s3.delTitle'))}" aria-label="${escapeHtml(t('s3.delTitle'))}">${ICON_DELETE}</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    assignmentsTbody.querySelectorAll('tr[data-aid]').forEach((row) => {
      row.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.querySelectorAll('tr.ctx-active').forEach((r) => r.classList.remove('ctx-active'));
        row.classList.add('ctx-active');
        openAssignEditModal('view', Number(row.dataset.aid));
      });
    });

    assignmentsTbody.querySelectorAll('.btn-edit-assign').forEach((btn) => {
      btn.addEventListener('click', () => openAssignEditModal('edit', Number(btn.dataset.aid)));
    });

    assignmentsTbody.querySelectorAll('.btn-del-assign').forEach((btn) => {
      btn.addEventListener('click', () => {
        const aid = Number(btn.dataset.aid);
        openConfirmDeleteModal(
          t('s3.confirmDeleteTitle'),
          t('s3.confirmDelete', { id: aid }),
          () => deleteAssignmentApi(aid)
        );
      });
    });
  }

  assignSearchInput.addEventListener('input', renderAssignmentsTable);
  assignFilterProgram.addEventListener('change', renderAssignmentsTable);
  assignFilterStatus.addEventListener('change', renderAssignmentsTable);

  // --- Create Assignment Modal ---
  const assignCreateBackdrop = document.getElementById('assign-create-backdrop');
  const acProgramSelect = document.getElementById('ac-program');
  const acProgramPicker = document.getElementById('ac-program-picker');
  const acProgramTrigger = document.getElementById('ac-program-trigger');
  const acProgramTriggerText = document.getElementById('ac-program-trigger-text');
  const acProgramSearch = document.getElementById('ac-program-search');
  const acProgramOptions = document.getElementById('ac-program-options');
  const acUserSearch = document.getElementById('ac-user-search');
  const acUserList = document.getElementById('ac-user-list');
  const acSelectedCountLabel = document.getElementById('ac-selected-count');
  const acReasonSelect = document.getElementById('ac-reason');
  const acDueDateInput = document.getElementById('ac-due-date-input');
  const acError = document.getElementById('assign-create-error');

  let selectedUserIds = new Set();
function getAssignableProgramsPool() {
    const assignable = programs.filter((p) => p.status === 'ACTIVE');
    return assignable.length > 0 ? assignable : programs;
  }

  function closeProgramPicker() {
    if (!acProgramPicker) return;
    acProgramPicker.classList.remove('open');
    acProgramTrigger?.setAttribute('aria-expanded', 'false');
  }

  function syncProgramPickerTrigger() {
    if (!acProgramTriggerText) return;
    const selectedId = Number(acProgramSelect.value);
    const prog = programs.find((p) => p.awareness_id === selectedId);
    if (!prog) {
      acProgramTriggerText.className = 'cs-placeholder';
      acProgramTriggerText.textContent = 'Select an awareness program...';
      return;
    }
    acProgramTriggerText.className = '';
    acProgramTriggerText.innerHTML = `<strong>${escapeHtml(prog.title)}</strong> <span class="cs-badge-ver" style="margin-inline-start:6px;">v${escapeHtml(prog.version_no)}</span> <span class="cs-badge-sla" style="margin-inline-start:4px;">SLA: ${prog.due_days}d</span>`;
  }

  function renderProgramPickerOptions() {
    if (!acProgramOptions) return;
    const q = (acProgramSearch?.value || '').trim().toLowerCase();
    const selectedId = Number(acProgramSelect.value);
    const pool = getAssignableProgramsPool();

    const filtered = pool.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        String(p.version_no).toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
      acProgramOptions.innerHTML = `<div class="cs-empty">No matching programs found.</div>`;
      return;
    }

    acProgramOptions.innerHTML = filtered
      .map((p) => {
        const isSelected = p.awareness_id === selectedId;
        return `
          <div class="cs-option-item ${isSelected ? 'selected' : ''}" data-pid="${p.awareness_id}" role="option" aria-selected="${isSelected}">
            <span class="cs-opt-title">${escapeHtml(p.title)}</span>
            <span class="cs-opt-meta">
              <span class="cs-badge-ver">v${escapeHtml(p.version_no)}</span>
              <span class="cs-badge-sla">SLA: ${p.due_days}d</span>
            </span>
          </div>
        `;
      })
      .join('');

    acProgramOptions.querySelectorAll('.cs-option-item').forEach((item) => {
      item.addEventListener('click', () => {
        acProgramSelect.value = item.dataset.pid;
        acProgramSelect.dispatchEvent(new Event('change'));
        syncProgramPickerTrigger();
        renderProgramPickerOptions();
        closeProgramPicker();
      });
    });
  }

  if (acProgramTrigger) {
    acProgramTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = acProgramPicker.classList.toggle('open');
      acProgramTrigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) {
        if (acProgramSearch) acProgramSearch.value = '';
        renderProgramPickerOptions();
        setTimeout(() => acProgramSearch?.focus(), 20);
      }
    });
  }

  if (acProgramSearch) {
    let activeProgramIdx = -1;

  function highlightProgramOption(index) {
    if (!acProgramOptions) return;
    const items = Array.from(acProgramOptions.querySelectorAll('.cs-option-item'));
    if (items.length === 0) return;

    items.forEach((el) => el.classList.remove('active-key'));
    activeProgramIdx = (index + items.length) % items.length;
    const target = items[activeProgramIdx];
    target.classList.add('active-key');
    target.scrollIntoView({ block: 'nearest' });
  }

    acProgramSearch.addEventListener('input', () => {
      activeProgramIdx = -1;
      renderProgramPickerOptions();
    });

    acProgramSearch.addEventListener('click', (e) => e.stopPropagation());

    acProgramSearch.addEventListener('keydown', (e) => {
      const items = acProgramOptions ? acProgramOptions.querySelectorAll('.cs-option-item') : [];
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (items.length > 0) highlightProgramOption(activeProgramIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (items.length > 0) highlightProgramOption(activeProgramIdx - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeProgramIdx >= 0 && items[activeProgramIdx]) {
          items[activeProgramIdx].click();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeProgramPicker();
        acProgramTrigger?.focus();
      }
    });
  }
 

  document.addEventListener('click', (e) => {
    if (acProgramPicker && !acProgramPicker.contains(e.target)) {
      closeProgramPicker();
    }
  });

  function getUserUniqueKey(u) {
    return String(u.civil_id || u.emp_code || u.user_id).trim();
  }

  function renderUserChecklist() {
    if (!acUserList) return;
    const q = (acUserSearch?.value || '').trim().toLowerCase();

    // Remove duplicate employees (unique by civil_id / emp_code / user_id)
    const seen = new Set();
    const uniqueUsers = IT_DB_USERS.filter((u) => {
      const key = getUserUniqueKey(u);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const filteredUsers = uniqueUsers.filter(
      (u) =>
        !q ||
        u.full_name.toLowerCase().includes(q) ||
        u.civil_id.toLowerCase().includes(q) ||
        u.emp_code.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        String(u.user_id).includes(q)
    );

    if (acSelectedCountLabel) {
      acSelectedCountLabel.textContent = t('ac.selectedCount', { count: selectedUserIds.size });
    }

    if (filteredUsers.length === 0) {
      acUserList.innerHTML = `<div style="padding:12px;text-align:center;color:var(--text-muted);font-size:13px;">No matching employees found.</div>`;
      return;
    }

    acUserList.innerHTML = filteredUsers
      .map((u) => {
        const key = getUserUniqueKey(u);
        const isChecked = selectedUserIds.has(key);
        return `
          <label class="user-check-row ${isChecked ? 'checked' : ''}">
            <div style="display:flex;align-items:center;gap:8px;">
              <input type="checkbox" value="${escapeHtml(key)}" ${isChecked ? 'checked' : ''} />
              <div>
                <div style="font-weight:600;color:var(--navy-900);font-size:13.5px;">${escapeHtml(u.full_name)}</div>
                <div style="font-size:12px;color:var(--text-muted);">
                  ${escapeHtml(u.department)} • <span dir="ltr">Civil ID: ${escapeHtml(u.civil_id || u.emp_code)}</span>
                </div>
              </div>
            </div>
          </label>
        `;
      })
      .join('');

    acUserList.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const key = cb.value;
        if (cb.checked) selectedUserIds.add(key);
        else selectedUserIds.delete(key);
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
    if (acUserSearch) acUserSearch.value = '';
    acReasonSelect.value = 'ANNUAL';
    acError.style.display = 'none';

    const assignablePrograms = programs.filter((p) => p.status === 'ACTIVE');
    const pool = assignablePrograms.length > 0 ? assignablePrograms : programs;

    acProgramSelect.innerHTML = pool
      .map((p) => `<option value="${p.awareness_id}">${escapeHtml(t('ac.progSlaOpt', { title: p.title, version: p.version_no, days: p.due_days }))}</option>`)
      .join('');

    updateAcDueDateFromProgram();
    syncProgramPickerTrigger();
    renderProgramPickerOptions();
    closeProgramPicker();
    renderUserChecklist();
    assignCreateBackdrop.classList.add('open');

    await getUsersApi();
    renderUserChecklist();
  }

  document.getElementById('btn-open-assign-modal').addEventListener('click', openAssignCreateModal);
  document.getElementById('btn-close-assign-create').addEventListener('click', () => assignCreateBackdrop.classList.remove('open'));
  document.getElementById('btn-cancel-assign-create').addEventListener('click', () => assignCreateBackdrop.classList.remove('open'));
  acProgramSelect.addEventListener('change', updateAcDueDateFromProgram);
  if (acUserSearch) {
    acUserSearch.addEventListener('input', renderUserChecklist);
  }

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

    const userIdsArr = Array.from(selectedUserIds)
      .map((key) => {
        const match = IT_DB_USERS.find((u) => getUserUniqueKey(u) === key);
        return match ? match.user_id : Number(key);
      })
      .filter((id) => Number.isFinite(id) && id > 0);

    if (userIdsArr.length === 0) {
      acError.textContent = 'Could not resolve valid employee ID(s) for the selected user(s).';
      acError.style.display = 'block';
      return;
    }

    const nowIso = new Date().toISOString();
    const submitBtn = document.getElementById('btn-submit-assign-create');
    submitBtn.disabled = true;

    try {
      await createAssignmentsApi(awarenessId, userIdsArr, reason, dueDate, nowIso);
      await getAssignmentsApi();
      renderAssignmentsTable();
      assignCreateBackdrop.classList.remove('open');
      showToast('success', t('ac.toastCreatedTitle', { count: userIdsArr.length }), t('ac.toastCreatedMsg'));
    } catch (err) {
      acError.textContent = err.message;
      acError.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
    }
  });

  // --- View / Edit (Exempt) Assignment Modal ---
  const assignEditBackdrop = document.getElementById('assign-edit-backdrop');
  const assignEditTitle = document.getElementById('assign-edit-title');
  const aeStatusBadge = document.getElementById('ae-status-badge');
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

    btnAeSwitchEdit.style.display = mode === 'view' ? 'inline-flex' : 'none';
    btnSaveAssignEdit.style.display = mode === 'view' ? 'none' : 'inline-flex';
    btnCancelAssignEdit.textContent = mode === 'view' ? t('common.close') : t('common.cancel');

    document.getElementById('ae-emp-name').textContent = user ? user.full_name : `${t('common.unknown')} #${a.user_id}`;
    document.getElementById('ae-emp-meta').textContent = `Civil ID: ${user ? user.civil_id || user.emp_code : '—'}`;
    document.getElementById('ae-prog-title').textContent = prog ? prog.title : `#${a.awareness_id}`;
    const reasonKey = `reason.${a.assignment_reason}`;
    const reasonText = I18N.en[reasonKey] ? t(reasonKey) : a.assignment_reason;
    document.getElementById('ae-prog-meta').textContent = t('ae.reasonDueMeta', { reason: reasonText, due: a.due_date || '—' });

    document.getElementById('ae-ro-viewed').textContent = formatTimestamp(a.first_viewed_at);
    document.getElementById('ae-ro-completed').textContent = formatTimestamp(a.completed_at);
    document.getElementById('ae-ro-exempted-by').textContent = a.exempted_by || '—';
    document.getElementById('ae-ro-exempted-at').textContent = formatTimestamp(a.exempted_at);

    aeReasonSelect.value = a.assignment_reason || 'ANNUAL';
    aeReasonSelect.disabled = mode === 'view';

    aeStatusSelect.value = a.status;
    aeStatusSelect.disabled = mode === 'view';
    aeExemptionReason.value = a.exemption_reason || '';
    aeExemptionReason.disabled = mode === 'view';

    syncExemptionBoxVisibility();
    assignEditBackdrop.classList.add('open');
  }

  document.getElementById('btn-close-assign-edit').addEventListener('click', () => {
    assignEditBackdrop.classList.remove('open');
    document.querySelectorAll('tr.ctx-active').forEach((r) => r.classList.remove('ctx-active'));
  });
  btnCancelAssignEdit.addEventListener('click', () => {
    assignEditBackdrop.classList.remove('open');
    document.querySelectorAll('tr.ctx-active').forEach((r) => r.classList.remove('ctx-active'));
  });
  btnAeSwitchEdit.addEventListener('click', () => openAssignEditModal('edit', editingAssignmentId));
  aeStatusSelect.addEventListener('change', syncExemptionBoxVisibility);

  btnSaveAssignEdit.addEventListener('click', async () => {
    aeError.style.display = 'none';
    const nextReason = aeReasonSelect.value;
    const nextStatus = aeStatusSelect.value;
    const reason = aeExemptionReason.value.trim();

    if (nextStatus === 'COMPLETED') {
      aeError.textContent = t('ae.errCompletedForbidden');
      aeError.style.display = 'block';
      return;
    }

    if (nextStatus === 'EXEMPTED' && !reason) {
      aeError.textContent = t('ae.errExemptionReq');
      aeError.style.display = 'block';
      return;
    }

    const existing = assignments.find((a) => a.assignment_id === editingAssignmentId);
    if (!existing) return;

    const updatedRecord = {
      ...existing,
      assignment_reason: nextReason,
      status: nextStatus,
      exemption_reason: nextStatus === 'EXEMPTED' ? reason : null,
      exempted_by: nextStatus === 'EXEMPTED' ? CURRENT_ADMIN.email : null,
      exempted_at: nextStatus === 'EXEMPTED' ? new Date().toISOString() : null
    };

    btnSaveAssignEdit.disabled = true;
    try {
      if (nextStatus === 'EXEMPTED') {
        await exemptAssignmentApi(editingAssignmentId, reason, updatedRecord);
      } else {
        await patchAssignmentApi(editingAssignmentId, updatedRecord);
      }

      await getAssignmentsApi();
      renderAssignmentsTable();
      assignEditBackdrop.classList.remove('open');
      showToast('success', t('ae.toastUpdatedTitle', { id: editingAssignmentId }), t('ae.toastUpdatedMsg', { status: t(`status.${nextStatus}`) }));
    } catch (err) {
      aeError.textContent = err.message;
      aeError.style.display = 'block';
    } finally {
      btnSaveAssignEdit.disabled = false;
    }
  });

  // ======================================================================
  // 8. LANGUAGE SWITCHER & LOGOUT
  // ======================================================================
  document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang, true));
  });

  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', clearSessionAndRedirect);
  }

  // ======================================================================
  // 9. INITIALIZATION
  // ======================================================================
  if (REQUIRE_LOGIN_REDIRECT && !resolveToken()) {
    clearSessionAndRedirect();
    return;
  }

  try {
    const storedEmail = CURRENT_ADMIN.email;
    const topbarEmailEl = document.getElementById('topbar-admin-email');
    if (storedEmail && topbarEmailEl) {
      topbarEmailEl.textContent = storedEmail;
    }
  } catch (_) {}

  let initialLang = 'en';
  try {
    const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
    if (savedLang === 'ar' || savedLang === 'en') initialLang = savedLang;
  } catch (_) {}

  setLanguage(initialLang, false);
  renderProgramsTable();
  populateQuestionProgramDropdown();
  resetQuestionEditor();
  populateAssignmentProgramFilter();
  renderAssignmentsTable();

  (async function bootstrapConsole() {
    await Promise.all([
      getProgramsApi(),
      getQuestionsApi(),
      getUsersApi()
    ]);
    await getAssignmentsApi();
  })();
})();