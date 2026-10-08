import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import MeetingCalendarView from '@/components/calendar/MeetingCalendarView';
import GoogleCalendarConnect from '@/components/calendar/GoogleCalendarConnect';
import GoogleCalendarBookings from '@/components/calendar/GoogleCalendarBookings';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, CalendarDays } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const Meetings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'calendar' | 'google'>('calendar');

  const { data: connection } = useQuery({
    queryKey: ['google_calendar_connection'],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from('google_calendar_connections')
        .select('booking_page_url')
        .maybeSingle();
      return data;
    },
  });

  const bookingUrl = connection?.booking_page_url || localStorage.getItem('gc_booking_page_url') || 'https://calendar.app.google/j4S7F6maThRjSfrY7';

  return (
    <MainLayout>
      <div className="space-y-4">
        {/* Page header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-2xl font-bold">Meetings &amp; Calendar</h1>
            <p className="text-muted-foreground text-sm">Schedule meetings and manage Google Calendar bookings</p>
          </div>
        </div>

        {/* Main tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
          <TabsList className="mb-4">
            <TabsTrigger value="calendar" id="meetings-tab-calendar" className="gap-2">
              <CalendarDays className="h-4 w-4" />
              Calendar
            </TabsTrigger>
            <TabsTrigger value="google" id="meetings-tab-google" className="gap-2">
              {/* Google Calendar icon */}
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="2" y="3" width="16" height="15" rx="2" fill="#4285F4" fillOpacity="0.15" stroke="#4285F4" strokeWidth="1.5"/>
                <path d="M2 7h16" stroke="#4285F4" strokeWidth="1.5"/>
                <rect x="6" y="1" width="2" height="4" rx="1" fill="#EA4335"/>
                <rect x="12" y="1" width="2" height="4" rx="1" fill="#EA4335"/>
                <text x="10" y="15.5" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#4285F4">G</text>
              </svg>
              Google Calendar
            </TabsTrigger>
          </TabsList>

          {/* ── CRM Calendar ──────────────────────────────────────────────── */}
          <TabsContent value="calendar" className="mt-0">
            <MeetingCalendarView />
          </TabsContent>

          {/* ── Google Calendar Integration ────────────────────────────────── */}
          <TabsContent value="google" className="mt-0">
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Left: connection panel */}
              <div className="xl:col-span-1 space-y-4">
                <GoogleCalendarConnect />

                {/* Quick info card */}
                <div className="rounded-xl border bg-muted/30 p-4 text-xs text-muted-foreground space-y-2">
                  <p className="font-semibold text-foreground text-sm">How it works</p>
                  <ol className="list-decimal list-inside space-y-1.5">
                    <li>Customer visits your <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">booking page</a></li>
                    <li>Customer fills the appointment form &amp; books</li>
                    <li>Google creates a Calendar event</li>
                    <li>CRM receives webhook notification instantly</li>
                    <li>Booking appears as a <strong>new Lead</strong> in CRM</li>
                    <li>Meeting shows on your CRM calendar</li>
                  </ol>
                  <p className="pt-1 text-[11px]">
                    <strong>Custom fields</strong> like Phone, City, and Solutions Required are captured
                    from the appointment form answers in the event description.
                  </p>
                </div>
              </div>

              {/* Right: bookings list */}
              <div className="xl:col-span-2">
                <div className="rounded-xl border bg-card p-4 h-full">
                  <div className="flex items-center gap-2 mb-4">
                    <Calendar className="h-5 w-5 text-primary" />
                    <h2 className="text-base font-semibold">Google Calendar Bookings</h2>
                  </div>
                  <GoogleCalendarBookings />
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Meetings;
