export type Role = "REQUESTER" | "APPROVER" | "ADMIN";
export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  department?: { id: number; code: string; name: string };
}

export class ApiError extends Error {
  status: number;
  code?: string;
  fields?: Record<string, string>;
  constructor(status: number, message: string, code?: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

// All calls go to /api on the same origin (Vite proxies to the API in development).
export async function api<T>(path: string, options: { method?: string; body?: unknown; file?: File } = {}): Promise<T> {
  let headers: Record<string, string> | undefined;
  let body: BodyInit | undefined;
  if (options.file) {
    headers = { "Content-Type": "application/octet-stream", "X-File-Name": encodeURIComponent(options.file.name) };
    body = options.file;
  } else if (options.body !== undefined) {
    headers = { "Content-Type": "application/json" };
    body = JSON.stringify(options.body);
  }
  const response = await fetch(`/api${path}`, { method: options.method ?? "GET", credentials: "include", headers, body });
  if (response.status === 204) return undefined as T;
  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new ApiError(response.status, data?.error ?? "Something went wrong.", data?.code, data?.fields);
  }
  return data as T;
}

export const login = (email: string, password: string) =>
  api<{ user: User }>("/auth/login", { method: "POST", body: { email, password } });
export const logout = () => api<void>("/auth/logout", { method: "POST" });
export const getMe = () => api<{ user: User }>("/auth/me");

export type Status = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED" | "CANCELLED";
export type Category = "EQUIPMENT" | "SOFTWARE" | "FURNITURE" | "STATIONERY" | "OTHER";
export const CATEGORIES: Category[] = ["EQUIPMENT", "SOFTWARE", "FURNITURE", "STATIONERY", "OTHER"];

export interface HistoryEntry {
  id: number;
  action: string;
  fromStatus: Status | null;
  toStatus: Status;
  comment: string | null;
  createdAt: string;
  actor: { id: number; name: string };
  onBehalfOf?: { id: number; name: string } | null;
}
export interface RequestDetail {
  id: number;
  requestNumber: string;
  itemName: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  reason: string;
  category: Category | null;
  status: Status;
  rejectionReason: string | null;
  requester: { id: number; name: string };
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  decidedAt: string | null;
  history?: HistoryEntry[];
  approvalSteps?: ApprovalStep[];
  requiredApprovalSteps?: number; // F-14: sent only with the detail of a draft
  actingFor?: { id: number; name: string } | null;
}
export interface ApprovalStep {
  id: number;
  stepNumber: number;
  approver: { id: number; name: string };
  status: "PLANNED" | "WAITING" | "CURRENT" | "APPROVED" | "REJECTED";
  decidedAt: string | null;
  decisionComment: string | null;
  decidedByDelegate?: { id: number; name: string } | null;
}
export interface RequestSummary {
  id: number;
  requestNumber: string;
  itemName: string;
  quantity: number;
  total: number;
  category: Category | null;
  status: Status;
  createdAt: string;
  submittedAt: string | null;
  requester: { id: number; name: string };
}
export interface RequestInput {
  itemName: string;
  description: string;
  quantity: number;
  unitPrice: number;
  reason: string;
  category: Category | "";
}
export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  department?: { id: number; code: string; name: string };
}

export type Scope = "mine" | "review" | "all";
export interface RequestFilters {
  q?: string;
  status?: Status | "";
  category?: Category | "";
}
export const listRequests = (scope: Scope = "mine", filters: RequestFilters = {}) => {
  const params = new URLSearchParams({ scope });
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.category) params.set("category", filters.category);
  return api<{ requests: RequestSummary[] }>(`/requests?${params.toString()}`);
};
export const getRequest = (id: string | number) => api<{ request: RequestDetail }>(`/requests/${id}`);
export const createRequest = (body: RequestInput) => api<{ request: RequestDetail }>("/requests", { method: "POST", body });
export const updateRequest = (id: number, body: RequestInput) => api<{ request: RequestDetail }>(`/requests/${id}`, { method: "PATCH", body });
export const submitRequest = (id: number) => api<{ request: RequestDetail }>(`/requests/${id}/submit`, { method: "POST", body: {} });
export const approveRequest = (id: number, comment: string) =>
  api<{ request: RequestDetail }>(`/requests/${id}/approve`, { method: "POST", body: { comment } });
export const rejectRequest = (id: number, reason: string) =>
  api<{ request: RequestDetail }>(`/requests/${id}/reject`, { method: "POST", body: { reason } });
export const cancelRequest = (id: number) =>
  api<{ request: RequestDetail }>(`/requests/${id}/cancel`, { method: "POST", body: {} });
export const reopenRequest = (id: number) =>
  api<{ request: RequestDetail }>(`/requests/${id}/reopen`, { method: "POST", body: {} });
export const returnRequest = (id: number, reason: string) =>
  api<{ request: RequestDetail }>(`/requests/${id}/return`, { method: "POST", body: { reason } });
export const listUsers = () => api<{ users: AdminUser[] }>("/admin/users");
export const updateUser = (id: number, patch: { isActive?: boolean; role?: Role; departmentId?: number }) =>
  api<{ user: AdminUser }>(`/admin/users/${id}`, { method: "PATCH", body: patch });
export interface Department { id: number; code: string; name: string; isActive: boolean; userCount?: number }
export const listActiveDepartments = () => api<{ departments: Department[] }>("/departments");
export const listAdminDepartments = () => api<{ departments: Department[] }>("/admin/departments");
export const createDepartment = (body: { code: string; name: string }) => api<{ department: Department }>("/admin/departments", { method: "POST", body });
export const updateDepartment = (id: number, body: Partial<Pick<Department, "code" | "name" | "isActive">>) => api<{ department: Department }>(`/admin/departments/${id}`, { method: "PATCH", body });

export type AuditAction = "REQUEST_SUBMITTED" | "REQUEST_APPROVED" | "REQUEST_REJECTED" | "REQUEST_RETURNED" | "REQUEST_REOPENED" | "REQUEST_CANCELLED" | "STEP_APPROVED" | "USER_CHANGED" | "DEPARTMENT_CREATED" | "DEPARTMENT_CHANGED" | "DELEGATION_CREATED" | "DELEGATION_CANCELLED";
export interface AuditEvent { id: number; action: AuditAction; actor: { id: number; name: string; role: Role } | null; targetType: string; targetId: number | null; context: Record<string, unknown>; createdAt: string }
export const listAuditEvents = (params: URLSearchParams = new URLSearchParams()) => api<{ events: AuditEvent[]; page: { limit: number; nextCursor: string | null } }>(`/admin/audit-log${params.toString() ? `?${params.toString()}` : ""}`);

// F-09: the file goes as the raw body and its name in a header, so the name is not part of a URL.
export interface Attachment {
  id: number;
  fileName: string;
  fileType: string;
  sizeBytes: number;
  uploadedBy: { id: number; name: string };
  createdAt: string;
}
export const attachmentUrl = (requestId: number, attachmentId: number) => `/api/requests/${requestId}/attachments/${attachmentId}`;
export const listAttachments = (requestId: number) => api<{ attachments: Attachment[] }>(`/requests/${requestId}/attachments`);
export const deleteAttachment = (requestId: number, attachmentId: number) =>
  api<void>(`/requests/${requestId}/attachments/${attachmentId}`, { method: "DELETE" });
export const uploadAttachment = (requestId: number, file: File) =>
  api<{ attachment: Attachment }>(`/requests/${requestId}/attachments`, { method: "POST", file });

export interface DashboardCounts {
  DRAFT: number;
  SUBMITTED: number;
  APPROVED: number;
  REJECTED: number;
  CANCELLED: number;
}
export interface DashboardResponse {
  counts: DashboardCounts;
  reviewWaiting?: number;
}
export const getDashboard = () => api<DashboardResponse>("/dashboard");
export const getApprovalSteps = (requestId: number) => api<{ steps: ApprovalStep[] }>(`/requests/${requestId}/approval-steps`);
export const setApprovalSteps = (requestId: number, approverIds: number[]) => api<{ steps: ApprovalStep[] }>(`/requests/${requestId}/approval-steps`, { method: "PUT", body: { approverIds } });

export interface Delegation {
  id: number;
  delegator: { id: number; name: string };
  delegate: { id: number; name: string };
  startDate: string;
  endDate: string;
  status: "SCHEDULED" | "ACTIVE" | "ENDED" | "CANCELLED";
  cancelledAt: string | null;
}
export const listDelegationCandidates = () => api<{ candidates: { id: number; name: string; email: string }[] }>("/delegations/candidates");
export const listDelegations = () => api<{ given: Delegation[]; received: Delegation[] }>("/delegations");
export const createDelegation = (body: { delegateId: number; startDate: string; endDate: string }) => api<{ delegation: Delegation }>("/delegations", { method: "POST", body });
export const cancelDelegation = (id: number) => api<{ delegation: Delegation }>(`/delegations/${id}/cancel`, { method: "POST", body: {} });

// F-10: comments are only listed and added. "Comment" is already a DOM type, hence the longer name.
export interface RequestComment {
  id: number;
  text: string;
  author: { id: number; name: string };
  createdAt: string;
}
export const listComments = (requestId: number) => api<{ comments: RequestComment[] }>(`/requests/${requestId}/comments`);
export const addComment = (requestId: number, text: string) =>
  api<{ comment: RequestComment }>(`/requests/${requestId}/comments`, { method: "POST", body: { text } });

// F-12: notifications are only listed and marked as read.
export type NotificationType = "SUBMITTED" | "APPROVED" | "REJECTED" | "RETURNED";
// "Notification" is already a DOM type, hence the longer name.
export interface AppNotification {
  id: number;
  type: NotificationType;
  createdAt: string;
  readAt: string | null;
  actor: { id: number; name: string };
  request: { id: number; requestNumber: string; itemName: string };
}
export const listNotifications = () => api<{ notifications: AppNotification[]; unreadCount: number }>("/notifications");
export const markNotificationRead = (id: number) => api<{ notification: AppNotification }>(`/notifications/${id}/read`, { method: "POST" });
export const markAllNotificationsRead = () => api<{ unreadCount: number }>("/notifications/read-all", { method: "POST" });

// F-17: the report summary and the CSV export. "search" is the page's query string, with or without "?".
export interface ReportAmount {
  count: number;
  total: number;
}
export interface ReportSummary extends ReportAmount {
  byStatus: (ReportAmount & { status: Status })[];
  byCategory: (ReportAmount & { category: Category | null })[];
}
const reportQuery = (search: string) => (search && !search.startsWith("?") ? `?${search}` : search);
export const getReportSummary = (search: string) => api<{ summary: ReportSummary }>(`/reports/summary${reportQuery(search)}`);

// The file is fetched here, not opened as a link, so an error from the server can be shown on the page.
export async function downloadReport(search: string) {
  const response = await fetch(`/api/reports/export.csv${reportQuery(search)}`, { credentials: "include" });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(response.status, data?.error ?? "Something went wrong.", data?.code, data?.fields);
  }
  const name = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ?? "purchase-requests.csv";
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // The browser needs the address a moment longer than the click.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
