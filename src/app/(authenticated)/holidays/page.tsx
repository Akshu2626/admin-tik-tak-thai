'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { settingsApi } from '@/lib/api';
import { CalendarHeart, Loader2, Calendar, RefreshCw } from 'lucide-react';
import { format, isFuture, isPast, isToday } from 'date-fns';

interface Holiday {
  _id: string;
  name: string;
  date: string;
  isRecurring: boolean;
}

export default function HolidaysPage() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const res = await settingsApi.getHolidays();
      const data = res.data?.data || res.data?.body || res.data || [];
      const sorted = (Array.isArray(data) ? data : []).sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      setHolidays(sorted);
    } catch (error) {
      console.error('Failed to fetch holidays:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHolidays();
  }, [fetchHolidays]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading company holidays...</p>
      </div>
    );
  }

  const upcomingHolidays = holidays.filter(
    (h) => isFuture(new Date(h.date)) || isToday(new Date(h.date))
  );
  const pastHolidays = holidays.filter(
    (h) => isPast(new Date(h.date)) && !isToday(new Date(h.date))
  );

  return (
    <div className="page-container px-4 md:px-0">
      <div className="page-header mb-8">
        <h1 className="page-title flex items-center gap-3">
          <CalendarHeart className="text-primary" size={28} />
          Company Holidays
        </h1>
        <p className="page-subtitle">
          List of public holidays and festivals for the current year
        </p>
      </div>

      {holidays.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Calendar size={48} className="text-muted-foreground/20 mb-4" />
            <p className="text-muted-foreground text-lg font-medium">
              No holidays scheduled yet
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Check back later for updates
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-10">
          {/* Upcoming Holidays */}
          {upcomingHolidays.length > 0 && (
            <section>
              <h2 className="text-xl font-bold mb-5 flex items-center gap-2">
                <span className="w-2 h-6 bg-primary rounded-full"></span>
                Upcoming Holidays
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {upcomingHolidays.map((h) => (
                  <Card
                    key={h._id}
                    className="group hover:shadow-lg transition-all duration-300 border-l-4 border-l-primary overflow-hidden"
                  >
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start mb-3">
                        <div className="p-2 bg-primary/10 rounded-lg text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                          <Calendar size={20} />
                        </div>
                        {h.isRecurring && (
                          <Badge
                            variant="outline"
                            className="bg-blue-500/5 border-blue-500/10 text-blue-600 uppercase text-[10px] font-bold tracking-wider flex items-center gap-1"
                          >
                            <RefreshCw size={10} /> Recurring
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
                        {h.name}
                      </h3>
                      <p className="text-muted-foreground font-medium">
                        {format(new Date(h.date), 'PPPP')}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Past Holidays */}
          {pastHolidays.length > 0 && (
            <section>
              <h2 className="text-xl font-bold mb-5 flex items-center gap-2 opacity-60">
                <span className="w-2 h-6 bg-muted-foreground rounded-full"></span>
                Past Holidays
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 opacity-60">
                {pastHolidays.map((h) => (
                  <Card key={h._id} className="bg-muted/30 border-dashed">
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start mb-3">
                        <Calendar size={20} className="text-muted-foreground" />
                        {h.isRecurring && (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-bold uppercase flex items-center gap-1"
                          >
                            <RefreshCw size={10} /> Recurring
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-1">
                        {h.name}
                      </h3>
                      <p className="text-muted-foreground font-medium text-sm">
                        {format(new Date(h.date), 'PPP')}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
