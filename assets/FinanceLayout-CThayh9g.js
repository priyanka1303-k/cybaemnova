import{r as c,j as e}from"./react-DgzVPHlG.js";import{u as p,e as m,O as u}from"./router-H9nmct1-.js";import{B as h,g as i,v as f}from"./index-C-EchpMX.js";import{M as x}from"./MainLayout-MzvcOo8R.js";import{S as g,b,a as y,c as v,d as j,e as w}from"./use-mobile-BMU-Ljy7.js";import{A as s}from"./AIInsightCard-DDM09lVQ.js";import{g as o,i as N,av as k,aY as S,F as C,cp as I,an as R,b5 as L,R as T,cj as P,cF as A,W as F,aP as z,ap as O,t as B,cG as _,cH as E,cI as M,U as D}from"./icons-DHCRLzJd.js";import"./vendor-DRJqnUAU.js";import"./radix-DQ8KqE6v.js";import"./datefns-BMGbSpwj.js";import"./docs-BLmEFGFN.js";import"./query-C-S9MnH1.js";import"./supabase-D7T7AM2t.js";import"./motion-Chhb0Q7W.js";import"./useSubscriptionEnforcement-Cgk4NvUT.js";import"./NotificationBell-DvFFoXlt.js";import"./dropdown-menu-BWxGUza5.js";import"./avatar-BZjAyTQL.js";import"./tabs-CoqyC8YF.js";import"./progress-DahOaf8P.js";import"./AIDisclaimer-YjnJegiB.js";import"./alert-Q_i7JiPh.js";import"./separator-XJD4SmoG.js";function H(){const[a,n]=c.useState(!1);return e.jsxs(g,{open:a,onOpenChange:n,children:[e.jsx(b,{asChild:!0,children:e.jsxs(h,{size:"lg",className:"fixed bottom-6 right-6 z-40 h-12 px-4 rounded-full shadow-[var(--shadow-finance-float)] gap-2",style:{background:"var(--gradient-finance-ai)"},children:[e.jsx(o,{className:"h-4 w-4"}),e.jsx("span",{className:"font-semibold",children:"AI Insights"})]})}),e.jsxs(y,{side:"right",className:"w-full sm:max-w-md p-0 flex flex-col",children:[e.jsxs(v,{className:"px-5 py-4 border-b",children:[e.jsxs(j,{className:"flex items-center gap-2",children:[e.jsx("span",{className:"h-7 w-7 rounded-md flex items-center justify-center",style:{background:"var(--gradient-finance-ai)"},children:e.jsx(o,{className:"h-4 w-4 text-white"})}),"Finance AI Assistant"]}),e.jsx(w,{className:"text-xs",children:"Smart suggestions, risk alerts, and follow-ups powered by your finance data."})]}),e.jsxs("div",{className:"flex-1 overflow-y-auto p-4 space-y-3",children:[e.jsx(s,{title:"3 invoices likely to go overdue this week",description:"Acme Corp, Initech, and Hooli have crossed 75% of their payment cycle. Suggest sending a polite reminder now.",actionLabel:"Send reminders",tone:"warning"}),e.jsx(s,{title:"Revenue trending +12.4% MoM",description:"Your collected revenue this month is on track to exceed last month's total by ~₹2.4L based on current pace.",actionLabel:"See breakdown",tone:"success"}),e.jsx(s,{title:"2 subscriptions auto-renew tomorrow",description:"Total expected ARR contribution: ₹1,18,000. Verify GST settings before invoices are generated.",actionLabel:"Review subscriptions",tone:"ai"}),e.jsx(s,{title:"Cash-flow gap predicted in 12 days",description:"Outflows (vendor payouts + payroll) exceed expected inflows. Consider accelerating collections on top 5 overdue invoices.",actionLabel:"Open collections",tone:"destructive"})]}),e.jsx("div",{className:"border-t p-3 text-[11px] text-muted-foreground text-center",children:"Insights refresh every 15 minutes · Powered by Lovable AI"})]})]})}const W=`
@media screen {
  .print-only { display: none !important; }
}

@media print {
  @page {
    size: A4;
    margin: 12mm 12mm 14mm 12mm;
  }

  html, body {
    background: #ffffff !important;
    color: #0f172a !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  /* Hide everything by default… */
  body * { visibility: hidden !important; }

  /* …then show only the print root and its descendants. */
  [data-print-root], [data-print-root] * { visibility: visible !important; }

  [data-print-root] {
    position: absolute !important;
    inset: 0 !important;
    width: 100% !important;
    background: #ffffff !important;
    box-shadow: none !important;
    border: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  .screen-only { display: none !important; }
  .print-only  { display: block !important; }

  /* Page-break helpers */
  [data-pdf-section] { break-inside: avoid; page-break-inside: avoid; }
  .page-break-before { break-before: page; page-break-before: always; }
  .page-break-after  { break-after: page;  page-break-after: always; }

  /* Repeat table headers/footers on every printed page */
  table { border-collapse: collapse; width: 100%; }
  thead { display: table-header-group; }
  tfoot { display: table-footer-group; }
  tr, td, th { page-break-inside: avoid; }

  /* Tighter typography for paper */
  body, [data-print-root] {
    font-size: 10.5pt;
    line-height: 1.45;
    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  }
  h1 { font-size: 18pt; }
  h2 { font-size: 14pt; }
  h3 { font-size: 12pt; }
}
`;function q(){return c.useEffect(()=>{const a="__finance_print_css__";if(document.getElementById(a))return;const n=document.createElement("style");return n.id=a,n.textContent=W,document.head.appendChild(n),()=>{}},[]),null}const l=[{to:"/finance",label:"Dashboard",icon:S,end:!0,group:"overview"},{to:"/finance/quotations",label:"Quotations",icon:C,group:"sales"},{to:"/finance/proforma",label:"Proforma",icon:I,group:"sales"},{to:"/finance/sales-orders",label:"Sales Orders",icon:R,group:"sales"},{to:"/finance/invoices",label:"Invoices",icon:L,group:"sales"},{to:"/finance/recurring",label:"Recurring",icon:T,group:"recurring"},{to:"/finance/subscriptions",label:"Subscriptions",icon:P,group:"recurring"},{to:"/finance/credit-notes",label:"Credit Notes",icon:A,group:"recurring"},{to:"/finance/payments",label:"Payments",icon:F,group:"money"},{to:"/finance/expenses",label:"Expenses",icon:z,group:"money"},{to:"/finance/ledger",label:"Ledger",icon:O,group:"money"},{to:"/finance/reports",label:"Reports",icon:B,group:"insights"},{to:"/finance/tax",label:"Tax Center",icon:_,group:"insights"},{to:"/finance/templates",label:"Templates",icon:E,group:"documents"},{to:"/finance/brands",label:"Brands",icon:M,group:"documents"},{to:"/finance/portal",label:"Customer Portal",icon:D,group:"portal"}];function ue(){const{pathname:a}=p(),r=l.find(t=>t.end?a===t.to:a.startsWith(t.to))?.label??"Finance";return e.jsxs(x,{children:[e.jsx(q,{}),e.jsxs("div",{className:"flex flex-col min-h-[calc(100vh-3.5rem)]",children:[e.jsxs("header",{className:"screen-only sticky top-0 z-20 border-b border-[hsl(var(--finance-glass-border))] bg-[hsl(var(--finance-glass))] backdrop-blur-xl",children:[e.jsxs("div",{className:"px-4 md:px-6 py-3 md:py-4 flex items-center justify-between gap-4",children:[e.jsxs("div",{className:"min-w-0",children:[e.jsxs("div",{className:"hidden sm:flex items-center gap-2 text-xs text-muted-foreground",children:[e.jsx(o,{className:"h-3 w-3 text-[hsl(var(--finance-ai))]"}),e.jsx("span",{className:"font-medium",children:"Finance & Billing"}),e.jsx("span",{children:"/"}),e.jsx("span",{className:"font-semibold text-foreground",children:r})]}),e.jsx("h1",{className:"text-xl md:text-2xl font-bold tracking-tight mt-0.5 md:mt-1 truncate",children:r})]}),e.jsxs("div",{className:"hidden lg:flex items-center gap-2 shrink-0",children:[e.jsxs("button",{className:"h-9 inline-flex items-center gap-2 px-3 rounded-lg border bg-background/60 text-sm text-muted-foreground hover:text-foreground hover:bg-background transition-colors",children:[e.jsx(N,{className:"h-3.5 w-3.5"}),e.jsx("span",{children:"Search invoices, quotes…"}),e.jsx("kbd",{className:"ml-2 text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded",children:"⌘K"})]}),e.jsxs(i,{variant:"outline",className:"h-9 gap-1.5 px-3 font-medium",children:[e.jsx(k,{className:"h-3.5 w-3.5"})," This month"]}),e.jsx(i,{variant:"outline",className:"h-9 gap-1 px-3 font-mono text-xs",children:"INR ₹"})]})]}),e.jsx("nav",{className:"md:hidden flex gap-1 border-t border-border/60 px-3 py-2 overflow-x-auto scrollbar-none",children:l.map(t=>e.jsxs(m,{to:t.to,end:t.end,className:({isActive:d})=>f("flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors shrink-0",d?"bg-primary text-primary-foreground":"text-muted-foreground hover:bg-muted"),children:[e.jsx(t.icon,{className:"h-3.5 w-3.5"}),t.label]},t.to))})]}),e.jsx("main",{className:"flex-1 min-w-0 p-4 md:p-6 lg:p-8",children:e.jsx(u,{})}),e.jsx(H,{})]})]})}export{ue as default};
