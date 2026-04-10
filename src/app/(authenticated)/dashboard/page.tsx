'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import {
  leavesApi,
  attendanceApi,
  notificationsApi,
  usersApi,
} from '@/lib/api';
import type {
  LeaveRequest,
  Notification,
  TeamAttendanceRecord,
  LeaveBalance,
  AttendanceRecord,
} from '@/types';
import { StatCard } from '@/components/dashboard/stat-card';
import { AttendanceWidget } from '@/components/dashboard/attendance-widget';
import { LeaveBalanceCard } from '@/components/dashboard/leave-balance-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle,
  XCircle,
  CalendarDays,
  Users,
  FileText,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const role = user?.role ?? 'EMPLOYEE';

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          Good {getGreeting()}, {user?.name} 👋
        </h1>
        <p className="page-subtitle">
          Here&apos;s your {role === 'EMPLOYEE' ? 'attendance' : 'team'}{' '}
          overview for today
        </p>
      </div>

      {/* Employee Dashboard */}
      {role === 'EMPLOYEE' && <EmployeeDashboard />}

      {/* Manager Dashboard */}
      {role === 'MANAGER' && <ManagerDashboard />}

      {/* Admin Dashboard */}
      {role === 'SUPER_ADMIN' && <AdminDashboard />}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
}

function EmployeeDashboard() {
  const [balances, setBalances] = useState<LeaveBalance | null>(null);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [summary, setSummary] = useState({
    present: 0,
    absent: 0,
    late: 0,
    onLeave: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [balanceRes, leavesRes, attendanceRes, notifsRes] =
        await Promise.all([
          leavesApi.getBalance(),
          leavesApi.getMyLeaves(),
          attendanceApi.getMyAttendance({
            startDate: new Date(
              new Date().getFullYear(),
              new Date().getMonth(),
              1
            )
              .toISOString()
              .split('T')[0],
            endDate: new Date(
              new Date().getFullYear(),
              new Date().getMonth() + 1,
              0
            )
              .toISOString()
              .split('T')[0],
          }),
          notificationsApi.getAll().catch(() => ({ data: [] })),
        ]);

      const balanceData =
        balanceRes.data?.data || balanceRes.data?.body || balanceRes.data;
      setBalances(balanceData || {});

      const leavesData =
        leavesRes.data?.data || leavesRes.data?.body || leavesRes.data;
      setLeaves(leavesData || []);

      const attData =
        attendanceRes.data?.data ||
        attendanceRes.data?.body ||
        attendanceRes.data;
      const records = Array.isArray(attData) ? attData : attData?.records || [];

      // Calculate monthly summary manually since employees shouldn't access /attendance/report
      const counts = (records as AttendanceRecord[]).reduce(
        (acc, curr) => {
          const status = curr.status === 'LATE' ? 'PRESENT' : curr.status;
          if (status === 'PRESENT') acc.present++;
          else if (status === 'ABSENT') acc.absent++;
          else if (status === 'ON_LEAVE') acc.onLeave++;
          return acc;
        },
        { present: 0, absent: 0, onLeave: 0 }
      );

      setSummary({
        present: counts.present,
        absent: counts.absent,
        late: 0,
        onLeave: counts.onLeave,
      });

      const notifsData =
        notifsRes.data?.data || notifsRes.data?.body || notifsRes.data || [];
      setNotifications(Array.isArray(notifsData) ? notifsData : []);
    } catch (error) {
      console.error('Fetch dashboard data error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="font-medium">Loading Dashboard...</p>
      </div>
    );
  }

  const pendingLeaves = leaves.filter((l) => l.status === 'PENDING');
  const recentNotifs = notifications.slice(0, 3);

  return (
    <>
      <div className="stats-grid">
        <StatCard
          label="Present Days"
          value={summary.present}
          icon={<CheckCircle size={20} />}
          variant="success"
          trend="This month"
        />
        <StatCard
          label="Absent Days"
          value={summary.absent}
          icon={<XCircle size={20} />}
          variant="danger"
        />
        <StatCard
          label="On Leave"
          value={summary.onLeave}
          icon={<CalendarDays size={20} />}
          variant="info"
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-col-main">
          <AttendanceWidget />
          <LeaveBalanceCard balances={balances || {}} />
        </div>
        <div className="dashboard-col-side">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center justify-between">
                Pending Leaves
                <Badge variant="secondary">{pendingLeaves.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingLeaves.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No pending leave requests
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingLeaves.map((l) => (
                    <div key={l._id} className="leave-item">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-sm font-medium">
                            {l.leaveType} Leave
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {l.workingDays} days · {l.reason}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          Pending
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Link
                href="/leaves/my-requests"
                className="text-xs text-primary font-medium mt-3 inline-block hover:underline"
              >
                View all requests →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Recent Notifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentNotifs.map((n) => (
                  <div key={n._id} className="notif-compact">
                    <p className="text-sm leading-snug">{n.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
              <Link
                href="/notifications"
                className="text-xs text-primary font-medium mt-3 inline-block hover:underline"
              >
                View all →
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function ManagerDashboard() {
  const [teamToday, setTeamToday] = useState<TeamAttendanceRecord[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequest[]>([]);
  const [balances, setBalances] = useState<LeaveBalance | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [teamRes, leavesRes, balanceRes] = await Promise.all([
        attendanceApi.getTeamAttendance(),
        leavesApi.getPending(),
        leavesApi.getBalance(),
      ]);

      const teamData = teamRes.data?.data || teamRes.data?.body || teamRes.data;
      setTeamToday(
        Array.isArray(teamData) ? teamData : teamData?.records || []
      );

      const leavesData =
        leavesRes.data?.data || leavesRes.data?.body || leavesRes.data;
      setPendingLeaves(
        Array.isArray(leavesData) ? leavesData : leavesData?.records || []
      );

      const balanceData =
        balanceRes.data?.data || balanceRes.data?.body || balanceRes.data;
      setBalances(balanceData || {});
    } catch (error) {
      console.error('Fetch manager dashboard data error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="font-medium">Loading Dashboard Content...</p>
      </div>
    );
  }

  const presentCount = teamToday.filter((t) => {
    const attn = t.attendance || t;
    const checkIn = attn.checkIn || attn.checkInTime || attn.checkinTime;
    return !!checkIn;
  }).length;
  const absentCount = teamToday.length - presentCount;

  return (
    <>
      <div className="stats-grid">
        <StatCard
          label="Team Present"
          value={presentCount}
          icon={<CheckCircle size={20} />}
          variant="success"
          trend="Today"
        />
        <StatCard
          label="Team Absent"
          value={absentCount}
          icon={<XCircle size={20} />}
          variant="danger"
        />
        <StatCard
          label="Pending Leaves"
          value={pendingLeaves.length}
          icon={<FileText size={20} />}
          variant="info"
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-col-main">
          {/* Team Attendance Today */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Users size={18} /> Team Attendance Today
              </CardTitle>
            </CardHeader>
            <CardContent>
              {teamToday.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No team members checked in yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {teamToday.map((record) => {
                    const attn = record.attendance || record;
                    const checkIn =
                      attn.checkIn || attn.checkInTime || attn.checkinTime;
                    const checkOut =
                      attn.checkOut || attn.checkOutTime || attn.checkoutTime;

                    let status = attn.status || 'ABSENT';
                    if (checkIn && !checkOut) status = 'WORKING';
                    if (checkIn && checkOut) status = 'PRESENT';
                    if (status === 'LATE') status = 'PRESENT';

                    return (
                      <div
                        key={record._id || record.id || Math.random()}
                        className="team-member-row"
                      >
                        <div className="flex items-center gap-3">
                          <div className="team-avatar">
                            {(
                              record.userName ||
                              record.user?.name ||
                              record.user?.firstName ||
                              'U'
                            )
                              .split(' ')
                              .map((n: string) => n[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {record.user?.name ||
                                record.userName ||
                                (record.user?.firstName
                                  ? `${record.user.firstName} ${record.user.lastName || ''}`
                                  : null) ||
                                record.user?.email ||
                                record.userEmail ||
                                'Unknown'}
                            </p>
                            <p className="text-xs text-muted-foreground whitespace-nowrap">
                              {checkIn
                                ? `In: ${new Date(checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                                : '—'}
                              {checkOut
                                ? ` · Out: ${new Date(checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={status} />
                      </div>
                    );
                  })}
                </div>
              )}
              <Link
                href="/team/attendance"
                className="text-xs text-primary font-medium mt-3 inline-block hover:underline"
              >
                View full team →
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="dashboard-col-side">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center justify-between">
                Pending Leave Requests
                <Badge variant="destructive">{pendingLeaves.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingLeaves.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No pending requests.
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingLeaves.slice(0, 5).map((l) => (
                    <div key={l._id || String(l.userId)} className="leave-item">
                      <p className="text-sm font-medium">
                        {l.user?.name ||
                          l.userName ||
                          (l.user?.firstName
                            ? `${l.user.firstName} ${l.user.lastName || ''}`
                            : null) ||
                          l.user?.email ||
                          l.userEmail ||
                          'Unknown'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {l.leaveType} · {l.workingDays} days
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <Link
                href="/leaves/pending"
                className="text-xs text-primary font-medium mt-3 inline-block hover:underline"
              >
                Review all →
              </Link>
            </CardContent>
          </Card>

          <LeaveBalanceCard balances={balances || {}} />
        </div>
      </div>
    </>
  );
}

function AdminDashboard() {
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequest[]>([]);
  const [presentToday, setPresentToday] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [leavesRes, usersRes, teamRes] = await Promise.all([
        leavesApi.getPending(),
        usersApi.getAll(),
        attendanceApi.getTeamAttendance(),
      ]);

      const leavesData =
        leavesRes.data?.data || leavesRes.data?.body || leavesRes.data;
      setPendingLeaves(
        Array.isArray(leavesData) ? leavesData : leavesData?.records || []
      );

      const usersData =
        usersRes.data?.data || usersRes.data?.body || usersRes.data || [];
      setTotalEmployees(Array.isArray(usersData) ? usersData.length : 0);

      const teamData = teamRes.data?.data || teamRes.data?.body || teamRes.data;
      const teamRecords: TeamAttendanceRecord[] = Array.isArray(teamData)
        ? teamData
        : teamData?.records || [];

      // Calculate real-time present count (any employee with a check-in today)
      const currentPresentCount = teamRecords.filter((record) => {
        const attn = record.attendance || record;
        const checkIn = attn.checkIn || attn.checkInTime || attn.checkinTime;
        return !!checkIn;
      }).length;
      setPresentToday(currentPresentCount);
    } catch (error) {
      console.error('Fetch admin dashboard data error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="font-medium">Loading Dashboard Overview...</p>
      </div>
    );
  }

  return (
    <>
      <div className="stats-grid">
        <StatCard
          label="Total Employees"
          value={totalEmployees}
          icon={<Users size={20} />}
          variant="info"
        />
        <StatCard
          label="Present Today"
          value={presentToday}
          icon={<CheckCircle size={20} />}
          variant="success"
        />
        <StatCard
          label="Pending Leaves"
          value={pendingLeaves.length}
          icon={<FileText size={20} />}
          variant="warning"
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-col-main">
          <AttendanceWidget />
        </div>

        <div className="dashboard-col-side">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center justify-between">
                Pending Requests
                <Badge variant="destructive">{pendingLeaves.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingLeaves.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No pending requests.
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingLeaves.slice(0, 5).map((l) => (
                    <div key={l._id} className="leave-item">
                      <p className="text-sm font-medium">
                        {typeof l.userId === 'object'
                          ? l.userId?.name
                          : l.user?.name ||
                            l.userName ||
                            (l.user?.firstName
                              ? `${l.user.firstName} ${l.user.lastName || ''}`
                              : null) ||
                            l.user?.email ||
                            l.userEmail ||
                            'Unknown'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {l.leaveType} · {l.workingDays} days
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <Link
                href="/leaves/pending"
                className="text-xs text-primary font-medium mt-3 inline-block hover:underline"
              >
                Review all →
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PRESENT:
      'bg-emerald-500/15 text-emerald-600 border-emerald-200 dark:border-emerald-800',
    ABSENT: 'bg-red-500/15 text-red-600 border-red-200 dark:border-red-800',
    HALF_DAY:
      'bg-orange-500/15 text-orange-600 border-orange-200 dark:border-orange-800',
    ON_LEAVE:
      'bg-blue-500/15 text-blue-600 border-blue-200 dark:border-blue-800',
    HOLIDAY:
      'bg-purple-500/15 text-purple-600 border-purple-200 dark:border-purple-800',
    WORKING:
      'bg-amber-500/15 text-amber-600 border-amber-200 dark:border-amber-800',
  };
  const effectiveStatus = status === 'LATE' ? 'PRESENT' : status;
  return (
    <Badge className={styles[effectiveStatus] || ''} variant="outline">
      {effectiveStatus.replace('_', ' ')}
    </Badge>
  );
}
