import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, ExternalLink } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import PurchaseRequestsTab from '@/components/purchase/PurchaseRequestsTab';
import { Button } from '@/components/ui/button';

/**
 * ITSM Procurement Requests
 * Feeds directly into the Purchase & Procurement module — new requests raised here
 * are tagged to the "IT" department and appear in the shared Purchase Requests queue.
 */
const ProcurementRequestsPage: React.FC = () => {
  return (
    <ItsmPageShell
      title="Procurement Requests"
      description="Request new IT hardware and software — routed to the Purchase department"
      icon={<ShoppingCart className="h-6 w-6 text-primary" />}
      actions={
        <Button size="sm" variant="outline" asChild>
          <Link to="/purchase/requests">
            <ExternalLink className="h-4 w-4 mr-1.5" /> Open in Purchase Module
          </Link>
        </Button>
      }
    >
      <PurchaseRequestsTab
        title="IT Procurement Requests"
        subtitle="Hardware, software and infrastructure requests routed to the Purchase team"
        defaultDepartment="IT"
        lockDepartment
        filterDepartment="IT"
      />
    </ItsmPageShell>
  );
};

export default ProcurementRequestsPage;
