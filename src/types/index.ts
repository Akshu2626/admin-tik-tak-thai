// ============================================
// Attendance Management System — TypeScript Types
// ============================================

// --- Enums ---
export type UserRole = 'SUPER_ADMIN' | 'MANAGER' | 'EMPLOYEE';

export type AttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'LATE'
  | 'HALF_DAY'
  | 'ON_LEAVE'
  | 'HOLIDAY';

export type LeaveType = 'SICK' | 'CASUAL' | 'PAID' | 'UNPAID';

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'CANCELLED';

export type NotificationType =
  | 'LEAVE_APPLIED'
  | 'LEAVE_APPROVED'
  | 'LEAVE_DECLINED'
  | 'LEAVE_CANCELLED';

// --- Models ---

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  managerId?: string;
  leaveBalances: Record<LeaveType, number>;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface AttendanceRecord {
  _id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  checkIn?: string;
  checkInTime?: string;
  checkinTime?: string;
  check_in?: string;
  checkOut?: string;
  checkOutTime?: string;
  checkoutTime?: string;
  check_out?: string;
  status: AttendanceStatus;
  ipAddress?: string;
  isManualOverride?: boolean;
  overrideReason?: string;
  createdAt: string;
  records?: AttendanceRecord[];
}

export interface TeamAttendanceRecord {
  _id?: string;
  id?: string;
  userName?: string;
  userEmail?: string;
  user?: {
    name?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  attendance?: AttendanceRecord;
  checkIn?: string;
  checkInTime?: string;
  checkinTime?: string;
  checkOut?: string;
  checkOutTime?: string;
  checkoutTime?: string;
  status?: string;
  ipAddress?: string;
}

export interface LeaveRequest {
  _id: string;
  userId: string | { _id?: string; name?: string; email?: string };
  userName?: string;
  userEmail?: string;
  managerId: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  workingDays: number;
  reason: string;
  documentUrl?: string | string[];
  documents?: { name: string; url: string }[];
  status: LeaveStatus;
  managerComment?: string;
  isHalfDay?: boolean;
  appliedOn: string;
  updatedAt?: string;
  user?: {
    _id?: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

export type LeaveBalance = Record<
  string,
  { total: number; used: number; remaining: number }
>;

export interface Holiday {
  _id: string;
  name: string;
  date: string;
  isRecurring: boolean;
  createdAt: string;
}

export interface Notification {
  _id: string;
  userId: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  relatedLeaveId?: string;
  createdAt: string;
}

// --- API Payloads ---

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: User;
}

export interface LeaveApplicationPayload {
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  reason: string;
  isHalfDay?: boolean;
  documentUrl?: string;
}

export interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  halfDay: number;
  onLeave: number;
  holidays: number;
  totalWorkingDays: number;
}

export interface UserPayload {
  name?: string;
  email?: string;
  password?: string;
  cpassword?: string;
  role?: UserRole;
  isActive?: boolean;
}
