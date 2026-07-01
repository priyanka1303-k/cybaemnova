import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import LandingPageRenderer from '@/components/marketing/landing/LandingPageRenderer';

const PublicLandingPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    (async () => {
      if (!slug) return;
      const { data } = await supabase
        .from('marketing_landing_pages')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();
      setPage(data);
      setLoading(false);
      if (data) {
        // increment view counter (best-effort)
        supabase
          .from('marketing_landing_pages')
          .update({ views_count: (data.views_count || 0) + 1 })
          .eq('id', data.id)
          .then(() => {});
        // update meta
        if (data.meta_title) document.title = data.meta_title;
        if (data.meta_description) {
          let el = document.querySelector('meta[name="description"]');
          if (!el) { el = document.createElement('meta'); el.setAttribute('name', 'description'); document.head.appendChild(el); }
          el.setAttribute('content', data.meta_description);
        }
      }
    })();
  }, [slug]);

  const handleSubmit = async (formData: Record<string, any>) => {
    if (!page) return;
    setSubmitting(true);
    const params = new URLSearchParams(window.location.search);
    await supabase.from('marketing_landing_page_submissions').insert({
      tenant_id: page.tenant_id,
      landing_page_id: page.id,
      submitted_data: formData,
      utm_source: params.get('utm_source'),
      utm_medium: params.get('utm_medium'),
      utm_campaign: params.get('utm_campaign'),
      utm_term: params.get('utm_term'),
      utm_content: params.get('utm_content'),
      referrer: document.referrer || null,
      user_agent: navigator.userAgent,
    });
    await supabase
      .from('marketing_landing_pages')
      .update({ submissions_count: (page.submissions_count || 0) + 1 })
      .eq('id', page.id);
    setSubmitting(false);
    setSubmitted(true);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading…</div>;
  if (!page) return (
    <div className="min-h-screen flex items-center justify-center flex-col gap-2">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-sm text-slate-500">This landing page is unavailable or has been unpublished.</p>
    </div>
  );

  if (submitted) return (
    <div style={{ background: page.theme?.background || '#fff', color: page.theme?.text || '#0f172a' }} className="min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ background: page.theme?.primary || '#2563eb', color: '#fff' }}>✓</div>
        <h1 className="text-2xl font-semibold mb-2">Thank you!</h1>
        <p className="opacity-70">We've received your details and will get back to you shortly.</p>
      </div>
    </div>
  );

  return <LandingPageRenderer page={page} onSubmit={handleSubmit} submitting={submitting} />;
};

export default PublicLandingPage;
