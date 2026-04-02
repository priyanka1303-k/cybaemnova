import React from 'react';
import MainLayout from '@/components/layout/MainLayout';
import MeetingCalendarView from '@/components/calendar/MeetingCalendarView';

const Meetings: React.FC = () => {
  return (
    <MainLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Meetings & Calendar</h1>
          <p className="text-muted-foreground">Schedule and manage your meetings</p>
        </div>
        <MeetingCalendarView />
      </div>
    </MainLayout>
  );
};

export default Meetings;
