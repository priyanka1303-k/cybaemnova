import{h as $,E as _}from"./docs-BLmEFGFN.js";import{C as m}from"./datefns-BMGbSpwj.js";const t=s=>(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),k=s=>{const i={completed:{bg:"#dcfce7",text:"#166534"},scheduled:{bg:"#dbeafe",text:"#1e40af"},assigned:{bg:"#e0e7ff",text:"#3730a3"},in_transit:{bg:"#f3e8ff",text:"#7c3aed"},on_site:{bg:"#fef3c7",text:"#92400e"},cancelled:{bg:"#f3f4f6",text:"#6b7280"},rescheduled:{bg:"#fce7f3",text:"#be185d"}};return i[s]||i.scheduled},w=s=>{const i={low:{bg:"#dbeafe",text:"#1e40af"},medium:{bg:"#fef3c7",text:"#92400e"},high:{bg:"#fed7aa",text:"#c2410c"},critical:{bg:"#fecaca",text:"#991b1b"}};return i[s]||i.medium},S=s=>{const i=s.brandColor||"#1e40af",x="#0f172a",e=s.visit,b=e.visit_date?m(new Date(e.visit_date),"dd MMMM yyyy"):"—",a=e.visit_date?m(new Date(e.visit_date),"dd MMM yyyy"):"—",h=e.check_in_time?m(new Date(e.check_in_time),"dd MMM yyyy, HH:mm"):"—",u=e.check_out_time?m(new Date(e.check_out_time),"dd MMM yyyy, HH:mm"):"—",n=e.visit_images||[],c=e.id.slice(0,8).toUpperCase(),f=m(new Date,"dd MMM yyyy, HH:mm"),l=e.assigned_engineers&&e.assigned_engineers.length>0?e.assigned_engineers.map(d=>d.name).join(", "):e.engineer_name||"—",p=k(e.status),o=w(e.priority);let r="—";if(e.check_in_time&&e.check_out_time){const d=new Date(e.check_out_time).getTime()-new Date(e.check_in_time).getTime(),v=Math.floor(d/36e5),g=Math.floor(d%36e5/6e4);r=v>0?`${v}h ${g}m`:`${g}m`}return`<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', -apple-system, Arial, sans-serif; font-size: 11px; color: #1e293b; line-height: 1.5; width: 794px; background: #fff; }

  /* ===== COVER HEADER ===== */
  .cover-header { background: ${x}; padding: 28px 44px 24px; position: relative; overflow: hidden; }
  .cover-header::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, ${i}, ${i}88, transparent); }
  .cover-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; }
  .cover-brand { display: flex; align-items: center; gap: 14px; }
  .cover-logo { max-height: 42px; max-width: 120px; object-fit: contain; filter: brightness(10); }
  .cover-company { font-size: 20px; font-weight: 800; color: #fff; letter-spacing: -0.3px; }
  .cover-contact { font-size: 9px; color: #94a3b8; margin-top: 3px; line-height: 1.6; }
  .cover-meta { text-align: right; }
  .cover-label { font-size: 8px; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 600; }
  .cover-value { font-size: 11px; color: #e2e8f0; font-weight: 600; margin-top: 1px; }
  .cover-title-row { display: flex; justify-content: space-between; align-items: flex-end; }
  .cover-title { font-size: 22px; font-weight: 800; color: #fff; letter-spacing: 1px; text-transform: uppercase; }
  .cover-subtitle { font-size: 11px; color: #94a3b8; margin-top: 4px; }
  .cover-badges { display: flex; gap: 8px; align-items: flex-end; }
  .cover-badge { padding: 4px 12px; border-radius: 4px; font-size: 9px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; }

  /* ===== BODY ===== */
  .body { padding: 22px 44px 30px; }

  /* ===== SUMMARY STRIP ===== */
  .summary-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; margin-bottom: 20px; }
  .summary-item { padding: 10px 14px; border-right: 1px solid #e2e8f0; }
  .summary-item:last-child { border-right: none; }
  .summary-item:nth-child(odd) { background: #f8fafc; }
  .summary-label { font-size: 8px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; margin-bottom: 2px; }
  .summary-value { font-size: 12px; font-weight: 700; color: #0f172a; }

  /* ===== SECTIONS ===== */
  .section { margin-bottom: 16px; }
  .section-header { display: flex; align-items: center; gap: 0; margin-bottom: 8px; }
  .section-accent { width: 4px; height: 18px; background: ${i}; border-radius: 2px; margin-right: 10px; flex-shrink: 0; }
  .section-title { font-size: 11px; font-weight: 700; color: ${i}; text-transform: uppercase; letter-spacing: 0.8px; }

  /* ===== TABLE ===== */
  .data-table { width: 100%; border-collapse: collapse; font-size: 10.5px; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; }
  .data-table th { background: #f1f5f9; color: #475569; font-weight: 600; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; padding: 6px 12px; text-align: left; border-bottom: 2px solid #e2e8f0; }
  .data-table td { padding: 5px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; line-height: 1.4; }
  .data-table tr:nth-child(even) td { background: #fafbfc; }
  .data-table .label { color: #64748b; font-weight: 600; width: 160px; white-space: nowrap; }
  .data-table .value { color: #0f172a; }

  /* ===== CONTENT BLOCKS ===== */
  .content-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; font-size: 11px; white-space: pre-wrap; line-height: 1.65; color: #334155; min-height: 32px; }
  .content-card.highlighted { background: linear-gradient(135deg, ${i}08, ${i}04); border-color: ${i}30; border-left: 3px solid ${i}; }
  .content-card.warning { background: #fffbeb; border-color: #fbbf2440; border-left: 3px solid #f59e0b; }
  .content-card.success { background: #f0fdf4; border-color: #bbf7d040; border-left: 3px solid #22c55e; }

  /* ===== BADGES ===== */
  .badge { display: inline-block; padding: 2px 10px; border-radius: 10px; font-size: 9px; font-weight: 700; letter-spacing: 0.3px; }

  /* ===== GPS ===== */
  .gps-strip { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-top: 8px; }
  .gps-card { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 8px 10px; }
  .gps-label { font-size: 8px; color: #3b82f6; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 700; margin-bottom: 2px; }
  .gps-value { font-size: 10px; color: #1e3a5f; font-weight: 600; font-family: 'Consolas', monospace; }

  /* ===== IMAGES ===== */
  .images-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 6px; }
  .images-grid img { width: 100%; height: 130px; object-fit: cover; border-radius: 6px; border: 1px solid #e2e8f0; }

  /* ===== SIGNATURES ===== */
  .sig-row { display: flex; justify-content: space-between; margin-top: 32px; gap: 60px; padding-top: 20px; border-top: 2px solid #e2e8f0; }
  .sig-block { flex: 1; text-align: center; }
  .sig-image { max-height: 60px; margin: 0 auto 8px; display: block; }
  .sig-line { border-top: 1.5px solid #94a3b8; margin-top: 50px; padding-top: 8px; }
  .sig-title { font-size: 9px; color: #64748b; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 600; }
  .sig-name { font-size: 11px; font-weight: 700; color: #1e293b; margin-top: 2px; }
  .sig-date { font-size: 9px; color: #94a3b8; margin-top: 1px; }

  /* ===== FOOTER ===== */
  .footer { margin-top: 28px; padding: 14px 44px; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
  .footer-left { font-size: 8px; color: #94a3b8; }
  .footer-right { font-size: 8px; color: #94a3b8; text-align: right; }
  .footer-brand { color: ${i}; font-weight: 700; }
  .footer-conf { background: #fef3c7; color: #92400e; padding: 1px 6px; border-radius: 3px; font-size: 7px; font-weight: 700; letter-spacing: 0.5px; }
</style></head><body>

<!-- ========== COVER HEADER ========== -->
<div class="cover-header">
  <div class="cover-top">
    <div class="cover-brand">
      ${s.companyLogo?`<img src="${s.companyLogo}" class="cover-logo" alt="Logo"/>`:""}
      <div>
        <div class="cover-company">${t(s.companyName)}</div>
        <div class="cover-contact">
          ${[s.companyAddress,s.companyPhone,s.companyEmail,s.companyWebsite].filter(Boolean).map(d=>t(d)).join(" &bull; ")}
        </div>
      </div>
    </div>
    <div class="cover-meta">
      <div class="cover-label">Report ID</div>
      <div class="cover-value">${c}</div>
      <div style="margin-top: 6px;">
        <div class="cover-label">Generated</div>
        <div class="cover-value">${f}</div>
      </div>
    </div>
  </div>
  <div class="cover-title-row">
    <div>
      <div class="cover-title">Service Visit Report</div>
      <div class="cover-subtitle">${t(e.visit_title)||"Field Service Documentation"} &mdash; ${b}</div>
    </div>
    <div class="cover-badges">
      <span class="cover-badge" style="background:${p.bg}; color:${p.text};">${(e.status||"").replace(/_/g," ").toUpperCase()}</span>
      <span class="cover-badge" style="background:${o.bg}; color:${o.text};">${(e.priority||"").toUpperCase()}</span>
      ${e.amc_contract_id?'<span class="cover-badge" style="background:rgba(99,102,241,0.2); color:#818cf8;">AMC</span>':""}
    </div>
  </div>
</div>

<!-- ========== BODY ========== -->
<div class="body">

<!-- SUMMARY STRIP -->
<div class="summary-strip">
  <div class="summary-item">
    <div class="summary-label">Client</div>
    <div class="summary-value">${t(e.client_name)||"—"}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Engineer(s)</div>
    <div class="summary-value">${t(l)}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Visit Date</div>
    <div class="summary-value">${a}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Duration</div>
    <div class="summary-value">${r}</div>
  </div>
</div>

<!-- VISIT DETAILS -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Visit Information</span>
  </div>
  <table class="data-table">
    <tr><td class="label">Visit Title</td><td class="value">${t(e.visit_title)||"—"}</td><td class="label">Visit Type</td><td class="value" style="text-transform:capitalize;">${t(e.visit_type)}</td></tr>
    <tr><td class="label">Visit Date</td><td class="value">${b}</td><td class="label">Scheduled Time</td><td class="value">${t(e.scheduled_time)||"—"}</td></tr>
    <tr><td class="label">Priority</td><td class="value"><span class="badge" style="background:${o.bg}; color:${o.text};">${(e.priority||"").toUpperCase()}</span></td><td class="label">Expected Duration</td><td class="value">${t(e.expected_duration)||"—"}</td></tr>
    <tr><td class="label">Status</td><td class="value"><span class="badge" style="background:${p.bg}; color:${p.text};">${(e.status||"").replace(/_/g," ").toUpperCase()}</span></td><td class="label">Work Order</td><td class="value">${t(e.work_order_id)||"—"}</td></tr>
  </table>
</div>

<!-- CLIENT & LOCATION -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Client &amp; Location</span>
  </div>
  <table class="data-table">
    <tr><td class="label">Client Name</td><td class="value">${t(e.client_name)||"—"}</td><td class="label">Location</td><td class="value">${t(e.location_name||e.location)||"—"}</td></tr>
    ${e.deal_title||e.lead_title?`<tr>${e.deal_title?`<td class="label">Linked Deal</td><td class="value">${t(e.deal_title)}</td>`:'<td class="label"></td><td class="value"></td>'}${e.lead_title?`<td class="label">Linked Lead</td><td class="value">${t(e.lead_title)}</td>`:'<td class="label"></td><td class="value"></td>'}</tr>`:""}
    ${e.amc_title?`<tr><td class="label">AMC Contract</td><td class="value" colspan="3">${t(e.amc_title)}</td></tr>`:""}
  </table>
</div>

<!-- ENGINEER & TRACKING -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Engineer &amp; Time Tracking</span>
  </div>
  <table class="data-table">
    <tr><td class="label">Assigned Engineer(s)</td><td class="value">${t(l)}</td><td class="label">Assigned By</td><td class="value">${t(e.assigned_by_name)||"—"}</td></tr>
    <tr><td class="label">Check-In</td><td class="value">${h}</td><td class="label">Check-Out</td><td class="value">${u}</td></tr>
    <tr><td class="label">Actual Duration</td><td class="value" style="font-weight:700;">${r}</td><td class="label">Distance Covered</td><td class="value">${e.distance_km!=null?e.distance_km+" km":"—"}</td></tr>
  </table>

  ${e.check_in_lat||e.check_out_lat?`
  <div class="gps-strip">
    ${e.check_in_lat?`<div class="gps-card"><div class="gps-label">Check-In GPS</div><div class="gps-value">${e.check_in_lat.toFixed(6)}, ${e.check_in_lng?.toFixed(6)}</div></div>`:""}
    ${e.check_out_lat?`<div class="gps-card"><div class="gps-label">Check-Out GPS</div><div class="gps-value">${e.check_out_lat.toFixed(6)}, ${e.check_out_lng?.toFixed(6)}</div></div>`:""}
    ${e.distance_km!=null?`<div class="gps-card"><div class="gps-label">Distance</div><div class="gps-value">${e.distance_km} km</div></div>`:""}
  </div>`:""}
</div>

<!-- PROBLEM DESCRIPTION -->
${e.problem_description?`
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Problem Description</span>
  </div>
  <div class="content-card highlighted">${t(e.problem_description)}</div>
</div>`:""}

<!-- INSTRUCTIONS -->
${e.instructions?`
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Instructions</span>
  </div>
  <div class="content-card">${t(e.instructions)}</div>
</div>`:""}

<!-- WORK DONE SUMMARY -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Work Done Summary</span>
  </div>
  <div class="content-card">${t(e.work_done_summary)||"No work summary provided."}</div>
  <table class="data-table" style="margin-top: 8px;">
    <tr>
      <td class="label">Resolution Status</td>
      <td class="value"><span class="badge" style="background:${e.issue_resolved?"#dcfce7":"#fef3c7"}; color:${e.issue_resolved?"#166534":"#92400e"};">${e.issue_resolved?"RESOLVED":"PENDING"}</span></td>
      <td class="label">Parts Used</td>
      <td class="value">${t(e.parts_used)||"None"}</td>
    </tr>
  </table>
</div>

<!-- ISSUES FOUND -->
${e.issues_found?`
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Issues Found</span>
  </div>
  <div class="content-card warning">${t(e.issues_found)}</div>
</div>`:""}

<!-- RESOLUTION -->
${e.resolution?`
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Resolution</span>
  </div>
  <div class="content-card success">${t(e.resolution)}</div>
</div>`:""}

<!-- REPORT NOTES -->
${e.report_notes?`
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Additional Notes</span>
  </div>
  <div class="content-card">${t(e.report_notes)}</div>
</div>`:""}

<!-- CLIENT FEEDBACK -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Client Feedback</span>
  </div>
  <div class="content-card highlighted">${e.client_feedback?`"${t(e.client_feedback)}"`:"No feedback provided."}</div>
</div>

<!-- VISIT PHOTOS -->
${n.length>0?`
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Visit Documentation (${n.length} Photo${n.length>1?"s":""})</span>
  </div>
  <div class="images-grid">
    ${n.map(d=>`<img src="${d}" alt="Visit photo"/>`).join("")}
  </div>
</div>`:""}

<!-- SIGNATURES -->
<div class="sig-row">
  <div class="sig-block">
    <div style="height: 60px;"></div>
    <div class="sig-line">
      <div class="sig-title">Engineer Signature</div>
      <div class="sig-name">${t(l)}</div>
      <div class="sig-date">${a}</div>
    </div>
  </div>
  <div class="sig-block">
    ${e.customer_signature_url?`<img src="${e.customer_signature_url}" class="sig-image" alt="Client Signature"/>`:e.customer_signature?'<div style="height:60px; display:flex; align-items:center; justify-content:center;"><span style="background:#dcfce7; color:#166534; padding:4px 14px; border-radius:4px; font-size:10px; font-weight:700;">DIGITALLY SIGNED</span></div>':'<div style="height: 60px;"></div>'}
    <div class="sig-line">
      <div class="sig-title">Client / Authorized Signatory</div>
      <div class="sig-name">${e.customer_signature_url||e.customer_signature?"Verified":"Awaiting Signature"}</div>
      <div class="sig-date">${a}</div>
    </div>
  </div>
</div>

</div><!-- end .body -->

<!-- FOOTER -->
<div class="footer">
  <div class="footer-left">
    <span class="footer-brand">${t(s.companyName)}</span> &bull; Confidential Service Report<br/>
    ${[s.companyAddress,s.companyPhone,s.companyEmail].filter(Boolean).map(d=>t(d)).join(" &bull; ")}
  </div>
  <div class="footer-right">
    <span class="footer-conf">CONFIDENTIAL</span><br/>
    Report ID: ${c} &bull; Generated: ${f}<br/>
    This is a system-generated document.
  </div>
</div>

</body></html>`},D=async s=>{const i=S(s),x=(s.visit.client_name||"Client").replace(/[^a-zA-Z0-9]/g,"_"),e=s.visit.visit_date?m(new Date(s.visit.visit_date),"yyyy-MM-dd"):"undated",b=`Visit_Report_${x}_${e}.pdf`,a=document.createElement("div");a.style.position="fixed",a.style.top="-10000px",a.style.left="-10000px",a.style.width="794px",a.style.background="#fff";const h=i.replace(/<!DOCTYPE html>[\s\S]*?<body>/,"").replace(/<\/body>[\s\S]*<\/html>/,""),u=i.match(/<style>([\s\S]*?)<\/style>/);if(u){const c=document.createElement("style");c.textContent=u[1],a.appendChild(c)}const n=document.createElement("div");n.innerHTML=h,a.appendChild(n),document.body.appendChild(a);try{await new Promise(y=>setTimeout(y,400));const c=await $(a,{scale:2,useCORS:!0,logging:!1,backgroundColor:"#ffffff",width:794,windowWidth:794}),f=c.toDataURL("image/png"),l=new _("p","mm","a4"),p=210,o=297,r=p,d=c.height*r/c.width;let v=d,g=0;for(l.addImage(f,"PNG",0,g,r,d),v-=o;v>0;)g-=o,l.addPage(),l.addImage(f,"PNG",0,g,r,d),v-=o;l.save(b)}finally{document.body.removeChild(a)}};export{D as d};
