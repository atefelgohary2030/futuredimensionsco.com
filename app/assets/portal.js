/* Future Dimensions Client Portal — V8
   Single-page app on Supabase (auth, database with row level security, private storage, edge functions). */
(function () {
  'use strict';

  // ---------------------------------------------------------------- config
  const CFG = {
    version: 'V8-2026-12',
    url: 'https://mifottrhqimqzojiyytq.supabase.co',
    anon: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1pZm90dHJocWltcXpvaml5eXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkxOTQ1MzYsImV4cCI6MjA4NDc3MDUzNn0.g3LM3aYvCmZNy3hUShebv5T2evAwgMeNKr4wT3eXZS8',
    adminFn: 'admin-access',
    notifyFn: 'notify',
    docBucket: 'Documents',
    invBucket: 'Invoices',
    email: 'info@futuredimensionsco.com',
    callNumber: '+20 100 193 8264',
    waNumber: '201500225578',
    site: 'https://www.futuredimensionsco.com/',
    idleMinutes: 30,
    maxUploadMB: 25,
  };

  // ---------------------------------------------------------------- helpers
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const AR = () => state.lang === 'ar';
  const loc = () => (AR() ? 'ar-EG-u-nu-latn' : 'en-GB');
  const fmtDate = (d) => { if (!d) return '—'; try { return new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d)); } catch (e) { return String(d).slice(0, 10); } };
  const fmtDateTime = (d) => { if (!d) return '—'; try { return new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(d)); } catch (e) { return String(d); } };
  const fmtMoney = (n, cur = 'EGP') => { try { return new Intl.NumberFormat(loc(), { style: 'currency', currency: cur || 'EGP', maximumFractionDigits: 2 }).format(Number(n || 0)); } catch (e) { return Number(n || 0).toLocaleString('en') + ' ' + cur; } };
  const fmtNum = (n) => Number(n || 0).toLocaleString('en');
  const relTime = (d) => {
    if (!d) return ''; const diff = (Date.now() - new Date(d).getTime()) / 1000;
    try { const rtf = new Intl.RelativeTimeFormat(loc(), { numeric: 'auto' });
      if (diff < 60) return rtf.format(0, 'second');
      if (diff < 3600) return rtf.format(-Math.round(diff / 60), 'minute');
      if (diff < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
      if (diff < 86400 * 30) return rtf.format(-Math.round(diff / 86400), 'day');
    } catch (e) {}
    return fmtDate(d);
  };
  const initials = (s) => String(s || '').replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'FD';
  const pick = (x, base) => (AR() ? (x[base + '_ar'] || x[base + '_en']) : (x[base + '_en'] || x[base + '_ar'])) || x[base] || '';
  const nameOf = (x) => pick(x, 'name') || pick(x, 'title') || x.invoice_no || '—';
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  // ---------------------------------------------------------------- icons
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    projects: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5"/><path d="M7 14h4M7 17h7"/>',
    docs: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    invoice: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    support: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 11h.01M12 11h.01M15 11h.01"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    inbox: '<path d="M4 13l2-8h12l2 8"/><path d="M4 13v6h16v-6h-5l-1 2h-4l-1-2z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>',
    upload: '<path d="M12 20V9M7 14l5-5 5 5"/><path d="M5 4h14"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    chat: '<path d="M4 5h16v11H8l-4 4z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    send: '<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4"/>',
    install: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 7v7M9 11l3 3 3-3"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  };
  const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

  // ---------------------------------------------------------------- texts
  const TX = {
    brand: ['شركة أبعاد المستقبل', 'Future Dimensions'], brandSub: ['للاستشارات وحلول الأعمال', 'for Consulting & Business Solutions'],
    portal: ['بوابة العملاء', 'Client Portal'],
    authTitle1: ['مساحة عمل', 'Your secure'], authTitle2: ['آمنة لمشروعك', 'project workspace'],
    authLead: ['تابع مشاريعك، وتبادل المستندات، وراجع الفواتير، وتواصل مع فريقنا من مكان واحد.', 'Follow your projects, exchange documents, review invoices and reach our team, all in one place.'],
    pt1: ['متابعة لحظية للمشروع', 'Live project tracking'], pt1s: ['مراحل التنفيذ ونسب الإنجاز والخطوة القادمة.', 'Stages, progress and the next milestone.'],
    pt2: ['تبادل آمن للمستندات', 'Secure document exchange'], pt2s: ['ملفاتك خاصة بك ولا يطّلع عليها غيرك وفريقنا.', 'Your files are private to you and our team.'],
    pt3: ['تواصل مباشر مع الفريق', 'Direct line to our team'], pt3s: ['طلبات الدعم والاجتماعات والردود في مكان واحد.', 'Support requests, meetings and replies in one place.'],
    signInTitle: ['تسجيل الدخول', 'Sign in'], signInSub: ['أدخل بيانات حسابك للدخول إلى البوابة.', 'Enter your account details to access the portal.'],
    email: ['البريد الإلكتروني', 'Email'], password: ['كلمة المرور', 'Password'], signIn: ['دخول', 'Sign in'],
    forgot: ['نسيت كلمة المرور؟', 'Forgot password?'], useLink: ['الدخول برابط على البريد', 'Email me a sign-in link'],
    noAccount: ['ليس لديك حساب؟', 'No account yet?'], requestAccess: ['اطلب صلاحية دخول', 'Request access'],
    linkSent: ['أرسلنا رابط الدخول إلى بريدك. افتح الرسالة من نفس الجهاز.', 'We sent a sign-in link to your email. Open it on this device.'],
    resetSent: ['أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك.', 'We sent a password reset link to your email.'],
    enterEmail: ['اكتب بريدك الإلكتروني أولًا', 'Enter your email first'], enterBoth: ['اكتب البريد وكلمة المرور', 'Enter your email and password'],
    badLogin: ['البريد أو كلمة المرور غير صحيحة', 'Incorrect email or password'],
    privacy: ['الخصوصية', 'Privacy'], terms: ['الشروط', 'Terms'], website: ['موقع الشركة', 'Company website'],
    mfaTitle: ['التحقق بخطوتين', 'Two-step verification'], mfaSub: ['اكتب الرمز المكوّن من 6 أرقام من تطبيق المصادقة.', 'Enter the 6-digit code from your authenticator app.'],
    verify: ['تحقق', 'Verify'], badCode: ['الرمز غير صحيح، حاول مرة أخرى', 'Incorrect code, please try again'], signOut: ['تسجيل الخروج', 'Sign out'],
    setPassTitle: ['اختر كلمة مرور', 'Choose a password'], setPassSub: ['اختر كلمة مرور قوية لحسابك (8 أحرف على الأقل).', 'Choose a strong password for your account (at least 8 characters).'],
    newPassword: ['كلمة المرور الجديدة', 'New password'], confirmPassword: ['تأكيد كلمة المرور', 'Confirm password'], savePassword: ['حفظ كلمة المرور', 'Save password'],
    passShort: ['كلمة المرور يجب أن تكون 8 أحرف على الأقل', 'Password must be at least 8 characters'], passMismatch: ['كلمتا المرور غير متطابقتين', 'Passwords do not match'], passSaved: ['تم حفظ كلمة المرور', 'Password saved'],
    dashboard: ['الرئيسية', 'Home'], overview: ['نظرة عامة', 'Overview'], projects: ['المشاريع', 'Projects'], documents: ['المستندات', 'Documents'], invoices: ['الفواتير', 'Invoices'],
    support: ['الدعم', 'Support'], meetings: ['الاجتماعات', 'Meetings'], resources: ['المكتبة', 'Library'], account: ['الحساب', 'Account'], more: ['المزيد', 'More'],
    requests: ['طلبات الدخول', 'Access requests'], clients: ['العملاء', 'Clients'], admin: ['الإدارة', 'Administration'], workspace: ['مساحة العمل', 'Workspace'],
    hello: ['مرحبًا', 'Welcome'], dashSub: ['هذه آخر المستجدات على مشاريعك معنا.', 'Here are the latest updates on your work with us.'],
    adminDashSub: ['ملخص نشاط البوابة والطلبات التي تحتاج متابعة.', 'Portal activity and items that need your attention.'],
    activeProjects: ['مشاريع جارية', 'Active projects'], docsReview: ['مستندات قيد المراجعة', 'Documents in review'], openTickets: ['طلبات دعم مفتوحة', 'Open requests'], dueInvoices: ['فواتير مستحقة', 'Invoices due'],
    pendingRequests: ['طلبات دخول جديدة', 'New access requests'], meetingRequests: ['طلبات اجتماع', 'Meeting requests'], totalClients: ['العملاء', 'Clients'],
    projectProgress: ['تقدّم المشاريع', 'Project progress'], recentActivity: ['آخر التحديثات', 'Recent updates'], upcoming: ['الاجتماع القادم', 'Next meeting'],
    quick: ['إجراءات سريعة', 'Quick actions'], viewAll: ['عرض الكل', 'View all'],
    welcomeNew: ['تم تفعيل حسابك بنجاح', 'Your account is ready'], welcomeNewSub: ['سيضيف فريقنا مشروعك ومستنداتك هنا قريبًا. يمكنك في أي وقت طلب اجتماع أو فتح طلب دعم.', 'Our team will add your project and documents here shortly. You can request a meeting or open a support request at any time.'],
    progress: ['نسبة الإنجاز', 'Progress'], stage: ['المرحلة', 'Stage'], owner: ['المسؤول', 'Lead'], updated: ['آخر تحديث', 'Updated'], next: ['الخطوة القادمة', 'Next milestone'], client: ['العميل', 'Client'],
    diagnose: ['التشخيص', 'Diagnose'], design: ['التصميم', 'Design'], deliver: ['التنفيذ', 'Deliver'], confirmation: ['التأكيد', 'Confirm'],
    projectsSub: ['مراحل كل مشروع وفق منهجية شركة أبعاد المستقبل.', 'Every project follows our four-stage methodology.'],
    uploadDoc: ['رفع مستند', 'Upload a document'], uploadSub: ['شارك معنا المستندات المطلوبة للمشروع.', 'Share the documents your project needs.'],
    docName: ['اسم المستند', 'Document name'], docType: ['النوع', 'Type'], chooseFile: ['اختر ملفًا أو اسحبه هنا', 'Choose a file or drop it here'], fileTypes: ['PDF أو Word أو Excel أو صورة، حتى 25 ميجابايت', 'PDF, Word, Excel or image, up to 25 MB'],
    upload: ['رفع', 'Upload'], uploading: ['جارٍ الرفع…', 'Uploading…'], uploaded: ['تم رفع المستند', 'Document uploaded'], fileTooBig: ['حجم الملف أكبر من 25 ميجابايت', 'File is larger than 25 MB'], pickFile: ['اختر ملفًا أولًا', 'Choose a file first'],
    allTypes: ['الكل', 'All'], finance: ['مالي', 'Financial'], zakat: ['زكاة وضرائب', 'Zakat & tax'], governance: ['حوكمة', 'Governance'], strategy: ['استراتيجية', 'Strategy'], operations: ['تشغيل', 'Operations'], hr: ['موارد بشرية', 'HR'], legal: ['قانوني', 'Legal'], other: ['أخرى', 'Other'],
    fromTeam: ['من فريقنا', 'From our team'], fromYou: ['منك', 'From you'], fromClient: ['من العميل', 'From client'],
    download: ['تحميل', 'Download'], open: ['فتح', 'Open'], noFile: ['لا يوجد ملف مرفق بهذا السجل', 'No file is attached to this record'],
    invoicesSub: ['فواتيرك وحالة السداد.', 'Your invoices and payment status.'], outstanding: ['المستحق', 'Outstanding'], paidTotal: ['المدفوع', 'Paid'], invoiceNo: ['رقم الفاتورة', 'Invoice no.'], amount: ['المبلغ', 'Amount'], dueDate: ['تاريخ الاستحقاق', 'Due date'],
    askFinance: ['استفسار عن فاتورة', 'Ask about an invoice'],
    supportSub: ['افتح طلبًا وتابع الردود من فريقنا.', 'Open a request and follow our team’s replies.'], newTicket: ['طلب دعم جديد', 'New support request'], subject: ['الموضوع', 'Subject'], priority: ['الأولوية', 'Priority'], message: ['الرسالة', 'Message'], send: ['إرسال', 'Send'],
    low: ['عادية', 'Normal'], medium: ['متوسطة', 'Medium'], high: ['عاجلة', 'Urgent'], ticketSent: ['تم إرسال طلبك وسيرد فريقنا قريبًا', 'Your request was sent; our team will reply soon'],
    conversation: ['المحادثة', 'Conversation'], writeReply: ['اكتب ردك…', 'Write a reply…'], reply: ['رد', 'Reply'], team: ['فريق أبعاد المستقبل', 'Future Dimensions team'], you: ['أنت', 'You'],
    closeTicket: ['إغلاق الطلب', 'Close request'], reopen: ['إعادة فتح', 'Reopen'],
    meetingsSub: ['اطلب اجتماعًا وتابع المواعيد المؤكدة.', 'Request a meeting and follow confirmed times.'], requestMeeting: ['طلب اجتماع', 'Request a meeting'], meetingTitle: ['موضوع الاجتماع', 'Topic'], preferredTime: ['الموعد المقترح', 'Preferred time'], notes: ['ملاحظات', 'Notes'],
    meetingSent: ['تم إرسال طلب الاجتماع وسنؤكد الموعد قريبًا', 'Meeting request sent; we will confirm the time shortly'], join: ['انضمام', 'Join'], addCal: ['أضف للتقويم', 'Add to calendar'], google: ['تقويم Google', 'Google Calendar'],
    upcomingMeetings: ['القادمة', 'Upcoming'], pastMeetings: ['السابقة', 'Past'], ksa: ['بتوقيت جهازك', 'your local time'],
    resourcesSub: ['أدلة عملية من خدمات ومنهجية شركة أبعاد المستقبل.', 'Practical guides from our services and methodology.'], copy: ['نسخ', 'Copy'], copied: ['تم النسخ', 'Copied'],
    accountSub: ['بيانات الحساب والأمان.', 'Your profile and security.'], profile: ['الملف الشخصي', 'Profile'], company: ['الشركة', 'Company'], role: ['نوع الحساب', 'Account type'], roleClient: ['عميل', 'Client'], roleAdmin: ['مدير البوابة', 'Portal administrator'],
    security: ['الأمان', 'Security'], twoStep: ['التحقق بخطوتين', 'Two-step verification'], twoStepOn: ['مفعّل', 'On'], twoStepOff: ['غير مفعّل', 'Off'],
    twoStepDesc: ['طبقة حماية إضافية: عند الدخول نطلب رمزًا من تطبيق مثل Google Authenticator.', 'An extra layer of protection: we ask for a code from an app such as Google Authenticator when you sign in.'],
    enable: ['تفعيل', 'Turn on'], disable: ['إيقاف', 'Turn off'], scanQr: ['امسح الرمز بتطبيق المصادقة ثم اكتب الرمز الظاهر فيه.', 'Scan the code with your authenticator app, then enter the code it shows.'],
    secretKey: ['أو أدخل هذا المفتاح يدويًا', 'Or enter this key manually'], twoStepEnabled: ['تم تفعيل التحقق بخطوتين', 'Two-step verification is on'], twoStepDisabled: ['تم إيقاف التحقق بخطوتين', 'Two-step verification is off'],
    changePassword: ['تغيير كلمة المرور', 'Change password'], language: ['اللغة', 'Language'], installApp: ['تثبيت التطبيق', 'Install the app'], installHow: ['على أندرويد: اضغط «تثبيت» أو من قائمة Chrome اختر «تثبيت التطبيق». على آيفون: افتح الرابط في Safari ثم «مشاركة» ثم «إضافة إلى الشاشة الرئيسية».', 'Android: tap Install, or choose “Install app” from the Chrome menu. iPhone: open the link in Safari, tap Share, then “Add to Home Screen”.'],
    contactUs: ['تواصل معنا', 'Contact us'], call: ['اتصال', 'Call'], whatsapp: ['واتساب', 'WhatsApp'],
    idleOut: ['تم تسجيل خروجك تلقائيًا بعد فترة من عدم الاستخدام', 'You were signed out after a period of inactivity'],
    adminTip2fa: ['ننصح بشدة بتفعيل التحقق بخطوتين لحساب الإدارة.', 'We strongly recommend turning on two-step verification for the admin account.'],
    reqCompany: ['اسم الشركة', 'Company name'], reqContact: ['اسم مسؤول التواصل', 'Contact person'], reqPhone: ['رقم الهاتف', 'Phone'], reqService: ['الخدمة المطلوبة', 'Service'], reqMessage: ['نبذة عن المطلوب', 'What do you need?'],
    reqSent: ['تم إرسال طلبك. سيراجعه فريقنا ويتواصل معك عبر البريد.', 'Request sent. Our team will review it and contact you by email.'], reqWait: ['تم إرسال طلب قبل قليل، حاول بعد دقيقة', 'A request was just sent; please try again in a minute'],
    reqFill: ['اكتب اسم الشركة واسم مسؤول التواصل والبريد', 'Enter the company, contact name and email'],
    svcFinancial: ['استشارات مالية', 'Financial advisory'], svcZakat: ['الزكاة والضرائب', 'Zakat & tax'], svcActuarial: ['التقييم الاكتواري', 'Actuarial valuation'], svcGov: ['الحوكمة والتشغيل', 'Governance & operations'], svcGrowth: ['استراتيجيات النمو', 'Growth strategy'],
    statusNew: ['جديد', 'New'], status: ['الحالة', 'Status'], date: ['التاريخ', 'Date'], name: ['الاسم', 'Name'], type: ['النوع', 'Type'], actions: ['إجراءات', 'Actions'],
    save: ['حفظ', 'Save'], cancel: ['إلغاء', 'Cancel'], delete: ['حذف', 'Delete'], edit: ['تعديل', 'Edit'], add: ['إضافة', 'Add'], close: ['إغلاق', 'Close'], saved: ['تم الحفظ', 'Saved'], deleted: ['تم الحذف', 'Deleted'],
    confirmDelete: ['هل تريد الحذف؟ لا يمكن التراجع عن هذه العملية.', 'Delete this item? This cannot be undone.'], failed: ['تعذّر تنفيذ الطلب، حاول مرة أخرى', 'Something went wrong, please try again'],
    nothing: ['لا توجد بيانات بعد', 'Nothing here yet'], nothingProjects: ['لم تتم إضافة مشاريع بعد', 'No projects yet'], nothingDocs: ['لا توجد مستندات بعد', 'No documents yet'], nothingInv: ['لا توجد فواتير', 'No invoices'], nothingTickets: ['لا توجد طلبات دعم', 'No support requests'], nothingMeetings: ['لا توجد اجتماعات', 'No meetings'],
    nothingSub: ['ستظهر هنا فور إضافتها.', 'They will appear here as soon as they are added.'],
    allClients: ['كل العملاء', 'All clients'], selectClient: ['اختر العميل', 'Select a client'], addProject: ['مشروع جديد', 'New project'], shareDoc: ['مشاركة مستند', 'Share a document'], addInvoice: ['فاتورة جديدة', 'New invoice'], scheduleMeeting: ['جدولة اجتماع', 'Schedule a meeting'],
    nameAr: ['الاسم بالعربي', 'Arabic name'], nameEn: ['الاسم بالإنجليزي', 'English name'], file: ['الملف', 'File'], optional: ['اختياري', 'optional'],
    meetingLink: ['رابط الاجتماع', 'Meeting link'], duration: ['المدة (دقيقة)', 'Duration (min)'], confirmMeeting: ['تأكيد الموعد', 'Confirm'], markDone: ['تم الاجتماع', 'Mark completed'],
    markPaid: ['تسجيل كمدفوعة', 'Mark as paid'], currency: ['العملة', 'Currency'],
    activate: ['اعتماد وإرسال دعوة', 'Approve & invite'], reject: ['رفض', 'Reject'], invite: ['إرسال دعوة دخول', 'Send invitation'], copyInvite: ['نسخ رسالة الدعوة', 'Copy invitation text'], addClient: ['عميل جديد', 'New client'], contact: ['مسؤول التواصل', 'Contact'], phone: ['الهاتف', 'Phone'],
    inviteSent: ['تم إرسال الدعوة إلى بريد العميل', 'Invitation sent to the client’s email'], inviteLink: ['رابط الدعوة (أرسله للعميل إذا لم تصله الرسالة)', 'Invitation link (send it to the client if the email does not arrive)'],
    linked: ['مفعّل', 'Active'], notLinked: ['لم يُفعّل بعد', 'Not activated'], requestFrom: ['طلب من', 'Request from'], service: ['الخدمة', 'Service'],
    s_new: ['جديد', 'New'], s_in_progress: ['قيد التنفيذ', 'In progress'], s_waiting_client: ['بانتظار العميل', 'Waiting for you'], s_completed: ['مكتمل', 'Completed'], s_on_hold: ['متوقف مؤقتًا', 'On hold'],
    s_under_review: ['قيد المراجعة', 'In review'], s_approved: ['معتمد', 'Approved'], s_needs_update: ['يحتاج تعديل', 'Needs update'], s_final: ['نهائي', 'Final'],
    s_unpaid: ['غير مدفوعة', 'Unpaid'], s_paid: ['مدفوعة', 'Paid'], s_overdue: ['متأخرة', 'Overdue'], s_cancelled: ['ملغاة', 'Cancelled'],
    s_open: ['مفتوح', 'Open'], s_closed: ['مغلق', 'Closed'], s_answered: ['تم الرد', 'Answered'],
    s_pending: ['بانتظار التأكيد', 'Awaiting confirmation'], s_scheduled: ['مؤكد', 'Confirmed'], s_rejected: ['مرفوض', 'Rejected'], s_active: ['نشط', 'Active'], s_inactive: ['غير نشط', 'Inactive'],
    a_documents: ['مستند جديد', 'New document'], a_invoices: ['فاتورة جديدة', 'New invoice'], a_tickets: ['طلب دعم جديد', 'New support request'], a_meetings: ['اجتماع', 'Meeting'], a_projects: ['مشروع جديد', 'New project'], a_projects_updated: ['تحديث مشروع', 'Project update'], a_ticket_reply_team: ['رد من فريقنا', 'Reply from our team'], a_ticket_reply_client: ['رد من العميل', 'Client reply'],
    offline: ['أنت غير متصل بالإنترنت. سيتم تحديث البيانات عند عودة الاتصال.', 'You are offline. Data will refresh when you are back online.'],
    refresh: ['تحديث', 'Refresh'], invitationText: ['', ''],
  };
  const t = (k) => (TX[k] ? TX[k][AR() ? 0 : 1] : k);
  const st = (s) => (TX['s_' + String(s || '').toLowerCase()] ? t('s_' + String(s).toLowerCase()) : (s || '—'));
  const BADGE = { new: 'gold', in_progress: 'blue', waiting_client: 'amber', completed: 'green', on_hold: 'plain', under_review: 'amber', approved: 'green', needs_update: 'red', final: 'green', unpaid: 'amber', paid: 'green', overdue: 'red', cancelled: 'plain', open: 'amber', answered: 'blue', closed: 'green', pending: 'amber', scheduled: 'green', rejected: 'red', active: 'green', inactive: 'plain', high: 'red', medium: 'amber', low: 'plain' };
  const badge = (s, label) => `<span class="badge ${BADGE[String(s || '').toLowerCase()] || 'plain'}">${esc(label || st(s))}</span>`;
  const DOC_TYPES = ['finance', 'zakat', 'governance', 'strategy', 'operations', 'hr', 'legal', 'other'];
  const STAGES = ['diagnose', 'design', 'deliver', 'confirmation'];

  // ---------------------------------------------------------------- state
  const initialLang = (() => { try { const s = localStorage.getItem('fd_portal_lang'); if (s) return s; } catch (e) {} return /^ar/i.test(navigator.language || '') ? 'ar' : 'en'; })();
  const bootHash = location.hash || '';
  const state = {
    lang: initialLang, page: 'dashboard', param: null, sb: null, session: null, user: null,
    loading: true, mfa: null, passMode: /type=(recovery|invite)/.test(bootHash) ? (/type=recovery/.test(bootHash) ? 'recovery' : 'invite') : null,
    online: navigator.onLine, authView: 'signin', authMsg: null,
    data: { projects: [], documents: [], invoices: [], tickets: [], meetings: [], activity: [], access_requests: [], clients: [] },
    filter: { client: 'all', docType: 'all', search: '' }, adminTab: 'requests', installPrompt: null, factors: [],
  };
  const isAdmin = () => ['admin', 'owner', 'manager'].includes(String(state.user?.app_metadata?.role || '').toLowerCase());

  // ---------------------------------------------------------------- ui primitives
  function toast(msg, kind = 'ok') {
    const box = $('#toasts'); if (!box) return;
    const el = document.createElement('div'); el.className = 'toast ' + kind;
    el.innerHTML = ic(kind === 'err' ? 'x' : 'check', 'sm') + `<span>${esc(msg)}</span>`;
    box.appendChild(el); setTimeout(() => el.remove(), 4200);
  }
  function modal(title, body, foot = '', wide = false) {
    closeModal();
    const o = document.createElement('div'); o.className = 'overlay'; o.id = 'overlay';
    o.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modalHead"><h3>${esc(title)}</h3><button class="iconBtn" data-close aria-label="${esc(t('close'))}">${ic('x')}</button></div><div class="modalBody">${body}</div>${foot ? `<div class="modalFoot">${foot}</div>` : ''}</div>`;
    o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('[data-close]')) closeModal(); });
    document.body.appendChild(o);
    const first = o.querySelector('input:not([type=hidden]):not(.honey),textarea,select'); if (first && innerWidth > 900) setTimeout(() => first.focus(), 50);
    return o;
  }
  function closeModal() { $('#overlay')?.remove(); $('#sheet')?.remove(); }
  const busy = (btn, on) => { if (!btn) return; if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>'; } else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; } };
  const val = (id) => ($('#' + id)?.value || '').trim();
  const emptyBox = (icon, title, sub) => `<div class="empty"><div class="ic">${ic(icon)}</div><b>${esc(title)}</b><span>${esc(sub || t('nothingSub'))}</span></div>`;
  const errMsg = (e) => { const m = String(e?.message || e || ''); if (/invalid login|invalid credentials/i.test(m)) return t('badLogin'); return m && m.length < 160 ? m : t('failed'); };

  // ---------------------------------------------------------------- supabase
  async function initSupabase() {
    if (!window.supabase) return false;
    state.sb = window.supabase.createClient(CFG.url, CFG.anon, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const { data } = await state.sb.auth.getSession();
    setSession(data?.session || null);
    state.sb.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') state.passMode = 'recovery';
      const was = state.user?.id; setSession(session);
      if (event === 'SIGNED_OUT') { clearData(); render(); return; }
      if (event === 'TOKEN_REFRESHED' && was === state.user?.id) return;
      if (session && was !== session.user.id) { await afterSignIn(); }
    });
    return true;
  }
  function setSession(s) { state.session = s; state.user = s?.user || null; }
  function clearData() { Object.keys(state.data).forEach((k) => (state.data[k] = [])); state.mfa = null; state.factors = []; }
  async function checkMfa() {
    state.mfa = null;
    try {
      const { data } = await state.sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2') state.mfa = 'required';
      const f = await state.sb.auth.mfa.listFactors(); state.factors = (f.data?.totp || []).filter((x) => x.status === 'verified');
    } catch (e) { /* MFA not available */ }
  }
  async function afterSignIn() {
    await checkMfa();
    if (!state.mfa) await loadData();
    if (location.hash.includes('access_token')) history.replaceState(null, '', location.pathname + location.search);
    render();
  }
  async function q(table, order, asc = false) {
    try { let r = state.sb.from(table).select('*').limit(500); if (order) r = r.order(order, { ascending: asc }); const { data, error } = await r; if (error) throw error; return data || []; }
    catch (e) { console.warn(table, e?.message); return []; }
  }
  async function loadData() {
    if (!state.sb || !state.session) return;
    const admin = isAdmin();
    const [projects, documents, invoices, tickets, meetings, activity, clients, access_requests] = await Promise.all([
      q('projects', 'updated_at'), q('documents', 'created_at'), q('invoices', 'created_at'), q('tickets', 'updated_at'), q('meetings', 'meeting_date'),
      q('activity', 'created_at'), q('clients', 'created_at'), admin ? q('access_requests', 'created_at') : Promise.resolve([]),
    ]);
    Object.assign(state.data, { projects, documents, invoices, tickets, meetings, activity: activity.slice(0, 30), clients, access_requests });
  }
  async function refresh() { await loadData(); render(); }
  function notify(event, id) { try { state.sb?.functions.invoke(CFG.notifyFn, { body: { event, id } }).catch(() => {}); } catch (e) {} }
  async function adminFn(action, payload = {}) {
    const { data, error } = await state.sb.functions.invoke(CFG.adminFn, { body: { action, ...payload } });
    if (error) throw error; if (data?.error) throw new Error(data.error); return data;
  }
  async function signedUrl(bucket, path) {
    const { data, error } = await state.sb.storage.from(bucket).createSignedUrl(path, 120);
    if (error) throw error; return data.signedUrl;
  }
  const clientById = (id) => state.data.clients.find((c) => String(c.id) === String(id));
  const myClient = () => state.data.clients.find((c) => c.user_id === state.user?.id || String(c.email || '').toLowerCase() === String(state.user?.email || '').toLowerCase());
  const clientName = (row) => { const c = clientById(row.client_id); return c?.name || row.client_ar || row.client_en || '—'; };
  const filtered = (rows) => (isAdmin() && state.filter.client !== 'all' ? rows.filter((r) => String(r.client_id) === String(state.filter.client)) : rows);

  // ---------------------------------------------------------------- idle sign-out
  let idleTimer;
  function resetIdle() { clearTimeout(idleTimer); if (!state.session) return; idleTimer = setTimeout(async () => { await state.sb.auth.signOut({ scope: 'local' }); toast(t('idleOut'), 'err'); }, CFG.idleMinutes * 60000); }
  ['click', 'keydown', 'touchstart', 'scroll'].forEach((e) => window.addEventListener(e, debounce(resetIdle, 1000), { passive: true }));

  // ---------------------------------------------------------------- navigation
  function navItems() {
    if (isAdmin()) return [
      ['dashboard', 'overview', 'grid'], ['requests', 'requests', 'inbox', state.data.access_requests.filter((r) => (r.status || 'pending') === 'pending').length],
      ['clients', 'clients', 'users'], ['projects', 'projects', 'projects'], ['documents', 'documents', 'docs'], ['invoices', 'invoices', 'invoice'],
      ['meetings', 'meetings', 'calendar', state.data.meetings.filter((m) => m.status === 'pending').length],
      ['support', 'support', 'support', state.data.tickets.filter((x) => x.status === 'open').length], ['account', 'account', 'user'],
    ];
    return [
      ['dashboard', 'dashboard', 'home'], ['projects', 'projects', 'projects'], ['documents', 'documents', 'docs'], ['invoices', 'invoices', 'invoice'],
      ['support', 'support', 'support', state.data.tickets.filter((x) => x.status === 'answered' || x.status === 'in_progress').length], ['meetings', 'meetings', 'calendar'],
      ['resources', 'resources', 'book'], ['account', 'account', 'user'],
    ];
  }
  function go(page, param = null) {
    state.page = page; state.param = param;
    history.replaceState(null, '', '#' + page + (param ? '/' + param : ''));
    closeModal(); render(); window.scrollTo(0, 0);
  }
  function readHash() {
    const h = location.hash.replace(/^#/, ''); if (!h || h.includes('access_token') || h.includes('type=')) return;
    const [p, param] = h.split('/'); state.page = p || 'dashboard'; state.param = param || null;
  }

  // ---------------------------------------------------------------- render root
  function applyLang() {
    document.documentElement.lang = state.lang; document.documentElement.dir = AR() ? 'rtl' : 'ltr';
    document.title = (AR() ? 'بوابة العملاء | شركة أبعاد المستقبل' : 'Client Portal | Future Dimensions');
    try { localStorage.setItem('fd_portal_lang', state.lang); } catch (e) {}
  }
  function toggleLang() { state.lang = AR() ? 'en' : 'ar'; render(); }
  function render() {
    applyLang();
    const root = $('#root');
    if (state.loading) { root.innerHTML = `<div class="splash"><img src="logo.png" alt=""><div class="spinner"></div></div>`; return; }
    if (!state.session) { root.innerHTML = authLayout(authCard()); bindAuth(); return; }
    if (state.mfa === 'required') { root.innerHTML = authLayout(mfaCard()); bindMfa(); return; }
    if (state.passMode) { root.innerHTML = authLayout(passCard()); bindPass(); return; }
    resetIdle();
    root.innerHTML = shell();
    bindShell();
  }

  // ---------------------------------------------------------------- auth screens
  function authLayout(card) {
    const L = AR() ? 'ar/' : '';
    return `<div class="auth">
      <aside class="authBrand">
        <div class="authLogo"><img src="logo.png" alt="Future Dimensions"><div><b>${t('brand')}</b><small>${t('brandSub')}</small></div></div>
        <div class="authHero"><h1>${t('authTitle1')}<br><span>${t('authTitle2')}</span></h1><p>${t('authLead')}</p>
          <div class="authPoints">
            <div class="authPoint"><div class="ic">${ic('chart')}</div><div><b>${t('pt1')}</b><span>${t('pt1s')}</span></div></div>
            <div class="authPoint"><div class="ic">${ic('lock')}</div><div><b>${t('pt2')}</b><span>${t('pt2s')}</span></div></div>
            <div class="authPoint"><div class="ic">${ic('chat')}</div><div><b>${t('pt3')}</b><span>${t('pt3s')}</span></div></div>
          </div></div>
        <div class="authFoot"><span>© ${new Date().getFullYear()} ${t('brand')}</span><a href="${CFG.site}${L}privacy-policy.html" target="_blank" rel="noopener">${t('privacy')}</a><a href="${CFG.site}${L}terms.html" target="_blank" rel="noopener">${t('terms')}</a><a href="${CFG.site}${L}" target="_blank" rel="noopener">${t('website')}</a></div>
      </aside>
      <main class="authMain">
        <div class="authTopRight"><button class="btn ghost sm" data-lang>${ic('globe', 'sm')} ${AR() ? 'English' : 'العربية'}</button></div>
        <div class="authCard"><div class="authMobileLogo"><img src="logo.png" alt="Future Dimensions"><b>${t('brand')}</b><small>${t('brandSub')}</small></div>${card}</div>
      </main></div><div class="toasts" id="toasts"></div>`;
  }
  function authCard() {
    const m = state.authMsg ? `<div class="notice ${state.authMsg.kind}">${esc(state.authMsg.text)}</div>` : '';
    return `<h2>${t('signInTitle')}</h2><p class="sub">${t('signInSub')}</p>${m}
      <form id="loginForm" novalidate>
        <div class="field"><label for="lEmail">${t('email')}</label><input class="input ltr" id="lEmail" type="email" autocomplete="username" inputmode="email" placeholder="name@company.com"></div>
        <div class="field"><label for="lPass">${t('password')}</label><input class="input ltr" id="lPass" type="password" autocomplete="current-password" placeholder="••••••••"></div>
        <div class="row"><span></span><button type="button" class="link" id="forgotBtn">${t('forgot')}</button></div>
        <button class="btn block" id="loginBtn" type="submit">${t('signIn')}</button>
      </form>
      <button class="btn ghost block" id="magicBtn" type="button" style="margin-top:10px">${ic('mail', 'sm')} ${t('useLink')}</button>
      <div class="divider">${t('noAccount')}</div>
      <button class="btn ghost block" id="reqBtn" type="button">${t('requestAccess')}</button>
      <p class="hint" style="text-align:center;margin-top:22px">${t('contactUs')}: <a class="ltr" href="mailto:${CFG.email}">${CFG.email}</a></p>`;
  }
  function bindAuth() {
    $('[data-lang]')?.addEventListener('click', toggleLang);
    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const email = val('lEmail'), password = $('#lPass').value; const btn = $('#loginBtn');
      if (!email || !password) return toast(t('enterBoth'), 'err');
      busy(btn, true);
      const { error } = await state.sb.auth.signInWithPassword({ email, password });
      busy(btn, false);
      if (error) { state.authMsg = { kind: 'err', text: errMsg(error) }; render(); $('#lEmail').value = email; }
      else state.authMsg = null;
    });
    $('#magicBtn').addEventListener('click', async (e) => {
      const email = val('lEmail'); if (!email) return toast(t('enterEmail'), 'err'); busy(e.currentTarget, true);
      const { error } = await state.sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
      state.authMsg = error ? { kind: 'err', text: errMsg(error) } : { kind: 'ok', text: t('linkSent') }; render();
    });
    $('#forgotBtn').addEventListener('click', async () => {
      const email = val('lEmail'); if (!email) return toast(t('enterEmail'), 'err');
      const { error } = await state.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      state.authMsg = error ? { kind: 'err', text: errMsg(error) } : { kind: 'ok', text: t('resetSent') }; render();
    });
    $('#reqBtn').addEventListener('click', requestAccessModal);
  }
  function requestAccessModal() {
    const svc = ['svcFinancial', 'svcZakat', 'svcActuarial', 'svcGov', 'svcGrowth', 'other'];
    modal(t('requestAccess'), `
      <div class="grid2"><div class="field"><label>${t('reqCompany')}</label><input class="input" id="rCompany" maxlength="150"></div>
      <div class="field"><label>${t('reqContact')}</label><input class="input" id="rContact" maxlength="120"></div></div>
      <div class="grid2"><div class="field"><label>${t('email')}</label><input class="input ltr" id="rEmail" type="email" maxlength="160" placeholder="name@company.com"></div>
      <div class="field"><label>${t('reqPhone')}</label><input class="input ltr" id="rPhone" type="tel" maxlength="40" placeholder="+966 / +20"></div></div>
      <div class="field"><label>${t('reqService')}</label><select class="input" id="rService">${svc.map((k) => `<option value="${esc(TX[k][1])}">${t(k)}</option>`).join('')}</select></div>
      <div class="field"><label>${t('reqMessage')}</label><textarea class="input" id="rMessage" maxlength="2000"></textarea></div>
      <input class="honey" id="rWebsite" tabindex="-1" autocomplete="off" aria-hidden="true">`,
      `<button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" id="rSend">${t('send')}</button>`);
    $('#rSend').addEventListener('click', async (e) => {
      if ($('#rWebsite').value) { closeModal(); toast(t('reqSent')); return; }
      const row = { company: val('rCompany'), contact_name: val('rContact'), email: val('rEmail'), phone: val('rPhone'), service: $('#rService').value, message: val('rMessage') };
      if (!row.company || !row.contact_name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.email)) return toast(t('reqFill'), 'err');
      try { const last = Number(localStorage.getItem('fd_req_at') || 0); if (Date.now() - last < 60000) return toast(t('reqWait'), 'err'); } catch (x) {}
      busy(e.currentTarget, true);
      const { error } = await state.sb.from('access_requests').insert(row);
      busy(e.currentTarget, false);
      if (error) return toast(errMsg(error), 'err');
      try { localStorage.setItem('fd_req_at', String(Date.now())); } catch (x) {}
      closeModal(); state.authMsg = { kind: 'ok', text: t('reqSent') }; render();
    });
  }
  function mfaCard() {
    return `<h2>${t('mfaTitle')}</h2><p class="sub">${t('mfaSub')}</p>
      <form id="mfaForm"><div class="field"><input class="input otp" id="mfaCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></div>
      <button class="btn block" id="mfaBtn" type="submit">${t('verify')}</button></form>
      <button class="btn quiet block" id="mfaOut" style="margin-top:12px">${t('signOut')}</button>`;
  }
  function bindMfa() {
    $('[data-lang]')?.addEventListener('click', toggleLang);
    $('#mfaCode').focus();
    $('#mfaForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const code = val('mfaCode').replace(/\D/g, ''); const btn = $('#mfaBtn'); if (code.length !== 6) return toast(t('badCode'), 'err');
      busy(btn, true);
      try {
        const f = await state.sb.auth.mfa.listFactors(); const factor = (f.data?.totp || []).find((x) => x.status === 'verified');
        const { error } = await state.sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
        if (error) throw error;
        state.mfa = null; await loadData(); render();
      } catch (x) { busy(btn, false); toast(t('badCode'), 'err'); $('#mfaCode').value = ''; }
    });
    $('#mfaOut').addEventListener('click', () => state.sb.auth.signOut({ scope: 'local' }));
  }
  function passCard() {
    return `<h2>${t('setPassTitle')}</h2><p class="sub">${t('setPassSub')}</p>
      <form id="passForm"><div class="field"><label>${t('newPassword')}</label><input class="input ltr" id="p1" type="password" autocomplete="new-password"></div>
      <div class="field"><label>${t('confirmPassword')}</label><input class="input ltr" id="p2" type="password" autocomplete="new-password"></div>
      <button class="btn block" id="passBtn" type="submit">${t('savePassword')}</button></form>
      ${state.passMode === 'change' ? `<button class="btn quiet block" id="passCancel" style="margin-top:10px">${t('cancel')}</button>` : ''}`;
  }
  function bindPass() {
    $('[data-lang]')?.addEventListener('click', toggleLang);
    $('#passCancel')?.addEventListener('click', () => { state.passMode = null; render(); });
    $('#passForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const a = $('#p1').value, b = $('#p2').value;
      if (a.length < 8) return toast(t('passShort'), 'err'); if (a !== b) return toast(t('passMismatch'), 'err');
      const btn = $('#passBtn'); busy(btn, true);
      const { error } = await state.sb.auth.updateUser({ password: a });
      busy(btn, false); if (error) return toast(errMsg(error), 'err');
      toast(t('passSaved')); state.passMode = null; history.replaceState(null, '', location.pathname); await loadData(); render();
    });
  }

  // ---------------------------------------------------------------- shell
  function shell() {
    const items = navItems(); const cur = state.page; const name = state.user?.user_metadata?.name || myClient()?.contact_name || state.user?.email;
    const sub = isAdmin() ? t('roleAdmin') : (myClient()?.name || state.user?.email);
    const navHtml = items.map(([p, label, icon, count]) => `<button class="navItem ${cur === p ? 'active' : ''}" data-go="${p}">${ic(icon)}<span>${t(label)}</span>${count ? `<span class="count">${count}</span>` : ''}</button>`).join('');
    const mobile = isAdmin() ? ['dashboard', 'requests', 'clients', 'support'] : ['dashboard', 'projects', 'documents', 'invoices'];
    const bn = mobile.map((p) => { const it = items.find((x) => x[0] === p); return `<button class="bnItem ${cur === p ? 'active' : ''}" data-go="${p}">${ic(it[2])}<span>${t(it[1])}</span>${it[3] ? `<span class="count">${it[3]}</span>` : ''}</button>`; }).join('')
      + `<button class="bnItem ${mobile.includes(cur) ? '' : 'active'}" data-sheet>${ic('more')}<span>${t('more')}</span></button>`;
    const titleKey = (items.find((x) => x[0] === cur) || [0, 'dashboard'])[1];
    return `<div class="shell">
      <aside class="side">
        <div class="sideBrand"><img src="logo.png" alt=""><div><b>${t('brand')}</b><small>${t('portal')}</small></div></div>
        <nav class="nav" aria-label="Main">${isAdmin() ? `<div class="navLabel">${t('admin')}</div>` : ''}${navHtml}</nav>
        <div class="userCard"><div class="avatar">${esc(initials(name))}</div><div class="who"><b>${esc(name)}</b><span>${esc(sub)}</span></div><button class="iconBtn" data-signout title="${esc(t('signOut'))}" aria-label="${esc(t('signOut'))}">${ic('logout', 'sm')}</button></div>
      </aside>
      <div class="main">
        <header class="top"><img class="topLogo" src="logo.png" alt=""><div class="topTitle"><div class="topBrand">${t('brand')}</div><div class="crumb">${t('portal')}</div><h1>${esc(t(titleKey))}</h1></div>
          <div class="topActions"><button class="iconBtn" data-refresh title="${esc(t('refresh'))}" aria-label="${esc(t('refresh'))}">${ic('refresh', 'sm')}</button><button class="btn ghost sm" data-lang>${AR() ? 'EN' : 'ع'}</button></div></header>
        ${state.online ? '' : `<div class="offline">${t('offline')}</div>`}
        <section class="content" id="page">${page()}</section>
      </div></div>
      <nav class="bottomNav" aria-label="Mobile">${bn}</nav><div class="toasts" id="toasts"></div>`;
  }
  function bindShell() {
    $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
    $$('[data-lang]').forEach((b) => b.addEventListener('click', toggleLang));
    $('[data-refresh]')?.addEventListener('click', async (e) => { const b = e.currentTarget; b.classList.add('spin'); await refresh(); toast(t('refresh')); });
    $('[data-signout]')?.addEventListener('click', () => state.sb.auth.signOut({ scope: 'local' }));
    $('[data-sheet]')?.addEventListener('click', openSheet);
    bindPage();
  }
  function openSheet() {
    closeModal();
    const items = navItems(); const shown = isAdmin() ? ['dashboard', 'requests', 'clients', 'support'] : ['dashboard', 'projects', 'documents', 'invoices'];
    const rest = items.filter((x) => !shown.includes(x[0]));
    const o = document.createElement('div'); o.className = 'overlay'; o.id = 'overlay';
    o.innerHTML = `<div class="sheet" id="sheet"><div class="grab"></div><div class="sheetGrid">${rest.map(([p, l, i]) => `<button class="sheetItem" data-go="${p}">${ic(i)}${t(l)}</button>`).join('')}<button class="sheetItem" data-signout>${ic('logout')}${t('signOut')}</button></div></div>`;
    o.addEventListener('click', (e) => { if (e.target === o) closeModal(); });
    document.body.appendChild(o);
    $$('#sheet [data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
    $('#sheet [data-signout]').addEventListener('click', () => { closeModal(); state.sb.auth.signOut({ scope: 'local' }); });
  }

  // ---------------------------------------------------------------- pages
  const PAGES = {};
  function page() {
    const admin = isAdmin();
    const allowed = navItems().map((x) => x[0]);
    if (!allowed.includes(state.page)) state.page = 'dashboard';
    return (PAGES[state.page] || PAGES.dashboard)(admin);
  }
  let pageBinders = [];
  const onPage = (fn) => pageBinders.push(fn);
  function bindPage() { const b = pageBinders; pageBinders = []; b.forEach((fn) => fn()); }

  const clientFilter = () => isAdmin() ? `<select class="input" id="clientFilter"><option value="all">${t('allClients')}</option>${state.data.clients.map((c) => `<option value="${esc(c.id)}" ${String(state.filter.client) === String(c.id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : '';
  const bindClientFilter = () => onPage(() => $('#clientFilter')?.addEventListener('change', (e) => { state.filter.client = e.target.value; render(); }));
  const clientOptions = (sel) => state.data.clients.map((c) => `<option value="${esc(c.id)}" ${String(sel) === String(c.id) ? 'selected' : ''}>${esc(c.name)} — ${esc(c.email)}</option>`).join('');
  const head = (title, sub, actions = '') => `<div class="pageHead"><div><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;

  // ---- dashboard
  PAGES.dashboard = (admin) => admin ? adminDashboard() : clientDashboard();
  function kpi(icon, value, label, goTo) { return `<div class="card kpi gold ${goTo ? 'clickable' : ''}" ${goTo ? `data-go="${goTo}"` : ''}><div class="ic">${ic(icon)}</div><div><b>${esc(value)}</b><span>${esc(label)}</span></div></div>`; }
  function clientDashboard() {
    const d = state.data; const c = myClient(); const first = (state.user?.user_metadata?.name || c?.contact_name || '').split(' ')[0];
    const active = d.projects.filter((p) => !['completed'].includes(p.status));
    const review = d.documents.filter((x) => ['under_review', 'needs_update'].includes(x.status)).length;
    const due = d.invoices.filter((x) => ['unpaid', 'overdue'].includes(x.status));
    const open = d.tickets.filter((x) => x.status !== 'closed').length;
    const nextMeeting = d.meetings.filter((m) => m.status === 'scheduled' && new Date(m.meeting_date) > new Date()).sort((a, b) => new Date(a.meeting_date) - new Date(b.meeting_date))[0];
    const hasAny = ['projects', 'documents', 'invoices', 'tickets', 'meetings'].some((k) => d[k].length);
    onPage(bindDashActions);
    return `<div class="welcome gold"><div><h2>${t('hello')}${first ? (AR() ? '، ' : ', ') + esc(first) : ''}</h2><p>${c?.name ? '<bdi>' + esc(c.name) + '</bdi> · ' : ''}${t('dashSub')}</p></div>
        <div class="actions"><button class="btn sm" data-act="ticket">${ic('plus', 'sm')} ${t('newTicket')}</button><button class="btn ghost sm" data-act="meeting">${ic('calendar', 'sm')} ${t('requestMeeting')}</button></div></div>
      ${hasAny ? '' : `<div class="card" style="margin-bottom:16px">${emptyBox('check', t('welcomeNew'), t('welcomeNewSub'))}</div>`}
      <div class="grid g4 kpis" style="margin-bottom:16px">${kpi('projects', active.length, t('activeProjects'), 'projects')}${kpi('docs', review, t('docsReview'), 'documents')}${kpi('support', open, t('openTickets'), 'support')}${kpi('invoice', due.length, t('dueInvoices'), 'invoices')}</div>
      <div class="grid g3">
        <div class="card span2"><div class="cardHead"><h3>${t('projectProgress')}</h3><button class="btn quiet sm" data-go="projects">${t('viewAll')}</button></div>
          ${active.length ? `<div class="list">${active.slice(0, 4).map((p) => `<div class="row clickable" data-go="projects"><div class="ic">${ic('projects')}</div><div class="body"><b>${esc(nameOf(p))}</b><div class="progress" style="margin:8px 0 4px"><span style="width:${Math.max(0, Math.min(100, +p.progress || 0))}%"></span></div><span>${fmtNum(p.progress)}% · ${t(p.stage || 'diagnose')}</span></div><div class="end">${badge(p.status)}</div></div>`).join('')}</div>` : emptyBox('projects', t('nothingProjects'))}
        </div>
        <div class="grid" style="align-content:start">
          <div class="card"><h3 style="margin-bottom:12px">${t('upcoming')}</h3>${nextMeeting ? meetingRow(nextMeeting, true) : `<p class="hint" style="margin:0">${t('nothingMeetings')}</p>`}</div>
          <div class="card"><h3 style="margin-bottom:6px">${t('recentActivity')}</h3>${activityList(d.activity.slice(0, 5))}</div>
        </div>
      </div>`;
  }
  function activityList(rows) {
    if (!rows.length) return `<p class="hint" style="margin:0">${t('nothing')}</p>`;
    const iconFor = (k) => /invoice/.test(k) ? 'invoice' : /document/.test(k) ? 'docs' : /meeting/.test(k) ? 'calendar' : /ticket/.test(k) ? 'chat' : 'projects';
    return `<div class="timeline">${rows.map((a) => `<div class="tItem"><div class="tDot">${ic(iconFor(a.kind), 'sm')}</div><div><b>${esc(t('a_' + a.kind) !== 'a_' + a.kind ? t('a_' + a.kind) : a.kind)}${a.title ? ' — ' + esc(a.title) : ''}</b><span>${esc(relTime(a.created_at))}</span></div></div>`).join('')}</div>`;
  }
  function bindDashActions() {
    $$('[data-act=ticket]').forEach((b) => b.addEventListener('click', () => ticketModal()));
    $$('[data-act=meeting]').forEach((b) => b.addEventListener('click', () => meetingRequestModal()));
  }
  function adminDashboard() {
    const d = state.data;
    const pending = d.access_requests.filter((r) => (r.status || 'pending') === 'pending');
    const openT = d.tickets.filter((x) => x.status === 'open');
    const meetReq = d.meetings.filter((m) => m.status === 'pending');
    const unpaid = d.invoices.filter((x) => ['unpaid', 'overdue'].includes(x.status));
    const no2fa = !state.factors.length;
    return `<div class="welcome gold"><div><h2>${t('hello')}</h2><p>${t('adminDashSub')}</p></div><div class="actions"><button class="btn sm" data-go="clients">${ic('users', 'sm')} ${t('clients')}</button></div></div>
      ${no2fa ? `<div class="notice" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><span>${ic('shield', 'sm')} ${t('adminTip2fa')}</span><button class="btn sm" data-go="account">${t('enable')}</button></div>` : ''}
      <div class="grid g4 kpis" style="margin-bottom:16px">${kpi('inbox', pending.length, t('pendingRequests'), 'requests')}${kpi('support', openT.length, t('openTickets'), 'support')}${kpi('calendar', meetReq.length, t('meetingRequests'), 'meetings')}${kpi('users', d.clients.length, t('totalClients'), 'clients')}</div>
      <div class="grid g2">
        <div class="card"><div class="cardHead"><h3>${t('requests')}</h3><button class="btn quiet sm" data-go="requests">${t('viewAll')}</button></div>${pending.length ? `<div class="list">${pending.slice(0, 4).map((r) => `<div class="row clickable" data-go="requests"><div class="ic">${ic('inbox')}</div><div class="body"><b>${esc(r.company)}</b><span>${esc(r.contact_name)} · ${esc(relTime(r.created_at))}</span></div><div class="end">${badge('pending', t('s_new'))}</div></div>`).join('')}</div>` : `<p class="hint">${t('nothing')}</p>`}</div>
        <div class="card"><div class="cardHead"><h3>${t('support')}</h3><button class="btn quiet sm" data-go="support">${t('viewAll')}</button></div>${openT.length ? `<div class="list">${openT.slice(0, 4).map((x) => `<div class="row clickable" data-ticket="${esc(x.id)}"><div class="ic">${ic('chat')}</div><div class="body"><b>${esc(nameOf(x))}</b><span>${esc(clientName(x))} · ${esc(relTime(x.updated_at || x.created_at))}</span></div><div class="end">${badge(x.priority, t(x.priority))}</div></div>`).join('')}</div>` : `<p class="hint">${t('nothing')}</p>`}</div>
        <div class="card"><div class="cardHead"><h3>${t('meetingRequests')}</h3><button class="btn quiet sm" data-go="meetings">${t('viewAll')}</button></div>${meetReq.length ? `<div class="list">${meetReq.slice(0, 4).map((m) => meetingRow(m)).join('')}</div>` : `<p class="hint">${t('nothing')}</p>`}</div>
        <div class="card"><div class="cardHead"><h3>${t('dueInvoices')}</h3><button class="btn quiet sm" data-go="invoices">${t('viewAll')}</button></div>${unpaid.length ? `<div class="list">${unpaid.slice(0, 4).map((x) => `<div class="row"><div class="ic">${ic('invoice')}</div><div class="body"><b>${esc(x.invoice_no || nameOf(x))}</b><span>${esc(clientName(x))} · ${fmtDate(x.due_date)}</span></div><div class="end"><b class="ltr">${fmtMoney(x.amount, x.currency)}</b></div></div>`).join('')}</div>` : `<p class="hint">${t('nothing')}</p>`}</div>
      </div>
      <div class="card" style="margin-top:16px"><h3 style="margin-bottom:6px">${t('recentActivity')}</h3>${activityList(d.activity.slice(0, 8))}</div>`;
  }
  onPage; // keep linter quiet

  // ---- projects
  PAGES.projects = (admin) => {
    const rows = filtered(state.data.projects);
    onPage(() => {
      $('#addProject')?.addEventListener('click', () => projectModal());
      $$('[data-edit-project]').forEach((b) => b.addEventListener('click', () => projectModal(state.data.projects.find((p) => String(p.id) === b.dataset.editProject))));
    });
    bindClientFilter();
    const actions = admin ? `${clientFilter()}<button class="btn sm" id="addProject">${ic('plus', 'sm')} ${t('addProject')}</button>` : '';
    return head(t('projects'), t('projectsSub'), actions) + (rows.length ? `<div class="grid g2">${rows.map((p) => projectCard(p, admin)).join('')}</div>` : `<div class="card">${emptyBox('projects', t('nothingProjects'))}</div>`);
  };
  function projectCard(p, admin) {
    const prog = Math.max(0, Math.min(100, +p.progress || 0)); const si = STAGES.indexOf(p.stage || 'diagnose');
    return `<div class="card gold"><div class="cardHead"><div style="min-width:0"><h3>${esc(nameOf(p))}</h3>${admin ? `<span class="hint">${esc(clientName(p))}</span>` : ''}</div>${badge(p.status)}</div>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span class="hint">${t('progress')}</span><b class="ltr">${prog}%</b></div><div class="progress"><span style="width:${prog}%"></span></div>
      <div class="stepper">${STAGES.map((s, i) => `<div class="step ${i < si ? 'done' : i === si ? 'current' : ''}">${t(s)}</div>`).join('')}</div>
      <div class="meta"><div><span>${t('owner')}</span><b>${esc(p.owner || '—')}</b></div><div><span>${t('updated')}</span><b>${fmtDate(p.updated_at || p.created_at)}</b></div></div>
      ${pick(p, 'next') ? `<div class="callout"><b>${t('next')}:</b> ${esc(pick(p, 'next'))}</div>` : ''}
      ${admin ? `<div class="actions" style="margin-top:14px"><button class="btn ghost sm" data-edit-project="${esc(p.id)}">${ic('edit', 'sm')} ${t('edit')}</button></div>` : ''}</div>`;
  }
  function projectModal(p = null) {
    const S = ['new', 'in_progress', 'waiting_client', 'on_hold', 'completed'];
    modal(p ? t('edit') : t('addProject'), `
      <div class="field"><label>${t('client')}</label><select class="input" id="pClient" ${p ? 'disabled' : ''}>${clientOptions(p?.client_id || (state.filter.client !== 'all' ? state.filter.client : ''))}</select></div>
      <div class="grid2"><div class="field"><label>${t('nameAr')}</label><input class="input" id="pNameAr" value="${esc(p?.name_ar || '')}"></div><div class="field"><label>${t('nameEn')}</label><input class="input ltr" id="pNameEn" value="${esc(p?.name_en || '')}"></div></div>
      <div class="grid2"><div class="field"><label>${t('status')}</label><select class="input" id="pStatus">${S.map((s) => `<option value="${s}" ${p?.status === s ? 'selected' : ''}>${st(s)}</option>`).join('')}</select></div>
      <div class="field"><label>${t('stage')}</label><select class="input" id="pStage">${STAGES.map((s) => `<option value="${s}" ${p?.stage === s ? 'selected' : ''}>${t(s)}</option>`).join('')}</select></div></div>
      <div class="grid2"><div class="field"><label>${t('progress')} (%)</label><input class="input ltr" id="pProgress" type="number" min="0" max="100" value="${esc(p?.progress ?? 0)}"></div><div class="field"><label>${t('owner')}</label><input class="input" id="pOwner" value="${esc(p?.owner || '')}"></div></div>
      <div class="grid2"><div class="field"><label>${t('next')} (AR)</label><input class="input" id="pNextAr" value="${esc(p?.next_ar || '')}"></div><div class="field"><label>${t('next')} (EN)</label><input class="input ltr" id="pNextEn" value="${esc(p?.next_en || '')}"></div></div>`,
      `${p ? `<button class="btn danger" id="pDel">${ic('trash', 'sm')} ${t('delete')}</button>` : ''}<button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" id="pSave">${t('save')}</button>`);
    $('#pSave').addEventListener('click', async (e) => {
      const nameAr = val('pNameAr'), nameEn = val('pNameEn') || nameAr; if (!nameAr && !nameEn) return toast(t('nameAr'), 'err');
      const c = clientById(p?.client_id || $('#pClient').value); if (!c) return toast(t('selectClient'), 'err');
      const row = { name_ar: nameAr || nameEn, name_en: nameEn, status: $('#pStatus').value, stage: $('#pStage').value, progress: Math.max(0, Math.min(100, +val('pProgress') || 0)), owner: val('pOwner'), next_ar: val('pNextAr'), next_en: val('pNextEn') || val('pNextAr'), updated_at: new Date().toISOString(), client_ar: c.name, client_en: c.name };
      busy(e.currentTarget, true);
      try {
        let id = p?.id;
        if (p) { const { error } = await state.sb.from('projects').update(row).eq('id', p.id); if (error) throw error; }
        else { const { data, error } = await state.sb.from('projects').insert({ ...row, client_id: c.id, user_id: c.user_id || null }).select().single(); if (error) throw error; id = data.id; }
        notify('project_updated', id); toast(t('saved')); closeModal(); await refresh();
      } catch (x) { busy(e.currentTarget, false); toast(errMsg(x), 'err'); }
    });
    $('#pDel')?.addEventListener('click', () => removeRow('projects', p));
  }

  // ---- documents
  PAGES.documents = (admin) => {
    let rows = filtered(state.data.documents);
    if (state.filter.docType !== 'all') rows = rows.filter((d) => d.type === state.filter.docType);
    const types = ['all', ...DOC_TYPES.filter((ty) => filtered(state.data.documents).some((d) => d.type === ty))];
    onPage(() => {
      $$('[data-doctype]').forEach((b) => b.addEventListener('click', () => { state.filter.docType = b.dataset.doctype; render(); }));
      $$('[data-dl]').forEach((b) => b.addEventListener('click', () => download(b.dataset.bucket, b.dataset.dl, b)));
      $$('[data-edit-doc]').forEach((b) => b.addEventListener('click', () => docStatusModal(state.data.documents.find((d) => String(d.id) === b.dataset.editDoc))));
      $('#shareDoc')?.addEventListener('click', () => adminDocModal());
      bindUpload();
    });
    bindClientFilter();
    const uploadCard = admin ? '' : `<div class="card" style="margin-bottom:16px"><h3>${t('uploadDoc')}</h3><p class="cardSub">${t('uploadSub')}</p>
      <div class="grid g3"><div class="span2"><label class="drop" id="drop"><input type="file" id="docFile" class="sr" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.png,.jpg,.jpeg,.zip">${ic('upload')}<b>${t('chooseFile')}</b><span>${t('fileTypes')}</span><span class="fileName" id="fileName"></span></label></div>
      <div><div class="field"><label>${t('docName')}</label><input class="input" id="docName" maxlength="150"></div><div class="field"><label>${t('docType')}</label><select class="input" id="docType">${DOC_TYPES.map((x) => `<option value="${x}">${t(x)}</option>`).join('')}</select></div><button class="btn block" id="uploadBtn">${ic('upload', 'sm')} ${t('upload')}</button></div></div></div>`;
    const actions = admin ? `${clientFilter()}<button class="btn sm" id="shareDoc">${ic('plus', 'sm')} ${t('shareDoc')}</button>` : '';
    return head(t('documents'), t('uploadSub'), actions) + uploadCard
      + (types.length > 1 ? `<div class="chips">${types.map((ty) => `<button class="chip ${state.filter.docType === ty ? 'active' : ''}" data-doctype="${ty}">${ty === 'all' ? t('allTypes') : t(ty)}</button>`).join('')}</div>` : '')
      + `<div class="card">${rows.length ? `<div class="tableWrap"><table class="table resp"><thead><tr><th>${t('name')}</th>${admin ? `<th>${t('client')}</th>` : ''}<th>${t('type')}</th><th>${t('status')}</th><th>${t('date')}</th><th></th></tr></thead><tbody>${rows.map((d) => `<tr>
        <td class="main"><div style="display:flex;gap:10px;align-items:center">${ic('file')}<div><b>${esc(nameOf(d))}</b><div class="hint">${(d.uploaded_by || 'client') === 'team' ? t('fromTeam') : admin ? t('fromClient') : t('fromYou')}</div></div></div></td>
        ${admin ? `<td data-l="${esc(t('client'))}">${esc(clientName(d))}</td>` : ''}<td data-l="${esc(t('type'))}">${esc(t(d.type || 'other'))}</td><td data-l="${esc(t('status'))}">${badge(d.status)}</td><td data-l="${esc(t('date'))}">${fmtDate(d.created_at)}</td>
        <td data-l=""><div class="actions">${d.storage_path ? `<button class="btn ghost sm" data-dl="${esc(d.storage_path)}" data-bucket="${CFG.docBucket}">${ic('download', 'sm')} ${t('download')}</button>` : ''}${admin ? `<button class="btn ghost sm" data-edit-doc="${esc(d.id)}">${ic('edit', 'sm')}</button>` : ''}</div></td></tr>`).join('')}</tbody></table></div>` : emptyBox('docs', t('nothingDocs'))}</div>`;
  };
  let pickedFile = null;
  function bindUpload() {
    const drop = $('#drop'); if (!drop) return; const input = $('#docFile');
    const setFile = (f) => { pickedFile = f || null; $('#fileName').textContent = f ? f.name : ''; if (f && !val('docName')) $('#docName').value = f.name.replace(/\.[^.]+$/, ''); };
    input.addEventListener('change', () => setFile(input.files[0]));
    ['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => setFile(e.dataTransfer.files[0]));
    $('#uploadBtn').addEventListener('click', async (e) => {
      const f = pickedFile; if (!f) return toast(t('pickFile'), 'err'); if (f.size > CFG.maxUploadMB * 1048576) return toast(t('fileTooBig'), 'err');
      busy(e.currentTarget, true);
      try {
        const path = `${state.user.id}/${Date.now()}-${f.name.replace(/[^\w.\-]+/g, '_')}`;
        const up = await state.sb.storage.from(CFG.docBucket).upload(path, f, { upsert: false }); if (up.error) throw up.error;
        const name = val('docName') || f.name;
        const { data, error } = await state.sb.from('documents').insert({ user_id: state.user.id, name_ar: name, name_en: name, type: $('#docType').value, status: 'under_review', storage_path: path, uploaded_by: 'client' }).select().single();
        if (error) throw error; notify('document_uploaded', data.id); pickedFile = null; toast(t('uploaded')); await refresh();
      } catch (x) { busy(e.currentTarget, false); toast(errMsg(x), 'err'); }
    });
  }
  async function download(bucket, path, btn) {
    if (!path) return toast(t('noFile'), 'err');
    busy(btn, true);
    try { const url = await signedUrl(bucket, path); window.open(url, '_blank', 'noopener'); } catch (x) { toast(errMsg(x), 'err'); }
    busy(btn, false);
  }
  async function uploadForClient(bucket, c, f) {
    const folder = c.user_id || c.id; const path = `${folder}/team-${Date.now()}-${f.name.replace(/[^\w.\-]+/g, '_')}`;
    const up = await state.sb.storage.from(bucket).upload(path, f, { upsert: false }); if (up.error) throw up.error; return path;
  }
  function adminDocModal() {
    modal(t('shareDoc'), `<div class="field"><label>${t('client')}</label><select class="input" id="dClient">${clientOptions(state.filter.client)}</select></div>
      <div class="grid2"><div class="field"><label>${t('nameAr')}</label><input class="input" id="dNameAr"></div><div class="field"><label>${t('nameEn')}</label><input class="input ltr" id="dNameEn"></div></div>
      <div class="grid2"><div class="field"><label>${t('type')}</label><select class="input" id="dType">${DOC_TYPES.map((x) => `<option value="${x}">${t(x)}</option>`).join('')}</select></div>
      <div class="field"><label>${t('status')}</label><select class="input" id="dStatus">${['final', 'under_review', 'approved', 'needs_update'].map((s) => `<option value="${s}">${st(s)}</option>`).join('')}</select></div></div>
      <div class="field"><label>${t('file')}</label><input class="input" id="dFile" type="file"></div>`,
      `<button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" id="dSave">${t('save')}</button>`);
    $('#dSave').addEventListener('click', async (e) => {
      const c = clientById($('#dClient').value); const f = $('#dFile').files[0]; const nameAr = val('dNameAr') || val('dNameEn') || f?.name;
      if (!c) return toast(t('selectClient'), 'err'); if (!f) return toast(t('pickFile'), 'err'); if (f.size > CFG.maxUploadMB * 1048576) return toast(t('fileTooBig'), 'err');
      busy(e.currentTarget, true);
      try {
        const path = await uploadForClient(CFG.docBucket, c, f);
        const { data, error } = await state.sb.from('documents').insert({ client_id: c.id, user_id: c.user_id || null, name_ar: nameAr, name_en: val('dNameEn') || nameAr, type: $('#dType').value, status: $('#dStatus').value, storage_path: path, uploaded_by: 'team' }).select().single();
        if (error) throw error; notify('document_shared', data.id); toast(t('saved')); closeModal(); await refresh();
      } catch (x) { busy(e.currentTarget, false); toast(errMsg(x), 'err'); }
    });
  }
  function docStatusModal(d) {
    modal(nameOf(d), `<div class="field"><label>${t('status')}</label><select class="input" id="dsStatus">${['under_review', 'approved', 'needs_update', 'final'].map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${st(s)}</option>`).join('')}</select></div>`,
      `<button class="btn danger" id="dsDel">${ic('trash', 'sm')} ${t('delete')}</button><button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" id="dsSave">${t('save')}</button>`);
    $('#dsSave').addEventListener('click', async (e) => {
      busy(e.currentTarget, true);
      const { error } = await state.sb.from('documents').update({ status: $('#dsStatus').value }).eq('id', d.id);
      if (error) { busy(e.currentTarget, false); return toast(errMsg(error), 'err'); }
      notify('document_status', d.id); toast(t('saved')); closeModal(); refresh();
    });
    $('#dsDel').addEventListener('click', () => removeRow('documents', d, CFG.docBucket));
  }
  async function removeRow(table, row, bucket) {
    if (!confirm(t('confirmDelete'))) return;
    try {
      if (bucket && row.storage_path) await state.sb.storage.from(bucket).remove([row.storage_path]);
      const { error } = await state.sb.from(table).delete().eq('id', row.id); if (error) throw error;
      toast(t('deleted')); closeModal(); refresh();
    } catch (x) { toast(errMsg(x), 'err'); }
  }

  // ---- invoices
  PAGES.invoices = (admin) => {
    const rows = filtered(state.data.invoices);
    const totals = {}; const paid = {};
    rows.forEach((x) => { const cur = x.currency || 'EGP'; if (['unpaid', 'overdue'].includes(x.status)) totals[cur] = (totals[cur] || 0) + Number(x.amount || 0); if (x.status === 'paid') paid[cur] = (paid[cur] || 0) + Number(x.amount || 0); });
    const show = (o) => Object.keys(o).length ? Object.entries(o).map(([c, v]) => `<span class="ltr">${fmtMoney(v, c)}</span>`).join('<br>') : `<span class="ltr">${fmtMoney(0, 'EGP')}</span>`;
    onPage(() => {
      $$('[data-dl]').forEach((b) => b.addEventListener('click', () => download(b.dataset.bucket, b.dataset.dl, b)));
      $$('[data-edit-inv]').forEach((b) => b.addEventListener('click', () => invoiceModal(state.data.invoices.find((x) => String(x.id) === b.dataset.editInv))));
      $('#addInvoice')?.addEventListener('click', () => invoiceModal());
      $('#askFinance')?.addEventListener('click', () => whatsapp(AR() ? 'أرغب في الاستفسار عن فاتورة في بوابة العملاء' : 'I have a question about an invoice in the client portal'));
    });
    bindClientFilter();
    const actions = admin ? `${clientFilter()}<button class="btn sm" id="addInvoice">${ic('plus', 'sm')} ${t('addInvoice')}</button>` : `<button class="btn ghost sm" id="askFinance">${ic('phone', 'sm')} ${t('askFinance')}</button>`;
    return head(t('invoices'), t('invoicesSub'), actions)
      + `<div class="sumRow"><div class="sum gold"><span>${t('outstanding')}</span><b>${show(totals)}</b></div><div class="sum gold"><span>${t('paidTotal')}</span><b>${show(paid)}</b></div></div>`
      + `<div class="card">${rows.length ? `<div class="tableWrap"><table class="table resp"><thead><tr><th>${t('invoiceNo')}</th>${admin ? `<th>${t('client')}</th>` : ''}<th>${t('amount')}</th><th>${t('dueDate')}</th><th>${t('status')}</th><th></th></tr></thead><tbody>${rows.map((x) => `<tr>
        <td class="main"><b class="ltr">${esc(x.invoice_no || '—')}</b><div class="hint">${esc(nameOf(x))}</div></td>${admin ? `<td data-l="${esc(t('client'))}">${esc(clientName(x))}</td>` : ''}
        <td data-l="${esc(t('amount'))}"><b class="ltr">${fmtMoney(x.amount, x.currency)}</b></td><td data-l="${esc(t('dueDate'))}">${fmtDate(x.due_date)}</td><td data-l="${esc(t('status'))}">${badge(x.status)}</td>
        <td data-l=""><div class="actions">${x.storage_path ? `<button class="btn ghost sm" data-dl="${esc(x.storage_path)}" data-bucket="${CFG.invBucket}">${ic('download', 'sm')} PDF</button>` : ''}${admin ? `<button class="btn ghost sm" data-edit-inv="${esc(x.id)}">${ic('edit', 'sm')}</button>` : ''}</div></td></tr>`).join('')}</tbody></table></div>` : emptyBox('invoice', t('nothingInv'))}</div>`;
  };
  function invoiceModal(x = null) {
    const S = ['unpaid', 'paid', 'overdue', 'cancelled'];
    modal(x ? (x.invoice_no || t('edit')) : t('addInvoice'), `
      <div class="field"><label>${t('client')}</label><select class="input" id="iClient" ${x ? 'disabled' : ''}>${clientOptions(x?.client_id || (state.filter.client !== 'all' ? state.filter.client : ''))}</select></div>
      <div class="grid2"><div class="field"><label>${t('invoiceNo')}</label><input class="input ltr" id="iNo" value="${esc(x?.invoice_no || `FD-${new Date().getFullYear()}-`)}"></div><div class="field"><label>${t('name')}</label><input class="input" id="iName" value="${esc(x?.name_ar || '')}"></div></div>
      <div class="grid2"><div class="field"><label>${t('amount')}</label><input class="input ltr" id="iAmount" type="number" min="0" step="0.01" value="${esc(x?.amount ?? '')}"></div>
      <div class="field"><label>${t('currency')}</label><select class="input" id="iCur">${['EGP', 'SAR', 'USD', 'AED'].map((c) => `<option ${(x?.currency || 'EGP') === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div></div>
      <div class="grid2"><div class="field"><label>${t('dueDate')}</label><input class="input ltr" id="iDue" type="date" value="${esc((x?.due_date || '').slice(0, 10))}"></div>
      <div class="field"><label>${t('status')}</label><select class="input" id="iStatus">${S.map((s) => `<option value="${s}" ${(x?.status || 'unpaid') === s ? 'selected' : ''}>${st(s)}</option>`).join('')}</select></div></div>
      <div class="field"><label>${t('file')} (PDF${x?.storage_path ? ' — ' + t('optional') : ''})</label><input class="input" id="iFile" type="file" accept=".pdf,.png,.jpg,.jpeg"></div>`,
      `${x ? `<button class="btn danger" id="iDel">${ic('trash', 'sm')} ${t('delete')}</button>` : ''}<button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" id="iSave">${t('save')}</button>`);
    $('#iSave').addEventListener('click', async (e) => {
      const c = clientById(x?.client_id || $('#iClient').value); if (!c) return toast(t('selectClient'), 'err');
      const f = $('#iFile').files[0]; if (f && f.size > CFG.maxUploadMB * 1048576) return toast(t('fileTooBig'), 'err');
      const status = $('#iStatus').value;
      const row = { invoice_no: val('iNo'), name_ar: val('iName') || val('iNo'), name_en: val('iName') || val('iNo'), amount: Number(val('iAmount') || 0), currency: $('#iCur').value, due_date: val('iDue') || null, status, paid_at: status === 'paid' ? (x?.paid_at || new Date().toISOString()) : null };
      busy(e.currentTarget, true);
      try {
        if (f) row.storage_path = await uploadForClient(CFG.invBucket, c, f);
        if (x) { const { error } = await state.sb.from('invoices').update(row).eq('id', x.id); if (error) throw error; }
        else { const { data, error } = await state.sb.from('invoices').insert({ ...row, client_id: c.id, user_id: c.user_id || null }).select().single(); if (error) throw error; notify('invoice_created', data.id); }
        toast(t('saved')); closeModal(); await refresh();
      } catch (err) { busy(e.currentTarget, false); toast(errMsg(err), 'err'); }
    });
    $('#iDel')?.addEventListener('click', () => removeRow('invoices', x, CFG.invBucket));
  }

  // ---- support
  PAGES.support = (admin) => {
    if (state.param) return ticketPage(state.param, admin);
    const rows = filtered(state.data.tickets);
    onPage(() => {
      $('#newTicket')?.addEventListener('click', () => ticketModal());
    });
    bindClientFilter();
    const actions = admin ? clientFilter() : `<button class="btn sm" id="newTicket">${ic('plus', 'sm')} ${t('newTicket')}</button>`;
    return head(t('support'), t('supportSub'), actions)
      + `<div class="card">${rows.length ? `<div class="list">${rows.map((x) => `<div class="row clickable" data-ticket="${esc(x.id)}"><div class="ic">${ic('chat')}</div><div class="body"><b>${esc(nameOf(x))}</b><span>${admin ? esc(clientName(x)) + ' · ' : ''}${esc(relTime(x.updated_at || x.created_at))}</span></div><div class="end">${x.priority === 'high' ? badge('high', t('high')) : ''}${badge(x.status === 'in_progress' ? 'answered' : x.status)}</div></div>`).join('')}</div>` : emptyBox('support', t('nothingTickets'))}</div>`;
  };
  document.addEventListener('click', (e) => { const r = e.target.closest('[data-ticket]'); if (r) go('support', r.dataset.ticket); });
  function ticketModal() {
    modal(t('newTicket'), `<div class="field"><label>${t('subject')}</label><input class="input" id="tTitle" maxlength="160"></div>
      <div class="field"><label>${t('priority')}</label><select class="input" id="tPriority"><option value="low">${t('low')}</option><option value="medium" selected>${t('medium')}</option><option value="high">${t('high')}</option></select></div>
      <div class="field"><label>${t('message')}</label><textarea class="input" id="tMsg" maxlength="4000"></textarea></div>`,
      `<button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" id="tSend">${ic('send', 'sm')} ${t('send')}</button>`);
    $('#tSend').addEventListener('click', async (e) => {
      const title = val('tTitle'), msg = val('tMsg'); if (!title) return toast(t('subject'), 'err');
      busy(e.currentTarget, true);
      try {
        const { data, error } = await state.sb.from('tickets').insert({ user_id: state.user.id, title_ar: title, title_en: title, message: msg, priority: $('#tPriority').value, status: 'open' }).select().single();
        if (error) throw error; notify('ticket_created', data.id); toast(t('ticketSent')); closeModal(); await loadData(); go('support', data.id);
      } catch (x) { busy(e.currentTarget, false); toast(errMsg(x), 'err'); }
    });
  }
  const threads = {};
  function ticketPage(id, admin) {
    const x = state.data.tickets.find((r) => String(r.id) === String(id));
    if (!x) { state.param = null; return PAGES.support(admin); }
    const msgs = threads[id];
    if (!msgs) { onPage(async () => { const { data } = await state.sb.from('ticket_messages').select('*').eq('ticket_id', id).order('created_at', { ascending: true }); threads[id] = data || []; if (state.page === 'support' && state.param === id) render(); }); }
    onPage(() => {
      $('#backTickets')?.addEventListener('click', () => go('support'));
      const th = $('#thread'); if (th) th.scrollTop = th.scrollHeight;
      $('#replyForm')?.addEventListener('submit', async (e) => {
        e.preventDefault(); const body = val('replyBody'); if (!body) return; const btn = $('#replyBtn'); busy(btn, true);
        const { error } = await state.sb.from('ticket_messages').insert({ ticket_id: id, body, author_id: state.user.id });
        if (error) { busy(btn, false); return toast(errMsg(error), 'err'); }
        notify('ticket_reply', id); delete threads[id]; await loadData(); render();
      });
      $('#ticketStatus')?.addEventListener('click', async () => {
        const next = x.status === 'closed' ? 'open' : 'closed';
        const { error } = await state.sb.from('tickets').update({ status: next, updated_at: new Date().toISOString() }).eq('id', id);
        if (error) return toast(errMsg(error), 'err'); toast(t('saved')); refresh();
      });
    });
    const mine = (m) => m.author_id === state.user.id;
    const first = `<div class="msg ${x.user_id === state.user.id ? 'mine' : ''}"><span class="who">${x.user_id === state.user.id ? t('you') : esc(clientName(x))}</span>${esc(x.message || nameOf(x))}<small>${fmtDateTime(x.created_at)}</small></div>`;
    const list = msgs ? msgs.map((m) => `<div class="msg ${mine(m) ? 'mine' : ''}"><span class="who">${mine(m) ? t('you') : m.author_role === 'team' ? t('team') : esc(clientName(x))}</span>${esc(m.body)}<small>${fmtDateTime(m.created_at)}</small></div>`).join('') : `<div class="spinner" style="margin:10px auto"></div>`;
    return `<div class="pageHead"><div><button class="btn quiet sm" id="backTickets">${AR() ? '→' : '←'} ${t('support')}</button><h2 style="margin-top:6px">${esc(nameOf(x))}</h2><p>${admin ? esc(clientName(x)) + ' · ' : ''}${fmtDateTime(x.created_at)}</p></div>
      <div class="actions">${badge(x.status === 'in_progress' ? 'answered' : x.status)}${admin ? `<button class="btn ghost sm" id="ticketStatus">${x.status === 'closed' ? t('reopen') : t('closeTicket')}</button>` : ''}</div></div>
      <div class="card"><h3 style="margin-bottom:12px">${t('conversation')}</h3><div class="thread" id="thread">${first}${list}</div>
      <form id="replyForm" style="display:flex;gap:10px;margin-top:12px;align-items:flex-end"><textarea class="input" id="replyBody" placeholder="${esc(t('writeReply'))}" style="min-height:52px" maxlength="4000"></textarea><button class="btn" id="replyBtn" type="submit">${ic('send', 'sm')} ${t('reply')}</button></form></div>`;
  }

  // ---- meetings
  function gcalLink(m) {
    const s = new Date(m.meeting_date); const e = new Date(s.getTime() + (Number(m.duration_min) || 60) * 60000);
    const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(nameOf(m) + ' – Future Dimensions')}&dates=${f(s)}/${f(e)}&details=${encodeURIComponent((m.description || '') + (m.meeting_url ? '\n' + m.meeting_url : ''))}&location=${encodeURIComponent(m.meeting_url || m.location || 'Online')}`;
  }
  function icsDownload(m) {
    const s = new Date(m.meeting_date); const e = new Date(s.getTime() + (Number(m.duration_min) || 60) * 60000);
    const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const tx = (v) => String(v || '').replace(/[,;\\]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Future Dimensions//Client Portal//EN', 'BEGIN:VEVENT', `UID:${m.id}@futuredimensionsco.com`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`, `SUMMARY:${tx(nameOf(m) + ' – Future Dimensions')}`, `DESCRIPTION:${tx((m.description || '') + (m.meeting_url ? '\n' + m.meeting_url : ''))}`, `LOCATION:${tx(m.meeting_url || m.location || 'Online')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'meeting.ics'; document.body.appendChild(a); a.click(); a.remove();
  }
  function meetingRow(m, compact = false) {
    const admin = isAdmin(); const upcoming = m.meeting_date && new Date(m.meeting_date) > new Date();
    const acts = m.status === 'scheduled' && upcoming ? `${m.meeting_url ? `<a class="btn sm" href="${esc(m.meeting_url)}" target="_blank" rel="noopener">${ic('video', 'sm')} ${t('join')}</a>` : ''}<button class="btn ghost sm" data-ics="${esc(m.id)}">${ic('calendar', 'sm')} ${t('addCal')}</button>` : '';
    return `<div class="row"><div class="ic">${ic('calendar')}</div><div class="body"><b>${esc(nameOf(m))}</b><span>${fmtDateTime(m.meeting_date)}${admin ? ' · ' + esc(clientName(m)) : ''}</span>${compact ? '' : ''}</div><div class="end">${badge(m.status)}${admin ? `<button class="btn ghost sm" data-edit-meet="${esc(m.id)}">${ic('edit', 'sm')}</button>` : ''}</div></div>${acts ? `<div class="actions" style="padding:0 0 12px">${acts}</div>` : ''}`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ics]'); if (b) { const m = state.data.meetings.find((x) => String(x.id) === b.dataset.ics); if (m) icsDownload(m); }
    const ed = e.target.closest('[data-edit-meet]'); if (ed) { const m = state.data.meetings.find((x) => String(x.id) === ed.dataset.editMeet); if (m) meetingAdminModal(m); }
  });
  PAGES.meetings = (admin) => {
    const rows = filtered(state.data.meetings); const now = new Date();
    const up = rows.filter((m) => !m.meeting_date || new Date(m.meeting_date) >= now || m.status === 'pending').sort((a, b) => new Date(a.meeting_date || 0) - new Date(b.meeting_date || 0));
    const past = rows.filter((m) => !up.includes(m));
    onPage(() => { $('#reqMeeting')?.addEventListener('click', () => meetingRequestModal()); $('#schedMeeting')?.addEventListener('click', () => meetingAdminModal()); });
    bindClientFilter();
    const actions = admin ? `${clientFilter()}<button class="btn sm" id="schedMeeting">${ic('plus', 'sm')} ${t('scheduleMeeting')}</button>` : `<button class="btn sm" id="reqMeeting">${ic('plus', 'sm')} ${t('requestMeeting')}</button>`;
    return head(t('meetings'), t('meetingsSub'), actions)
      + `<div class="grid g2"><div class="card"><h3 style="margin-bottom:6px">${t('upcomingMeetings')}</h3>${up.length ? `<div class="list">${up.map((m) => meetingRow(m)).join('')}</div>` : emptyBox('calendar', t('nothingMeetings'))}</div>
         <div class="card"><h3 style="margin-bottom:6px">${t('pastMeetings')}</h3>${past.length ? `<div class="list">${past.map((m) => meetingRow(m)).join('')}</div>` : `<p class="hint">${t('nothing')}</p>`}</div></div>
         <p class="hint" style="margin-top:12px">${ic('clock', 'sm')} ${t('ksa')}</p>`;
  };
  function meetingRequestModal() {
    modal(t('requestMeeting'), `<div class="field"><label>${t('meetingTitle')}</label><input class="input" id="mTitle" maxlength="160"></div>
      <div class="field"><label>${t('preferredTime')}</label><input class="input ltr" id="mDate" type="datetime-local"></div>
      <div class="field"><label>${t('notes')}</label><textarea class="input" id="mDesc" maxlength="2000"></textarea></div>`,
      `<button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" id="mSend">${ic('send', 'sm')} ${t('send')}</button>`);
    $('#mSend').addEventListener('click', async (e) => {
      const title = val('mTitle'), date = val('mDate'); if (!title || !date) return toast(t('preferredTime'), 'err');
      busy(e.currentTarget, true);
      try {
        const { data, error } = await state.sb.from('meetings').insert({ user_id: state.user.id, title_ar: title, title_en: title, description: val('mDesc'), meeting_date: new Date(date).toISOString(), status: 'pending' }).select().single();
        if (error) throw error; notify('meeting_requested', data.id); toast(t('meetingSent')); closeModal(); go('meetings'); refresh();
      } catch (x) { busy(e.currentTarget, false); toast(errMsg(x), 'err'); }
    });
  }
  function toLocalInput(d) { if (!d) return ''; const x = new Date(d); const p = (n) => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`; }
  function meetingAdminModal(m = null) {
    modal(m ? nameOf(m) : t('scheduleMeeting'), `
      <div class="field"><label>${t('client')}</label><select class="input" id="maClient" ${m ? 'disabled' : ''}>${clientOptions(m?.client_id || (state.filter.client !== 'all' ? state.filter.client : ''))}</select></div>
      <div class="field"><label>${t('meetingTitle')}</label><input class="input" id="maTitle" value="${esc(m?.title_ar || '')}"></div>
      <div class="grid2"><div class="field"><label>${t('date')}</label><input class="input ltr" id="maDate" type="datetime-local" value="${esc(toLocalInput(m?.meeting_date))}"></div><div class="field"><label>${t('duration')}</label><input class="input ltr" id="maDur" type="number" min="15" step="15" value="${esc(m?.duration_min || 60)}"></div></div>
      <div class="field"><label>${t('meetingLink')}</label><input class="input ltr" id="maUrl" placeholder="https://teams.microsoft.com/… / https://zoom.us/…" value="${esc(m?.meeting_url || '')}"></div>
      <div class="field"><label>${t('status')}</label><select class="input" id="maStatus">${['scheduled', 'pending', 'completed', 'cancelled'].map((s) => `<option value="${s}" ${(m?.status || 'scheduled') === s ? 'selected' : ''}>${st(s)}</option>`).join('')}</select></div>
      ${m?.description ? `<div class="callout">${esc(m.description)}</div>` : ''}`,
      `${m ? `<button class="btn danger" id="maDel">${ic('trash', 'sm')} ${t('delete')}</button>` : ''}<button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" id="maSave">${t('save')}</button>`);
    $('#maSave').addEventListener('click', async (e) => {
      const c = clientById(m?.client_id || $('#maClient').value); if (!c) return toast(t('selectClient'), 'err');
      const date = val('maDate'); const url = val('maUrl'); if (url && !/^https:\/\//i.test(url)) return toast(t('meetingLink'), 'err');
      const row = { title_ar: val('maTitle') || nameOf(m || {}), title_en: val('maTitle') || nameOf(m || {}), meeting_date: date ? new Date(date).toISOString() : null, duration_min: +val('maDur') || 60, meeting_url: url || null, status: $('#maStatus').value };
      busy(e.currentTarget, true);
      try {
        let id = m?.id; const wasScheduled = m?.status === 'scheduled' && m?.meeting_date === row.meeting_date;
        if (m) { const { error } = await state.sb.from('meetings').update(row).eq('id', m.id); if (error) throw error; }
        else { const { data, error } = await state.sb.from('meetings').insert({ ...row, client_id: c.id, user_id: c.user_id || null }).select().single(); if (error) throw error; id = data.id; }
        if (row.status === 'scheduled' && !wasScheduled) notify('meeting_scheduled', id);
        toast(t('saved')); closeModal(); await refresh();
      } catch (x) { busy(e.currentTarget, false); toast(errMsg(x), 'err'); }
    });
    $('#maDel')?.addEventListener('click', () => removeRow('meetings', m));
  }

  // ---- resources (client library)
  const LIB = [
    { id: 'zakat', icon: 'shield', ar: ['دليل الاستعداد للزكاة', 'خطوات تجهيز البيانات للإقرار الزكوي ومرحلة الفحص.', [['ما الذي نحتاجه منك؟', ['القوائم المالية المدققة أو المسودة.', 'ميزان المراجعة التفصيلي آخر السنة.', 'بيان الاستثمارات والأصول الثابتة.', 'الإقرارات والربوط الزكوية السابقة.']], ['مواعيد مهمة', ['تقديم الإقرار خلال 120 يومًا من نهاية السنة المالية.', 'الرد على استفسارات الهيئة خلال المهلة المحددة في الخطاب.']]]],
      en: ['Zakat readiness guide', 'How to prepare data for the zakat return and the inspection stage.', [['What we need from you', ['Audited or draft financial statements.', 'Detailed year-end trial balance.', 'Schedules of investments and fixed assets.', 'Prior zakat returns and assessments.']], ['Key deadlines', ['File the return within 120 days of the financial year end.', 'Answer ZATCA queries within the period stated in the letter.']]]] },
    { id: 'actuarial', icon: 'chart', ar: ['التقييم الاكتواري (معيار المحاسبة الدولي 19)', 'البيانات المطلوبة لتقييم مكافأة نهاية الخدمة.', [['بيانات الموظفين', ['تاريخ الميلاد وتاريخ التعيين.', 'الراتب الأساسي والبدلات الداخلة في المكافأة.', 'الجنسية ونوع العقد.']], ['بيانات الشركة', ['سياسة المكافأة المعتمدة.', 'التقرير الاكتواري للسنة السابقة.', 'المبالغ المدفوعة خلال السنة.']]]],
      en: ['Actuarial valuation (IAS 19)', 'The data needed to value end-of-service benefits.', [['Employee data', ['Date of birth and joining date.', 'Basic salary and allowances included in the benefit.', 'Nationality and contract type.']], ['Company data', ['Approved benefit policy.', 'Prior-year actuarial report.', 'Benefits paid during the year.']]]] },
    { id: 'finance', icon: 'invoice', ar: ['قائمة التشخيص المالي', 'بيانات وتحليلات لفهم الربحية والسيولة والتكلفة.', [['البيانات المطلوبة', ['قوائم مالية آخر 3 سنوات.', 'تحليل المبيعات والتكلفة حسب النشاط.', 'أعمار الذمم المدينة والدائنة.', 'التدفقات النقدية والالتزامات البنكية.']], ['محاور التحليل', ['الربحية والهوامش.', 'رأس المال العامل والسيولة.', 'نقاط تسرّب التكلفة.']]]],
      en: ['Financial diagnostics checklist', 'Data and analysis to understand profitability, liquidity and cost.', [['Required data', ['Financial statements for the last 3 years.', 'Sales and cost analysis by activity.', 'Receivables and payables aging.', 'Cash flows and bank obligations.']], ['Analysis areas', ['Profitability and margins.', 'Working capital and liquidity.', 'Cost leakage points.']]]] },
    { id: 'governance', icon: 'users', ar: ['دليل الحوكمة التشغيلية', 'تنظيم الصلاحيات واللجان والسياسات ومؤشرات الرقابة.', [['متى تحتاجه؟', ['عند توسع الشركة أو دخول شركاء جدد.', 'عند تداخل الصلاحيات أو بطء القرار.']], ['المخرجات', ['مصفوفة صلاحيات واضحة.', 'هيكل لجان وتقارير دورية.', 'سياسات تشغيل ورقابة داخلية.']]]],
      en: ['Operational governance guide', 'Organizing authorities, committees, policies and control KPIs.', [['When to use it', ['When the company grows or brings in partners.', 'When authorities overlap or decisions are slow.']], ['Deliverables', ['A clear delegation-of-authority matrix.', 'Committee structure and regular reporting.', 'Operating policies and internal controls.']]]] },
    { id: 'method', icon: 'projects', ar: ['منهجية العمل', 'المراحل الأربع لكل مشروع.', [['المراحل', ['التشخيص: تحديد التحديات وأسبابها.', 'التصميم: بناء الحل والحوكمة المطلوبة.', 'التنفيذ: تطبيق المبادرات والمخرجات.', 'التأكيد: قياس النتائج والأثر.']]]],
      en: ['Our methodology', 'The four stages of every project.', [['Stages', ['Diagnose: define the challenges and root causes.', 'Design: build the solution and governance.', 'Deliver: implement initiatives and outputs.', 'Confirm: measure results and impact.']]]] },
  ];
  PAGES.resources = () => {
    onPage(() => $$('[data-res]').forEach((b) => b.addEventListener('click', () => openResource(b.dataset.res))));
    return head(t('resources'), t('resourcesSub')) + `<div class="grid g3">${LIB.map((r) => { const L = AR() ? r.ar : r.en; return `<div class="card resource gold"><div class="ic">${ic(r.icon)}</div><h3>${esc(L[0])}</h3><p>${esc(L[1])}</p><button class="btn ghost sm" data-res="${r.id}">${t('open')}</button></div>`; }).join('')}</div>`;
  };
  function openResource(id) {
    const r = LIB.find((x) => x.id === id); const L = AR() ? r.ar : r.en;
    const text = [L[0], '', L[1], '', ...L[2].flatMap(([h, items]) => [h, ...items.map((i) => '• ' + i), ''])].join('\n');
    modal(L[0], `<p class="hint" style="margin-top:0">${esc(L[1])}</p>${L[2].map(([h, items]) => `<h3 style="margin:16px 0 8px;font-size:15px">${esc(h)}</h3><ul style="margin:0;padding-inline-start:20px;line-height:1.9">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`).join('')}`,
      `<button class="btn ghost" id="resCopy">${t('copy')}</button><button class="btn" data-close>${t('close')}</button>`);
    $('#resCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch (e) { toast(t('failed'), 'err'); } });
  }

  // ---- account
  PAGES.account = (admin) => {
    const c = myClient(); const on = state.factors.length > 0; const L = AR() ? 'ar/' : '';
    onPage(() => {
      $('#mfaToggle')?.addEventListener('click', on ? disableMfa : enableMfa);
      $('#changePass')?.addEventListener('click', () => { state.passMode = 'change'; render(); });
      $('#langSet')?.addEventListener('change', (e) => { state.lang = e.target.value; render(); });
      $('#installBtn')?.addEventListener('click', installApp);
      $('#accSignOut')?.addEventListener('click', () => state.sb.auth.signOut({ scope: 'local' }));
      $('#waBtn')?.addEventListener('click', () => whatsapp(AR() ? 'مرحبًا، أتواصل معكم من بوابة العملاء' : 'Hello, I am contacting you from the client portal'));
    });
    return head(t('account'), t('accountSub')) + `<div class="grid g2">
      <div class="card"><h3 style="margin-bottom:10px">${t('profile')}</h3>
        <div class="kv"><span>${t('email')}</span><b class="ltr">${esc(state.user?.email || '')}</b></div>
        ${c ? `<div class="kv"><span>${t('company')}</span><b>${esc(c.name)}</b></div>` : ''}
        <div class="kv"><span>${t('role')}</span><b>${admin ? t('roleAdmin') : t('roleClient')}</b></div>
        <div class="kv"><span>${t('language')}</span><b><select class="input" id="langSet" style="padding:6px 34px 6px 10px;width:auto"><option value="ar" ${AR() ? 'selected' : ''}>العربية</option><option value="en" ${AR() ? '' : 'selected'}>English</option></select></b></div>
      </div>
      <div class="card"><h3 style="margin-bottom:10px">${t('security')}</h3>
        <div class="kv"><span>${t('twoStep')}</span><b>${on ? badge('active', t('twoStepOn')) : badge('inactive', t('twoStepOff'))}</b></div>
        <p class="hint">${t('twoStepDesc')}</p>
        <div class="actions"><button class="btn ${on ? 'ghost' : ''} sm" id="mfaToggle">${ic('shield', 'sm')} ${on ? t('disable') : t('enable')}</button><button class="btn ghost sm" id="changePass">${ic('lock', 'sm')} ${t('changePassword')}</button></div>
      </div>
      <div class="card"><h3 style="margin-bottom:10px">${t('contactUs')}</h3>
        <div class="kv"><span>${t('email')}</span><a class="ltr" href="mailto:${CFG.email}">${CFG.email}</a></div>
        <div class="kv"><span>${t('call')}</span><a class="ltr" href="tel:${CFG.callNumber.replace(/\s/g, '')}">${CFG.callNumber}</a></div>
        <div class="actions" style="margin-top:12px"><button class="btn ghost sm" id="waBtn">${ic('chat', 'sm')} ${t('whatsapp')}</button></div>
      </div>
      <div class="card"><h3 style="margin-bottom:10px">${t('installApp')}</h3><p class="hint">${t('installHow')}</p>
        <div class="actions"><button class="btn ghost sm" id="installBtn">${ic('install', 'sm')} ${t('installApp')}</button><button class="btn danger sm" id="accSignOut">${ic('logout', 'sm')} ${t('signOut')}</button></div>
        <p class="hint" style="margin-top:14px"><a href="${CFG.site}${L}privacy-policy.html" target="_blank" rel="noopener">${t('privacy')}</a> · <a href="${CFG.site}${L}terms.html" target="_blank" rel="noopener">${t('terms')}</a> · <span class="ltr">${CFG.version}</span></p></div>
    </div>`;
  };
  async function enableMfa() {
    try {
      const all = await state.sb.auth.mfa.listFactors();
      for (const f of (all.data?.all || []).filter((x) => x.status !== 'verified')) await state.sb.auth.mfa.unenroll({ factorId: f.id });
      const { data, error } = await state.sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'FD Portal ' + Date.now() });
      if (error) throw error;
      modal(t('twoStep'), `<p class="hint" style="margin-top:0">${t('scanQr')}</p><img class="qr" src="${esc(data.totp.qr_code)}" alt="QR">
        <p class="hint" style="text-align:center">${t('secretKey')}<br><b class="ltr" style="color:var(--text);letter-spacing:1px">${esc(data.totp.secret)}</b></p>
        <div class="field"><input class="input otp" id="enrollCode" inputmode="numeric" maxlength="6" placeholder="000000"></div>`,
        `<button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" id="enrollBtn">${t('verify')}</button>`);
      $('#enrollBtn').addEventListener('click', async (e) => {
        const code = val('enrollCode').replace(/\D/g, ''); busy(e.currentTarget, true);
        const r = await state.sb.auth.mfa.challengeAndVerify({ factorId: data.id, code });
        if (r.error) { busy(e.currentTarget, false); return toast(t('badCode'), 'err'); }
        toast(t('twoStepEnabled')); closeModal(); await checkMfa(); render();
      });
    } catch (x) { toast(errMsg(x), 'err'); }
  }
  async function disableMfa() {
    if (!confirm(t('disable') + ' — ' + t('twoStep') + '?')) return;
    try { for (const f of state.factors) { const { error } = await state.sb.auth.mfa.unenroll({ factorId: f.id }); if (error) throw error; } toast(t('twoStepDisabled')); await checkMfa(); render(); }
    catch (x) { toast(errMsg(x), 'err'); }
  }
  function whatsapp(text) { window.open(`https://wa.me/${CFG.waNumber}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); }
  async function installApp() {
    if (state.installPrompt) { state.installPrompt.prompt(); await state.installPrompt.userChoice; state.installPrompt = null; return; }
    modal(t('installApp'), `<p style="margin:0">${t('installHow')}</p>`);
  }

  // ---- admin: access requests
  PAGES.requests = () => {
    const rows = state.data.access_requests;
    onPage(() => {
      $$('[data-activate]').forEach((b) => b.addEventListener('click', () => activateRequest(b.dataset.activate, b)));
      $$('[data-reject]').forEach((b) => b.addEventListener('click', async () => { try { await adminFn('reject_request', { request_id: b.dataset.reject }); toast(t('saved')); refresh(); } catch (x) { toast(errMsg(x), 'err'); } }));
    });
    return head(t('requests'), AR() ? 'راجع طلبات الشركات واعتمد المناسب منها لإرسال دعوة دخول.' : 'Review company requests and approve them to send a sign-in invitation.')
      + (rows.length ? `<div class="grid g2">${rows.map((r) => `<div class="card gold"><div class="cardHead"><div><h3>${esc(r.company)}</h3><span class="hint">${esc(r.contact_name)} · <span class="ltr">${esc(r.email)}</span></span></div>${badge(r.status || 'pending', r.status === 'pending' || !r.status ? t('s_new') : null)}</div>
          <div class="meta"><div><span>${t('service')}</span><b>${esc(r.service || '—')}</b></div><div><span>${t('phone')}</span><b class="ltr">${esc(r.phone || '—')}</b></div><div><span>${t('date')}</span><b>${fmtDate(r.created_at)}</b></div></div>
          ${r.message ? `<div class="callout">${esc(r.message)}</div>` : ''}
          ${(r.status || 'pending') === 'pending' ? `<div class="actions" style="margin-top:14px"><button class="btn sm" data-activate="${esc(r.id)}">${ic('check', 'sm')} ${t('activate')}</button><button class="btn danger sm" data-reject="${esc(r.id)}">${t('reject')}</button></div>` : ''}</div>`).join('')}</div>` : `<div class="card">${emptyBox('inbox', t('nothing'))}</div>`);
  };
  async function activateRequest(id, btn) {
    busy(btn, true);
    try { const data = await adminFn('activate_request', { request_id: id, redirect_to: location.origin + location.pathname }); await refresh(); inviteResult(data); }
    catch (x) { busy(btn, false); toast(errMsg(x), 'err'); }
  }
  function inviteResult(data) {
    if (data?.action_link) {
      modal(t('invite'), `<p class="hint" style="margin-top:0">${t('inviteLink')}</p><div class="callout ltr" style="word-break:break-all">${esc(data.action_link)}</div>`, `<button class="btn" id="copyLink">${t('copy')}</button>`);
      $('#copyLink').addEventListener('click', async () => { try { await navigator.clipboard.writeText(data.action_link); toast(t('copied')); } catch (e) {} });
    } else toast(t('inviteSent'));
  }

  // ---- admin: clients
  PAGES.clients = () => {
    const rows = state.data.clients; const s = state.filter.search.toLowerCase();
    const list = s ? rows.filter((c) => [c.name, c.email, c.contact_name].some((v) => String(v || '').toLowerCase().includes(s))) : rows;
    onPage(() => {
      $('#addClient')?.addEventListener('click', () => clientModal());
      $$('[data-client]').forEach((b) => b.addEventListener('click', () => clientModal(clientById(b.dataset.client))));
      $('#clientSearch')?.addEventListener('input', debounce((e) => { state.filter.search = e.target.value; render(); const i = $('#clientSearch'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250));
    });
    const count = (k, c) => state.data[k].filter((r) => String(r.client_id) === String(c.id)).length;
    return head(t('clients'), AR() ? 'ملفات العملاء وحالة تفعيل حساباتهم.' : 'Client profiles and account status.', `<button class="btn sm" id="addClient">${ic('plus', 'sm')} ${t('addClient')}</button>`)
      + `<div class="toolbar"><input class="input" id="clientSearch" placeholder="${esc(AR() ? 'بحث بالاسم أو البريد' : 'Search by name or email')}" value="${esc(state.filter.search)}"></div>`
      + `<div class="card">${list.length ? `<div class="list">${list.map((c) => `<div class="row clickable" data-client="${esc(c.id)}"><div class="avatar">${esc(initials(c.name))}</div><div class="body"><b>${esc(c.name)}</b><span>${esc(c.contact_name || '')} · <span class="ltr">${esc(c.email)}</span></span></div><div class="end"><span class="hint">${count('projects', c)} ${t('projects')}</span>${c.user_id ? badge('active', t('linked')) : badge('pending', t('notLinked'))}</div></div>`).join('')}</div>` : emptyBox('users', t('nothing'))}</div>`;
  };
  function clientModal(c = null) {
    modal(c ? c.name : t('addClient'), `
      <div class="field"><label>${t('company')}</label><input class="input" id="cName" value="${esc(c?.name || '')}"></div>
      <div class="grid2"><div class="field"><label>${t('contact')}</label><input class="input" id="cContact" value="${esc(c?.contact_name || '')}"></div><div class="field"><label>${t('phone')}</label><input class="input ltr" id="cPhone" value="${esc(c?.phone || '')}"></div></div>
      <div class="field"><label>${t('email')}</label><input class="input ltr" id="cEmail" type="email" value="${esc(c?.email || '')}" ${c ? 'readonly' : ''}></div>
      ${c ? `<div class="kv"><span>${t('status')}</span><b>${c.user_id ? badge('active', t('linked')) : badge('pending', t('notLinked'))}</b></div>
      <div class="actions" style="margin-top:12px"><button class="btn ghost sm" data-filter-client="${esc(c.id)}" data-to="projects">${ic('projects', 'sm')} ${t('projects')}</button><button class="btn ghost sm" data-filter-client="${esc(c.id)}" data-to="documents">${ic('docs', 'sm')} ${t('documents')}</button><button class="btn ghost sm" data-filter-client="${esc(c.id)}" data-to="invoices">${ic('invoice', 'sm')} ${t('invoices')}</button></div>` : ''}`,
      `${c ? `<button class="btn ghost" id="cCopy">${t('copyInvite')}</button><button class="btn ghost" id="cInvite">${ic('mail', 'sm')} ${t('invite')}</button>` : ''}<button class="btn" id="cSave">${t('save')}</button>`);
    $$('[data-filter-client]').forEach((b) => b.addEventListener('click', () => { state.filter.client = b.dataset.filterClient; go(b.dataset.to); }));
    $('#cSave').addEventListener('click', async (e) => {
      const row = { name: val('cName'), contact_name: val('cContact'), phone: val('cPhone'), email: (c?.email || val('cEmail')).toLowerCase(), status: 'active' };
      if (!row.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.email)) return toast(t('reqFill'), 'err');
      busy(e.currentTarget, true);
      try { await adminFn('create_client', { client: { ...row, user_id: c?.user_id || null } }); toast(t('saved')); closeModal(); refresh(); }
      catch (x) { busy(e.currentTarget, false); toast(errMsg(x), 'err'); }
    });
    $('#cInvite')?.addEventListener('click', async (e) => {
      busy(e.currentTarget, true);
      try { const data = await adminFn('send_invite', { email: c.email, name: c.contact_name, company: c.name, redirect_to: location.origin + location.pathname }); await refresh(); inviteResult(data); }
      catch (x) { busy(e.currentTarget, false); toast(errMsg(x), 'err'); }
    });
    $('#cCopy')?.addEventListener('click', async () => {
      const link = location.origin + location.pathname;
      const txt = AR() ? `السادة ${c.name}،\n\nتم تفعيل حسابكم على بوابة عملاء شركة أبعاد المستقبل.\nرابط البوابة: ${link}\nالبريد: ${c.email}\n\nيمكنكم الدخول باستخدام «الدخول برابط على البريد» أو كلمة المرور التي تختارونها.\n\nمع خالص التحية،\nفريق شركة أبعاد المستقبل` : `Dear ${c.name},\n\nYour Future Dimensions client portal account is ready.\nPortal: ${link}\nEmail: ${c.email}\n\nSign in with “Email me a sign-in link” or the password you choose.\n\nKind regards,\nFuture Dimensions team`;
      try { await navigator.clipboard.writeText(txt); toast(t('copied')); } catch (x) { toast(t('failed'), 'err'); }
    });
  }

  // ---------------------------------------------------------------- boot
  window.addEventListener('online', () => { state.online = true; if (state.session) refresh(); });
  window.addEventListener('offline', () => { state.online = false; render(); });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.installPrompt = e; });
  window.addEventListener('hashchange', () => { if (!state.session) return; const before = state.page + state.param; readHash(); if (before !== state.page + state.param) render(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  (async function boot() {
    readHash(); render();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      }).catch(() => {});
      // A newer version took over: reload once so the screen shows it (not on first install, not while a form is open).
      const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloaded || !hadController || document.querySelector('.overlay, .sheet')) return;
        reloaded = true; location.reload();
      });
    }
    const ok = await initSupabase().catch(() => false);
    if (ok && state.session) { await checkMfa(); if (!state.mfa && !state.passMode) await loadData(); }
    state.loading = false; render();
  })();

  window.FDPortal = { state, render, refresh }; // for support/debugging
})();
