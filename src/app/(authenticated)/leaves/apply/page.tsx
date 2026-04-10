'use client';

import { useState, type FormEvent } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { CalendarDays, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { leavesApi } from '@/lib/api';

export default function ApplyLeavePage() {
  const router = useRouter();
  const [leaveType, setLeaveType] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isHalfDay, setIsHalfDay] = useState(false);

  const calculateWorkingDays = () => {
    if (!fromDate || !toDate) return 0;
    const start = new Date(fromDate);
    const end = new Date(toDate);
    let count = 0;
    const current = new Date(start);
    while (current <= end) {
      const day = current.getDay();
      if (day !== 0 && day !== 6) count++;
      current.setDate(current.getDate() + 1);
    }
    return count;
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const workingDays = calculateWorkingDays();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!leaveType || !fromDate || !toDate || !reason) {
      toast.error('Please fill all required fields');
      return;
    }
    if (new Date(fromDate) > new Date(toDate)) {
      toast.error('From date must be before To date');
      return;
    }
    if (workingDays === 0) {
      toast.error('Selected dates contain no working days');
      return;
    }

    setIsSubmitting(true);
    try {
      const documents: { name: string; base64: string }[] = [];

      if (files.length > 0) {
        toast.loading(`Processing ${files.length} document(s)...`, {
          id: 'upload',
        });
        for (const f of files) {
          const base64 = await fileToBase64(f);
          documents.push({ name: f.name, base64 });
        }
        toast.success('Documents processed', { id: 'upload' });
      }

      await leavesApi.apply({
        leaveType,
        fromDate,
        toDate,
        reason,
        documents,
        isHalfDay: fromDate === toDate ? isHalfDay : false,
      });
      toast.success('Leave request submitted successfully!');
      router.push('/leaves/my-requests');
    } catch (error) {
      console.error('Apply leave error:', error);
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      toast.error(
        err.response?.data?.message ||
          err.message ||
          'Failed to submit leave request'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Apply for Leave</h1>
        <p className="page-subtitle">
          Submit a new leave request (Max 10 documents)
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <CalendarDays size={18} /> Leave Application
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label className="text-sm mb-1.5 block">Leave Type *</Label>
              <Select
                value={leaveType}
                onValueChange={(v) => v && setLeaveType(v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select leave type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SICK">Sick Leave</SelectItem>
                  <SelectItem value="CASUAL">Casual Leave</SelectItem>
                  <SelectItem value="PAID">Paid Leave</SelectItem>
                  <SelectItem value="UNPAID">Unpaid Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm mb-1.5 block">From Date *</Label>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-sm mb-1.5 block">To Date *</Label>
                <Input
                  type="date"
                  value={toDate}
                  min={fromDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
            </div>

            {workingDays > 0 && (
              <div className="working-days-badge">
                📅 <strong>{workingDays}</strong> working day
                {workingDays > 1 ? 's' : ''} (excluding weekends)
              </div>
            )}
            
            {fromDate && toDate && fromDate === toDate && (
              <div className="flex items-center space-x-2 border rounded-md p-3 bg-muted/20">
                <Checkbox 
                  id="isHalfDay" 
                  checked={isHalfDay} 
                  onCheckedChange={(checked) => setIsHalfDay(!!checked)}
                />
                <div className="grid gap-1.5 leading-none">
                  <Label htmlFor="isHalfDay" className="text-sm font-medium">
                    Apply as Half Day (4 Hours)
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Only 0.5 will be deducted from your leave balance
                  </p>
                </div>
              </div>
            )}

            <div>
              <Label className="text-sm mb-1.5 block">Reason *</Label>
              <textarea
                className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                placeholder="Explain the reason for your leave..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <div>
              <Label className="text-sm mb-1.5 block">
                Supporting Documents (Max 10)
              </Label>
              <Input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={(e) => {
                  const selectedFiles = Array.from(e.target.files || []);
                  if (selectedFiles.length > 10) {
                    toast.error('You can only upload up to 10 files');
                    e.target.value = '';
                    setFiles([]);
                    return;
                  }
                  setFiles(selectedFiles);
                }}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Selected: {files.length} file(s)
              </p>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              <Send size={16} className="mr-2" />
              {isSubmitting ? 'Submitting…' : 'Submit Leave Request'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
