import React, { useMemo } from 'react';
import { format } from 'date-fns';
import type { ProposalLineItem } from './ProposalLineItemsEditor';
import { calculateProposalLineItemTotals } from './ProposalLineItemsEditor';
import type { TMResource } from './TMResourceEditor';
import { calculateTMTotals } from './TMResourceEditor';
import { Scissors } from 'lucide-react';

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
  proposalType?: 'fixed_price' | 'time_material';
  tmResources?: TMResource[];
  billingType?: string;
  paymentFrequency?: string;
  taxRate?: number;
}

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  return symbols[currency] || currency;
};

const formatAmt = (amount: number, currency: string) => {
  const symbol = getCurrencySymbol(currency);
  return `${symbol}${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(amount)}`;
};

const PageBreak = ({ pageNum }: { pageNum: number }) => (
  <div className="relative my-4">
    <div className="border-t-2 border-dashed border-red-300/70" />
    <div className="absolute left-1/2 -translate-x-1/2 -top-3 flex items-center gap-1 bg-white px-2 py-0.5 rounded-full border border-red-200 shadow-sm">
      <Scissors className="h-3 w-3 text-red-400 rotate-180" />
      <span className="text-[8px] font-medium text-red-400 uppercase tracking-wider">
        Page {pageNum} ends
      </span>
    </div>
  </div>
);

const ProposalLivePreview: React.FC<ProposalLivePreviewProps> = ({
  title, clientName, clientCompany, clientEmail, clientPhone, clientAddress: _clientAddress,
  sections, currency, amount, lineItems, discountAmount, companyName, companyLogo,
  proposalType = 'fixed_price', tmResources = [], billingType = 'hourly', taxRate = 18,
}) => {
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
      <div className="bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--primary)/0.8)] text-white p-6">
        <div className="flex justify-between items-start mb-6">
          {companyLogo ? (
            <img src={companyLogo} alt={companyName} className="h-8 object-contain" />
          ) : (
            <span className="text-sm font-bold tracking-tight">{companyName || 'Your Company'}</span>
          )}
          <span className="text-[9px] opacity-70">{dateStr}</span>
        </div>
        <p className="text-[8px] uppercase tracking-[3px] opacity-70 mb-1">Proposal</p>
        <h2 className="text-lg font-extrabold leading-tight">{title || 'Untitled Proposal'}</h2>
        <div className="mt-4 flex gap-6 text-[9px]">
          <div>
            <p className="uppercase tracking-[2px] opacity-60 mb-0.5">Prepared For</p>
            <p className="font-semibold text-[10px]">{clientCompany || clientName || 'Client'}</p>
          </div>
        </div>
      </div>

      <PageBreak pageNum={pageCounter++} />

      {/* Page 2: Client Details */}
      {(clientName || clientCompany) && (
        <>
          <div className="mx-4 mt-2 p-3 bg-gray-50 rounded border border-gray-200">
            <p className="text-[8px] uppercase tracking-[2px] text-blue-700 font-semibold mb-2">Client Details</p>
            <div className="grid grid-cols-2 gap-2">
              {clientName && <div><p className="text-[8px] text-gray-500 uppercase">Contact</p><p className="font-medium">{clientName}</p></div>}
              {clientCompany && <div><p className="text-[8px] text-gray-500 uppercase">Company</p><p className="font-medium">{clientCompany}</p></div>}
              {clientEmail && <div><p className="text-[8px] text-gray-500 uppercase">Email</p><p className="font-medium">{clientEmail}</p></div>}
              {clientPhone && <div><p className="text-[8px] text-gray-500 uppercase">Phone</p><p className="font-medium">{clientPhone}</p></div>}
            </div>
          </div>
        </>
      )}

      {/* T&M Resource Table */}
      {isTM && hasTMResources && (
        <div className="mx-4 mt-4">
          <p className="text-[10px] font-bold text-blue-800 mb-2 pb-1 border-b-2 border-gray-200 relative">
            Resource & Rate Card
            <span className="absolute bottom-[-2px] left-0 w-8 h-[2px] bg-blue-700"></span>
          </p>
          <table className="w-full text-[9px] border-collapse">
            <thead>
              <tr className="bg-blue-800 text-white">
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
            <div className="flex justify-between p-2 bg-blue-800 text-white text-[10px]">
              <span className="font-semibold">Estimated Grand Total</span>
              <span className="font-extrabold">{formatAmt(tmCalc.grandTotal, currency)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Line Items Table (Fixed Price) */}
      {!isTM && hasLineItems && (
        <div className="mx-4 mt-4">
          <p className="text-[10px] font-bold text-blue-800 mb-2 pb-1 border-b-2 border-gray-200 relative">
            Pricing Details
            <span className="absolute bottom-[-2px] left-0 w-8 h-[2px] bg-blue-700"></span>
          </p>
          <table className="w-full text-[9px] border-collapse">
            <thead>
              <tr className="bg-blue-800 text-white">
                <th className="p-1.5 text-left font-semibold">#</th>
                <th className="p-1.5 text-left font-semibold">Item</th>
                <th className="p-1.5 text-center font-semibold">Qty</th>
                <th className="p-1.5 text-right font-semibold">Rate</th>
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
            <div className="flex justify-between p-2 bg-blue-800 text-white text-[10px]">
              <span className="font-semibold">Grand Total</span>
              <span className="font-extrabold">{formatAmt(calc.grandTotal, currency)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Pricing page break */}
      {(hasLineItems || (isTM && hasTMResources)) && <PageBreak pageNum={pageCounter++} />}

      {/* Sections with page breaks between major ones */}
      <div className="p-4 space-y-3">
        {Object.entries(sections).filter(([, v]) => v?.trim()).map(([sectionTitle, content], idx, arr) => (
          <React.Fragment key={sectionTitle}>
            <div>
              <p className="text-[10px] font-bold text-blue-800 mb-1 pb-1 border-b border-gray-200 relative">
                {sectionTitle}
                <span className="absolute bottom-[-1px] left-0 w-6 h-[2px] bg-blue-700"></span>
              </p>
              <div
                className="text-[9px] text-gray-600 leading-relaxed prose-headings:text-[10px] prose-headings:font-bold prose-headings:text-gray-800 prose-ul:list-disc prose-ul:pl-4 prose-ol:list-decimal prose-ol:pl-4"
                dangerouslySetInnerHTML={{ __html: content }}
              />
            </div>
            {/* Add page break after every 2 sections */}
            {(idx + 1) % 2 === 0 && idx < arr.length - 1 && (
              <PageBreak pageNum={pageCounter++} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Amount box (when no line items) */}
      {!hasLineItems && amount > 0 && (
        <div className="mx-4 mb-4 bg-blue-800 text-white rounded-lg p-4 flex justify-between items-center">
          <div>
            <p className="text-[10px] font-medium opacity-90">Total Investment</p>
          </div>
          <p className="text-lg font-extrabold">{formatAmt(amount, currency)}</p>
        </div>
      )}

      <PageBreak pageNum={pageCounter++} />

      {/* Closing Page */}
      <div className="mx-4 mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200 text-center">
        <p className="text-[8px] uppercase tracking-[3px] text-gray-400 mb-2">Thank You</p>
        <p className="text-[10px] font-semibold text-gray-700">
          We look forward to working with you.
        </p>
        <div className="mt-3 text-[8px] text-gray-500">
          {companyName || 'Your Company'} &bull; Contact us to get started
        </div>
      </div>

      {/* Footer */}
      <div className="border-t px-4 py-3 text-center text-[8px] text-gray-400 italic">
        Confidential &amp; Proprietary &bull; © {new Date().getFullYear()} {companyName || 'Your Company'}
      </div>
    </div>
  );
};

export default ProposalLivePreview;
