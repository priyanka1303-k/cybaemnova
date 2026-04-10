import React, { useMemo } from 'react';
import { format } from 'date-fns';
import type { ProposalLineItem } from './ProposalLineItemsEditor';
import { calculateProposalLineItemTotals } from './ProposalLineItemsEditor';
import type { TMResource } from './TMResourceEditor';
import { calculateTMTotals } from './TMResourceEditor';
import { Scissors } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface ProposalLivePreviewProps {
  title: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  clientPhone: string;
  clientAddress: string;
  sections: Record<string, string>;
  currency: string;
  amount: number;
  lineItems: ProposalLineItem[];
  discountAmount: number;
  companyName: string;
  companyLogo?: string | null;
  companyWebsite?: string;
  proposalType?: 'fixed_price' | 'time_material' | 'freeform';
  tmResources?: TMResource[];
  billingType?: string;
  paymentFrequency?: string;
  taxRate?: number;
  primaryColor?: string;
  accentColor?: string;
  coverBg?: string;
}

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  return symbols[currency] || currency;
};

const formatAmt = (amount: number, currency: string) => {
  const symbol = getCurrencySymbol(currency);
  return `${symbol}${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(amount)}`;
};

const NAVY = '#0A66C2';
const GOLD = '#DCEEFF';

const PageBreak = ({ pageNum, color = NAVY }: { pageNum: number; color?: string }) => (
  <div className="relative my-4">
    <div className="border-t-2 border-dashed" style={{ borderColor: `${color}30` }} />
    <div className="absolute left-1/2 -translate-x-1/2 -top-3 flex items-center gap-1 bg-white px-2 py-0.5 rounded-full shadow-sm" style={{ border: `1px solid ${color}20` }}>
      <Scissors className="h-3 w-3 rotate-180" style={{ color }} />
      <span className="text-[8px] font-medium uppercase tracking-wider" style={{ color }}>
        Page {pageNum} ends
      </span>
    </div>
  </div>
);

const ProposalLivePreview: React.FC<ProposalLivePreviewProps> = ({
  title, clientName, clientCompany, clientEmail, clientPhone, clientAddress: _clientAddress,
  sections, currency, amount, lineItems, discountAmount, companyName, companyLogo, companyWebsite,
  proposalType = 'fixed_price', tmResources = [], billingType: _billingType = 'hourly', taxRate = 18,
  primaryColor, accentColor, coverBg: coverBgProp,
}) => {
  const N = primaryColor || NAVY;
  const G = accentColor || GOLD;
  const coverBg = coverBgProp || '#FFFFFF';
  const isWhiteCover = coverBg.toLowerCase() === '#ffffff' || coverBg.toLowerCase() === '#fff';
  const calc = useMemo(() => calculateProposalLineItemTotals(lineItems, discountAmount), [lineItems, discountAmount]);
  const tmCalc = useMemo(() => calculateTMTotals(tmResources, discountAmount, taxRate), [tmResources, discountAmount, taxRate]);
  const isTM = proposalType === 'time_material';
  const hasLineItems = lineItems.length > 0;
  const hasTMResources = tmResources.length > 0;
  const dateStr = format(new Date(), 'dd MMMM yyyy');

  let pageCounter = 1;

  return (
    <div className="bg-white text-gray-900 shadow-lg rounded-lg overflow-hidden text-[11px] leading-relaxed">
      {/* Page 1: Cover */}
      <div className="p-6 relative overflow-hidden" style={{
        background: isWhiteCover ? '#FFFFFF' : `linear-gradient(160deg, ${coverBg} 0%, ${coverBg}dd 40%, ${coverBg}bb 100%)`
      }}>
        {/* Accent bar */}
        <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: `linear-gradient(90deg, ${N}, ${N}cc 60%, ${N}40)` }} />
        {!isWhiteCover && (
          <>
            <div className="absolute top-0 left-0 w-10 h-10 opacity-20" style={{ borderTop: `2px solid ${G}`, borderLeft: `2px solid ${G}` }} />
            <div className="absolute top-0 right-0 w-10 h-10 opacity-20" style={{ borderTop: `2px solid ${G}`, borderRight: `2px solid ${G}` }} />
            <div className="absolute bottom-0 left-0 w-10 h-10 opacity-20" style={{ borderBottom: `2px solid ${G}`, borderLeft: `2px solid ${G}` }} />
            <div className="absolute bottom-0 right-0 w-10 h-10 opacity-20" style={{ borderBottom: `2px solid ${G}`, borderRight: `2px solid ${G}` }} />
          </>
        )}
        
        <div className="flex justify-between items-start mb-6 relative z-10">
          {companyLogo ? (
            <img src={companyLogo} alt={companyName} className="h-8 object-contain" style={{ filter: isWhiteCover ? 'none' : 'brightness(0) invert(1)' }} />
          ) : (
            <span className="text-sm font-bold tracking-tight" style={{ color: isWhiteCover ? N : 'white' }}>{companyName || 'Your Company'}</span>
          )}
          <span className="text-[9px] rounded-full px-2 py-0.5" style={{
            color: isWhiteCover ? '#9ca3af' : 'rgba(255,255,255,0.4)',
            border: `1px solid ${isWhiteCover ? '#e5e7eb' : 'rgba(255,255,255,0.15)'}`
          }}>{dateStr}</span>
        </div>
        <div className="flex items-center gap-2 mb-3 relative z-10">
          <div className="h-[2px] w-6" style={{ background: N }} />
          <p className="text-[8px] uppercase tracking-[4px] font-bold" style={{ color: N }}>Business Proposal</p>
        </div>
        <h2 className="text-lg font-extrabold leading-tight mb-3 relative z-10" style={{ color: isWhiteCover ? '#1a1a1a' : 'white' }}>{title || 'Untitled Proposal'}</h2>
        <div className="relative z-10">
          <p className="text-[9px]" style={{ color: isWhiteCover ? '#6b7280' : 'rgba(255,255,255,0.6)' }}>
            Prepared for <strong style={{ color: N }}>{clientCompany || clientName || 'Client'}</strong>
          </p>
        </div>
        <div className="h-[2px] w-8 my-4 rounded" style={{ background: N }} />
        <div className="flex rounded-lg overflow-hidden relative z-10" style={{
          border: `1px solid ${isWhiteCover ? '#e5e7eb' : 'rgba(255,255,255,0.1)'}`,
          background: isWhiteCover ? '#f9fafb' : 'rgba(255,255,255,0.03)'
        }}>
          <div className="flex-1 px-3 py-2" style={{ borderRight: `1px solid ${isWhiteCover ? '#e5e7eb' : 'rgba(255,255,255,0.1)'}` }}>
            <p className="text-[7px] uppercase tracking-[2px] mb-0.5" style={{ color: isWhiteCover ? '#9ca3af' : 'rgba(255,255,255,0.35)' }}>Client</p>
            <p className="text-[10px] font-bold" style={{ color: isWhiteCover ? '#1a1a1a' : 'white' }}>{clientCompany || clientName || 'Client'}</p>
          </div>
          <div className="flex-1 px-3 py-2">
            <p className="text-[7px] uppercase tracking-[2px] mb-0.5" style={{ color: isWhiteCover ? '#9ca3af' : 'rgba(255,255,255,0.35)' }}>Date</p>
            <p className="text-[10px] font-bold" style={{ color: isWhiteCover ? '#1a1a1a' : 'white' }}>{dateStr}</p>
          </div>
        </div>
      </div>

      <PageBreak pageNum={pageCounter++} color={N} />

      {/* Page 2: Client Details */}
      {(clientName || clientCompany) && (
        <div className="mx-4 mt-2 p-3 rounded" style={{ background: `linear-gradient(135deg, ${N}06, ${N}0d)`, border: `1px solid ${N}18`, borderLeft: `3px solid ${N}` }}>
          <p className="text-[8px] uppercase tracking-[2px] font-semibold mb-2" style={{ color: N }}>Client Details</p>
          <div className="grid grid-cols-2 gap-2">
            {clientName && <div><p className="text-[8px] text-gray-500 uppercase">Contact</p><p className="font-medium">{clientName}</p></div>}
            {clientCompany && <div><p className="text-[8px] text-gray-500 uppercase">Company</p><p className="font-medium">{clientCompany}</p></div>}
            {clientEmail && <div><p className="text-[8px] text-gray-500 uppercase">Email</p><p className="font-medium">{clientEmail}</p></div>}
            {clientPhone && <div><p className="text-[8px] text-gray-500 uppercase">Phone</p><p className="font-medium">{clientPhone}</p></div>}
          </div>
        </div>
      )}

      {/* T&M Resource Table */}
      {isTM && hasTMResources && (
        <div className="mx-4 mt-4">
          <p className="text-[10px] font-bold mb-2 pb-1 border-b-2 border-gray-200 relative" style={{ color: N }}>
            Resource & Rate Card
            <span className="absolute bottom-[-2px] left-0 w-8 h-[2px]" style={{ background: G }}></span>
          </p>
          <table className="w-full text-[9px] border-collapse">
            <thead>
              <tr style={{ background: N }} className="text-white">
                <th className="p-1.5 text-left font-semibold">#</th>
                <th className="p-1.5 text-left font-semibold">Role</th>
                <th className="p-1.5 text-left font-semibold">Type</th>
                <th className="p-1.5 text-right font-semibold">Rate</th>
                <th className="p-1.5 text-center font-semibold">Est. Hrs</th>
                <th className="p-1.5 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {tmResources.map((res, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                  <td className="p-1.5">{res.sr_no}</td>
                  <td className="p-1.5 font-medium">{res.role || '—'}</td>
                  <td className="p-1.5">{res.resource_type || '—'}</td>
                  <td className="p-1.5 text-right">{formatAmt(res.rate, currency)}/{res.rate_unit === 'day' ? 'day' : 'hr'}</td>
                  <td className="p-1.5 text-center">{res.estimated_hours}</td>
                  <td className="p-1.5 text-right font-semibold">{formatAmt(res.total, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 border rounded overflow-hidden">
            <div className="flex justify-between p-1.5 bg-gray-50 text-[9px]">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-medium">{formatAmt(tmCalc.subtotal, currency)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between p-1.5 text-[9px] border-t">
                <span className="text-green-600">Discount</span>
                <span className="font-medium text-green-600">-{formatAmt(discountAmount, currency)}</span>
              </div>
            )}
            <div className="flex justify-between p-1.5 text-[9px] border-t">
              <span className="text-gray-500">Tax ({taxRate}%)</span>
              <span className="font-medium">{formatAmt(tmCalc.taxAmount, currency)}</span>
            </div>
            <div className="flex justify-between p-2 text-white text-[10px]" style={{ background: `linear-gradient(135deg, ${N}, #252580)` }}>
              <span className="font-semibold">Estimated Grand Total</span>
              <span className="font-extrabold" style={{ color: G }}>{formatAmt(tmCalc.grandTotal, currency)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Line Items Table (Fixed Price) */}
      {!isTM && hasLineItems && (
        <div className="mx-4 mt-4">
          <p className="text-[10px] font-bold mb-2 pb-1 border-b-2 border-gray-200 relative" style={{ color: N }}>
            Pricing Details
            <span className="absolute bottom-[-2px] left-0 w-8 h-[2px]" style={{ background: G }}></span>
          </p>
          <table className="w-full text-[9px] border-collapse">
            <thead>
              <tr style={{ background: N }} className="text-white">
                <th className="p-1.5 text-left font-semibold">#</th>
                <th className="p-1.5 text-left font-semibold">Service</th>
                <th className="p-1.5 text-center font-semibold">Qty</th>
                <th className="p-1.5 text-right font-semibold">Cost</th>
                <th className="p-1.5 text-right font-semibold">Tax</th>
                <th className="p-1.5 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {lineItems.map((item, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                  <td className="p-1.5">{item.sr_no}</td>
                  <td className="p-1.5 font-medium">{item.item_name || '—'}</td>
                  <td className="p-1.5 text-center">{item.quantity}</td>
                  <td className="p-1.5 text-right">{formatAmt(item.rate, currency)}</td>
                  <td className="p-1.5 text-right">{item.tax_percent}%</td>
                  <td className="p-1.5 text-right font-semibold">{formatAmt(item.total, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 border rounded overflow-hidden">
            <div className="flex justify-between p-1.5 bg-gray-50 text-[9px]">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-medium">{formatAmt(calc.subtotal, currency)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between p-1.5 text-[9px] border-t">
                <span className="text-green-600">Discount</span>
                <span className="font-medium text-green-600">-{formatAmt(discountAmount, currency)}</span>
              </div>
            )}
            <div className="flex justify-between p-1.5 text-[9px] border-t">
              <span className="text-gray-500">Tax</span>
              <span className="font-medium">{formatAmt(calc.totalTax, currency)}</span>
            </div>
            <div className="flex justify-between p-2 text-white text-[10px]" style={{ background: `linear-gradient(135deg, ${N}, #252580)` }}>
              <span className="font-semibold">Grand Total</span>
              <span className="font-extrabold" style={{ color: G }}>{formatAmt(calc.grandTotal, currency)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Pricing page break */}
      {(hasLineItems || (isTM && hasTMResources)) && <PageBreak pageNum={pageCounter++} color={N} />}

      {/* Sections with page breaks between major ones */}
      <div className="p-4 space-y-3">
        {Object.entries(sections).filter(([, v]) => v?.trim()).map(([sectionTitle, content], idx, arr) => (
          <React.Fragment key={sectionTitle}>
            <div>
              <p className="text-[10px] font-bold mb-1 pb-1 border-b border-gray-200 relative" style={{ color: N }}>
                {sectionTitle}
                <span className="absolute bottom-[-1px] left-0 w-6 h-[2px]" style={{ background: G }}></span>
              </p>
              <div
                className="text-[9px] text-gray-600 leading-relaxed prose-headings:text-[10px] prose-headings:font-bold prose-headings:text-gray-800 prose-ul:list-disc prose-ul:pl-4 prose-ol:list-decimal prose-ol:pl-4"
                dangerouslySetInnerHTML={{ __html: content }}
              />
            </div>
            {(idx + 1) % 2 === 0 && idx < arr.length - 1 && (
              <PageBreak pageNum={pageCounter++} color={N} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Amount box (when no line items) */}
      {!hasLineItems && amount > 0 && (
        <div className="mx-4 mb-4 rounded-lg p-4 flex justify-between items-center text-white" style={{ background: `linear-gradient(135deg, ${N}, #252580)` }}>
          <div>
            <p className="text-[10px] font-medium opacity-90">Total Investment</p>
          </div>
          <p className="text-lg font-extrabold" style={{ color: G }}>{formatAmt(amount, currency)}</p>
        </div>
      )}

      <PageBreak pageNum={pageCounter++} color={N} />

      {/* Closing Page */}
      <div className="mx-4 mb-4 p-4 rounded-lg text-center" style={{ background: `linear-gradient(180deg, ${N}04, ${N}0d)`, border: `1px solid ${N}12` }}>
        <div className="mx-auto w-8 h-[2px] rounded mb-3" style={{ background: G }} />
        <p className="text-[8px] uppercase tracking-[3px] text-gray-400 mb-2">Thank You</p>
        <p className="text-[10px] font-semibold" style={{ color: N }}>
          We look forward to working with you.
        </p>
        {companyWebsite && (
          <div className="mt-3 flex flex-col items-center">
            <QRCodeSVG value={companyWebsite.startsWith('http') ? companyWebsite : `https://${companyWebsite}`} size={64} level="M" fgColor={N} />
            <p className="text-[7px] text-gray-400 mt-1">Scan to visit our website</p>
          </div>
        )}
        <div className="mt-3 text-[8px] text-gray-500">
          {companyName || 'Your Company'} &bull; Contact us to get started
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 text-center text-[8px] text-gray-400 italic relative" style={{ borderTop: `2px solid ${N}` }}>
        <div className="absolute top-[-2px] left-4 w-8 h-[2px]" style={{ background: G }} />
        Confidential &amp; Proprietary &bull; © {new Date().getFullYear()} {companyName || 'Your Company'}
      </div>
    </div>
  );
};

export default ProposalLivePreview;
