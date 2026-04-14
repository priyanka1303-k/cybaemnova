import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { toast } from 'sonner';

// ── AI Content Generation ──────────────────────────────────────────────────
export interface ContentGenerationParams {
  industry: string;
  goal: string;
  target_audience: string;
  platform: string;
  topic: string;
  tone: string;
  content_type: string;
}

export function useGenerateContent() {
  const [isGenerating, setIsGenerating] = useState(false);

  const generateContent = async (params: ContentGenerationParams) => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-marketing-content', {
        body: { action: 'generate_content', ...params },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Generation failed');
      return data.content;
    } catch (err: any) {
      toast.error(err.message || 'Failed to generate content');
      throw err;
    } finally {
      setIsGenerating(false);
    }
  };

  return { generateContent, isGenerating };
}

export function useAnalyzeTrends() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const analyzeTrends = async (industry: string) => {
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-marketing-content', {
        body: { action: 'analyze_trends', industry },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Analysis failed');
      return data.trends;
    } catch (err: any) {
      toast.error(err.message || 'Failed to analyze trends');
      throw err;
    } finally {
      setIsAnalyzing(false);
    }
  };

  return { analyzeTrends, isAnalyzing };
}

export function useOptimizeSeo() {
  const [isOptimizing, setIsOptimizing] = useState(false);

  const optimizeSeo = async (content: string, platform: string) => {
    setIsOptimizing(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-marketing-content', {
        body: { action: 'optimize_seo', content, platform },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Optimization failed');
      return data.optimization;
    } catch (err: any) {
      toast.error(err.message || 'Failed to optimize');
      throw err;
    } finally {
      setIsOptimizing(false);
    }
  };

  return { optimizeSeo, isOptimizing };
}

// ── Social Posts CRUD ──────────────────────────────────────────────────────
export function useSocialPosts() {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const queryClient = useQueryClient();

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['social_posts', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('social_posts')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  const createPost = useMutation({
    mutationFn: async (post: {
      title?: string;
      content: string;
      platform: string;
      hashtags?: string[];
      cta_text?: string;
      cta_url?: string;
      seo_keywords?: string[];
      scheduled_at?: string;
      status?: string;
      media_type?: string;
      media_urls?: string[];
      campaign_id?: string;
      ai_generated?: boolean;
      ai_metadata?: any;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('social_posts')
        .insert({
          ...post,
          tenant_id: tenantId!,
          created_by: userData.user.id,
          status: post.scheduled_at ? 'scheduled' : (post.status || 'draft'),
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social_posts'] });
      toast.success('Post created successfully');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to create post'),
  });

  const updatePost = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; [key: string]: any }) => {
      const { data, error } = await supabase
        .from('social_posts')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social_posts'] });
      toast.success('Post updated');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to update post'),
  });

  const deletePost = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('social_posts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social_posts'] });
      toast.success('Post deleted');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to delete post'),
  });

  return { posts, isLoading, createPost, updatePost, deletePost };
}

// ── Campaigns CRUD ─────────────────────────────────────────────────────────
export function useDMCampaigns() {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const queryClient = useQueryClient();

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['dm_campaigns', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('dm_campaigns')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  const createCampaign = useMutation({
    mutationFn: async (campaign: {
      campaign_name: string;
      description?: string;
      platform?: string;
      campaign_type?: string;
      budget?: number;
      start_date?: string;
      end_date?: string;
      target_audience?: any;
      status?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('dm_campaigns')
        .insert({
          ...campaign,
          tenant_id: tenantId!,
          created_by: userData.user.id,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dm_campaigns'] });
      toast.success('Campaign created');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to create campaign'),
  });

  return { campaigns, isLoading, createCampaign };
}

// ── Social Accounts ────────────────────────────────────────────────────────
export function useSocialAccounts() {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const queryClient = useQueryClient();

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['social_accounts', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('social_accounts')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  const addAccount = useMutation({
    mutationFn: async (account: {
      platform: string;
      account_name: string;
      account_id?: string;
      access_token?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('social_accounts')
        .insert({
          ...account,
          tenant_id: tenantId!,
          connected_by: userData.user.id,
          connection_status: 'not_connected',
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social_accounts'] });
      toast.success('Account added – run a connection test to activate');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to add account'),
  });

  const updateAccount = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; [key: string]: any }) => {
      const { data, error } = await supabase
        .from('social_accounts')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social_accounts'] });
      toast.success('Account updated');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to update account'),
  });

  const softDeleteAccount = useMutation({
    mutationFn: async (id: string) => {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('social_accounts')
        .update({ deleted_at: new Date().toISOString(), deleted_by: userData.user?.id })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social_accounts'] });
      toast.success('Account removed');
    },
    onError: (err: any) => toast.error(err.message || 'Failed to delete account'),
  });

  const testConnection = async (accountId: string) => {
    const { data, error } = await supabase.functions.invoke('social-account-test', {
      body: { account_id: accountId },
    });
    if (error) throw error;
    queryClient.invalidateQueries({ queryKey: ['social_accounts'] });
    return data;
  };

  const reconnectAccount = async (accountId: string, newToken: string) => {
    const { data, error } = await supabase
      .from('social_accounts')
      .update({
        access_token: newToken,
        connection_status: 'not_connected',
        requires_reconnect: false,
        error_message: null,
      })
      .eq('id', accountId)
      .select()
      .single();
    if (error) throw error;
    queryClient.invalidateQueries({ queryKey: ['social_accounts'] });
    // Auto-test after reconnect
    return testConnection(accountId);
  };

  // OAuth-based reconnect: opens popup to platform OAuth
  const initiateOAuth = async (accountId: string, platform: string) => {
    const redirectUri = `${window.location.origin}/oauth/callback`;

    const { data, error } = await supabase.functions.invoke('social-oauth', {
      body: { platform, account_id: accountId, redirect_uri: redirectUri },
    });
    if (error) throw error;
    if (!data?.url) throw new Error('No OAuth URL returned');

    // Open popup
    const popup = window.open(data.url, 'social_oauth', 'width=600,height=700,scrollbars=yes');

    // Listen for callback message
    return new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        window.removeEventListener('message', handler);
        reject(new Error('OAuth timed out'));
      }, 120000);

      const handler = (event: MessageEvent) => {
        if (event.data?.type === 'social_oauth_callback') {
          clearTimeout(timeout);
          window.removeEventListener('message', handler);
          queryClient.invalidateQueries({ queryKey: ['social_accounts'] });

          if (event.data.success || event.data.code) {
            // If we got a code, exchange it
            if (event.data.code && !event.data.success) {
              supabase.functions.invoke('social-oauth', {
                body: {
                  code: event.data.code,
                  platform: event.data.provider,
                  account_id: event.data.account_id,
                  redirect_uri: redirectUri,
                },
              }).then(() => {
                queryClient.invalidateQueries({ queryKey: ['social_accounts'] });
                resolve();
              }).catch(reject);
            } else {
              resolve();
            }
          } else {
            reject(new Error('OAuth failed'));
          }
        }
      };

      window.addEventListener('message', handler);
    });
  };

  // Derived: accounts that need reconnection
  const reconnectRequired = accounts.filter(
    (a: any) => a.requires_reconnect || a.connection_status === 'expired'
  );

  return {
    accounts,
    isLoading,
    addAccount,
    updateAccount,
    softDeleteAccount,
    testConnection,
    reconnectAccount,
    initiateOAuth,
    reconnectRequired,
  };
}
