/**
 * Centralized status → badge variant mapping for the entire CRM.
 * All status color decisions should go through these helpers.
 */

type BadgeVariant = 'success' | 'warning' | 'destructive' | 'primary' | 'muted';

/** Lead call status */
export const getCallStatusVariant = (status: string): BadgeVariant => {
  switch (status) {
    case 'won':              return 'success';
    case 'qualified':
    case 'interested':       return 'primary';
    case 'new':
    case 'contacted':
    case 'follow_up':
    case 'proposal_sent':
    case 'negotiation':      return 'warning';
    case 'not_interested':
    case 'lost':             return 'destructive';
    case 'customer_not_responding':
    case 'not_connected':
    default:                 return 'muted';
  }
};

/** Payment status */
export const getPaymentStatusVariant = (status: string): BadgeVariant => {
  switch (status) {
    case 'paid':     return 'success';
    case 'partial':  return 'primary';
    case 'pending':  return 'warning';
    default:         return 'muted';
  }
};

/** Delivery SLA status (crm.ts SlaStatus: pending | on_time | delayed) */
export const getDeliverySlaVariant = (status: string): BadgeVariant => {
  switch (status) {
    case 'on_time': return 'success';
    case 'delayed': return 'destructive';
    case 'pending':
    default:        return 'warning';
  }
};

/** Quotation / pipeline SLA status (useQuotationSla.ts: on_track | at_risk | breached) */
export const getQuotationSlaVariant = (status: string): BadgeVariant => {
  switch (status) {
    case 'on_track': return 'success';
    case 'at_risk':  return 'warning';
    case 'breached': return 'destructive';
    default:         return 'muted';
  }
};

/** Tenant / system status */
export const getTenantStatusVariant = (status: string): BadgeVariant => {
  switch (status) {
    case 'active':  return 'success';
    case 'trial':   return 'warning';
    case 'locked':  return 'destructive';
    default:        return 'muted';
  }
};

/** Generic payment history status */
export const getPaymentHistoryVariant = (status: string): BadgeVariant => {
  switch (status) {
    case 'success':  return 'success';
    case 'pending':  return 'warning';
    case 'failed':   return 'destructive';
    default:         return 'muted';
  }
};

/** Quotation workflow status */
export const getQuotationStatusVariant = (status: string): BadgeVariant => {
  switch (status) {
    case 'approved':         return 'success';
    case 'sent':
    case 'sent_to_client':   return 'primary';
    case 'pending_approval':
    case 'in_review':
    case 'revised':          return 'warning';
    case 'rejected':
    case 'expired':          return 'destructive';
    case 'draft':
    default:                 return 'muted';
  }
};
