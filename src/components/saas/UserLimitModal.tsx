import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, ArrowUpCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface UserLimitModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUsers: number;
  maxUsers: number;
  plan: string;
}

const UserLimitModal: React.FC<UserLimitModalProps> = ({
  open,
  onOpenChange,
  currentUsers,
  maxUsers,
  plan,
}) => {
  const navigate = useNavigate();
  const usagePercent = maxUsers > 0 ? Math.round((currentUsers / maxUsers) * 100) : 100;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
              <Users className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <DialogTitle>User Limit Reached</DialogTitle>
              <DialogDescription>
                You have reached the maximum number of users for your <strong className="capitalize">{plan}</strong> plan.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Current Users</span>
            <span className="font-semibold">{currentUsers} / {maxUsers}</span>
          </div>
          <Progress value={usagePercent} className="h-2" />
          <p className="text-sm text-muted-foreground">
            Upgrade your plan or purchase additional user seats to add more team members.
          </p>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false);
              navigate('/billing');
            }}
            className="gap-2"
          >
            <ArrowUpCircle className="h-4 w-4" />
            Upgrade Plan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default UserLimitModal;
