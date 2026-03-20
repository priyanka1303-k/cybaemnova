import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface LinkedInOutreachSequence {
  id: string;
  prospect_id: string;
  decision_maker_id: string | null;
  target_name: string | null;
  target_title: string | null;
  target_linkedin_url: string | null;
  recommended_service: string | null;
  tone: 'formal' | 'friendly' | 'direct';
  connection_request: string | null;
  day2_followup: string | null;
  day5_value_message: string | null;
  soft_pitch_message: string | null;
  intent_signals: unknown[];
  personalization_points: unknown[];
  status: string;
  connection_copied_at: string | null;
  day2_copied_at: string | null;
  day5_copied_at: string | null;
  pitch_copied_at: string | null;
  created_at: string;
}

interface GenerateParams {
  tone: 'formal' | 'friendly' | 'direct';
  targetName?: string;
  targetTitle?: string;
}

export const useLinkedInOutreach = (prospectId: string, decisionMakerId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch existing sequence
  const { data: sequence, isLoading } = useQuery({
    queryKey: ['linkedin-outreach', prospectId, decisionMakerId],
    queryFn: async () => {
      let query = supabase
        .from('linkedin_outreach_sequences')
        .select('*')
        .eq('prospect_id', prospectId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (decisionMakerId) {
        query = query.eq('decision_maker_id', decisionMakerId);
      }

      const { data, error } = await query.single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data as LinkedInOutreachSequence | null;
    },
  });

  // Generate outreach sequence
  const generateMutation = useMutation({
    mutationFn: async ({ tone, targetName, targetTitle }: GenerateParams) => {
      // Fetch prospect details and signals
      const { data: prospect, error: prospectError } = await supabase
        .from('ai_prospects')
        .select('*')
        .eq('id', prospectId)
        .maybeSingle();

      if (prospectError) throw new Error(`Failed to fetch prospect: ${prospectError.message}`);
      if (!prospect) throw new Error('Prospect not found. The AI profile may not exist yet — try enriching first.');

      // Fetch intent signals
      const { data: intentSignals } = await supabase
        .from('ai_prospect_intent_signals')
        .select('signal_type, signal_title')
        .eq('prospect_id', prospectId)
        .eq('is_active', true)
        .limit(5);

      // Fetch IT signals
      const { data: itSignals } = await supabase
        .from('ai_prospect_it_signals')
        .select('signal_category, signal_title')
        .eq('prospect_id', prospectId)
        .eq('is_active', true)
        .limit(5);

      // Build personalization points
      const personalizationPoints: string[] = [];
      if (prospect.industry) personalizationPoints.push(`Industry: ${prospect.industry}`);
      if (prospect.employee_size_label) personalizationPoints.push(`Company size: ${prospect.employee_size_label}`);
      if (itSignals?.length) {
        personalizationPoints.push(`Recent IT activity: ${itSignals[0].signal_title}`);
      }
      if (intentSignals?.length) {
        personalizationPoints.push(`Intent signal: ${intentSignals[0].signal_title}`);
      }

      // Get recommended service
      const recommendedServices = prospect.ai_recommended_services as Array<{ name: string }> | null;
      const recommendedService = recommendedServices?.[0]?.name || 'IT Services';

      // Generate messages based on tone
      const messages = generateMessages(
        tone,
        prospect.company_name,
        targetName || prospect.primary_contact_name || 'there',
        targetTitle,
        recommendedService,
        personalizationPoints
      );

      // Get user info
      const { data: userData } = await supabase.auth.getUser();
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user?.id)
        .single();

      // Save the sequence
      const { data, error } = await supabase
        .from('linkedin_outreach_sequences')
        .insert({
          prospect_id: prospectId,
          decision_maker_id: decisionMakerId || null,
          tenant_id: userProfile?.tenant_id,
          target_name: targetName || prospect.primary_contact_name,
          target_title: targetTitle || prospect.primary_contact_title,
          target_linkedin_url: prospect.primary_contact_linkedin,
          recommended_service: recommendedService,
          tone,
          ...messages,
          intent_signals: [...(intentSignals || []), ...(itSignals || [])],
          personalization_points: personalizationPoints,
          created_by: userData.user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['linkedin-outreach', prospectId] });
      toast({ title: 'Outreach sequence generated' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to generate sequence', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Mark message as copied
  const markCopiedMutation = useMutation({
    mutationFn: async (field: string) => {
      if (!sequence?.id) return;

      const fieldMap: Record<string, string> = {
        connection_request: 'connection_copied_at',
        day2_followup: 'day2_copied_at',
        day5_value_message: 'day5_copied_at',
        soft_pitch_message: 'pitch_copied_at',
      };

      const updateField = fieldMap[field];
      if (!updateField) return;

      await supabase
        .from('linkedin_outreach_sequences')
        .update({ [updateField]: new Date().toISOString() })
        .eq('id', sequence.id);
    },
  });

  return {
    sequence,
    isLoading,
    generateSequence: generateMutation.mutate,
    isGenerating: generateMutation.isPending,
    markCopied: markCopiedMutation.mutate,
  };
};

// Helper function to generate messages based on tone
function generateMessages(
  tone: 'formal' | 'friendly' | 'direct',
  companyName: string,
  targetName: string,
  targetTitle: string | undefined,
  recommendedService: string,
  personalizationPoints: string[]
) {
  const firstName = targetName.split(' ')[0];
  const personalNote = personalizationPoints[2] || personalizationPoints[0] || '';

  const toneStyles = {
    formal: {
      connection_request: `Dear ${firstName},

I noticed ${companyName}'s growth and would welcome the opportunity to connect. ${personalNote ? `I was particularly interested in your ${personalNote.toLowerCase()}.` : ''}

As someone focused on helping companies optimize their technology infrastructure, I believe there could be valuable insights to share.

Best regards`,

      day2_followup: `Dear ${firstName},

Thank you for connecting. I wanted to follow up briefly to introduce Cybaem Nova's capabilities.

We specialize in ${recommendedService} and have helped similar organizations streamline their IT operations.

Would you be open to a brief conversation about your current technology initiatives?

Best regards`,

      day5_value_message: `Dear ${firstName},

I wanted to share a quick insight that might be valuable for ${companyName}.

Many organizations in your industry are currently focused on:
• Optimizing cloud infrastructure costs
• Strengthening security posture
• Streamlining IT operations

We've developed approaches that have helped our clients achieve significant improvements in these areas.

Happy to share specific case studies if helpful.

Best regards`,

      soft_pitch_message: `Dear ${firstName},

I hope this finds you well. Given ${companyName}'s focus on growth, I wanted to offer a complimentary assessment of your current IT infrastructure.

No commitment required - just an opportunity to identify potential optimizations that could support your objectives.

Would 15 minutes work to discuss this week?

Best regards`,
    },
    friendly: {
      connection_request: `Hi ${firstName}! 👋

Came across ${companyName} and was impressed by what you're building. ${personalNote ? `Noticed your ${personalNote.toLowerCase()} - really interesting!` : ''}

Would love to connect and share ideas!`,

      day2_followup: `Hey ${firstName}!

Thanks for connecting! Quick intro - I'm with Cybaem Nova, and we help companies like yours with ${recommendedService}.

Always curious - what's your biggest tech challenge right now? Would love to hear your perspective.

Cheers!`,

      day5_value_message: `Hi ${firstName}!

Thought you might find this interesting - we recently helped a company similar to ${companyName} cut their IT costs by 30% while improving performance.

The key was focusing on:
✅ Smart cloud optimization
✅ Proactive monitoring
✅ Streamlined processes

Happy to share what worked for them if you're curious!`,

      soft_pitch_message: `Hey ${firstName}!

I've been thinking about ${companyName}'s growth trajectory and had an idea.

What if we did a quick, no-strings-attached review of your current setup? Sometimes a fresh perspective uncovers opportunities you might not have considered.

Free coffee on me if nothing useful comes out of it 😄

Up for a quick chat?`,
    },
    direct: {
      connection_request: `${firstName},

${companyName} + Cybaem Nova = potential synergy.

${personalNote ? `Your ${personalNote.toLowerCase()} caught my attention.` : 'Your company profile caught my attention.'}

Let's connect.`,

      day2_followup: `${firstName},

Thanks for connecting.

We do ${recommendedService}. Companies like yours see 25-40% cost reductions.

Interested in learning more?`,

      day5_value_message: `${firstName},

Three things we help with:
1. Cut IT costs (avg 30% reduction)
2. Improve system uptime (99.9% SLA)
3. Scale without pain

Which matters most to ${companyName} right now?`,

      soft_pitch_message: `${firstName},

Let's cut to the chase.

Free 30-min assessment of your IT setup. No pitch, just insights you can use.

This week work?`,
    },
  };

  return toneStyles[tone];
}
