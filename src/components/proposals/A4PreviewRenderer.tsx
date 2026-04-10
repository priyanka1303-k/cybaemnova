import React, { useMemo } from 'react';
import { format } from 'date-fns';
import { Scissors } from 'lucide-react';

interface A4PreviewRendererProps {
  htmlContent: string;
  coverTitle: string;
  clientName: string;
  clientCompany: string;
  companyName: string;
  companyLogo?: string | null;
  primaryColor: string;
  accentColor: string;
  coverBg?: string;
  showCover?: boolean;
}

export const A4_PAGE_STYLES = `
  .proposal-page {
    width: 210mm;
    min-height: 297mm;
    padding: 30px;
    box-sizing: border-box;
    background: white;
    position: relative;
    page-break-after: always;
    font-family: "Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
    font-size: 11px;
    line-height: 1.6;
    color: #1a1a1a;
  }
  .proposal-page:last-child { page-break-after: auto; }
  .proposal-content h1 { font-size: 18px; font-weight: 800; margin: 16px 0 8px; page-break-after: avoid; }
  .proposal-content h2 { font-size: 15px; font-weight: 700; margin: 14px 0 6px; page-break-after: avoid; }
  .proposal-content h3 { font-size: 13px; font-weight: 600; margin: 12px 0 4px; page-break-after: avoid; }
  .proposal-content p { margin: 0 0 8px; color: #374151; }
  .proposal-content ul, .proposal-content ol { padding-left: 20px; margin: 0 0 8px; }
  .proposal-content li { margin-bottom: 4px; color: #374151; }
  .proposal-content table { width: 100%; border-collapse: collapse; margin: 8px 0; page-break-inside: avoid; }
  .proposal-content th { text-align: left; padding: 6px 8px; font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
  .proposal-content td { padding: 6px 8px; font-size: 10px; border-bottom: 1px solid #f3f4f6; }
  .proposal-content tr:nth-child(even) { background: #f9fafb; }
  .proposal-content hr { border: none; border-top: 2px solid #e5e7eb; margin: 16px 0; }
  .proposal-content blockquote { border-left: 3px solid; padding-left: 12px; font-style: italic; color: #6b7280; margin: 8px 0; }
  .proposal-content img { max-width: 100%; height: auto; page-break-inside: avoid; }
  @media print {
    .proposal-page { margin: 0; box-shadow: none; }
    .page-break-indicator { display: none; }
  }
`;

const A4PreviewRenderer: React.FC<A4PreviewRendererProps> = ({
  htmlContent,
  coverTitle,
  clientName,
  clientCompany,
  companyName,
  companyLogo,
  primaryColor,
  accentColor,
  coverBg: coverBgProp,
  showCover = true,
}) => {
  const N = primaryColor || '#0A66C2';
  const G = accentColor || '#DCEEFF';
  const coverBg = coverBgProp || '#FFFFFF';
  const isWhiteCover = coverBg.toLowerCase() === '#ffffff' || coverBg.toLowerCase() === '#fff';
  const dateStr = format(new Date(), 'dd MMMM yyyy');

  const dynamicStyles = useMemo(() => `
    ${A4_PAGE_STYLES}
    .proposal-content h1, .proposal-content h2, .proposal-content h3 { color: ${N}; }
    .proposal-content th { background: ${N}; color: white; }
    .proposal-content blockquote { border-color: ${N}40; }
  `, [N]);

  return (
    <div className="proposal-renderer">
      <style>{dynamicStyles}</style>

      {showCover && (
        <>
          <div
            className="proposal-page"
            style={{
              background: isWhiteCover ? '#FFFFFF' : `linear-gradient(160deg, ${coverBg} 0%, ${coverBg}dd 40%, ${coverBg}bb 100%)`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '40px',
            }}
          >
            {/* Top accent bar */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: `linear-gradient(90deg, ${N}, ${N}cc 60%, ${N}40)` }} />

            {/* Logo / Company */}
            <div style={{ position: 'absolute', top: 24, left: 40, right: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {companyLogo ? (
                <img src={companyLogo} alt={companyName} style={{ height: 32, objectFit: 'contain', filter: isWhiteCover ? 'none' : 'brightness(0) invert(1)' }} />
              ) : (
                <span style={{ fontSize: 14, fontWeight: 700, color: isWhiteCover ? N : 'white', letterSpacing: '-0.5px' }}>{companyName || 'Your Company'}</span>
              )}
              <span style={{ fontSize: 9, color: isWhiteCover ? '#9ca3af' : 'rgba(255,255,255,0.4)', border: `1px solid ${isWhiteCover ? '#e5e7eb' : 'rgba(255,255,255,0.15)'}`, borderRadius: 20, padding: '2px 10px' }}>{dateStr}</span>
            </div>

            {/* Main content */}
            <div style={{ marginTop: 60 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ height: 2, width: 24, background: N }} />
                <span style={{ fontSize: 8, textTransform: 'uppercase', letterSpacing: 4, fontWeight: 700, color: N }}>Business Proposal</span>
              </div>
              <h1 style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.2, color: isWhiteCover ? '#1a1a1a' : 'white', margin: '0 0 16px' }}>
                {coverTitle || 'Untitled Proposal'}
              </h1>
              <p style={{ fontSize: 11, color: isWhiteCover ? '#6b7280' : 'rgba(255,255,255,0.6)' }}>
                Prepared for <strong style={{ color: N }}>{clientCompany || clientName || 'Client'}</strong>
              </p>
            </div>

            {/* Info bar */}
            <div style={{
              marginTop: 40,
              display: 'flex',
              borderRadius: 8,
              overflow: 'hidden',
              border: `1px solid ${isWhiteCover ? '#e5e7eb' : 'rgba(255,255,255,0.1)'}`,
              background: isWhiteCover ? '#f9fafb' : 'rgba(255,255,255,0.03)',
            }}>
              <div style={{ flex: 1, padding: '10px 16px', borderRight: `1px solid ${isWhiteCover ? '#e5e7eb' : 'rgba(255,255,255,0.1)'}` }}>
                <p style={{ fontSize: 7, textTransform: 'uppercase', letterSpacing: 2, color: isWhiteCover ? '#9ca3af' : 'rgba(255,255,255,0.35)', marginBottom: 2 }}>Client</p>
                <p style={{ fontSize: 12, fontWeight: 700, color: isWhiteCover ? '#1a1a1a' : 'white' }}>{clientCompany || clientName || 'Client'}</p>
              </div>
              <div style={{ flex: 1, padding: '10px 16px' }}>
                <p style={{ fontSize: 7, textTransform: 'uppercase', letterSpacing: 2, color: isWhiteCover ? '#9ca3af' : 'rgba(255,255,255,0.35)', marginBottom: 2 }}>Date</p>
                <p style={{ fontSize: 12, fontWeight: 700, color: isWhiteCover ? '#1a1a1a' : 'white' }}>{dateStr}</p>
              </div>
            </div>

            {/* Bottom accent */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, background: `linear-gradient(90deg, ${N}40, ${N}, ${N}40)` }} />
          </div>

          {/* Page break indicator */}
          <div className="page-break-indicator relative my-3">
            <div className="border-t-2 border-dashed" style={{ borderColor: `${N}30` }} />
            <div className="absolute left-1/2 -translate-x-1/2 -top-3 flex items-center gap-1 bg-white px-2 py-0.5 rounded-full shadow-sm" style={{ border: `1px solid ${N}20` }}>
              <Scissors className="h-3 w-3 rotate-180" style={{ color: N }} />
              <span className="text-[8px] font-medium uppercase tracking-wider" style={{ color: N }}>Page Break</span>
            </div>
          </div>
        </>
      )}

      {/* Content Pages */}
      <div className="proposal-page">
        <div
          className="proposal-content"
          dangerouslySetInnerHTML={{ __html: htmlContent || '<p style="color:#9ca3af;font-style:italic;">Your content will appear here...</p>' }}
        />

        {/* Footer */}
        <div style={{
          position: 'absolute',
          bottom: 16,
          left: 30,
          right: 30,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 7,
          color: '#9ca3af',
          borderTop: `1px solid ${N}20`,
          paddingTop: 8,
        }}>
          <span style={{ fontWeight: 600, color: N }}>{companyName}</span>
          <span>Confidential & Proprietary</span>
        </div>
      </div>
    </div>
  );
};

export default A4PreviewRenderer;
