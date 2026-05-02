# Frontend and Routes Inventory (2026-04-29)

Scope: routes, views, and frontend (Inertia + React). This file lists public functions, helpers, and features to reduce duplicate work.

## Entry points and tooling
- resources/views/app.blade.php
  - Inertia root template; includes @routes, @viteReactRefresh, and @vite for app and page components.
  - Loads Inter font and Font Awesome kit; renders @inertia.
- resources/js/app.jsx
  - createInertiaApp config: title builder, dynamic page resolver via import.meta.glob('./Pages/**/*.jsx'), root render with React 18.
  - Progress bar color: #4B5563.
- resources/js/bootstrap.js
  - Sets window.axios and default X-Requested-With header.
- resources/css/app.css
  - Tailwind base/components/utilities directives.
- vite.config.js
  - laravel-vite-plugin input: resources/js/app.jsx; React plugin enabled.
- package.json
  - Frontend deps: react, react-dom, @inertiajs/react, @headlessui/react, chart.js, react-chartjs-2, sweetalert2, jspdf.

## Route map (routes/web.php + routes/auth.php)

Public portal entry routes
- GET / -> PortalAuthController@showStudentLogin (name: student.login)
- POST /student/login -> PortalAuthController@studentLogin (name: student.login.store)
- GET /kiosk -> PortalAuthController@showKioskLogin (name: kiosk.login)
- POST /kiosk/rfid/check -> PortalAuthController@checkKioskRfid (name: kiosk.rfid.check)
- POST /kiosk/login -> PortalAuthController@kioskLogin (name: kiosk.login.store)
- GET /system -> PortalAuthController@showSystemLogin (name: system.login)
- POST /system/login -> PortalAuthController@systemLogin (name: system.login.store)

Student-authenticated routes (middleware auth:student)
- GET /student/home -> PortalPageController@studentHome (name: student.home)
- GET /kiosk/home -> PortalPageController@kioskHome (name: kiosk.home)
- POST /kiosk/payment/smart-card -> PortalPageController@payViaSmartCard (name: kiosk.payment.smart-card)
- POST /kiosk/payment/online -> PortalPageController@payOnline (name: kiosk.payment.online)
- GET /kiosk/payment/online/status/{transaction} -> PortalPageController@payOnlineStatus (name: kiosk.payment.online.status)
- POST /student/notifications/{notification}/read -> PortalNotificationController@markStudentAsRead (name: student.notifications.read)
- POST /student/logout -> PortalAuthController@studentLogout (name: student.logout)
- POST /kiosk/logout -> PortalAuthController@kioskLogout (name: kiosk.logout)

System-authenticated routes (middleware auth:web)
- GET /system/home -> SystemDashboardController@index (name: system.home)
- GET /system/smart-card/management -> SystemManagementController@smartCardManagement (name: system.smart-card.management)
- POST /system/smart-card/management/{student}/status -> SystemManagementController@updateSmartCardStatus (name: system.smart-card.management.status.update)
- GET /system/smart-card/loading -> SystemManagementController@smartCardLoading (name: system.smart-card.loading)
- GET /system/smart-card/transactions -> SystemManagementController@smartCardTransactions (name: system.smart-card.transactions)
- GET /system/assessment -> SystemManagementController@assessment (name: system.assessment)
- POST /system/assessment -> SystemManagementController@storeAssessment (name: system.assessment.store)
- GET /system/student-ledgers -> SystemManagementController@studentLedgers (name: system.student-ledgers)
- GET /system/student-ledgers/{student} -> SystemManagementController@showStudentLedger (name: system.student-ledgers.show)
- GET /system/smart-card/loading/student-lookup -> SystemManagementController@lookupSmartCardStudent (name: system.smart-card.loading.student-lookup)
- POST /system/smart-card/loading -> SystemManagementController@storeSmartCardLoading (name: system.smart-card.loading.store)
- PUT /system/profile -> SystemManagementController@updateOwnProfile (name: system.profile.update)
- GET /system/audit-logs -> SystemManagementController@auditLogs (name: system.audit-logs)
- GET /system/management/students -> SystemManagementController@students (name: system.management.students)
- GET /system/management/students/create -> SystemManagementController@createStudent (name: system.management.students.create)
- POST /system/management/students -> SystemManagementController@storeStudent (name: system.management.students.store)
- GET /system/management/students/{student} -> SystemManagementController@showStudent (name: system.management.students.show)
- GET /system/management/students/{student}/edit -> SystemManagementController@editStudent (name: system.management.students.edit)
- PUT /system/management/students/{student} -> SystemManagementController@updateStudent (name: system.management.students.update)
- POST /system/management/students/{student}/activate -> SystemManagementController@activateStudent (name: system.management.students.activate)
- POST /system/management/students/{student}/bind-rfid -> SystemManagementController@bindStudentRfid (name: system.management.students.bind-rfid)
- POST /system/management/students/{student}/deactivate -> SystemManagementController@deactivateStudent (name: system.management.students.deactivate)
- POST /system/management/students/{student}/archive -> SystemManagementController@archiveStudent (name: system.management.students.archive)
- POST /system/management/students/{student}/restore -> SystemManagementController@restoreStudent (name: system.management.students.restore)
- GET /system/management/system-users -> SystemManagementController@systemUsers (name: system.management.system-users)
- GET /system/management/system-users/create -> SystemManagementController@createSystemUser (name: system.management.system-users.create)
- POST /system/management/system-users -> SystemManagementController@storeSystemUser (name: system.management.system-users.store)
- GET /system/management/system-users/{user} -> SystemManagementController@showSystemUser (name: system.management.system-users.show)
- GET /system/management/system-users/{user}/edit -> SystemManagementController@editSystemUser (name: system.management.system-users.edit)
- PUT /system/management/system-users/{user} -> SystemManagementController@updateSystemUser (name: system.management.system-users.update)
- POST /system/management/system-users/{user}/activate -> SystemManagementController@activate (name: system.management.system-users.activate)
- POST /system/management/system-users/{user}/deactivate -> SystemManagementController@deactivate (name: system.management.system-users.deactivate)
- POST /system/management/system-users/{user}/archive -> SystemManagementController@archive (name: system.management.system-users.archive)
- POST /system/management/system-users/{user}/restore -> SystemManagementController@restore (name: system.management.system-users.restore)
- GET /system/management/college -> SystemManagementController@collegeManagement (name: system.management.college)
- PUT /system/management/college/schools/{college} -> SystemManagementController@updateCollege (name: system.management.college.schools.update)
- POST /system/management/college/schools/{college}/activate -> SystemManagementController@activateCollege (name: system.management.college.schools.activate)
- POST /system/management/college/schools/{college}/deactivate -> SystemManagementController@deactivateCollege (name: system.management.college.schools.deactivate)
- POST /system/management/college/schools -> SystemManagementController@storeCollege (name: system.management.college.schools.store)
- PUT /system/management/college/programs/{program} -> SystemManagementController@updateProgram (name: system.management.college.programs.update)
- POST /system/management/college/programs/{program}/activate -> SystemManagementController@activateProgram (name: system.management.college.programs.activate)
- POST /system/management/college/programs/{program}/deactivate -> SystemManagementController@deactivateProgram (name: system.management.college.programs.deactivate)
- POST /system/management/college/programs -> SystemManagementController@storeProgram (name: system.management.college.programs.store)
- POST /system/management/college/year-levels -> SystemManagementController@storeCollegeYearLevel (name: system.management.college.year-levels.store)
- PUT /system/management/college/year-levels/{option} -> SystemManagementController@updateCollegeYearLevel (name: system.management.college.year-levels.update)
- POST /system/management/college/year-levels/{option}/activate -> SystemManagementController@activateCollegeYearLevel (name: system.management.college.year-levels.activate)
- POST /system/management/college/year-levels/{option}/deactivate -> SystemManagementController@deactivateCollegeYearLevel (name: system.management.college.year-levels.deactivate)
- GET /system/management/basic-education -> SystemManagementController@basicEducationManagement (name: system.management.basic-education)
- POST /system/management/basic-education/options -> SystemManagementController@storeBasicEducationOption (name: system.management.basic-education.options.store)
- PUT /system/management/basic-education/options/{option} -> SystemManagementController@updateBasicEducationOption (name: system.management.basic-education.options.update)
- POST /system/management/basic-education/options/{option}/activate -> SystemManagementController@activateBasicEducationOption (name: system.management.basic-education.options.activate)
- POST /system/management/basic-education/options/{option}/deactivate -> SystemManagementController@deactivateBasicEducationOption (name: system.management.basic-education.options.deactivate)
- POST /system/logout -> PortalAuthController@systemLogout (name: system.logout)

Shared utility routes
- GET /portal/session -> PortalSessionController (invokable)

Auth routes (routes/auth.php)
- GET /login -> AuthenticatedSessionController@create (name: login)
- POST /login -> AuthenticatedSessionController@store
- POST /logout -> AuthenticatedSessionController@destroy (name: logout)

## Views (resources/views)
- resources/views/app.blade.php
  - Inertia layout, dynamic page component loading via @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"]).
- resources/views/emails/kiosk-payment-receipt.blade.php
  - HTML email receipt template; sections: header, summary cards, transaction details, student details, footer.

## Frontend code inventory by file

resources/js/utils/receiptPrinter.js
- escapeHtml(value): Basic HTML escaping for labels and values.
- sanitizeFileName(value): Creates safe, lowercase slug for filenames.
- buildReceiptRows(rows): Maps receipt rows into HTML row markup.
- buildReceiptHtml({ receiptTitle, sections, footerText, autoPrint }): Builds printable HTML with optional auto-print script.
- printReceiptTemplate({ receiptTitle, details, sections, footerText }): Opens a new window and prints receipt HTML.
- downloadReceiptPdfTemplate({ receiptTitle, details, sections, footerText, fileName }): Renders receipt to canvas via html2canvas in iframe, saves PDF via jsPDF.

resources/js/utils/confirmPortalLogout.js
- confirmPortalLogout(logoutRoute, options): SweetAlert confirmation, posts logout via Inertia router.

resources/js/hooks/useSystemSideNavState.js
- useSystemSideNavState(): Persists side nav collapsed state in localStorage; returns { isSideNavCollapsed, toggleSideNav }.

resources/js/config/systemRoleViews.js
- SYSTEM_ROLE_VIEWS: Map for role titles.
- getSystemRoleView(role): Returns role view config with fallback title.

resources/js/Components/System/SystemNotificationPopover.jsx
- SystemNotificationPopover(props): Notification bell with popover and modal list.
- formatDateTime(value): Locale date-time display.
- formatMoney(value): Currency formatting.
- formatTimeAgo(value): Relative time display.
- openNotificationDetails(notification): Marks as read locally and via POST when needed.
- filteredNotifications (useMemo): Filters by status and keyword.
- unreadBadgeCount (useMemo): Computes unread badge count from local or server count.
- openAllNotifications(): Opens full modal.

resources/js/Components/System/SideNav.jsx
- SideNav({ isCollapsed, onToggleCollapse }): System portal side navigation and profile modal.
- resetProfileForm(): Resets profile edit form to current values.
- openProfileModal(), closeProfileModal(): Toggles profile modal state.
- submitProfileUpdate(): PUT to system.profile.update when editing.
- fullNameFromForm (useMemo): Builds full name from form values.

resources/js/Components/System/PageHeader.jsx
- PageHeader({ title, breadcrumbs, actions }): Header layout with breadcrumb map.

resources/js/Pages/Errors/Forbidden.jsx
- Forbidden({ message }): 403 page with role-based back link.

resources/js/Pages/Portals/Student/Login.jsx
- StudentLogin({ status }): Student login form.
- submit(event): POST student.login.store.

resources/js/Pages/Portals/Student/Home.jsx
- StudentHome(): Student portal dashboard with tabs.
- tabs (useMemo): Overview, Transaction History, Financial Ledger.
- transactionTypeOptions (useMemo): Distinct transaction type filters.
- filteredTransactionHistory (useMemo): Filter by keyword, date range, type.
- formatMoney(value), formatSignedAmount(value), formatDate(value), formatTime(value).
- statusBadgeClass(status): Styles for success/expired/default.
- printTransactionReceipt(transaction): Uses printReceiptTemplate.
- downloadTransactionReceipt(transaction): Uses downloadReceiptPdfTemplate.
- renderTransactionsTable(rows): Responsive table/cards for transactions.

resources/js/Pages/Portals/Kiosk/Login.jsx
- KioskLogin(): RFID-based kiosk login with on-screen keyboard.
- keyboardRows (useMemo): Keyboard layout definition.
- appendPasswordCharacter(value), removePasswordCharacter(), clearPassword().
- resolveKeyboardCharacter(keyData): Applies shift/caps to key.
- handleKeyboardKeyPress(keyData): Keyboard input handler.
- showRfidAlert(formErrors): SweetAlert for RFID-related errors.
- verifyRfid(event): POST kiosk.rfid.check via axios.
- submit(event): POST kiosk.login.store, reset state on success.

resources/js/Pages/Portals/Kiosk/Home.jsx
- KioskHome(): Payment kiosk dashboard for smart card and online payments.
- peso(value): Currency formatting.
- formatDateTime(value): Locale date-time display.
- canQuickAddSmart(value), canQuickAddOnline(value): Amount guard helpers.
- appendDigit(currentValue, digit, maxValue), backspaceValue(currentValue).
- confirmSmartCardPayment(): Validates, confirms, POST kiosk.payment.smart-card, prints receipt.
- confirmOnlinePayment(): Validates, POST kiosk.payment.online, redirects to checkout_url.
- confirmKioskLogout(): SweetAlert confirmation, POST kiosk.logout.

resources/js/Pages/Portals/Kiosk/PaymentStatus.jsx
- KioskPaymentStatus(): Displays PayMongo checkout status.
- formatMoney(value), formatDateTime(value).
- statusClass (computed): Status badge class.
- printReceipt(): Prints receipt when success.

resources/js/Pages/Portals/System/Login.jsx
- SystemLogin({ status }): System portal login form.
- submit(event): POST system.login.store.

resources/js/Pages/Portals/System/Home.jsx
- SystemHome(): Role-based dashboard with charts and recent activity.
- ChartJS.register(...): Chart.js setup.
- selectedTrend (useMemo), cashierTrendChartData (useMemo), cashierTrendChartOptions (useMemo).
- formatTimeAgo(timestamp): Relative time label.

resources/js/Pages/Portals/System/AuditLogs.jsx
- AuditLogs(): Audit log list and detail modal.
- updateFilters(field, value): Updates filters via router.get.
- formatDateTimeParts(value): Splits date/time.

resources/js/Pages/Portals/System/Assessment.jsx
- SystemAssessment(): Fee assessment entry and listing.
- updateFilters(field, value), resetFilters().
- submitAssessment(event): POST system.assessment.store.
- formatDateTime(value).

resources/js/Pages/Portals/System/Smart Card/Loading.jsx
- SmartCardLoading(): Loads smart card balance for student.
- submitLoading(event): POST system.smart-card.loading.store.
- performStudentLookup(rawIdNumber): GET system.smart-card.loading.student-lookup.
- handleStudentLookupBlur(): Lookup on blur.
- formatDateTime(value).

resources/js/Pages/Portals/System/Smart Card/Management.jsx
- SmartCardManagement(): Smart card list, status changes, and detail modal.
- updateFilters(field, value).
- formatStatusLabel(status), statusBadgeClass(status), formatCategoryLabel(category), formatDateTime(value).
- openStatusModal(card), closeStatusModal().
- submitStatusUpdate(): POST system.smart-card.management.status.update.
- openLoadingPage(card): GET system.smart-card.loading with id_number.
- openTransactionsPage(card): GET system.smart-card.transactions with search.

resources/js/Pages/Portals/System/Smart Card/Transactions.jsx
- SmartCardTransactions(): Transaction list and detail modal.
- formatDateTime(value), formatCategoryLabel(category), formatTransactionLabel(transaction), formatPaymentMethod(transaction).
- formatMoney(value), formatOptionalMoney(value), statusBadgeClass(status).
- formatRoleLabel(role), formatReceiptDate(value), formatReceiptTime(value).
- printReceipt(transaction): Uses printReceiptTemplate.
- updateFilters(field, value), resetFilters().

resources/js/Pages/Portals/System/Ledgers/Index.jsx
- StudentLedgersIndex(): Student ledger index.
- updateFilters(field, value), resetFilters().

resources/js/Pages/Portals/System/Ledgers/View.jsx
- StudentLedgerView(): Ledger detail view.
- formatMoney(value), formatDate(value).

resources/js/Pages/Portals/System/Management/Students.jsx
- StudentsManagement(): Student management list with archived modal.
- updateFilters(field, value).
- confirmArchive(studentId), confirmActivate(studentId), confirmDeactivate(studentId), confirmRestore(studentId).
- confirmBindRfid(student): SweetAlert prompt and POST bind-rfid.
- filteredArchivedStudents (useMemo).

resources/js/Pages/Portals/System/Management/StudentsCreate.jsx
- StudentsCreate(): Create student form with education-level branching.
- toNullableInt(value).
- selectedEducationLevelCode (useMemo) + filteredPrograms/yearLevels/gradeLevels/strands/sections (useMemo).
- generatedEmailPreview (useMemo) + auto email update effect.
- Effects to reset invalid dependent fields.
- submit(event): Validates, prompts RFID, then submitStudentWithRfid().
- validateImportantFields().
- submitStudentWithRfid(rfidNumber): POST system.management.students.store.

resources/js/Pages/Portals/System/Management/StudentsEdit.jsx
- StudentsEdit(): Edit student form with education-level branching.
- toNullableInt(value).
- selectedEducationLevelCode (useMemo) + filteredPrograms/yearLevels/gradeLevels/strands/sections (useMemo).
- generatedEmailPreview (useMemo) + auto email update effect.
- Effects to reset invalid dependent fields.
- submit(event): PUT system.management.students.update.

resources/js/Pages/Portals/System/Management/StudentsView.jsx
- StudentsView(): Read-only student profile.

resources/js/Pages/Portals/System/Management/SystemUsers.jsx
- SystemUsersManagement(): System user list with archived modal.
- updateFilters(field, value).
- confirmArchive(userId), confirmActivate(userId), confirmDeactivate(userId), confirmRestore(userId).
- filteredArchivedUsers (useMemo).

resources/js/Pages/Portals/System/Management/SystemUsersCreate.jsx
- SystemUsersCreate(): Create system user form.
- submit(event): POST system.management.system-users.store.
- sanitizeNamePart(value), buildAutoEmail(firstname, lastname), updateNameAndEmail(field, value).

resources/js/Pages/Portals/System/Management/SystemUsersEdit.jsx
- SystemUsersEdit(): Edit system user form.
- submit(event): PUT system.management.system-users.update.
- sanitizeNamePart(value), buildAutoEmail(firstname, lastname), updateNameAndEmail(field, value).

resources/js/Pages/Portals/System/Management/SystemUsersView.jsx
- SystemUsersView(): Read-only system user profile.

resources/js/Pages/Portals/System/Management/CollegeManagement.jsx
- CollegeManagement(): Schools, programs, and year level management.
- filteredSchools, filteredPrograms, filteredYearLevels (useMemo).
- activeColleges (useMemo).
- closeModal(), openCreateSchoolModal(), openEditSchoolModal(), openCreateProgramModal(), openEditProgramModal(), openCreateYearLevelModal(), openEditYearLevelModal().
- submitModal(event): POST/PUT school, program, or year level changes.
- confirmToggleSchool(school), confirmToggleProgram(program), confirmToggleYearLevel(yearLevel).

resources/js/Pages/Portals/System/Management/BasicEducationManagement.jsx
- Constants: LEVEL_CODE_LABELS, OPTION_TYPE_LABELS, GRADE_LEVEL_SORT_ORDER, getGradeLevelSortValue(name).
- BasicEducationManagement(): Basic education options and sections management.
- levelByCode (useMemo), gradeLevelOptions/strandOptions/sectionOptions (useMemo).
- selectedSectionGradeOption (useMemo), requiresStrandForSelectedSection.
- sectionGradeChoices, sectionGradeFilterChoices, selectedSectionGradeForFilter (useMemo).
- sectionStrandFilterChoices, strandChoicesForSelectedGrade (useMemo).
- filteredRows (useMemo) with filters by tab and search.
- closeModal(), openCreateModal(), openEditModal().
- submitModal(event): POST/PUT options with conditional data.
- toggleOption(option): Activate/deactivate option.
- getCreateLabel().

## Controllers and services inventory

app/Http/Controllers/SystemManagementController.php
- smartCardManagement(): Cashier-only smart card list with filters and derived balances.
- updateSmartCardStatus(): Update smart card status with audit logging.
- smartCardLoading(): Cashier loading view + recent transactions.
- smartCardTransactions(): Cashier/finance combined smart card + online transactions view.
- assessment(): Cashier assessment list + filters.
- storeAssessment(): Create assessment entry and audit log.
- studentLedgers(): Cashier/finance student ledger index.
- showStudentLedger(): Ledger detail + finance snapshot.
- storeSmartCardLoading(): Create smart card top-up, notify student, audit log.
- lookupSmartCardStudent(): Lookup student by ID number for loading.
- updateOwnProfile(): Update current system user profile + audit log.
- auditLogs(): Admin/cashier audit log list + filter + pagination.
- students(): Admin student list + archived list.
- createStudent(): Admin create student view + education config.
- storeStudent(): Admin create student with validation + audit log.
- showStudent(): Admin student detail view.
- editStudent(): Admin student edit view + education config.
- updateStudent(): Admin update student + audit log.
- activateStudent(), deactivateStudent(): Toggle active status with audit log.
- bindStudentRfid(): Bind RFID to student.
- archiveStudent(), restoreStudent(): Archive/restore with audit log.
- collegeManagement(): Admin schools/programs/year-levels view data.
- storeCollege(), updateCollege(), activateCollege(), deactivateCollege(): Manage colleges + audit log.
- storeProgram(), updateProgram(), activateProgram(), deactivateProgram(): Manage programs + audit log.
- storeCollegeYearLevel(), updateCollegeYearLevel(), activateCollegeYearLevel(), deactivateCollegeYearLevel(): Manage college year levels.
- basicEducationManagement(): Basic education levels/options view data.
- storeBasicEducationOption(), updateBasicEducationOption(), activateBasicEducationOption(), deactivateBasicEducationOption(): Manage basic education options.
- systemUsers(): Admin system users list + archived list.
- createSystemUser(), storeSystemUser(): Create system users + audit log.
- showSystemUser(), editSystemUser(), updateSystemUser(): System user detail/edit + audit log.
- activate(), deactivate(), archive(), restore(): System user status toggles + audit log.
- Private helpers: assessmentFeeTypeOptions(), buildStudentFinanceSnapshot(), buildAssessmentLedgerSubtitle(), resolveStudentYearLevelLabel(), normalizeOrNumber(), transactionBelongsToStudent(), extractFirstNumeric(), parseNumericValue(), collegeEducationLevelId(), abortUnlessCollegeYearLevelOption(), studentEducationConfig(), selectedEducationLevelCode(), normalizeCodeName(), generateStudentEmail().

app/Http/Controllers/SystemDashboardController.php
- index(): Admin/cashier dashboard data (audit activity, summaries, trends, recent transactions).
- Private helpers: successfulTransactionStatuses(), applySuccessfulTransactionStatusFilter().

app/Http/Controllers/PortalPageController.php
- studentHome(): Student dashboard + finance snapshot.
- kioskHome(): Kiosk dashboard + finance snapshot.
- payViaSmartCard(): Smart card payment, receipt payload + email.
- payOnline(): Create PayMongo checkout session for kiosk online payment.
- payOnlineStatus(): Sync checkout status, render payment status, email receipt.
- Private helpers: buildStudentFinanceSnapshot(), resolveKioskProcessorUser(), buildAssessmentLedgerSubtitle(), resolveStudentYearLevelLabel(), normalizeOrNumber(), createPaymongoCheckoutSession(), retrievePaymongoCheckoutSession(), syncOnlineTransactionFromCheckout(), paymongoSecretKey(), paymongoBaseUrl(), extractPaymongoErrorMessage(), unixTimestampToIsoString(), transactionBelongsToStudent(), sendOnlineReceiptEmailIfNeeded(), sendKioskReceiptEmail(), resolvePostedPayments(), extractFirstNumeric(), parseNumericValue().

app/Http/Controllers/PortalAuthController.php
- showStudentLogin(), studentLogin().
- showSystemLogin(), systemLogin().
- showKioskLogin(), kioskLogin().
- checkKioskRfid(): Validate RFID status.
- studentLogout(), kioskLogout(), systemLogout().
- Private helper: logoutStudentPortal().

app/Http/Controllers/PortalNotificationController.php
- markStudentAsRead(): Mark a single student notification as read.
- markAllStudentAsRead(): Mark all student notifications as read.

app/Http/Controllers/PortalSessionController.php
- __invoke(): Returns current student/system session identity data.

app/Http/Controllers/Auth/AuthenticatedSessionController.php
- create(): System login page.
- store(): System login handler.
- destroy(): Logout (web guard).

app/Http/Controllers/ProfileController.php
- edit(): Profile edit view.
- update(): Profile update with email verification reset.
- destroy(): Delete user account and logout.

app/Support/SystemAuditLogger.php
- SystemAuditLogger::record(): Writes AuditLog with admin details, metadata, and request info.

## Models inventory

app/Models/User.php
- fillable: firstname, middlename, lastname, suffix, id_number, role, is_active, archived_at, email, password.
- casts: email_verified_at datetime, archived_at datetime, password hashed.
- accessor: getNameAttribute().
- Attribute mutator/accessor: role() lowercases on get/set.

app/Models/Student.php
- fillable: firstname, middlename, lastname, suffix, id_number, email, rfid_number, smart_card_status, education_level_id, college_id, program_id, year_level_option_id, grade_level_option_id, strand_option_id, section_option_id, is_active, archived_at, password.
- casts: archived_at datetime, password hashed.
- accessor: getNameAttribute().
- relations: educationLevel(), college(), program(), yearLevelOption(), gradeLevelOption(), strandOption(), sectionOption(), assessments().

app/Models/Transaction.php
- fillable: user_id, type, amount, direction, status, reference_id, metadata, paymongo_checkout_session_id, paymongo_payment_intent_id, paymongo_payment_id.
- casts: amount decimal:2, metadata array, created_at/updated_at datetime.
- relations: user().

app/Models/SmartCardTransaction.php
- timestamps disabled.
- fillable: student_id, cashier_user_id, reference_number, amount, category, student_id_number, student_name, cashier_id_number, cashier_name.
- casts: amount decimal:2, created_at datetime.
- relations: student(), cashier().

app/Models/StudentAssessment.php
- fillable: student_id, cashier_user_id, fee_type, amount, school_year, term, year_level_snapshot, description.
- casts: amount decimal:2, created_at/updated_at datetime.
- relations: student(), cashier().

app/Models/LedgerEntry.php
- fillable: user_id, assessment_id, transaction_id, entry_date, or_number, entry_type, description, assessment_amount, payment_amount, running_balance, notes.
- casts: entry_date date, assessment_amount/payment_amount/running_balance decimal:2, created_at/updated_at datetime.
- relations: user(), transaction().

app/Models/EducationLevel.php
- fillable: code, name.
- relations: options().

app/Models/EducationLevelOption.php
- fillable: education_level_id, grade_level_option_id, strand_option_id, option_type, name, code_name, is_active, sort_order.
- relations: educationLevel(), gradeLevelOption() (self), strandOption() (self), sectionOptions() (self).

app/Models/College.php
- fillable: name, code_name, is_active.
- relations: programs().

app/Models/Program.php
- fillable: college_id, name, code_name, is_active.
- relations: college().

app/Models/AuditLog.php
- timestamps disabled.
- fillable: admin_user_id, admin_name, admin_role, action, description, target_type, target_id, metadata, ip_address, user_agent, created_at.
- casts: metadata array, created_at datetime.
- relations: admin().

## Notes to avoid duplication
- buildStudentFinanceSnapshot() appears in both SystemManagementController and PortalPageController with similar logic.

## Middleware, policies, guards/roles, notifications, jobs, mail templates

Middleware
- app/Http/Middleware/HandleInertiaRequests.php
  - root view: app.
  - share(): flash (success/error/kiosk_receipt), auth (user/student/system), notifications (items + unread_count) from current actor (student or system).
- bootstrap/app.php
  - web middleware appends HandleInertiaRequests and AddLinkHeadersForPreloadedAssets.
  - 403 errors render Inertia Errors/Forbidden when not JSON.
  - public path switches to public_html when present and build manifest exists there.

Policies
- No app/Policies or AuthServiceProvider policy mappings found in this repo.

Guards and roles
- config/auth.php
  - Default guard: web (env AUTH_GUARD, default web).
  - Guards: web (provider users), student (provider students), both session drivers.
  - Providers: users -> App\Models\User, students -> App\Models\Student.
- Role usage (from controllers and SystemAuditLogger): admin, cashier, finance; student uses separate student guard.
- User model lowercases role attribute via role() Attribute mutator/accessor.

Notifications
- app/Notifications/SmartCardLoadedNotification.php
  - Channel: database.
  - Payload: title, description, reference_number, amount, cashier_name, event_type.
- app/Notifications/KioskPaymentReceiptNotification.php
  - Channel: mail.
  - Mail view: emails.kiosk-payment-receipt with app/student/payment details.
  - formatPaidAt() normalizes timestamp in Asia/Manila.

Jobs
- No app/Jobs classes found.

Mail templates
- resources/views/emails/kiosk-payment-receipt.blade.php
  - Used by KioskPaymentReceiptNotification.
