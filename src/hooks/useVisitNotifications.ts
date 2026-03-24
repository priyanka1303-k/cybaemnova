import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type VisitNotificationType =
  | 'visit_reminder_engineer'
  | 'visit_reminder_client'
  | 'visit_started'
  | 'visit_completed';

interface VisitContext {
  visitId: string;
  clientName?: string;
  engineerName?: string;
  location?: string;
  visitDate?: string;
  visitTime?: string;
  reportNotes?: string;
  phone?: string;
}

/** Build a WhatsApp URL from a template and visit context */
const buildWhatsAppMessage = async (
  type: VisitNotificationType,
  ctx: VisitContext
): Promise<{ whatsappUrl: string; message: string } | null> => {
  const { data: template } = await supabase
    .from('message_templates')
    .select('message_content')
    .eq('template_type', type as any)
    .eq('is_active', true)
    .single();

  if (!template) return null;

  const message = template.message_content
    .replace(/\{client_name\}/g, ctx.clientName || 'Client')
    .replace(/\{engineer_name\}/g, ctx.engineerName || 'Engineer')
    .replace(/\{location\}/g, ctx.location || 'Site')
    .replace(/\{visit_date\}/g, ctx.visitDate || '')
    .replace(/\{visit_time\}/g, ctx.visitTime || '')
    .replace(/\{report_notes\}/g, ctx.reportNotes || 'N/A');

  const phone = (ctx.phone || '').replace(/\D/g, '');
  const whatsappUrl = phone
    ? `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;

  return { whatsappUrl, message };
};

export const sendVisitWhatsApp = async (
  type: VisitNotificationType,
  ctx: VisitContext
) => {
  try {
    const result = await buildWhatsAppMessage(type, ctx);
    if (!result) {
      toast.info('No active message template for this notification type');
      return;
    }
    window.open(result.whatsappUrl, '_blank');
    toast.success('WhatsApp message ready', { description: 'Opening WhatsApp…' });
    return result;
  } catch (err: any) {
    toast.error('WhatsApp error', { description: err.message });
  }
};

export const useVisitNotifications = () => {
  return { sendVisitWhatsApp };
};
