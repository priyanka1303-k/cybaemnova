import MainLayout from '@/components/layout/MainLayout';
import UserWorkloadView from '@/components/projects/UserWorkloadView';
import { Users } from 'lucide-react';

const TeamWorkload = () => {
  return (
    <MainLayout>
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <div>
            <h1 className="text-xl font-semibold">Team Workload</h1>
            <p className="text-xs text-muted-foreground">See projects and tasks currently assigned to each user.</p>
          </div>
        </div>
        <UserWorkloadView />
      </div>
    </MainLayout>
  );
};

export default TeamWorkload;
