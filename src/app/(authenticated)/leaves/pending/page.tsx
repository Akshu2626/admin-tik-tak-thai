'use client';
import { useState, useEffect, useCallback } from 'react';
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
import { Label } from '@/components/ui/label';
import { leavesApi } from '@/lib/api';
import type { LeaveRequest } from '@/types';
import { downloadFileFromUrl } from '@/lib/utils';
import {
  ClipboardList,
  Check,
  X,
  Loader2,
  Paperclip,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';

export default function PendingLeavesPage() {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionLeave, setActionLeave] = useState<{
    id: string;
    action: 'approve' | 'decline';
  } | null>(null);
  const [comment, setComment] = useState('');
  const [viewDocuments, setViewDocuments] = useState<
    { name: string; url: string }[] | null
  >(null);

  const fetchPendingLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const res = await leavesApi.getPending();
      const data = res.data?.data || res.data?.body || res.data;
      const records = Array.isArray(data) ? data : data?.records || [];
      setLeaves(records);
    } catch (error) {
      console.error('Fetch pending leaves error:', error);
      toast.error('Failed to fetch pending requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingLeaves();
  }, [fetchPendingLeaves]);

  const handleAction = async () => {
    if (!actionLeave) return;
    if (actionLeave.action === 'decline' && !comment.trim()) {
      toast.error('Please provide a reason for declining');
      return;
    }

    setActionLoading(true);
    try {
      if (actionLeave.action === 'approve') {
        await leavesApi.approve(actionLeave.id, comment);
        toast.success('Leave request approved');
      } else {
        await leavesApi.decline(actionLeave.id, comment);
        toast.success('Leave request declined');
      }

      // Refresh the list after action
      await fetchPendingLeaves();
      setActionLeave(null);
      setComment('');
    } catch (error) {
      toast.error(
        (error as { response?: { data?: { message?: string } } }).response?.data
          ?.message || `Failed to ${actionLeave.action} request`
      );
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Pending Leave Requests</h1>
        <p className="page-subtitle">
          Review and manage your team&apos;s leave requests
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <ClipboardList size={18} /> Pending Requests
            <Badge variant="destructive" className="ml-2">
              {leaves.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
              <Loader2 className="animate-spin h-8 w-8 text-primary" />
              <p>Loading pending requests...</p>
            </div>
          ) : leaves.length === 0 ? (
            <div className="empty-state">
              <ClipboardList size={48} className="text-muted-foreground" />
              <p className="text-lg font-medium mt-3">All caught up!</p>
              <p className="text-sm text-muted-foreground">
                No pending leave requests to review
              </p>
            </div>
          ) : (
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Attachment</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaves.map((leave) => (
                    <TableRow key={leave._id}>
                      <TableCell className="font-medium">
                        {leave.userName ||
                          leave.user?.name ||
                          (leave.user?.firstName
                            ? `${leave.user.firstName} ${leave.user.lastName || ''}`
                            : null) ||
                          (typeof leave.userId === 'object'
                            ? leave.userId?.name
                            : undefined) ||
                          leave.user?.email ||
                          (typeof leave.userId === 'object'
                            ? leave.userId?.email
                            : undefined) ||
                          leave.userEmail ||
                          'Unknown'}
                      </TableCell>
                      <TableCell>{leave.leaveType}</TableCell>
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
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700"
                            onClick={() =>
                              setActionLeave({
                                id: leave._id,
                                action: 'approve',
                              })
                            }
                          >
                            <Check size={14} className="mr-1" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-7 text-xs"
                            onClick={() =>
                              setActionLeave({
                                id: leave._id,
                                action: 'decline',
                              })
                            }
                          >
                            <X size={14} className="mr-1" /> Decline
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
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

      {/* Action Dialog */}
      <Dialog
        open={!!actionLeave}
        onOpenChange={(open) => !open && setActionLeave(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionLeave?.action === 'approve'
                ? 'Approve Leave'
                : 'Decline Leave'}
            </DialogTitle>
            <DialogDescription>
              {actionLeave?.action === 'approve'
                ? 'Confirm approval of this leave request.'
                : 'Please provide a reason for declining this request.'}
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label className="text-sm mb-1.5 block">
              Comment {actionLeave?.action === 'decline' ? '*' : '(optional)'}
            </Label>
            <textarea
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              placeholder="Add a comment..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionLeave(null)}>
              Cancel
            </Button>
            <Button
              variant={
                actionLeave?.action === 'approve' ? 'default' : 'destructive'
              }
              onClick={handleAction}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <Loader2 className="animate-spin h-4 w-4 mr-2" />
              ) : null}
              {actionLeave?.action === 'approve'
                ? 'Confirm Approval'
                : 'Confirm Decline'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
