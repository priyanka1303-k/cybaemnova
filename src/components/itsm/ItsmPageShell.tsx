import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Construction, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import CustomerPortalLinkCard from '@/components/itsm/CustomerPortalLinkCard';
import ItsmViewToggle from '@/components/itsm/ItsmViewToggle';

interface Props {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  /** Hide the "Share Customer Portal" header action (default: shown) */
  hidePortalShare?: boolean;
  /** Extra header actions rendered to the right of the share button */
  actions?: React.ReactNode;
}

const ItsmPageShell: React.FC<Props> = ({ title, description, icon, children, hidePortalShare, actions }) => {
  const [openShare, setOpenShare] = useState(false);
  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            {icon}
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ItsmViewToggle />
            {actions}
            {!hidePortalShare && (
              <Button size="sm" variant="outline" onClick={() => setOpenShare(true)}>
                <Share2 className="h-4 w-4 mr-1.5" /> Share Customer Portal
              </Button>
            )}
          </div>
        </div>
        {children ?? (
          <Card className="p-10 flex flex-col items-center justify-center text-center gap-3 border-dashed">
            <Construction className="h-10 w-10 text-muted-foreground" />
            <div>
              <h3 className="font-semibold text-base">Coming in next stage</h3>
              <p className="text-sm text-muted-foreground max-w-md">
                This module is part of the ITSM redesign and will be activated in an upcoming stage.
              </p>
            </div>
          </Card>
        )}
      </div>

      <Dialog open={openShare} onOpenChange={setOpenShare}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Customer Support Portal</DialogTitle>
            <DialogDescription>
              Send this link to your end customers so they can log and track tickets, view assets and AMC contracts.
            </DialogDescription>
          </DialogHeader>
          <CustomerPortalLinkCard />
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default ItsmPageShell;
