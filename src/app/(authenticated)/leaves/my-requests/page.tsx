'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { leavesApi } from '@/lib/api';
import { downloadFileFromUrl } from '@/lib/utils';
import { LeaveRequest, type LeaveStatus } from '@/types';
import { FileText, X, Loader2, Paperclip, Download } from 'lucide-react';
import { toast } from 'sonner';

const statusStyles: Record<string, string> = {
  PENDING:
    'bg-amber-500/15 text-amber-600 border-amber-200 dark:border-amber-800',
  APPROVED:
    'bg-emerald-500/15 text-emerald-600 border-emerald-200 dark:border-emerald-800',
  DECLINED: 'bg-red-500/15 text-red-600 border-red-200 dark:border-red-800',
  CANCELLED:
    'bg-zinc-500/15 text-zinc-500 border-zinc-200 dark:border-zinc-700',
};

export default function MyRequestsPage() {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [viewDocuments, setViewDocuments] = useState<
    { name: string; url: string }[] | null
  >(null);

  const fetchLeaves = async () => {
    try {
      const res = await leavesApi.getMyLeaves();
      const data = res.data?.data || res.data?.body || res.data;
      setLeaves(data || []);
    } catch (error) {
      console.error('Fetch leaves error:', error);
      toast.error('Failed to fetch leave history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleCancel = async (id: string) => {
    try {
      await leavesApi.cancel(id);
      setLeaves((prev) =>
        prev.map((l) =>
          l._id === id ? { ...l, status: 'CANCELLED' as LeaveStatus } : l
        )
      );
      setCancelId(null);
      toast.success('Leave request cancelled');
    } catch (error) {
      toast.error(
        (error as { response?: { data?: { message?: string } } }).response?.data
          ?.message || 'Failed to cancel request'
      );
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Leave Requests</h1>
        <p className="page-subtitle">Track all your leave applications</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <FileText size={18} /> Leave History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Attachment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="h-32 text-center text-muted-foreground"
                    >
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="animate-spin h-6 w-6 text-primary" />
                        <span>Loading leaves...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : leaves.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="h-32 text-center text-muted-foreground"
                    >
                      No leave requests found
                    </TableCell>
                  </TableRow>
                ) : (
                  leaves.map((leave) => (
                    <TableRow key={leave._id}>
                      <TableCell className="font-medium">
                        {leave.leaveType}
                      </TableCell>
                      <TableCell>
                        {new Date(leave.fromDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </TableCell>
                      <TableCell>
                        {new Date(leave.toDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </TableCell>
                      <TableCell>{leave.workingDays}</TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {leave.reason}
                      </TableCell>
                      <TableCell>
                        {(leave.documents && leave.documents.length > 0) ||
                        leave.documentUrl ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs gap-1.5 text-primary hover:text-primary border-primary/20 hover:bg-primary/5"
                            onClick={() => {
                              let docs: { name: string; url: string }[] = [];
                              if (
                                leave.documents &&
                                leave.documents.length > 0
                              ) {
                                docs = leave.documents;
                              } else if (Array.isArray(leave.documentUrl)) {
                                docs = leave.documentUrl.map(
                                  (url: string, i: number) => ({
                                    name: `Attachment ${i + 1}`,
                                    url,
                                  })
                                );
                              } else if (leave.documentUrl) {
                                docs = [
                                  {
                                    name: 'Attachment',
                                    url: leave.documentUrl,
                                  },
                                ];
                              }
                              setViewDocuments(docs);
                            }}
                          >
                            <Paperclip size={14} /> View (
                            {leave.documents?.length ||
                              (Array.isArray(leave.documentUrl)
                                ? leave.documentUrl.length
                                : leave.documentUrl
                                  ? 1
                                  : 0)}
                            )
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={statusStyles[leave.status] || ''}
                        >
                          {leave.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {leave.status === 'PENDING' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-destructive"
                            onClick={() => setCancelId(leave._id)}
                          >
                            <X size={14} className="mr-1" /> Cancel
                          </Button>
                        )}
                        {leave.status === 'DECLINED' &&
                          leave.managerComment && (
                            <span className="text-xs text-muted-foreground italic">
                              &quot;{leave.managerComment}&quot;
                            </span>
                          )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Documents Viewer Dialog */}
      <Dialog
        open={!!viewDocuments}
        onOpenChange={(open) => !open && setViewDocuments(null)}
      >
        <DialogContent className="sm:max-w-[480px] w-[95vw] max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Attachments</DialogTitle>
            <DialogDescription>
              View and download supporting documents
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6 pt-2">
            <div className="grid gap-2">
              {viewDocuments?.map((doc, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 overflow-hidden mr-3">
                    <div className="p-2 bg-background rounded-md border shadow-sm shrink-0">
                      <Paperclip size={16} className="text-primary" />
                    </div>
                    <span
                      className="text-sm font-medium truncate"
                      title={doc.name}
                    >
                      {doc.name}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-9 px-3 text-xs gap-1.5 text-primary hover:text-primary hover:bg-primary/10 shrink-0"
                    onClick={async () => {
                      try {
                        toast.loading(`Downloading ${doc.name}...`, {
                          id: 'download',
                        });
                        await downloadFileFromUrl(doc.url, doc.name);
                        toast.success('Download started', { id: 'download' });
                      } catch {
                        toast.error('Download failed', { id: 'download' });
                      }
                    }}
                  >
                    <Download size={14} />{' '}
                    <span className="hidden sm:inline">Download</span>
                  </Button>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter className="p-6 pt-2 border-t bg-muted/10">
            <Button
              onClick={() => setViewDocuments(null)}
              className="w-full sm:w-auto"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog
        open={!!cancelId}
        onOpenChange={(open) => !open && setCancelId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Leave Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this leave request?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelId(null)}>
              No, Keep It
            </Button>
            <Button
              variant="destructive"
              onClick={() => cancelId && handleCancel(cancelId)}
            >
              Yes, Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
