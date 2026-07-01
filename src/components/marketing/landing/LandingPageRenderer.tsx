import React from 'react';
import { LandingPage } from '@/hooks/useLandingPages';

interface Props {
  page: Partial<LandingPage>;
  onSubmit?: (data: Record<string, any>) => void;
  submitting?: boolean;
  preview?: boolean;
}

const LandingPageRenderer: React.FC<Props> = ({ page, onSubmit, submitting, preview }) => {
  const theme = page.theme || {};
  const primary = theme.primary || '#2563eb';
  const bg = theme.background || '#ffffff';
  const text = theme.text || '#0f172a';
  const fields = Array.isArray(page.form_fields) ? page.form_fields : [];

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!onSubmit) return;
    const fd = new FormData(e.currentTarget);
    const obj: Record<string, any> = {};
    fd.forEach((v, k) => (obj[k] = v));
    onSubmit(obj);
  };

  return (
    <div style={{ background: bg, color: text, minHeight: preview ? 'auto' : '100vh' }} className="w-full">
      <div className="max-w-6xl mx-auto px-6 py-16 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-4" style={{ color: text }}>
            {page.headline || 'Your compelling headline goes here'}
          </h1>
          <p className="text-lg opacity-70 mb-6">
            {page.subheadline || 'A short supporting subheadline that describes the offer and its value.'}
          </p>
          {page.hero_image_url && (
            <img src={page.hero_image_url} alt="" className="rounded-xl w-full max-w-md shadow-lg" />
          )}
        </div>

        <div className="rounded-2xl shadow-xl p-8" style={{ background: '#fff', color: '#0f172a' }}>
          <h2 className="text-xl font-semibold mb-1">{page.cta_label || 'Get Started'}</h2>
          <p className="text-sm text-slate-500 mb-5">Fill in your details and we'll get back to you.</p>

          <form onSubmit={handleSubmit} className="space-y-3">
            {fields.map((f: any) => (
              <div key={f.name}>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {f.label} {f.required && <span className="text-red-500">*</span>}
                </label>
                {f.type === 'textarea' ? (
                  <textarea
                    name={f.name}
                    required={f.required}
                    rows={3}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2"
                    style={{ boxShadow: `0 0 0 0 ${primary}` }}
                  />
                ) : (
                  <input
                    name={f.name}
                    type={f.type || 'text'}
                    required={f.required}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2"
                  />
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              style={{ background: primary }}
            >
              {submitting ? 'Submitting…' : page.cta_label || 'Submit'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LandingPageRenderer;
