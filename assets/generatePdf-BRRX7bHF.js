import{r as E}from"./useCompanyProfile-Dent4RSy.js";function N(n,e){return n?n.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(s,o)=>{const d=e?.[o];return d==null||d===""?`{{${o}}}`:String(d)}):""}function L(n){if(!n)return"";if(/<(p|h[1-6]|ul|ol|li|table|blockquote|strong|em|u|br|div|span)\b/i.test(n))return n;const e=n.split(`
`),s=[];let o=!1,d=!1,u=[];const r=()=>{o&&(s.push("</ul>"),o=!1)},l=()=>{if(!d)return;const[g,c,...v]=u;s.push("<table><thead><tr>"),g.forEach(i=>s.push(`<th>${M(i.trim())}</th>`)),s.push("</tr></thead><tbody>"),v.forEach(i=>{s.push("<tr>"),i.forEach(m=>s.push(`<td>${k(m.trim())}</td>`)),s.push("</tr>")}),s.push("</tbody></table>"),d=!1,u=[]};for(const g of e){const c=g.trimEnd();if(c.startsWith("|")&&c.endsWith("|")){r(),d||(d=!0),u.push(c.slice(1,-1).split("|"));continue}else l();if(c.trim()===""){r(),s.push("");continue}if(c.startsWith("- ")||c.startsWith("* ")){o||(s.push("<ul>"),o=!0),s.push(`<li>${k(c.slice(2))}</li>`);continue}r(),s.push(`<p>${k(c)}</p>`)}return r(),l(),s.join(`
`)}function k(n){return M(n).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>")}function M(n){return n.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}const X={amc_infrastructure:"Annual Maintenance Agreement — IT Infrastructure",amc_computer:"Annual Maintenance Agreement — Computer",amc_network:"Annual Maintenance Agreement — Network",amc_server_cloud:"Annual Maintenance Agreement — Server & Cloud",amc_software:"Annual Maintenance Agreement — Software",amc_cloud:"Annual Maintenance Agreement — Cloud",project_networking:"Project Agreement — Networking",project_software:"Project Agreement — Software Development",project_cloud:"Project Agreement — Cloud Services",project_staffing:"Project Agreement — Staffing",nda_mutual:"Mutual Non-Disclosure Agreement",nda_oneway:"One-Way Non-Disclosure Agreement",vendor:"Vendor Agreement",partnership:"Partnership Agreement",investor:"Investor Agreement"};function Z(n,e){const s=e?.legal_name||e?.company_name||"Your Company",o=E(e||void 0);return{company_name:e?.company_name||s,legal_name:s,company_legal_name:s,company_address:o,company_logo:e?.logo_url||"",company_email:e?.primary_email||"",company_phone:e?.primary_phone||"",company_website:e?.website||"",gst_number:e?.gst_number||"",cin_number:e?.cin_number||"",pan_number:e?.pan_number||e?.tax_id||"",authorized_signatory:e?.authorized_signatory_name||"",signatory_designation:e?.authorized_signatory_designation||"",counterparty_legal_name:n.counterparty_legal_name||n.counterparty_name||"",counterparty_address:n.counterparty_address||"",counterparty_email:n.counterparty_email||"",effective_date:_(n.effective_date),start_date:_(n.start_date),end_date:_(n.end_date),contract_value:W(n.contract_value),governing_law:n.governing_law||"India",jurisdiction:n.jurisdiction||"Hyderabad, Telangana",...n.variables||{}}}const ee={A4:{w:210,h:297},Letter:{w:215.9,h:279.4},Legal:{w:215.9,h:355.6}};function ne(n){const{agreement:e,sections:s,company:o,signers:d=[],pageSetup:u,financials:r}=n,l=u||{size:"A4",orientation:"portrait",margins:{top:22,right:20,bottom:22,left:20}},g=ee[l.size],c=l.orientation==="landscape"?g.h:g.w,v=l.orientation==="landscape"?g.w:g.h,i=o?.brand_color_primary||"#4338ca",m=o?.brand_color_secondary||"#8b5cf6",f=o?.legal_name||o?.company_name||"Your Company",z=o?.company_name||f,J=o?.website||"",Y=o?.primary_email||"";o?.primary_phone;const H=E(o||void 0),h=o?.logo_url,R=o?.authorized_signatory_name||"",B=o?.authorized_signatory_designation||"",A=o?.signature_image_url,S=o?.company_stamp_url,j=o?.cin_number,P=o?.gst_number,C=X[e.agreement_type]||e.agreement_type.replace(/_/g," "),I=Z(e,o),D=s.filter(t=>!t.is_annexure),y=s.filter(t=>t.is_annexure),O=D.map((t,x)=>`
    <section class="clause">
      <h2><span class="num">${x+1}.0</span>${a(t.section_title)}</h2>
      <div class="body">${L(N(t.section_body,I))}</div>
    </section>
  `).join(`
`),F=y.length===0?"":`
    <div class="page-break"></div>
    <div class="annex-cover">
      <div class="kicker">Schedules &amp; Annexures</div>
      <h1>Annexures</h1>
      <p>The following schedules form an integral part of this Agreement.</p>
    </div>`+y.map((t,x)=>`
      <section class="clause">
        <h2><span class="num">${String.fromCharCode(65+x)}</span>${a(t.section_title)}</h2>
        <div class="body">${L(N(t.section_body,I))}</div>
      </section>
    `).join(`
`),$=t=>"₹ "+Number(t||0).toLocaleString("en-IN"),w=t=>t?new Date(t).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—",V={one_time:"One-time",monthly:"Monthly Recurring",quarterly:"Quarterly",half_yearly:"Half-Yearly",yearly:"Yearly",custom:"Custom"},G={advance:"Advance",on_start_date:"On Start Date",monthly:"Monthly",quarterly:"Quarterly",yearly:"Yearly",milestone:"Milestone-based",custom:"Custom"},q=r?.payment?`
    <section class="clause">
      <h2><span class="num">$</span>Payment Terms</h2>
      <div class="body">
        <table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:10pt;">
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;width:40%;">Payment Type</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${a(V[r.payment.payment_type]||r.payment.payment_type)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Total Amount</td><td style="padding:6px 10px;border:1px solid #e2e8f0;font-weight:700;">${$(r.payment.total_amount)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Invoice Generation</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${a(G[r.payment.invoice_generation||""]||"—")}${r.payment.invoice_day?` (Day ${r.payment.invoice_day} of period)`:""}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Period</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${w(r.payment.start_date)} → ${w(r.payment.end_date)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Grace Period</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${r.payment.grace_period_days||0} days</td></tr>
          ${r.payment.late_fee_percent?`<tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Late Fee</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${r.payment.late_fee_percent}%</td></tr>`:""}
        </table>
      </div>
    </section>
    ${r.schedule&&r.schedule.length>0?`
    <section class="clause">
      <h2><span class="num">#</span>Payment Schedule</h2>
      <div class="body">
        <table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:9.5pt;">
          <thead><tr style="background:${i};color:#fff;">
            <th style="padding:6px 10px;border:1px solid ${i};text-align:left;">#</th>
            <th style="padding:6px 10px;border:1px solid ${i};text-align:left;">Period</th>
            <th style="padding:6px 10px;border:1px solid ${i};text-align:right;">Amount</th>
            <th style="padding:6px 10px;border:1px solid ${i};text-align:left;">Due Date</th>
            <th style="padding:6px 10px;border:1px solid ${i};text-align:left;">Status</th>
          </tr></thead>
          <tbody>
            ${r.schedule.map(t=>`<tr>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${t.installment_no}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${a(t.period_label||"")}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;text-align:right;font-weight:600;">${$(t.amount)}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${w(t.due_date)}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;text-transform:capitalize;">${a(t.status||"pending")}</td>
            </tr>`).join("")}
            <tr style="background:#f8fafc;font-weight:700;">
              <td colspan="2" style="padding:6px 10px;border:1px solid #e2e8f0;text-align:right;">Total</td>
              <td style="padding:6px 10px;border:1px solid #e2e8f0;text-align:right;">${$(r.schedule.reduce((t,x)=>t+Number(x.amount||0),0))}</td>
              <td colspan="2" style="border:1px solid #e2e8f0;"></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>`:""}
    ${r.escalation&&r.escalation.length>0?`
    <section class="clause">
      <h2><span class="num">!</span>Escalation Matrix</h2>
      <div class="body">
        <p style="margin:0 0 8px;color:#475569;font-size:10pt;">In the event of any dispute, SLA breach, or unresolved issue, communications shall be escalated as follows:</p>
        <table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:9.5pt;">
          <thead><tr style="background:${i};color:#fff;">
            <th style="padding:6px 10px;border:1px solid ${i};text-align:left;">Level</th>
            <th style="padding:6px 10px;border:1px solid ${i};text-align:left;">Contact</th>
            <th style="padding:6px 10px;border:1px solid ${i};text-align:left;">Role</th>
            <th style="padding:6px 10px;border:1px solid ${i};text-align:left;">Email / Phone</th>
            <th style="padding:6px 10px;border:1px solid ${i};text-align:left;">Escalate After</th>
          </tr></thead>
          <tbody>
            ${r.escalation.map(t=>`<tr>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;font-weight:700;">L${t.level}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${a(t.contact_name||"")}${t.contact_type==="external"?' <span style="font-size:8pt;color:#64748b;">(External)</span>':""}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${a(t.role_title||"—")}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;font-size:9pt;">${a(t.email||"")}${t.email&&t.phone?"<br/>":""}${a(t.phone||"")}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${t.escalate_after_hours||24}h</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </section>`:""}
  `:"",Q=d.length>0?d.filter(t=>(t.role||"").toLowerCase()!=="company"):[{party_name:e.counterparty_legal_name||e.counterparty_name||"—",designation:"",email:e.counterparty_email||""}],U=`
    <section class="signature-block">
      <h2><span class="num">✎</span>In Witness Whereof</h2>
      <p class="sig-intro">The Parties, having read and understood the terms set forth in this Agreement, hereby execute it on the Effective Date stated above through their duly authorised representatives.</p>
      <div class="sig-grid">
        <div class="sig-card">
          <div class="sig-label">For &amp; on behalf of</div>
          <div class="sig-party">${a(f)}</div>
          ${A?`<img class="sig-image" src="${A}" alt="signature" />`:""}
          <div class="sig-line"></div>
          <div class="sig-meta">
            <div><span>Name:</span> ${a(R)||"___________________________"}</div>
            <div><span>Designation:</span> ${a(B)||"___________________________"}</div>
            <div><span>Date:</span> ___________________________</div>
            <div><span>Place:</span> ___________________________</div>
          </div>
          ${S?`<img class="stamp-image" src="${S}" alt="stamp" />`:'<div class="stamp-placeholder">Company Stamp</div>'}
        </div>
        ${Q.map(t=>`
          <div class="sig-card">
            <div class="sig-label">For &amp; on behalf of</div>
            <div class="sig-party">${a(t.legal_name||t.party_name)}</div>
            <div class="sig-line tall"></div>
            <div class="sig-meta">
              <div><span>Name:</span> ${a(t.party_name)||"___________________________"}</div>
              <div><span>Designation:</span> ${a(t.designation||"")||"___________________________"}</div>
              <div><span>Date:</span> ___________________________</div>
              <div><span>Place:</span> ___________________________</div>
            </div>
            <div class="stamp-placeholder">Authorised Stamp</div>
          </div>
        `).join("")}
      </div>
    </section>
  `,K=`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${a(te((e.counterparty_name||e.counterparty_legal_name||"Counterparty")+"_"+e.agreement_number))}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
<style>
  /* === Configurable page setup === */
  @page {
    size: ${l.size==="Letter"?"Letter":l.size==="Legal"?"Legal":"A4"} ${l.orientation};
    margin: ${l.margins.top}mm ${l.margins.right}mm ${l.margins.bottom}mm ${l.margins.left}mm;
  }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    thead { display: table-header-group; }
    tfoot { display: table-footer-group; }
    tr, .clause, .sig-card, .toc, table { page-break-inside: avoid; }
    h2 { page-break-after: avoid; }
    .page-break { page-break-before: always; }
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
    color: #0f172a; line-height: 1.7; font-size: 10.5pt; background: #ffffff;
  }
  .doc-body, .clause, .signature-block, .toc, .review-banner {
    max-width: 170mm; margin-left: auto; margin-right: auto;
  }
  /* Running header/footer — sit INSIDE the @page margin box, fully aligned with content */
  .running-header {
    position: fixed; top: -12mm; left: 0; right: 0; height: 10mm;
    display: flex; align-items: center; justify-content: space-between;
    border-bottom: 1px solid #e2e8f0; padding: 0;
  }
  .running-header .left { display: flex; align-items: center; gap: 8px; }
  .running-header .logo-mark {
    width: 24px; height: 24px; border-radius: 6px;
    background: linear-gradient(135deg, ${i}, ${m});
    color: #fff; font-weight: 800; font-size: 11pt;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .running-header .brand { font-weight: 700; font-size: 9pt; color: #0f172a; }
  .running-header .brand small { display: block; font-weight: 500; font-size: 7pt; color: #64748b; letter-spacing: 0.5px; text-transform: uppercase; }
  .running-header .right { font-size: 8.5pt; color: #64748b; text-align: right; }
  .running-header .right .pill {
    display: inline-block; background: ${i}14; color: ${i};
    padding: 2px 8px; border-radius: 999px; font-weight: 600; font-size: 7.5pt;
    letter-spacing: 0.4px; text-transform: uppercase;
  }
  .running-footer {
    position: fixed; bottom: -12mm; left: 0; right: 0; height: 10mm;
    display: flex; align-items: center; justify-content: space-between;
    border-top: 1px solid #e2e8f0; padding: 3mm 0 0;
    font-size: 8pt; color: #94a3b8;
  }
  .running-footer .conf { color: ${i}; font-weight: 600; letter-spacing: 1.2px; text-transform: uppercase; }
  .running-footer .pn::before { content: "Page " counter(page) " of " counter(pages); }
  .cover {
    position: relative; min-height: 252mm; padding: 0; margin: 0;
    page-break-after: always; overflow: hidden;
  }
  .cover::before {
    content: ""; position: absolute; inset: -20mm -20mm -20mm -20mm;
    background:
      radial-gradient(circle at 0% 0%, ${i}1a, transparent 50%),
      radial-gradient(circle at 100% 100%, ${m}1a, transparent 50%),
      linear-gradient(180deg, #ffffff 0%, #fafbff 100%);
    z-index: -1;
  }
  .cover .ribbon { position: absolute; top: -20mm; left: -20mm; right: -20mm; height: 8px;
    background: linear-gradient(90deg, ${i}, ${m}); }
  .cover-inner { padding: 6mm 0 4mm; display: flex; flex-direction: column; height: 100%; min-height: 248mm; }
  .cover-head { display: flex; align-items: center; gap: 14px; margin-bottom: 28mm; }
  .cover-head .logo-mark {
    width: 56px; height: 56px; border-radius: 12px;
    background: linear-gradient(135deg, ${i}, ${m});
    color: #fff; font-weight: 800; font-size: 26pt;
    display: inline-flex; align-items: center; justify-content: center;
    box-shadow: 0 8px 24px ${i}40;
  }
  .cover-head .name { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800; font-size: 16pt; color: #0f172a; }
  .cover-head .name small { display: block; font-weight: 500; font-size: 9pt; color: #64748b; letter-spacing: 1.5px; text-transform: uppercase; margin-top: 2px; }
  .cover-logo-img { max-height: 60px; max-width: 200px; object-fit: contain; }
  .cover-kicker {
    display: inline-block; padding: 6px 14px;
    background: ${i}; color: #fff;
    font-size: 8pt; font-weight: 700; letter-spacing: 2px; text-transform: uppercase;
    border-radius: 4px; margin-bottom: 18px;
  }
  .cover-title {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 36pt; font-weight: 800; color: #0f172a;
    line-height: 1.1; margin: 0 0 12px; letter-spacing: -1px; max-width: 160mm;
  }
  .cover-subtitle { font-size: 14pt; color: #475569; font-weight: 500; margin-bottom: 24px; }
  .cover-rule { width: 80px; height: 4px; background: linear-gradient(90deg, ${i}, ${m}); border-radius: 2px; margin: 28px 0; }
  .cover-parties {
    margin-top: auto; background: #ffffff; border: 1px solid #e2e8f0;
    border-radius: 12px; padding: 18px; box-shadow: 0 4px 18px rgba(15, 23, 42, 0.04);
  }
  .cover-parties .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 24px; }
  .cover-parties .item .label {
    font-size: 7.5pt; text-transform: uppercase; letter-spacing: 1.5px;
    color: #64748b; font-weight: 700; margin-bottom: 4px;
  }
  .cover-parties .item .val { font-size: 11pt; color: #0f172a; font-weight: 600; }
  .cover-parties .item .val.num {
    font-family: 'JetBrains Mono', monospace; color: ${i}; background: ${i}10;
    display: inline-block; padding: 2px 10px; border-radius: 4px; font-size: 10pt;
  }
  .cover-foot {
    margin-top: 18px; padding-top: 14px; border-top: 1px dashed #cbd5e1;
    display: flex; justify-content: space-between; align-items: center;
    font-size: 8.5pt; color: #64748b;
  }
  .cover-foot .conf { color: ${i}; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; }
  .doc-body { padding-top: 4mm; }
  .review-banner {
    background: linear-gradient(90deg, #fef3c715, #fef3c705);
    border-left: 3px solid #f59e0b; padding: 10px 14px;
    font-size: 9pt; color: #78350f; margin: 0 0 18px; border-radius: 4px;
  }
  .toc { margin: 0 0 24px; }
  .toc h3 {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 11pt; color: ${i}; text-transform: uppercase; letter-spacing: 2px;
    margin: 0 0 10px; font-weight: 700;
  }
  .toc ol { columns: 2; column-gap: 24px; padding-left: 18px; margin: 0; font-size: 9.5pt; color: #334155; }
  .toc li { margin-bottom: 4px; break-inside: avoid; }
  .clause { margin-bottom: 24px; page-break-inside: avoid; }
  h2 {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 12.5pt; color: #0f172a; font-weight: 700;
    margin: 24px 0 12px; display: flex; align-items: center; gap: 12px;
    padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;
    page-break-after: avoid;
  }
  h2 .num {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 36px; height: 24px; padding: 0 8px;
    background: linear-gradient(135deg, ${i}, ${m});
    color: #fff; font-size: 9pt; font-weight: 700; border-radius: 4px;
    font-family: 'Inter', sans-serif;
  }
  .body p { margin: 0 0 10px; text-align: justify; hyphens: auto; line-height: 1.7; }
  .body p:last-child { margin-bottom: 0; }
  .body h1, .body h2, .body h3 {
    font-family: 'Plus Jakarta Sans', sans-serif; color: #0f172a;
    margin: 16px 0 8px; padding: 0; border: 0; display: block;
  }
  .body h1 { font-size: 13pt; font-weight: 700; }
  .body h3 { font-size: 11pt; font-weight: 600; }
  .body ul, .body ol { padding-left: 22px; margin: 8px 0 10px; }
  .body li { margin-bottom: 5px; text-align: justify; }
  .body strong { color: #0f172a; }
  table {
    width: 100%; border-collapse: collapse; margin: 12px 0;
    font-size: 9.5pt; border: 1px solid #e2e8f0; border-radius: 6px;
    overflow: hidden; table-layout: fixed; word-wrap: break-word;
  }
  th, td { padding: 9px 10px; text-align: left; vertical-align: top; border-bottom: 1px solid #e2e8f0; word-wrap: break-word; overflow-wrap: break-word; }
  th {
    background: linear-gradient(180deg, ${i}, ${i}dd);
    color: #fff; font-weight: 600; letter-spacing: 0.4px; text-transform: uppercase; font-size: 8.5pt;
  }
  tr:nth-child(even) td { background: #f8fafc; }
  tr:last-child td { border-bottom: none; }
  .annex-cover { padding: 30mm 0 18mm; text-align: center; }
  .annex-cover .kicker { color: ${i}; font-weight: 700; letter-spacing: 3px; font-size: 9pt; text-transform: uppercase; margin-bottom: 8px; }
  .annex-cover h1 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 28pt; color: #0f172a; margin: 0 0 8px; font-weight: 800; }
  .annex-cover p { color: #64748b; font-size: 10.5pt; max-width: 120mm; margin: 0 auto; }
  .signature-block { margin-top: 28px; }
  .sig-intro { font-size: 10pt; color: #475569; margin: 6px 0 18px; font-style: italic; text-align: justify; }
  .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .sig-card {
    border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px;
    background: linear-gradient(180deg, #ffffff, #fafbff); position: relative;
  }
  .sig-label { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; font-weight: 700; }
  .sig-party { font-size: 11.5pt; font-weight: 700; color: #0f172a; margin: 4px 0 14px; font-family: 'Plus Jakarta Sans', sans-serif; }
  .sig-image { display: block; max-height: 50px; max-width: 180px; margin: 6px 0 0; object-fit: contain; }
  .sig-line { border-bottom: 1.5px solid #0f172a; margin: 22px 0 12px; }
  .sig-line.tall { margin-top: 50px; }
  .sig-meta { font-size: 9pt; color: #334155; }
  .sig-meta div { margin-bottom: 4px; }
  .sig-meta span { color: #64748b; font-weight: 600; display: inline-block; min-width: 75px; }
  .stamp-image { display: block; margin-top: 12px; max-height: 70px; max-width: 100px; opacity: 0.85; }
  .stamp-placeholder {
    margin-top: 12px; height: 60px; width: 100px; border: 1px dashed #cbd5e1; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 7.5pt; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;
  }
  .page-break { page-break-before: always; }
</style>
</head>
<body>

  <div class="running-header">
    <div class="left">
      ${h?`<img src="${h}" style="height:24px;" alt="logo" />`:`<span class="logo-mark">${a(T(z))}</span>`}
      <div class="brand">${a(f)}<small>${a(C)}</small></div>
    </div>
    <div class="right">
      <div class="pill">${a(e.agreement_number)}</div>
    </div>
  </div>

  <div class="running-footer">
    <span>${[J,Y].filter(Boolean).map(a).join(" &middot; ")}</span>
    <span class="conf">Confidential</span>
    <span class="pn"></span>
  </div>

  <!-- COVER -->
  <div class="cover">
    <div class="ribbon"></div>
    <div class="cover-inner">
      <div class="cover-head">
        ${h?`<img src="${h}" class="cover-logo-img" alt="logo" />`:`<span class="logo-mark">${a(T(z))}</span>`}
        <div class="name">${a(f)}<small>${a(H||"")}</small></div>
      </div>

      <div>
        <span class="cover-kicker">${a(e.agreement_type.replace(/_/g," "))}</span>
        <h1 class="cover-title">${a(e.title)}</h1>
        <div class="cover-subtitle">${a(C)}</div>
        <div class="cover-rule"></div>
      </div>

      <div class="cover-parties">
        <div class="grid">
          <div class="item">
            <div class="label">Agreement No.</div>
            <div class="val num">${a(e.agreement_number)}</div>
          </div>
          <div class="item">
            <div class="label">Effective Date</div>
            <div class="val">${a(_(e.effective_date)||"—")}</div>
          </div>
          <div class="item">
            <div class="label">Service Provider</div>
            <div class="val">${a(f)}</div>
          </div>
          <div class="item">
            <div class="label">Counterparty</div>
            <div class="val">${a(e.counterparty_legal_name||e.counterparty_name||"—")}</div>
          </div>
          ${e.contract_value?`
          <div class="item">
            <div class="label">Contract Value</div>
            <div class="val">${a(W(e.contract_value))}</div>
          </div>
          <div class="item">
            <div class="label">Currency</div>
            <div class="val">${a(e.currency||"INR")}</div>
          </div>`:""}
          ${e.start_date||e.end_date?`
          <div class="item">
            <div class="label">Term</div>
            <div class="val">${a(_(e.start_date)||"—")} &mdash; ${a(_(e.end_date)||"—")}</div>
          </div>`:""}
          ${j?`<div class="item"><div class="label">CIN</div><div class="val">${a(j)}</div></div>`:""}
          ${P?`<div class="item"><div class="label">GSTIN</div><div class="val">${a(P)}</div></div>`:""}
        </div>

        <div class="cover-foot">
          <span>Prepared by ${a(f)} &middot; ${new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})}</span>
          <span class="conf">Strictly Confidential</span>
        </div>
      </div>
    </div>
  </div>

  <!-- BODY -->
  <div class="doc-body">
    <div class="review-banner">
      <strong>Notice:</strong> This Agreement has been drafted using India-standard templates.
      Independent legal review is recommended prior to execution.
    </div>

    <div class="toc">
      <h3>Table of Contents</h3>
      <ol>
        ${D.map(t=>`<li>${a(t.section_title)}</li>`).join("")}
        ${y.length?"<li><strong>Annexures</strong></li>":""}
        <li><strong>Signatures</strong></li>
      </ol>
    </div>

    ${O}

    ${q}

    ${U}

    ${F}
  </div>

</body>
</html>`,p=document.createElement("iframe");p.style.position="fixed",p.style.top="-10000px",p.style.left="-10000px",p.style.width=`${c}mm`,p.style.height=`${v}mm`,p.style.border="0",document.body.appendChild(p);const b=p.contentDocument||p.contentWindow?.document;if(!b)throw new Error("Could not open print frame");b.open(),b.write(K),b.close(),setTimeout(()=>{p.contentWindow?.focus(),p.contentWindow?.print(),setTimeout(()=>document.body.removeChild(p),2e3)},900)}function _(n){if(!n)return"";try{return new Date(n).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"})}catch{return n}}function W(n){return n==null?"":"₹ "+Number(n).toLocaleString("en-IN")}function a(n){return(n||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function T(n){return(n||"?").split(/\s+/).filter(Boolean).slice(0,2).map(e=>e[0]?.toUpperCase()||"").join("")||"?"}function te(n){return(n||"Agreement").replace(/[^\w\-]+/g,"_").replace(/_+/g,"_").replace(/^_|_$/g,"").slice(0,120)}export{L as a,Z as b,ne as g,N as r};
