import React, { useMemo } from 'react';
import { format } from 'date-fns';
import { resolveMergeFields } from './FreeformProposalEditor';
import { Scissors } from 'lucide-react';

interface FreeformProposalPreviewProps {
  htmlContent: string;
  coverTitle: string;
  clientName: string;
  clientCompany: string;
  companyName: string;
  companyLogo?: string | null;
  primaryColor: string;
  accentColor: string;
  mergeFields: Record<string, string>;
  showCover?: boolean;
}

const FreeformProposalPreview: React.FC<FreeformProposalPreviewProps> = ({
  htmlContent,
  coverTitle,
  clientName,
  clientCompany,
  companyName,
  companyLogo,
  primaryColor,
  accentColor,
  mergeFields,
  showCover = true,
}) => {
  const N = primaryColor || '#0A66C2';
  const G = accentColor || '#DCEEFF';
  const dateStr = format(new Date(), 'dd MMMM yyyy');

  const resolvedHtml = useMemo(() => resolveMergeFields(htmlContent, mergeFields), [htmlContent, mergeFields]);

  return (
    <div className="bg-white text-gray-900 shadow-lg rounded-lg overflow-hidden text-[11px] leading-relaxed">
      {/* Cover Page */}
      {showCover && (
        <>
          <div className="p-6 relative overflow-hidden" style={{ background: `linear-gradient(160deg, ${N} 0%, ${N}dd 40%, ${N}bb 100%)` }}>
            <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: `linear-gradient(90deg, ${G}, ${G}cc 60%, ${G}40)` }} />
            <div className="absolute top-0 left-0 w-10 h-10 opacity-20" style={{ borderTop: `2px solid ${G}`, borderLeft: `2px solid ${G}` }} />
            <div className="absolute top-0 right-0 w-10 h-10 opacity-20" style={{ borderTop: `2px solid ${G}`, borderRight: `2px solid ${G}` }} />
            <div className="absolute bottom-0 left-0 w-10 h-10 opacity-20" style={{ borderBottom: `2px solid ${G}`, borderLeft: `2px solid ${G}` }} />
            <div className="absolute bottom-0 right-0 w-10 h-10 opacity-20" style={{ borderBottom: `2px solid ${G}`, borderRight: `2px solid ${G}` }} />

            <div className="flex justify-between items-start mb-6 relative z-10">
              {companyLogo ? (
                <img src={companyLogo} alt={companyName} className="h-8 object-contain brightness-0 invert" />
              ) : (
                <span className="text-sm font-bold tracking-tight text-white">{companyName || 'Your Company'}</span>
              )}
              <span className="text-[9px] text-white/40 border border-white/15 rounded-full px-2 py-0.5">{dateStr}</span>
            </div>
            <div className="flex items-center gap-2 mb-3 relative z-10">
              <div className="h-[2px] w-6" style={{ background: G }} />
              <p className="text-[8px] uppercase tracking-[4px] font-bold" style={{ color: G }}>Business Proposal</p>
            </div>
            <h2 className="text-lg font-extrabold leading-tight text-white mb-3 relative z-10">
              {coverTitle || 'Untitled Proposal'}
            </h2>
            <div className="relative z-10">
              <p className="text-[9px] text-white/60">
                Prepared for <strong style={{ color: G }}>{clientCompany || clientName || 'Client'}</strong>
              </p>
            </div>
            <div className="h-[2px] w-8 my-4 rounded" style={{ background: G }} />
            <div className="flex rounded-lg overflow-hidden relative z-10" style={{ border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)' }}>
              <div className="flex-1 px-3 py-2" style={{ borderRight: '1px solid rgba(255,255,255,0.1)' }}>
                <p className="text-[7px] uppercase tracking-[2px] text-white/35 mb-0.5">Client</p>
                <p className="text-[10px] font-bold text-white">{clientCompany || clientName || 'Client'}</p>
              </div>
              <div className="flex-1 px-3 py-2">
                <p className="text-[7px] uppercase tracking-[2px] text-white/35 mb-0.5">Date</p>
                <p className="text-[10px] font-bold text-white">{dateStr}</p>
              </div>
            </div>
          </div>

          {/* Page Break indicator */}
          <div className="relative my-4">
            <div className="border-t-2 border-dashed" style={{ borderColor: `${N}30` }} />
            <div className="absolute left-1/2 -translate-x-1/2 -top-3 flex items-center gap-1 bg-white px-2 py-0.5 rounded-full shadow-sm" style={{ border: `1px solid ${N}20` }}>
              <Scissors className="h-3 w-3 rotate-180" style={{ color: N }} />
              <span className="text-[8px] font-medium uppercase tracking-wider" style={{ color: N }}>Page 1 ends</span>
            </div>
          </div>
        </>
      )}

      {/* Freeform Content */}
      <div className="p-4">
        <div
          className="prose prose-sm max-w-none text-[10px] leading-relaxed
            [&_h1]:text-[14px] [&_h1]:font-extrabold [&_h1]:mb-3 [&_h1]:mt-4 
            [&_h2]:text-[12px] [&_h2]:font-bold [&_h2]:mb-2 [&_h2]:mt-3
            [&_h3]:text-[11px] [&_h3]:font-semibold [&_h3]:mb-2 [&_h3]:mt-2
            [&_p]:mb-2 [&_p]:text-gray-700
            [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2
            [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2
            [&_li]:mb-1 [&_li]:text-gray-700
            [&_table]:w-full [&_table]:border-collapse [&_table]:mb-3
            [&_th]:text-left [&_th]:p-1.5 [&_th]:text-[9px] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wide
            [&_td]:p-1.5 [&_td]:text-[9px] [&_td]:border-b [&_td]:border-gray-100
            [&_blockquote]:border-l-3 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-gray-500
            [&_hr]:my-3 [&_hr]:border-gray-200"
          style={{
            ['--tw-prose-headings' as string]: N,
          }}
          dangerouslySetInnerHTML={{ __html: resolvedHtml || '<p style="color:#9ca3af;font-style:italic;">Your freeform content will appear here...</p>' }}
        />
      </div>

      {/* Footer */}
      <div className="mx-4 mb-3 pt-2 border-t flex justify-between items-center text-[7px] text-gray-400">
        <span className="font-semibold" style={{ color: N }}>{companyName}</span>
        <span>Confidential & Proprietary</span>
      </div>
    </div>
  );
};

export default FreeformProposalPreview;
