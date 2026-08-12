import{r as m,j as a}from"./react-DgzVPHlG.js";import{b as c,B as f}from"./index-BBDzhTkg.js";import{d as x,aV as g}from"./icons-DHCRLzJd.js";const b=({title:n})=>{const[i,r]=m.useState(!1),{toast:s}=c(),d=async()=>{r(!0);try{const o=document.getElementById("legal-content");if(!o)throw new Error("Content not found");const l=`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${n} - Cybaem Nova</title>
          <style>
            @media print { @page { margin: 20mm 15mm; } }
            body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #1a1a2e; line-height: 1.7; max-width: 700px; margin: 0 auto; padding: 40px 20px; }
            .header { text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 20px; margin-bottom: 30px; }
            .header h1 { font-size: 22px; margin: 10px 0 5px; color: #1a1a2e; }
            .header .meta { font-size: 11px; color: #666; }
            .company { font-size: 14px; font-weight: 600; color: #6366f1; letter-spacing: 1px; }
            h2 { font-size: 15px; color: #1a1a2e; margin-top: 24px; margin-bottom: 8px; border-left: 3px solid #6366f1; padding-left: 10px; }
            h3 { font-size: 13px; margin-top: 16px; }
            p, li { font-size: 12px; color: #333; }
            ul, ol { padding-left: 20px; }
            li { margin-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; margin: 10px 0; }
            th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
            th { background: #f5f5f5; font-weight: 600; }
            .footer { margin-top: 40px; padding-top: 15px; border-top: 1px solid #ddd; text-align: center; font-size: 10px; color: #999; }
            a { color: #6366f1; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company">CYBAEM NOVA</div>
            <h1>${n}</h1>
            <div class="meta">Effective Date: 24 March 2026 · Version 1.0 · Generated: ${new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})}</div>
          </div>
          ${o.innerHTML}
          <div class="footer">
            <p>© ${new Date().getFullYear()} Cybaem Tech Pvt. Ltd. · Hyderabad, Telangana, India</p>
            <p>This document was generated from cybaemnova.com and is for reference purposes.</p>
          </div>
        </body>
        </html>
      `,e=document.createElement("iframe");e.style.position="fixed",e.style.top="-10000px",e.style.left="-10000px",e.style.width="800px",e.style.height="1100px",document.body.appendChild(e);const t=e.contentDocument||e.contentWindow?.document;if(!t)throw new Error("Could not create print frame");t.open(),t.write(l),t.close(),await new Promise(p=>setTimeout(p,500)),e.contentWindow?.print(),setTimeout(()=>{document.body.removeChild(e)},1e3),s({title:"PDF Ready",description:"Use your browser's print dialog to save as PDF."})}catch{s({title:"Error",description:"Failed to generate PDF. Please try again.",variant:"destructive"})}finally{r(!1)}};return a.jsxs(f,{variant:"outline",size:"sm",onClick:d,disabled:i,className:"shrink-0 gap-2",children:[i?a.jsx(x,{className:"h-4 w-4 animate-spin"}):a.jsx(g,{className:"h-4 w-4"}),"Download PDF"]})};export{b as L};
