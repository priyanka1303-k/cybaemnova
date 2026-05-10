import type { ClientBrand } from '@/hooks/useBranding';
import { Card } from '@/components/ui/card';

export function BrandPreview({ brand }: { brand: Partial<ClientBrand> }) {
  const radius = brand.button_radius || '0.5rem';
  const isDark = brand.theme_mode === 'dark';

  return (
    <div className="space-y-4">
      <div className="text-xs text-muted-foreground">Live preview of the customer portal with current brand settings</div>

      <Card
        className="overflow-hidden border-2"
        style={{ fontFamily: brand.font_family, background: isDark ? '#0F172A' : '#fff', color: isDark ? '#fff' : '#000' }}
      >
        {/* Header */}
        <div
          className="p-4 flex items-center justify-between"
          style={{ background: `linear-gradient(135deg, ${brand.primary_color}, ${brand.secondary_color})`, color: '#fff' }}
        >
          <div className="flex items-center gap-3">
            {brand.logo_url ? (
              <img src={brand.logo_url} alt="" className="h-8 bg-white/20 p-1 rounded" />
            ) : (
              <div className="h-8 w-8 rounded bg-white/20 flex items-center justify-center font-bold">{brand.name?.[0] || 'B'}</div>
            )}
            <span className="font-semibold">{brand.name || 'Brand Name'}</span>
          </div>
          <button className="px-3 py-1 text-sm bg-white/20" style={{ borderRadius: radius }}>Sign In</button>
        </div>

        {/* Hero */}
        <div
          className="p-8 text-center"
          style={brand.login_bg_url ? { backgroundImage: `url(${brand.login_bg_url})`, backgroundSize: 'cover' } : {}}
        >
          <h2 className="text-2xl font-bold mb-2">{brand.welcome_text || 'Welcome to your support portal'}</h2>
          <p className={isDark ? 'text-gray-300' : 'text-gray-600'}>How can we help you today?</p>
          <div className="flex gap-2 justify-center mt-4">
            <button className="px-4 py-2 text-sm font-medium text-white" style={{ background: brand.primary_color, borderRadius: radius }}>
              Submit Ticket
            </button>
            <button className="px-4 py-2 text-sm font-medium" style={{ background: brand.accent_color, color: '#fff', borderRadius: radius }}>
              Knowledge Base
            </button>
          </div>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-3 gap-3 p-4">
          {['Open Tickets', 'Resolved', 'KB Articles'].map((t, i) => (
            <div key={t} className="p-4 text-center" style={{ borderRadius: radius, background: isDark ? '#1E293B' : '#F8FAFC' }}>
              <div className="text-2xl font-bold" style={{ color: [brand.primary_color, brand.secondary_color, brand.accent_color][i] }}>{[12, 47, 89][i]}</div>
              <div className="text-xs">{t}</div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-3 text-center text-xs border-t" style={{ borderColor: isDark ? '#1E293B' : '#E2E8F0' }}>
          {brand.footer_text || `© ${new Date().getFullYear()} ${brand.name || 'Your Company'}. All rights reserved.`}
          {brand.support_email && <> · <a href={`mailto:${brand.support_email}`} style={{ color: brand.accent_color }}>{brand.support_email}</a></>}
        </div>
      </Card>
    </div>
  );
}
