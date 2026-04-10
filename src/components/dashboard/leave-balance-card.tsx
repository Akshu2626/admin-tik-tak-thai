'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface LeaveBalanceCardProps {
  balances: Record<string, { total: number; used: number; remaining: number }>;
}

const leaveTypeColors: Record<string, string> = {
  SICK: 'leave-bar-sick',
  CASUAL: 'leave-bar-casual',
  PAID: 'leave-bar-annual',
  UNPAID: 'bg-slate-400',
  '0': 'leave-bar-annual',
  '1': 'leave-bar-sick',
  '2': 'leave-bar-casual',
  '3': 'bg-slate-400',
};

const leaveTypeLabels: Record<string, string> = {
  SICK: 'Sick Leave',
  CASUAL: 'Casual Leave',
  PAID: 'Paid Leave',
  UNPAID: 'Unpaid Leave',
  '0': 'Paid Leave',
  '1': 'Sick Leave',
  '2': 'Casual Leave',
  '3': 'Unpaid Leave',
};

export function LeaveBalanceCard({ balances }: LeaveBalanceCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Leave Balance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {Object.entries(balances).map(([type, { total, used }]) => {
          const percentage = total > 0 ? (used / total) * 100 : 0;
          return (
            <div key={type}>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="font-medium">
                  {leaveTypeLabels[type] || type}
                </span>
                <span className="text-muted-foreground">
                  {used}/{total} days
                </span>
              </div>
              <div className="leave-bar-track">
                <div
                  className={`leave-bar-fill ${leaveTypeColors[type] || ''}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
