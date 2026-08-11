function d(n,e){if(!n||n.length===0){alert("No data available to export.");return}const o=Object.keys(n[0]),t=[o.join(","),...n.map(s=>o.map(c=>{const i=s[c],a=i==null?"":String(i);return a.includes(",")||a.includes('"')||a.includes(`
`)?`"${a.replace(/"/g,'""')}"`:a}).join(","))],r=new Blob([t.join(`
`)],{type:"text/csv;charset=utf-8;"});u(r,`${e}.csv`)}function l(n,e){const o=document.getElementById(n);if(!o){alert("Report content not found. Please try again.");return}const t=window.open("","_blank","width=1200,height=800");if(!t){alert("Popup blocked. Please allow popups to export PDF.");return}const r=Array.from(document.styleSheets).map(s=>{try{return Array.from(s.cssRules).map(c=>c.cssText).join(`
`)}catch{return""}}).join(`
`);t.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>${e}</title>
      <style>
        ${r}
        body { background: white !important; color: black !important; padding: 20px; }
        @media print {
          body { margin: 0; }
          @page { margin: 15mm; size: A4 landscape; }
        }
      </style>
    </head>
    <body>
      <h2 style="margin-bottom:16px; font-family:sans-serif; font-size:18px;">${e}</h2>
      ${o.innerHTML}
    </body>
    </html>
  `),t.document.close(),t.focus(),setTimeout(()=>{t.print(),t.close()},500)}function u(n,e){const o=URL.createObjectURL(n),t=document.createElement("a");t.href=o,t.download=e,document.body.appendChild(t),t.click(),document.body.removeChild(t),URL.revokeObjectURL(o)}function m(n){return n.map(e=>({ID:e.id,Status:e.call_status??"",Source:e.lead_source??"","Expected Amount":e.expected_amount??0,"Created At":e.created_at?new Date(e.created_at).toLocaleDateString():"",Priority:e.lead_priority??""}))}function p(n){return n.map(e=>({ID:e.id,"Business Name":e.business_name??"",Amount:e.amount??0,Currency:e.currency??"INR","Payment Status":e.payment_status??"","Created At":e.created_at?new Date(e.created_at).toLocaleDateString():""}))}export{p as a,m as b,l as c,d as e};
