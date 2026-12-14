export type UserRole = "super_admin" | "admin" | "employee" | "instructor" | "student";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  employee_code?: string | null;
  roll_number?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  headline?: string | null;
  bio?: string | null;
  status: "active" | "suspended" | "pending";
  streak_days: number;
  points: number;
  goals_in_month: number;
  last_active_at?: string | null;
  created_at?: string;
  permissions?: string[];
  unread_notifications_count?: number;
  unread_messages_count?: number;
  enrollments_count?: number;
  instructed_courses_count?: number;
  certificates_count?: number;
  payments_count?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface Category {
  id: number;
  parent_id?: number | null;
  parent?: { id: number; name: string } | null;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  color: string;
  is_active: boolean;
  sort_order: number;
  courses_count?: number;
}

export interface Course {
  id: number;
  category_id?: number | null;
  instructor_id: number;
  category?: Category | null;
  instructor?: { id: number; name: string; email?: string; headline?: string } | null;
  title: string;
  slug: string;
  subtitle?: string | null;
  description?: string | null;
  thumbnail_url?: string | null;
  preview_video_url?: string | null;
  level: "beginner" | "intermediate" | "advanced";
  language: string;
  price: string | number;
  discount_price?: string | number | null;
  duration_minutes: number;
  is_featured: boolean;
  status: "draft" | "published" | "archived";
  rating_avg: string | number;
  rating_count: number;
  modules_count?: number;
  lessons_count?: number;
  enrollments_count?: number;
  batches_count?: number;
  modules?: CourseModule[];
  study_materials?: StudyMaterial[];
}

export interface CourseModule {
  id: number;
  course_id: number;
  title: string;
  description?: string | null;
  sort_order: number;
  is_published: boolean;
  lessons?: Lesson[];
}

export interface Lesson {
  id: number;
  course_id: number;
  module_id: number;
  title: string;
  slug: string;
  type: "video" | "article" | "quiz" | "resource" | "live";
  video_url?: string | null;
  video_duration_seconds: number;
  content?: string | null;
  attachment_url?: string | null;
  is_free_preview: boolean;
  is_published: boolean;
  sort_order: number;
}

export interface StudyMaterial {
  id: number;
  course_id: number;
  lesson_id?: number | null;
  title: string;
  description?: string | null;
  file_path: string;
  file_name: string;
  file_type?: string | null;
  file_size: number;
  download_count: number;
}

export interface Batch {
  id: number;
  course_id: number;
  instructor_id: number;
  course?: { id: number; title: string; slug?: string; instructor?: { id: number; name: string } | null } | null;
  instructor?: { id: number; name: string; email?: string } | null;
  name: string;
  code: string;
  start_date: string;
  end_date?: string | null;
  schedule_summary?: string | null;
  max_students: number;
  status: "upcoming" | "active" | "completed" | "cancelled";
  enrollments_count?: number;
  live_classes_count?: number;
}

export interface Enrollment {
  id: number;
  user_id: number;
  course_id: number;
  batch_id?: number | null;
  student?: { id: number; name: string; email: string; avatar_url?: string | null } | null;
  course?: { id: number; title: string; slug?: string; instructor?: { id: number; name: string } | null } | null;
  batch?: { id: number; name: string; code?: string } | null;
  status: "active" | "completed" | "paused" | "cancelled";
  progress_percent: string | number;
  completed_lessons_count: number;
  total_watch_seconds: number;
  enrolled_at: string;
  completed_at?: string | null;
}

export interface LiveClass {
  id: number;
  course_id: number;
  batch_id?: number | null;
  instructor_id: number;
  course?: { id: number; title: string } | null;
  batch?: { id: number; name: string; code?: string } | null;
  instructor?: { id: number; name: string; email?: string } | null;
  title: string;
  description?: string | null;
  provider: "jitsi" | "zoom" | "google_meet" | "custom";
  meeting_id?: string | null;
  meeting_url: string;
  host_url?: string | null;
  passcode?: string | null;
  scheduled_at: string;
  duration_minutes: number;
  ends_at?: string | null;
  status: "scheduled" | "live" | "completed" | "rescheduled" | "cancelled";
  cancel_reason?: string | null;
  reminder_sent_at?: string | null;
  recording_url?: string | null;
  recording_duration_seconds?: number | null;
  attendances_count?: number;
}

export interface AttendanceRecord {
  id: number;
  live_class_id?: number | null;
  course_id: number;
  batch_id?: number | null;
  student_id: number;
  student?: { id: number; name: string; email: string } | null;
  course?: { id: number; title: string } | null;
  batch?: { id: number; name: string; code?: string } | null;
  live_class?: { id: number; title: string; scheduled_at?: string } | null;
  attendance_date: string;
  status: "present" | "absent" | "late" | "excused";
  duration_minutes: number;
  notes?: string | null;
}

export interface Assignment {
  id: number;
  course_id: number;
  batch_id?: number | null;
  instructor_id: number;
  course?: { id: number; title: string } | null;
  batch?: { id: number; name: string } | null;
  instructor?: { id: number; name: string } | null;
  title: string;
  description?: string | null;
  instructions?: string | null;
  max_score: string | number;
  passing_score: string | number;
  due_at?: string | null;
  allow_late_submission: boolean;
  status: "draft" | "published" | "closed";
  submissions_count?: number;
}

export interface AssignmentSubmission {
  id: number;
  assignment_id: number;
  student_id: number;
  student?: { id: number; name: string; email: string } | null;
  submission_text?: string | null;
  file_name?: string | null;
  submitted_at: string;
  is_late: boolean;
  score?: string | number | null;
  feedback?: string | null;
  status: "submitted" | "graded" | "returned" | "resubmitted";
}

export interface QuestionBankItem {
  id: number;
  course_id?: number | null;
  category_id?: number | null;
  course?: { id: number; title: string } | null;
  category?: { id: number; name: string } | null;
  type: "mcq" | "multi_select" | "true_false" | "short_answer" | "essay";
  difficulty: "easy" | "medium" | "hard";
  question_text: string;
  options_json?: string[] | null;
  correct_answer_json?: string[] | null;
  explanation?: string | null;
  marks: string | number;
  is_active: boolean;
}

export interface Exam {
  id: number;
  course_id: number;
  batch_id?: number | null;
  instructor_id: number;
  course?: { id: number; title: string } | null;
  instructor?: { id: number; name: string } | null;
  title: string;
  description?: string | null;
  duration_minutes: number;
  total_marks: string | number;
  passing_marks: string | number;
  max_attempts: number;
  status: "draft" | "published" | "archived";
  questions_count?: number;
  attempts_count?: number;
}

export interface ExamAttempt {
  id: number;
  exam_id: number;
  student_id: number;
  exam?: { id: number; title: string; passing_marks?: number; course?: { id: number; title: string } | null } | null;
  student?: { id: number; name: string; email: string } | null;
  attempt_number: number;
  submitted_at?: string | null;
  obtained_marks: string | number;
  total_marks: string | number;
  percentage: string | number;
  grade?: string | null;
  is_passed: boolean;
  status: "in_progress" | "submitted" | "graded" | "published";
  remarks?: string | null;
}

export interface Certificate {
  id: number;
  user_id: number;
  course_id: number;
  student?: { id: number; name: string; email: string } | null;
  course?: { id: number; title: string } | null;
  issuer?: { id: number; name: string } | null;
  certificate_number: string;
  verification_code: string;
  title: string;
  grade?: string | null;
  score_percent?: string | number | null;
  issued_at: string;
  status: "issued" | "revoked";
}

export interface Payment {
  id: number;
  user_id: number;
  user?: { id: number; name: string; email: string } | null;
  course?: { id: number; title: string } | null;
  subscription?: { id: number; plan?: { id: number; name: string } | null } | null;
  coupon?: { id: number; code: string } | null;
  invoice_number: string;
  transaction_reference?: string | null;
  payment_method: string;
  subtotal_amount: string | number;
  discount_amount: string | number;
  total_amount: string | number;
  currency: string;
  status: "pending" | "paid" | "failed" | "refunded";
  paid_at?: string | null;
}

export interface SubscriptionPlan {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  price: string | number;
  billing_cycle: "monthly" | "quarterly" | "yearly" | "lifetime";
  features_json?: string[] | null;
  trial_days: number;
  is_active: boolean;
  is_popular: boolean;
  subscriptions_count?: number;
}

export interface Subscription {
  id: number;
  user_id: number;
  plan_id: number;
  user?: { id: number; name: string; email: string } | null;
  plan?: { id: number; name: string; price: string | number; billing_cycle: string } | null;
  status: "active" | "trialing" | "past_due" | "cancelled" | "expired";
  starts_at: string;
  ends_at?: string | null;
  auto_renew: boolean;
}

export interface Coupon {
  id: number;
  code: string;
  description?: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: string | number;
  min_purchase_amount: string | number;
  usage_limit?: number | null;
  used_count: number;
  is_active: boolean;
  expires_at?: string | null;
}

export interface SupportTicket {
  id: number;
  user_id: number;
  assigned_to?: number | null;
  user?: { id: number; name: string; email: string; role?: string } | null;
  assignee?: { id: number; name: string; email: string } | null;
  ticket_number: string;
  subject: string;
  category: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "in_progress" | "resolved" | "closed";
  replies_count?: number;
  created_at: string;
  replies?: Array<{
    id: number;
    message: string;
    is_internal_note: boolean;
    created_at: string;
    user?: { id: number; name: string; role: string } | null;
  }>;
}

export interface Announcement {
  id: number;
  author?: { id: number; name: string; role: string } | null;
  course?: { id: number; title: string } | null;
  target_role: string;
  title: string;
  content: string;
  priority: "normal" | "important" | "urgent";
  is_pinned: boolean;
  published_at?: string | null;
}

export interface AppNotification {
  id: number;
  type: string;
  title: string;
  message: string;
  action_url?: string | null;
  read_at?: string | null;
  created_at: string;
  user?: { id: number; name: string; email: string; role: string } | null;
}

export interface MessageItem {
  id: number;
  sender_id: number;
  recipient_id: number;
  subject?: string | null;
  body: string;
  attachment_url?: string | null;
  read_at?: string | null;
  created_at: string;
  sender?: { id: number; name: string; email: string; role: string } | null;
  recipient?: { id: number; name: string; email: string; role: string } | null;
}

export interface RoleRecord {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  is_system: boolean;
  permissions: PermissionRecord[];
}

export interface PermissionRecord {
  id: number;
  name: string;
  slug: string;
  module: string;
}

export interface SettingItem {
  id: number;
  group: string;
  key: string;
  value: string | null;
  type: "string" | "boolean" | "integer" | "json";
  is_public: boolean;
}

export interface AuditLogItem {
  id: number;
  action: string;
  auditable_type?: string | null;
  auditable_id?: number | null;
  description: string;
  old_values_json?: Record<string, unknown> | null;
  new_values_json?: Record<string, unknown> | null;
  ip_address?: string | null;
  created_at: string;
  user?: { id: number; name: string; email: string; role: string } | null;
}

export interface DashboardOverviewData {
  kpis: {
    total_students: number;
    total_instructors: number;
    total_courses: number;
    published_courses: number;
    active_enrollments: number;
    completed_enrollments: number;
    total_revenue: number;
    monthly_revenue: number;
    open_tickets: number;
    upcoming_live_classes: number;
    certificates_issued: number;
    unread_messages: number;
  };
  admin_summary: {
    name: string;
    headline: string;
    avatar_url?: string | null;
    points: number;
    streak_days: number;
    goals_in_month: number;
    live_classes_count: number;
    pending_submissions: number;
    open_tickets_count: number;
  };
  active_course_cards: Array<{
    id: number;
    title: string;
    slug: string;
    category: string;
    instructor_name?: string | null;
    lessons_count: number;
    completed_lessons_avg: number;
    enrollments_count: number;
    progress_percent: number;
    duration_minutes: number;
  }>;
  top_courses: Course[];
  weekly_activity: Array<{
    day_short: string;
    day_number: number;
    date: string;
    is_today: boolean;
    is_active: boolean;
    enrollments: number;
    revenue: number;
    live_classes: number;
    watch_minutes: number;
  }>;
  upcoming_live_classes: LiveClass[];
  recent_payments: Payment[];
  recent_audit_logs: AuditLogItem[];
}

export type CrmLeadStatus =
  | "new"
  | "called"
  | "interested"
  | "follow_up"
  | "no_answer"
  | "not_interested"
  | "converted";

export interface CrmCallLogItem {
  status: CrmLeadStatus;
  note: string;
  called_by: string;
  called_at: string;
}

export interface CrmLead {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  city?: string | null;
  course_interest?: string | null;
  course_id?: number | null;
  course?: { id: number; title: string } | null;
  source: string;
  status: CrmLeadStatus;
  assigned_to?: number | null;
  assigned_name?: string | null;
  call_count: number;
  last_called_at?: string | null;
  next_follow_up_at?: string | null;
  notes?: string | null;
  call_logs_json?: CrmCallLogItem[] | null;
  converted_user_id?: number | null;
  converted_user?: { id: number; name: string; email: string } | null;
  converted_at?: string | null;
  created_at: string;
}

export interface CrmDashboardData {
  kpis: {
    total_leads: number;
    new_leads: number;
    called: number;
    interested: number;
    follow_up: number;
    no_answer: number;
    not_interested: number;
    converted: number;
    total_calls: number;
    due_follow_ups: number;
    conversion_rate: number;
  };
  by_source: Array<{ source: string; total: number; converted: number }>;
  by_marketer: Array<{
    marketer: string;
    total_leads: number;
    total_calls: number;
    interested: number;
    not_interested: number;
    converted: number;
  }>;
  recent_calls: CrmLead[];
}

export interface CrmBackupItem {
  id: number;
  backup_type: "sql_snapshot" | "deleted_lead";
  label: string;
  file_path?: string | null;
  record_count: number;
  file_size_bytes: number;
  creator?: { id: number; name: string } | null;
  expires_at: string;
  days_remaining: number;
  created_at: string;
}

export interface EmployeeProfile {
  id: number;
  user_id: number;
  employee_code: string;
  department: string;
  designation: string;
  monthly_salary: string | number;
  monthly_leave_quota: number;
  joining_date?: string | null;
  bank_account?: string | null;
  notes?: string | null;
}

export interface EmployeeRecord extends User {
  employee_profile?: EmployeeProfile | null;
  open_tasks_count?: number;
  pending_leaves_count?: number;
  employee_salaries?: EmployeeSalary[];
  employee_attendances?: EmployeeAttendance[];
}

export interface EmployeeTask {
  id: number;
  employee_id: number;
  assigned_by?: number | null;
  employee?: { id: number; name: string; email: string; role?: string } | null;
  assigner?: { id: number; name: string; role: string } | null;
  title: string;
  description?: string | null;
  client_name?: string | null;
  category?: string | null;
  priority: "low" | "medium" | "high" | "urgent";
  status: "pending" | "in_progress" | "review" | "completed" | "blocked";
  progress_percent: number;
  due_date?: string | null;
  work_note?: string | null;
  comments_count?: number;
  completed_at?: string | null;
  created_at?: string;
}

export interface EmployeeTaskComment {
  id: number;
  task_id: number;
  user_id: number;
  comment: string;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  } | null;
  created_at: string;
}

export interface TaskSummaryStats {
  total: number;
  pending: number;
  in_progress: number;
  review: number;
  blocked: number;
  completed: number;
  overdue: number;
}

export interface AssignableStaffUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface EmployeeAttendance {
  id: number;
  employee_id: number;
  employee?: { id: number; name: string; email: string } | null;
  attendance_date: string;
  status: "present" | "half_day" | "absent" | "leave" | "wfh";
  check_in_at?: string | null;
  check_out_at?: string | null;
  work_hours: string | number;
  note?: string | null;
}

export interface EmployeeLeave {
  id: number;
  employee_id: number;
  employee?: { id: number; name: string; email: string } | null;
  reviewer?: { id: number; name: string } | null;
  leave_month: string;
  leave_type: "casual" | "sick" | "paid" | "unpaid";
  from_date: string;
  to_date: string;
  total_days: string | number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  review_note?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
}

export interface EmployeeSalary {
  id: number;
  employee_id: number;
  employee?: { id: number; name: string; email: string } | null;
  salary_month: string;
  base_salary: string | number;
  bonus: string | number;
  deductions: string | number;
  net_salary: string | number;
  status: "pending" | "processing" | "paid";
  payment_method: "bank_transfer" | "upi" | "cash";
  paid_at?: string | null;
  notes?: string | null;
}

export interface OfficeExpense {
  id: number;
  title: string;
  category: string;
  vendor_name?: string | null;
  amount: string | number;
  expense_date: string;
  payment_mode: "upi" | "bank_transfer" | "card" | "cash";
  status: "paid" | "pending" | "reimbursed";
  reference_no?: string | null;
  notes?: string | null;
  recorder?: { id: number; name: string } | null;
}

export interface OfficeClient {
  id: number;
  company_name: string;
  contact_name: string;
  phone?: string | null;
  email?: string | null;
  service_type: string;
  assigned_employee_id?: number | null;
  assigned_employee?: { id: number; name: string; email: string } | null;
  project_value: string | number;
  paid_amount: string | number;
  status: "lead" | "active" | "on_hold" | "completed" | "closed";
  next_followup_date?: string | null;
  notes?: string | null;
}

export interface OfficeOverviewData {
  kpis: {
    expense_this_month: number;
    expense_total: number;
    expense_pending: number;
    total_clients: number;
    active_clients: number;
    clients_value: number;
    clients_collected: number;
    clients_due: number;
    active_employees: number;
    pending_leaves: number;
    open_tasks: number;
    completed_tasks: number;
    unpaid_salaries_month: number;
    paid_salaries_month: number;
  };
  expense_by_category: Array<{ category: string; count: number; total: string | number }>;
  recent_expenses: OfficeExpense[];
  pending_leaves: EmployeeLeave[];
  current_month: string;
}

export interface EmployeeDashboardData {
  profile: EmployeeProfile | null;
  today_attendance: EmployeeAttendance | null;
  attendance_summary: {
    month: string;
    present: number;
    wfh: number;
    half_day: number;
    absent: number;
    total_hours: number;
  };
  tasks_summary: {
    total: number;
    active: number;
    completed: number;
  };
  leave_summary: {
    month: string;
    quota: number;
    used: number;
    pending: number;
  };
  latest_salary: EmployeeSalary | null;
  unread_messages: number;
  unread_notifications: number;
}

export type EmailProviderId = "smtp" | "resend" | "brevo" | "mailgun" | "log";
export type WhatsAppProviderId = "wa_me" | "meta_cloud" | "webhook";

export interface CampaignSettingsData {
  active_email_provider: EmailProviderId;
  active_whatsapp_provider: WhatsAppProviderId;
  email: Record<string, Record<string, string | boolean | undefined>>;
  whatsapp: Record<string, Record<string, string | boolean | undefined>>;
}

export interface CampaignRecord {
  id: number;
  name: string;
  channel: "email" | "whatsapp" | "both";
  audience: "crm_all" | "crm_status" | "students_all" | "all_contacts" | "custom";
  audience_filter?: string | null;
  custom_recipients?: string | null;
  subject?: string | null;
  body: string;
  image_path?: string | null;
  image_url?: string | null;
  brochure_path?: string | null;
  brochure_url?: string | null;
  status: string;
  trigger_type: "manual" | "scheduled" | "auto_lead_created" | "auto_lead_interested";
  is_automation_enabled: boolean;
  scheduled_at?: string | null;
  sent_at?: string | null;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
  created_at: string;
}

export interface CampaignRecipientLog {
  id: number;
  campaign_id: number;
  recipient_name: string;
  email?: string | null;
  phone?: string | null;
  channel: "email" | "whatsapp";
  status: "pending" | "sent" | "failed" | "manual_link";
  error_message?: string | null;
  wa_link?: string | null;
  sent_at?: string | null;
  created_at: string;
}

export interface CampaignOverviewData {
  kpis: {
    total_campaigns: number;
    active_automations: number;
    sent_messages: number;
    failed_messages: number;
    crm_leads_count: number;
    students_count: number;
  };
  settings: CampaignSettingsData;
}

export interface SuperAdminStaffUser extends EmployeeRecord {
  active_sessions?: number;
  instructed_courses_count?: number;
}

export interface SuperAdminOverviewData {
  roles: {
    super_admin: number;
    admin: number;
    instructor: number;
    employee: number;
    student: number;
  };
  active_sessions: number;
  courses_count: number;
  crm_leads_count: number;
  open_tasks: number;
  pending_leaves: number;
  unpaid_salaries: number;
  monthly_expenses: number;
  system: {
    db_connected: boolean;
    php_version: string;
    laravel_version: string;
    app_env: string;
    app_url: string;
  };
  recent_audits: AuditLogItem[];
}

export interface StudentAdmissionRecord {
  id: number;
  user_id: number;
  roll_number: string;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  city?: string | null;
  address?: string | null;
  course_id?: number | null;
  batch_id?: number | null;
  course?: { id: number; title: string; price?: string | number } | null;
  batch?: { id: number; name: string; code: string; schedule_summary?: string | null } | null;
  admission_date?: string | null;
  fee_total: string | number;
  fee_discount: string | number;
  fee_paid: string | number;
  installment_plan: string;
  next_fee_due_date?: string | null;
  academic_status: "active" | "completed" | "dropped" | "on_hold";
  remarks?: string | null;
}

export interface StudentFeeTransactionItem {
  id: number;
  student_id: number;
  admission_id?: number | null;
  receipt_number: string;
  amount: string | number;
  payment_mode: "upi" | "cash" | "bank_transfer" | "card";
  payment_date: string;
  fee_type: string;
  notes?: string | null;
  student?: { id: number; name: string; email: string; phone?: string | null } | null;
  admission?: { id: number; roll_number: string } | null;
  collector?: { id: number; name: string } | null;
  created_at?: string;
}

export interface InstituteStudentItem extends User {
  student_admission?: StudentAdmissionRecord | null;
  student_fee_transactions?: StudentFeeTransactionItem[];
  attendances_count?: number;
}

export interface InstituteOverviewData {
  kpis: {
    total_students: number;
    active_students: number;
    active_batches: number;
    total_collectible: number;
    total_collected: number;
    pending_fee_amount: number;
    fully_paid_count: number;
    pending_fee_students: number;
    attendance_rate: number;
    certificates_issued: number;
  };
  recent_receipts: StudentFeeTransactionItem[];
  batches_summary: Array<{
    id: number;
    name: string;
    code: string;
    status: string;
    max_students: number;
    enrollments_count?: number;
    course?: { id: number; title: string } | null;
    instructor?: { id: number; name: string } | null;
  }>;
  courses: Array<{ id: number; title: string; price: string | number; status: string }>;
  batches: Array<{ id: number; course_id: number; name: string; code: string; status: string; schedule_summary?: string | null }>;
}

export type NetChatChannelIcon =
  | "hash"
  | "megaphone"
  | "code"
  | "briefcase"
  | "users"
  | "graduation-cap"
  | "shield"
  | "target"
  | "sparkles"
  | "folder";

export interface TeamChannelItem {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  type: "public" | "private" | "dm";
  icon?: NetChatChannelIcon | string;
  is_archived?: boolean;
  dm_user_a?: number | null;
  dm_user_b?: number | null;
  created_by?: number | null;
  messages_count?: number;
  members_count?: number;
  member_ids?: number[];
  unread_count?: number;
  can_manage?: boolean;
}

export interface TeamChannelMemberItem {
  id: number;
  channel_id: number;
  user_id: number;
  role: "owner" | "admin" | "member";
  last_read_at?: string | null;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
    headline?: string | null;
    last_active_at?: string | null;
  } | null;
}

export interface TeamMessageItem {
  id: number;
  channel_id: number;
  user_id: number;
  parent_id?: number | null;
  body: string;
  attachment_url?: string | null;
  attachment_name?: string | null;
  is_pinned: boolean;
  is_edited?: boolean;
  edited_at?: string | null;
  reactions_json?: Record<string, number[]> | null;
  replies_count?: number;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
    headline?: string | null;
  } | null;
  created_at: string;
}

export interface TeamTeammateItem {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  headline?: string | null;
  is_online: boolean;
}
