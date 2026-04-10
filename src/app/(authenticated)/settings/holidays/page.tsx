'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { settingsApi } from '@/lib/api';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CalendarHeart,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Checkbox } from '@/components/ui/checkbox';

interface Holiday {
  _id: string;
  name: string;
  date: string;
  isRecurring: boolean;
}

export default function HolidaySettingsPage() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [editHoliday, setEditHoliday] = useState<Holiday | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    isRecurring: false,
  });

  const fetchHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const res = await settingsApi.getHolidays();
      const data = res.data?.data || res.data?.body || res.data || [];
      setHolidays(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch holidays:', error);
      toast.error('Failed to load holidays');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHolidays();
  }, [fetchHolidays]);

  const handleOpenDialog = (holiday?: Holiday) => {
    if (holiday) {
      setEditHoliday(holiday);
      setFormData({
        name: holiday.name,
        date: holiday.date.split('T')[0],
        isRecurring: holiday.isRecurring || false,
      });
    } else {
      setEditHoliday(null);
      setFormData({
        name: '',
        date: '',
        isRecurring: false,
      });
    }
    setShowDialog(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.date) {
      toast.error('Name and Date are required');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editHoliday) {
        await settingsApi.updateHoliday(editHoliday._id, formData);
        toast.success('Holiday updated successfully');
      } else {
        await settingsApi.addHoliday(formData);
        toast.success('Holiday added successfully');
      }
      setShowDialog(false);
      fetchHolidays();
    } catch (error) {
      toast.error(
        (error as { response?: { data?: { message?: string } } }).response?.data
          ?.message || 'Failed to save holiday'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this holiday?')) return;

    try {
      await settingsApi.deleteHoliday(id);
      toast.success('Holiday deleted successfully');
      fetchHolidays();
    } catch {
      toast.error('Failed to delete holiday');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Holiday Management</h1>
            <p className="page-subtitle">
              Manage public holidays and recurring company-off days
            </p>
          </div>
          <Button onClick={() => handleOpenDialog()}>
            <Plus size={18} className="mr-2" /> Add Holiday
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
              <p className="text-sm text-muted-foreground">
                Loading holidays...
              </p>
            </div>
          ) : holidays.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <CalendarHeart
                size={48}
                className="text-muted-foreground/30 mb-4"
              />
              <p className="text-muted-foreground font-medium text-lg">
                No holidays found
              </p>
              <p className="text-sm text-muted-foreground max-w-xs mt-1">
                Add festivals and public holidays to the company calendar.
              </p>
            </div>
          ) : (
            <div className="rounded-lg overflow-hidden border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Holiday Name</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {holidays.map((h) => (
                    <TableRow
                      key={h._id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="font-semibold">{h.name}</TableCell>
                      <TableCell>{format(new Date(h.date), 'PPP')}</TableCell>
                      <TableCell>
                        {h.isRecurring ? (
                          <Badge
                            variant="secondary"
                            className="flex items-center gap-1 w-fit bg-blue-500/10 text-blue-600 border-blue-500/20"
                          >
                            <RefreshCw size={12} /> Recurring
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-muted-foreground uppercase text-[10px]"
                          >
                            One-time
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                            onClick={() => handleOpenDialog(h)}
                          >
                            <Pencil size={16} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-red-600"
                            onClick={() => handleDelete(h._id)}
                          >
                            <Trash2 size={16} />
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

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editHoliday ? 'Edit Holiday' : 'Add Holiday'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Holiday Name</Label>
              <Input
                id="name"
                placeholder="Diwali, Christmas, etc."
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
              />
            </div>
            <div className="flex items-center space-x-2 pt-2">
              <Checkbox
                id="isRecurring"
                checked={formData.isRecurring}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, isRecurring: !!checked })
                }
              />
              <div className="grid gap-1.5 leading-none">
                <Label
                  htmlFor="isRecurring"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Recurring Holiday
                </Label>
                <p className="text-sm text-muted-foreground">
                  Mark this if the holiday occurs on the same date every year.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {editHoliday ? 'Update' : 'Add'} Holiday
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
