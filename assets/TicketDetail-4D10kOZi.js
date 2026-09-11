import{h as J,E as X,_ as ee}from"./docs-BLmEFGFN.js";import{r as w,j as e}from"./react-DgzVPHlG.js";import{M}from"./MainLayout-C-647BN1.js";import{u as se,b as te,s as b,D as ae,k as ie,l as ne,m as re,L as v,I as B,T as I,S as E,c as A,d as L,e as R,f as $,q as le,o as de,B as y,g as k,C as j}from"./index-BkQXJI3o.js";import{T as ce,a as oe,b as P,c as D}from"./tabs-CqWKKNvw.js";import{S as V}from"./separator-DHaxYTbI.js";import{T as H,P as O,S as z,g as me,h as F,b as pe,f as ue,e as xe,d as he,i as fe,j as ge}from"./useItsmTickets-BURcNfO1.js";import{u as U,a as q,b as Q}from"./query-C-S9MnH1.js";import{A as ve}from"./AiAssistPanel-DQtTEagy.js";import{A as _e}from"./AssignEngineersDialog-5Jq9_arc.js";import{L as W,d as Y,a7 as be,J as je,aV as ye,ay as Ne,bc as we,aq as ke,a8 as Se,ak as Ce,be as G,S as Te,U as $e,X as Pe,e as De,bZ as Ee,dg as Ae}from"./icons-DHCRLzJd.js";import{u as Le}from"./useItsmRole-DR1Ptbro.js";import{C as N,F as Z}from"./datefns-BMGbSpwj.js";import{a as Re,c as Oe}from"./router-H9nmct1-.js";import"./vendor-DRJqnUAU.js";import"./radix-DQ8KqE6v.js";import"./useSubscriptionEnforcement-y4DyoSnd.js";import"./NotificationBell-VxYz-Q-4.js";import"./dropdown-menu-DPhG4Aye.js";import"./use-mobile-CnruLxtc.js";import"./avatar-Cj1x-72C.js";import"./progress-B7NFFeda.js";import"./AIDisclaimer-ND1YOf9U.js";import"./alert-DvTUX9-p.js";import"./supabase-D7T7AM2t.js";import"./motion-Chhb0Q7W.js";import"./useTenantFilter-DrmaGrmX.js";import"./moduleNotifications-tISfEthH.js";import"./notificationEmail-M2I3CmU9.js";import"./sendEmail-fjm3Orkl.js";import"./itsmNotify-B33YxnEA.js";const qe=({ticket:s,open:d,onOpenChange:t})=>{const n=U(),{user:r}=se(),{toast:c}=te(),[a,o]=w.useState({subject:s.subject||"",description:s.description||"",priority:s.priority,end_user_id:s.end_user_id||"",company_admin_user_id:s.company_admin_user_id||"",is_locked:!!s.is_locked,locked_reason:s.locked_reason||""});w.useEffect(()=>{d&&o({subject:s.subject||"",description:s.description||"",priority:s.priority,end_user_id:s.end_user_id||"",company_admin_user_id:s.company_admin_user_id||"",is_locked:!!s.is_locked,locked_reason:s.locked_reason||""})},[d,s]);const{data:x=[],isLoading:f}=q({queryKey:["portal-company-members-for-ticket",s.company_id],enabled:d&&!!s.company_id,queryFn:async()=>{const{data:i,error:l}=await b.from("portal_company_members").select("portal_user_id, member_role, status").eq("company_id",s.company_id).eq("status","active");if(l)throw l;const p=Array.from(new Set((i||[]).map(S=>S.portal_user_id).filter(Boolean)));if(!p.length)return[];const{data:h}=await b.from("portal_users").select("id, full_name, email, role, is_active").in("id",p),C=Object.fromEntries((h||[]).map(S=>[S.id,S]));return(i||[]).map(S=>({...S,user:C[S.portal_user_id]})).filter(S=>S.user?.is_active!==!1)}}),u=x.filter(i=>i.member_role==="company_admin"||i.user?.role==="company_admin"),_=x,m=Q({mutationFn:async()=>{const i={subject:a.subject.trim(),description:a.description.trim()||null,priority:a.priority,end_user_id:a.end_user_id||null,company_admin_user_id:a.company_admin_user_id||null,is_locked:a.is_locked,locked_reason:a.is_locked&&a.locked_reason||null},l=!!a.is_locked!=!!s.is_locked;a.is_locked&&!s.is_locked?(i.locked_at=new Date().toISOString(),i.locked_by=r?.id):!a.is_locked&&s.is_locked&&(i.locked_at=null,i.locked_by=null);const{error:p}=await b.from("support_tickets").update(i).eq("id",s.id);if(p)throw p;if(l){const h=a.is_locked?"🔒 Ticket locked for end user":"🔓 Ticket unlocked for end user",C=a.is_locked&&a.locked_reason?` — Reason: ${a.locked_reason}`:"";await b.from("ticket_comments").insert({ticket_id:s.id,author_id:r?.id,content:`${h}${C}`,is_internal:!0})}},onSuccess:()=>{n.invalidateQueries({queryKey:["itsm-ticket",s.id]}),n.invalidateQueries({queryKey:["itsm-tickets"]}),n.invalidateQueries({queryKey:["ticket-comments",s.id]}),c({title:"Ticket updated"}),t(!1)},onError:i=>c({title:"Update failed",description:i.message,variant:"destructive"})});return e.jsx(ae,{open:d,onOpenChange:t,children:e.jsxs(ie,{className:"max-w-2xl max-h-[90vh] overflow-y-auto",children:[e.jsx(ne,{children:e.jsxs(re,{children:["Edit Ticket · ",s.ticket_number]})}),e.jsxs("div",{className:"space-y-4 py-2",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"Subject"}),e.jsx(B,{value:a.subject,onChange:i=>o({...a,subject:i.target.value})})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"Description"}),e.jsx(I,{rows:4,value:a.description,onChange:i=>o({...a,description:i.target.value})})]}),e.jsx("div",{className:"grid grid-cols-2 gap-3",children:e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"Priority"}),e.jsxs(E,{value:a.priority,onValueChange:i=>o({...a,priority:i}),children:[e.jsx(A,{children:e.jsx(L,{})}),e.jsx(R,{children:H.map(i=>e.jsx($,{value:i,children:O[i]},i))})]})]})}),s.company_id?e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-3",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"End User (Client)"}),e.jsxs(E,{value:a.end_user_id||"__none__",onValueChange:i=>o({...a,end_user_id:i==="__none__"?"":i}),disabled:f,children:[e.jsx(A,{children:e.jsx(L,{placeholder:f?"Loading…":"Select end user"})}),e.jsxs(R,{children:[e.jsx($,{value:"__none__",children:"— None —"}),_.map(i=>e.jsxs($,{value:i.portal_user_id,children:[i.user?.full_name||i.user?.email," ",i.user?.role==="company_admin"&&"(admin)"]},i.portal_user_id))]})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"Company Admin"}),e.jsxs(E,{value:a.company_admin_user_id||"__none__",onValueChange:i=>o({...a,company_admin_user_id:i==="__none__"?"":i}),disabled:f,children:[e.jsx(A,{children:e.jsx(L,{placeholder:f?"Loading…":"Select admin"})}),e.jsxs(R,{children:[e.jsx($,{value:"__none__",children:"— None —"}),u.length===0&&e.jsx("div",{className:"px-2 py-1.5 text-xs text-muted-foreground",children:"No company admins"}),u.map(i=>e.jsx($,{value:i.portal_user_id,children:i.user?.full_name||i.user?.email},i.portal_user_id))]})]})]})]}):e.jsx("div",{className:"rounded border bg-amber-50 text-amber-800 p-3 text-xs",children:"No company linked to this ticket — assign a company first to pick end user / admin."}),e.jsxs("div",{className:"rounded-lg border p-3 space-y-3 bg-muted/30",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{className:"space-y-0.5",children:[e.jsxs(v,{className:"flex items-center gap-2",children:[e.jsx(W,{className:"h-3.5 w-3.5"})," Lock ticket for end user"]}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"When locked, the client end user cannot edit or comment from the portal."})]}),e.jsx(le,{checked:a.is_locked,onCheckedChange:i=>o({...a,is_locked:i})})]}),a.is_locked&&e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{className:"text-xs",children:"Reason (shown to end user)"}),e.jsx(B,{placeholder:"e.g. Under engineer investigation",value:a.locked_reason,onChange:i=>o({...a,locked_reason:i.target.value})})]})]})]}),e.jsxs(de,{children:[e.jsx(y,{variant:"outline",onClick:()=>t(!1),children:"Cancel"}),e.jsxs(y,{onClick:()=>m.mutate(),disabled:m.isPending||!a.subject.trim(),children:[m.isPending&&e.jsx(Y,{className:"h-4 w-4 mr-1 animate-spin"}),"Save Changes"]})]})]})})},g=s=>(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),ze=s=>({open:{bg:"#dbeafe",text:"#1e40af"},assigned:{bg:"#e0e7ff",text:"#3730a3"},in_progress:{bg:"#fef3c7",text:"#92400e"},waiting_customer:{bg:"#f3e8ff",text:"#7c3aed"},on_hold:{bg:"#f3f4f6",text:"#4b5563"},resolved:{bg:"#dcfce7",text:"#166534"},closed:{bg:"#e2e8f0",text:"#334155"}})[s]||{bg:"#e2e8f0",text:"#334155"},Ie=s=>({low:{bg:"#f3f4f6",text:"#4b5563"},medium:{bg:"#dbeafe",text:"#1e40af"},high:{bg:"#fed7aa",text:"#c2410c"},critical:{bg:"#fecaca",text:"#991b1b"}})[s]||{bg:"#dbeafe",text:"#1e40af"},Me=s=>{const d=s.brandColor||"#1e40af",t="#0f172a",n=s.ticket,r=s.companyName||"Cybaem Nova Support",c=n.created_at?N(new Date(n.created_at),"dd MMMM yyyy, HH:mm"):"—",a=N(new Date,"dd MMM yyyy, HH:mm"),o=ze(n.status),x=Ie(n.priority),f=n.sla_breached||n.response_breached,u=n.client?.business_name||"—",_=n.contact_person_name||"—",m=n.contact_person_phone||"—",i=s.assignedEngineers&&s.assignedEngineers.length>0?s.assignedEngineers.join(", "):"Unassigned";return`<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', -apple-system, Arial, sans-serif; font-size: 11px; color: #1e293b; line-height: 1.5; width: 794px; background: #fff; }

  /* ===== HEADER ===== */
  .header { background: ${t}; padding: 26px 40px 22px; position: relative; overflow: hidden; }
  .header::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, ${d}, ${d}88, transparent); }
  .header-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
  .header-brand { display: flex; align-items: center; gap: 12px; }
  .header-logo { max-height: 40px; max-width: 120px; object-fit: contain; filter: brightness(10); }
  .header-company { font-size: 20px; font-weight: 800; color: #fff; letter-spacing: -0.3px; }
  .header-contact { font-size: 9px; color: #94a3b8; margin-top: 2px; }
  .header-meta { text-align: right; }
  .header-label { font-size: 8px; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 600; }
  .header-value { font-size: 12px; color: #e2e8f0; font-weight: 700; margin-top: 1px; font-family: monospace; }

  .header-title-row { display: flex; justify-content: space-between; align-items: flex-end; }
  .header-title { font-size: 18px; font-weight: 800; color: #fff; letter-spacing: 0.5px; }
  .header-subtitle { font-size: 11px; color: #94a3b8; margin-top: 3px; }
  .header-badges { display: flex; gap: 8px; align-items: flex-end; }
  .badge { padding: 4px 10px; border-radius: 4px; font-size: 9px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; display: inline-block; }

  /* ===== BODY ===== */
  .body { padding: 22px 40px 30px; }

  /* ===== SUMMARY STRIP ===== */
  .summary-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; margin-bottom: 20px; }
  .summary-item { padding: 10px 14px; border-right: 1px solid #e2e8f0; }
  .summary-item:last-child { border-right: none; }
  .summary-item:nth-child(odd) { background: #f8fafc; }
  .summary-label { font-size: 8px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; margin-bottom: 2px; }
  .summary-value { font-size: 11.5px; font-weight: 700; color: #0f172a; }

  /* ===== SECTIONS ===== */
  .section { margin-bottom: 18px; }
  .section-header { display: flex; align-items: center; gap: 0; margin-bottom: 8px; }
  .section-accent { width: 4px; height: 18px; background: ${d}; border-radius: 2px; margin-right: 10px; flex-shrink: 0; }
  .section-title { font-size: 11px; font-weight: 700; color: ${d}; text-transform: uppercase; letter-spacing: 0.8px; }

  /* ===== TABLE ===== */
  .data-table { width: 100%; border-collapse: collapse; font-size: 10.5px; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; }
  .data-table th { background: #f1f5f9; color: #475569; font-weight: 600; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; padding: 6px 12px; text-align: left; border-bottom: 2px solid #e2e8f0; }
  .data-table td { padding: 6px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; line-height: 1.4; }
  .data-table tr:nth-child(even) td { background: #fafbfc; }
  .data-table .label { color: #64748b; font-weight: 600; width: 150px; white-space: nowrap; }
  .data-table .value { color: #0f172a; }

  /* ===== CONTENT CARDS ===== */
  .content-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; font-size: 11px; white-space: pre-wrap; line-height: 1.6; color: #334155; }
  .content-card.highlighted { background: linear-gradient(135deg, ${d}08, ${d}04); border-color: ${d}30; border-left: 3px solid ${d}; }
  .content-card.success { background: #f0fdf4; border-color: #bbf7d040; border-left: 3px solid #22c55e; }

  /* ===== COMMENTS ===== */
  .comment-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; margin-bottom: 8px; }
  .comment-author { font-size: 10px; font-weight: 700; color: #0f172a; display: flex; justify-content: space-between; }
  .comment-date { font-size: 9px; color: #94a3b8; font-weight: 400; }
  .comment-body { font-size: 10.5px; color: #334155; margin-top: 4px; white-space: pre-wrap; }

  /* ===== FOOTER ===== */
  .footer { margin-top: 24px; padding: 12px 40px; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
  .footer-left { font-size: 8px; color: #94a3b8; }
  .footer-right { font-size: 8px; color: #94a3b8; text-align: right; }
  .footer-brand { color: ${d}; font-weight: 700; }
  .footer-conf { background: #fef3c7; color: #92400e; padding: 1px 6px; border-radius: 3px; font-size: 7px; font-weight: 700; letter-spacing: 0.5px; }
</style></head><body>

<!-- HEADER -->
<div class="header">
  <div class="header-top">
    <div class="header-brand">
      ${s.companyLogo?`<img src="${s.companyLogo}" class="header-logo" alt="Logo"/>`:""}
      <div>
        <div class="header-company">${g(r)}</div>
        <div class="header-contact">
          ${[s.companyAddress,s.companyPhone,s.companyEmail,s.companyWebsite].filter(Boolean).map(l=>g(l)).join(" &bull; ")}
        </div>
      </div>
    </div>
    <div class="header-meta">
      <div class="header-label">Ticket Reference</div>
      <div class="header-value">${g(n.ticket_number)}</div>
      <div style="margin-top: 6px;">
        <div class="header-label">Generated On</div>
        <div class="header-value" style="font-size:10px; font-weight:500;">${a}</div>
      </div>
    </div>
  </div>
  <div class="header-title-row">
    <div>
      <div class="header-title">Support Ticket Summary</div>
      <div class="header-subtitle">Subject: ${g(n.subject)}</div>
    </div>
    <div class="header-badges">
      <span class="badge" style="background:${o.bg}; color:${o.text};">${z[n.status]||n.status}</span>
      <span class="badge" style="background:${x.bg}; color:${x.text};">${O[n.priority]||n.priority}</span>
      ${f?'<span class="badge" style="background:#fecaca; color:#991b1b;">SLA BREACHED</span>':""}
    </div>
  </div>
</div>

<!-- BODY -->
<div class="body">

<!-- SUMMARY STRIP -->
<div class="summary-strip">
  <div class="summary-item">
    <div class="summary-label">Client</div>
    <div class="summary-value">${g(u)}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Contact Person</div>
    <div class="summary-value">${g(_)}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Assigned Engineers</div>
    <div class="summary-value">${g(i)}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Created Date</div>
    <div class="summary-value">${c}</div>
  </div>
</div>

<!-- TICKET OVERVIEW -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Ticket Information</span>
  </div>
  <table class="data-table">
    <tr><td class="label">Ticket Number</td><td class="value"><strong>${g(n.ticket_number)}</strong></td><td class="label">Status</td><td class="value"><span class="badge" style="background:${o.bg}; color:${o.text};">${z[n.status]||n.status}</span></td></tr>
    <tr><td class="label">Priority</td><td class="value"><span class="badge" style="background:${x.bg}; color:${x.text};">${O[n.priority]||n.priority}</span></td><td class="label">SLA Target</td><td class="value">${n.sla_hours} Hours ${f?"(Breached)":"(On Track)"}</td></tr>
    <tr><td class="label">Client / Company</td><td class="value">${g(u)}</td><td class="label">Contact Phone</td><td class="value">${g(m)}</td></tr>
    <tr><td class="label">Assigned Engineers</td><td class="value">${g(i)}</td><td class="label">Escalation Level</td><td class="value">${n.escalation_level>0?`Level ${n.escalation_level}`:"Standard"}</td></tr>
  </table>
</div>

<!-- DESCRIPTION -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Issue Description</span>
  </div>
  <div class="content-card highlighted">${g(n.description)||"No description provided."}</div>
</div>

<!-- RESOLUTION NOTES -->
${n.resolution_notes?`
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Resolution Notes</span>
  </div>
  <div class="content-card success">${g(n.resolution_notes)}</div>
</div>`:""}

<!-- RECENT COMMENTS -->
${s.comments&&s.comments.length>0?`
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Activity &amp; Comments (${s.comments.length})</span>
  </div>
  ${s.comments.slice(0,5).map(l=>`
    <div class="comment-item">
      <div class="comment-author">
        <span>${g(l.author_name||"System / User")} ${l.is_internal?'<span style="color:#7c3aed; font-size:8px; font-weight:600;">[INTERNAL]</span>':""}</span>
        <span class="comment-date">${l.created_at?N(new Date(l.created_at),"dd MMM yyyy, HH:mm"):""}</span>
      </div>
      <div class="comment-body">${g(l.content)}</div>
    </div>
  `).join("")}
</div>`:""}

</div><!-- end .body -->

<!-- FOOTER -->
<div class="footer">
  <div class="footer-left">
    <span class="footer-brand">${g(r)}</span> &bull; ITSM Ticket Documentation<br/>
    System-generated PDF report.
  </div>
  <div class="footer-right">
    <span class="footer-conf">CONFIDENTIAL</span><br/>
    Ticket ${g(n.ticket_number)} &bull; Generated: ${a}
  </div>
</div>

</body></html>`},Fe=async s=>{const d=Me(s),n=`Ticket_Report_${(s.ticket.ticket_number||"TICKET").replace(/[^a-zA-Z0-9-]/g,"_")}.pdf`,r=document.createElement("div");r.style.position="fixed",r.style.top="-10000px",r.style.left="-10000px",r.style.width="794px",r.style.background="#fff";const c=d.replace(/<!DOCTYPE html>[\s\S]*?<body>/,"").replace(/<\/body>[\s\S]*<\/html>/,""),a=d.match(/<style>([\s\S]*?)<\/style>/);if(a){const x=document.createElement("style");x.textContent=a[1],r.appendChild(x)}const o=document.createElement("div");o.innerHTML=c,r.appendChild(o),document.body.appendChild(r);try{await new Promise(C=>setTimeout(C,400));const x=await J(r,{scale:2,useCORS:!0,logging:!1,backgroundColor:"#ffffff",width:794,windowWidth:794}),f=x.toDataURL("image/png"),u=new X("p","mm","a4"),_=210,m=297,i=_,l=x.height*i/x.width;let p=l,h=0;for(u.addImage(f,"PNG",0,h,i,l),p-=m;p>0;)h-=m,u.addPage(),u.addImage(f,"PNG",0,h,i,l),p-=m;u.save(n)}finally{document.body.removeChild(r)}},Ss=()=>{const{id:s}=Re(),d=Oe(),{data:t,isLoading:n}=me(s),{data:r=[]}=F(s),c=pe(),[a,o]=w.useState(!1),[x,f]=w.useState(!1),u=async()=>{if(t){f(!0);try{await Fe({ticket:t,companyName:"Cybaem Nova Support",comments:(r||[]).map(m=>({author_name:m.author?.full_name||"Support Staff",content:m.content,created_at:m.created_at,is_internal:m.is_internal}))})}catch(m){console.error("Failed to generate PDF",m)}finally{f(!1)}}};if(n)return e.jsx(M,{children:e.jsx("div",{className:"p-6 text-muted-foreground",children:"Loading…"})});if(!t)return e.jsx(M,{children:e.jsx("div",{className:"p-6",children:"Ticket not found."})});const _=t.sla_breached||t.response_breached;return e.jsx(M,{children:e.jsxs("div",{className:"space-y-4",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsxs(y,{variant:"ghost",size:"sm",onClick:()=>d("/itsm/support/tickets"),children:[e.jsx(be,{className:"h-4 w-4 mr-1"})," Back"]}),e.jsxs("div",{className:"flex-1",children:[e.jsxs("div",{className:"flex items-center gap-2 flex-wrap",children:[e.jsx("span",{className:"font-mono text-xs text-muted-foreground",children:t.ticket_number}),e.jsx(k,{variant:"outline",className:ue[t.status],children:z[t.status]}),e.jsx(k,{variant:"outline",className:xe[t.priority],children:O[t.priority]}),_&&e.jsxs(k,{variant:"destructive",className:"gap-1",children:[e.jsx(je,{className:"h-3 w-3"}),"SLA Breached"]}),t.escalation_level>0&&e.jsxs(k,{variant:"outline",children:["Escalated L",t.escalation_level]}),t.is_locked&&e.jsxs(k,{variant:"outline",className:"gap-1 border-amber-500 text-amber-700 bg-amber-50",children:[e.jsx(W,{className:"h-3 w-3"})," Locked for client"]})]}),e.jsx("h1",{className:"text-2xl font-bold tracking-tight mt-1",children:t.subject})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs(y,{variant:"outline",size:"sm",onClick:u,disabled:x,children:[x?e.jsx(Y,{className:"h-4 w-4 mr-1 animate-spin"}):e.jsx(ye,{className:"h-4 w-4 mr-1"}),"Download PDF"]}),e.jsxs(y,{variant:"outline",size:"sm",onClick:()=>o(!0),children:[e.jsx(Ne,{className:"h-4 w-4 mr-1"})," Edit"]})]})]}),e.jsx(qe,{ticket:t,open:a,onOpenChange:o}),e.jsxs("div",{className:"grid grid-cols-1 lg:grid-cols-3 gap-4",children:[e.jsxs("div",{className:"lg:col-span-2 space-y-4",children:[e.jsxs(ce,{defaultValue:"overview",children:[e.jsxs(oe,{className:"grid grid-cols-7 w-full",children:[e.jsxs(P,{value:"overview",children:[e.jsx(we,{className:"h-3.5 w-3.5 mr-1"}),"Overview"]}),e.jsx(P,{value:"timeline",children:"Timeline"}),e.jsxs(P,{value:"comments",children:[e.jsx(ke,{className:"h-3.5 w-3.5 mr-1"}),"Comments"]}),e.jsxs(P,{value:"attachments",children:[e.jsx(Se,{className:"h-3.5 w-3.5 mr-1"}),"Files"]}),e.jsxs(P,{value:"assets",children:[e.jsx(Ce,{className:"h-3.5 w-3.5 mr-1"}),"Assets"]}),e.jsxs(P,{value:"visits",children:[e.jsx(G,{className:"h-3.5 w-3.5 mr-1"}),"Visits"]}),e.jsxs(P,{value:"sla",children:[e.jsx(Te,{className:"h-3.5 w-3.5 mr-1"}),"SLA"]})]}),e.jsx(D,{value:"overview",className:"mt-4",children:e.jsxs(j,{className:"p-4 space-y-3",children:[e.jsxs("div",{children:[e.jsx(v,{className:"text-xs text-muted-foreground",children:"Description"}),e.jsx("p",{className:"mt-1 text-sm whitespace-pre-wrap",children:t.description||e.jsx("em",{className:"text-muted-foreground",children:"No description provided"})})]}),t.resolution_notes&&e.jsxs(e.Fragment,{children:[e.jsx(V,{}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs text-muted-foreground",children:"Resolution Notes"}),e.jsx("p",{className:"mt-1 text-sm whitespace-pre-wrap",children:t.resolution_notes})]})]})]})}),e.jsx(D,{value:"timeline",className:"mt-4",children:e.jsx(Be,{ticketId:t.id,createdAt:t.created_at})}),e.jsx(D,{value:"comments",className:"mt-4",children:e.jsx(Ke,{ticketId:t.id})}),e.jsx(D,{value:"attachments",className:"mt-4",children:e.jsx(Ve,{ticketId:t.id})}),e.jsx(D,{value:"assets",className:"mt-4",children:e.jsx(He,{ticketId:t.id,primaryAssetId:t.asset_id})}),e.jsx(D,{value:"visits",className:"mt-4",children:e.jsx(Qe,{ticketId:t.id,clientId:t.client_id,tenantId:t.tenant_id})}),e.jsx(D,{value:"sla",className:"mt-4",children:e.jsx(We,{ticket:t})})]}),t.status==="resolved"||t.status==="closed"?null:e.jsxs(j,{className:"p-4 space-y-3",children:[e.jsx(v,{className:"text-sm font-semibold",children:"Resolve / Update Ticket"}),e.jsx(I,{rows:3,placeholder:"Resolution notes (required to mark as resolved)",defaultValue:t.resolution_notes||"",onBlur:m=>{m.target.value!==(t.resolution_notes||"")&&c.mutate({id:t.id,resolution_notes:m.target.value})}}),e.jsxs("div",{className:"flex gap-2",children:[e.jsx(y,{size:"sm",variant:"outline",onClick:()=>c.mutate({id:t.id,status:"resolved"}),children:"Mark Resolved"}),e.jsx(y,{size:"sm",variant:"outline",onClick:()=>c.mutate({id:t.id,status:"in_progress"}),children:"Mark In Progress"})]})]})]}),e.jsxs("div",{className:"space-y-4",children:[e.jsxs(j,{className:"p-4 space-y-3",children:[e.jsx("div",{className:"text-sm font-semibold",children:"Properties"}),e.jsx(T,{label:"Status",children:e.jsxs(E,{value:t.status,onValueChange:m=>c.mutate({id:t.id,status:m}),children:[e.jsx(A,{className:"h-8 text-xs",children:e.jsx(L,{})}),e.jsx(R,{children:he.map(m=>e.jsx($,{value:m,children:z[m]},m))})]})}),e.jsx(T,{label:"Priority",children:e.jsxs(E,{value:t.priority,onValueChange:m=>c.mutate({id:t.id,priority:m}),children:[e.jsx(A,{className:"h-8 text-xs",children:e.jsx(L,{})}),e.jsx(R,{children:H.map(m=>e.jsx($,{value:m,children:O[m]},m))})]})}),e.jsx(T,{label:"Client",children:e.jsx("div",{className:"text-sm",children:t.client?.business_name||"—"})}),e.jsx(T,{label:"Contact",children:e.jsxs("div",{className:"text-sm",children:[t.contact_person_name||"—",t.contact_person_phone&&e.jsx("div",{className:"text-xs text-muted-foreground",children:t.contact_person_phone})]})}),e.jsx(T,{label:"Source",children:e.jsx("div",{className:"text-sm capitalize",children:t.source})}),e.jsx(T,{label:"Created",children:e.jsx("div",{className:"text-xs",children:N(new Date(t.created_at),"PPp")})}),t.due_date&&e.jsx(T,{label:"Due",children:e.jsx("div",{className:"text-xs",children:N(new Date(t.due_date),"PPp")})}),t.resolved_at&&e.jsx(T,{label:"Resolved",children:e.jsx("div",{className:"text-xs",children:N(new Date(t.resolved_at),"PPp")})})]}),e.jsx(Ue,{ticketId:t.id}),e.jsx(ve,{subject:t.subject,description:t.description||"",context:`Status:${t.status} Priority:${t.priority} Client:${t.client?.business_name||""}`,modes:["categorize","resolve","kb_suggest"]})]})]})]})})},T=({label:s,children:d})=>e.jsxs("div",{className:"space-y-1",children:[e.jsx(v,{className:"text-[10px] uppercase tracking-wide text-muted-foreground",children:s}),d]}),Ue=({ticketId:s})=>{const[d,t]=w.useState(!1),n=U(),{isSuperAdmin:r,isItManager:c,isTeamLead:a}=Le(),o=r||c||a,{data:x=[]}=q({queryKey:["support_ticket_assignees-all",s],queryFn:async()=>{const{data:u,error:_}=await b.from("support_ticket_assignees").select("id, user_id").eq("ticket_id",s);if(_)throw _;const m=u||[],i=Array.from(new Set(m.map(h=>h.user_id).filter(Boolean)));if(!i.length)return[];const{data:l}=await b.from("profiles").select("id, full_name, email").in("id",i),p=Object.fromEntries((l||[]).map(h=>[h.id,h]));return m.map(h=>({...h,profiles:p[h.user_id]||null}))}}),f=Q({mutationFn:async u=>{const{error:_}=await b.from("support_ticket_assignees").delete().eq("id",u);if(_)throw _;const{data:m}=await b.from("support_ticket_assignees").select("user_id").eq("ticket_id",s),i=m&&m.length>0?m[0].user_id:null,l={assigned_to:i,updated_at:new Date().toISOString()};i||(l.status="open"),await b.from("support_tickets").update(l).eq("id",s)},onSuccess:()=>{n.invalidateQueries({queryKey:["support_ticket_assignees-all",s]}),n.invalidateQueries({queryKey:["itsm-ticket",s]}),n.invalidateQueries({queryKey:["itsm-tickets"]}),n.invalidateQueries({queryKey:["support_tickets"]})}});return e.jsxs(j,{className:"p-4 space-y-3",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{className:"text-sm font-semibold flex items-center gap-2",children:[e.jsx($e,{className:"h-4 w-4"})," Assigned Engineers"]}),o&&e.jsx(y,{size:"sm",variant:"outline",onClick:()=>t(!0),children:"Assign"})]}),x.length===0?e.jsx("p",{className:"text-xs text-muted-foreground",children:o?"No engineers assigned yet.":"No engineers assigned."}):e.jsx("div",{className:"space-y-1.5",children:x.map(u=>e.jsxs("div",{className:"flex items-center justify-between gap-2 text-sm bg-muted/40 rounded px-2 py-1",children:[e.jsxs("div",{className:"min-w-0 flex-1",children:[e.jsx("p",{className:"truncate",children:u.profiles?.full_name||"Unnamed"}),u.profiles?.email&&!u.profiles.email.endsWith(".local")&&e.jsx("p",{className:"text-[10px] text-muted-foreground truncate",children:u.profiles.email})]}),o&&e.jsx("button",{onClick:()=>f.mutate(u.id),className:"text-muted-foreground hover:text-destructive",title:"Remove",children:e.jsx(Pe,{className:"h-3.5 w-3.5"})})]},u.id))}),o&&e.jsx(_e,{ticketId:s,open:d,onOpenChange:t,table:"support_ticket_assignees",parentTable:"support_tickets"})]})},Be=({ticketId:s,createdAt:d})=>{const{data:t=[]}=F(s),n=[{ts:d,label:"Ticket created"},...t.map(r=>({ts:r.created_at,label:r.is_internal?"Internal note added":"Comment posted"}))].sort((r,c)=>new Date(r.ts).getTime()-new Date(c.ts).getTime());return e.jsx(j,{className:"p-4",children:e.jsx("div",{className:"space-y-3",children:n.map((r,c)=>e.jsxs("div",{className:"flex gap-3 text-sm",children:[e.jsx("div",{className:"w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0"}),e.jsxs("div",{className:"flex-1",children:[e.jsx("div",{children:r.label}),e.jsxs("div",{className:"text-xs text-muted-foreground",children:[N(new Date(r.ts),"PPp")," · ",Z(new Date(r.ts),{addSuffix:!0})]})]})]},c))})})},Ke=({ticketId:s})=>{const{data:d=[],add:t}=F(s),[n,r]=w.useState(""),[c,a]=w.useState(!1);return e.jsxs("div",{className:"space-y-3",children:[e.jsxs(j,{className:"p-3 space-y-2",children:[e.jsx(I,{rows:3,placeholder:"Write a comment...",value:n,onChange:o=>r(o.target.value)}),e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("label",{className:"flex items-center gap-2 text-xs",children:[e.jsx("input",{type:"checkbox",checked:c,onChange:o=>a(o.target.checked)}),"Internal note (hidden from client)"]}),e.jsxs(y,{size:"sm",disabled:!n.trim()||t.isPending,onClick:async()=>{await t.mutateAsync({content:n,isInternal:c}),r("")},children:[e.jsx(De,{className:"h-3.5 w-3.5 mr-1"}),"Post"]})]})]}),e.jsx("div",{className:"space-y-2",children:d.length===0?e.jsx("div",{className:"text-sm text-muted-foreground text-center py-6",children:"No comments yet"}):d.map(o=>e.jsxs(j,{className:`p-3 ${o.is_internal?"bg-amber-50 border-amber-200":""}`,children:[e.jsxs("div",{className:"flex items-center justify-between text-xs text-muted-foreground mb-1",children:[e.jsx("span",{children:o.is_internal?"Internal note":"Comment"}),e.jsx("span",{children:N(new Date(o.created_at),"PPp")})]}),e.jsx("p",{className:"text-sm whitespace-pre-wrap",children:o.content})]},o.id))})]})},Ve=({ticketId:s})=>{const{data:d=[],upload:t}=fe(s),n=w.useRef(null);return e.jsxs("div",{className:"space-y-3",children:[e.jsxs(j,{className:"p-4 border-dashed flex items-center justify-center gap-3",children:[e.jsx("input",{ref:n,type:"file",className:"hidden",onChange:r=>{const c=r.target.files?.[0];c&&t.mutate(c),r.currentTarget.value=""}}),e.jsxs(y,{variant:"outline",onClick:()=>n.current?.click(),disabled:t.isPending,children:[e.jsx(Ee,{className:"h-4 w-4 mr-2"}),"Upload File"]})]}),e.jsx("div",{className:"space-y-2",children:d.length===0?e.jsx("div",{className:"text-sm text-muted-foreground text-center py-6",children:"No attachments"}):d.map(r=>e.jsxs(j,{className:"p-3 flex items-center gap-3",children:[e.jsx(Ae,{className:"h-5 w-5 text-muted-foreground"}),e.jsxs("div",{className:"flex-1 min-w-0",children:[e.jsx("div",{className:"text-sm truncate",children:r.file_name}),e.jsxs("div",{className:"text-xs text-muted-foreground",children:[(r.file_size/1024).toFixed(1)," KB · ",N(new Date(r.created_at),"PP")]})]})]},r.id))})]})},He=({ticketId:s,primaryAssetId:d})=>{const{data:t=[]}=ge(s),{data:n}=q({queryKey:["itsm-primary-asset",d],queryFn:async()=>{if(!d)return null;const{data:c}=await b.from("assets").select("id, name, asset_tag, category, status, serial_number").eq("id",d).maybeSingle();return c},enabled:!!d}),r=[...n?[{asset:n,isPrimary:!0}]:[],...t.filter(c=>c.asset?.id!==d).map(c=>({asset:c.asset,isPrimary:!1}))];return e.jsx("div",{className:"space-y-2",children:r.length===0?e.jsx(j,{className:"p-6 text-center text-sm text-muted-foreground",children:"No assets linked"}):r.map(({asset:c,isPrimary:a})=>e.jsx(j,{className:"p-3 flex items-center justify-between",children:e.jsxs("div",{children:[e.jsxs("div",{className:"font-medium text-sm",children:[c.name," ",a&&e.jsx(k,{variant:"secondary",className:"ml-2 text-[10px]",children:"Primary"})]}),e.jsxs("div",{className:"text-xs text-muted-foreground",children:[c.asset_tag," · ",c.category," · ",c.status]})]})},c.id))})},Qe=({ticketId:s,clientId:d,tenantId:t})=>{const n=U(),[r,c]=w.useState(!1),[a,o]=w.useState({visit_date:N(new Date,"yyyy-MM-dd"),scheduled_time:"10:00",location:"",assigned_user_id:"",notes:""}),[x,f]=w.useState(!1),{data:u=[],refetch:_}=q({queryKey:["ticket-visits",s],queryFn:async()=>{const{data:l,error:p}=await b.from("visit_links").select("id, visit_id, visit:field_service_visits(id, visit_date, scheduled_time, status, location, assigned_user_id, report_notes, profiles:assigned_user_id(full_name))").eq("linked_module","support_tickets").eq("linked_record_id",s);if(p)throw p;return l||[]}}),{data:m=[]}=q({queryKey:["tenant-engineers",t,r],queryFn:async()=>{const{data:l}=await b.from("profiles").select("id, full_name, email").eq("tenant_id",t).order("full_name"),{filterActiveUsers:p}=await ee(async()=>{const{filterActiveUsers:h}=await import("./filterDeletedUsers-BxE3mGCZ.js");return{filterActiveUsers:h}},[]);return p(l)},enabled:r}),i=async()=>{if(a.visit_date){f(!0);try{const l=a.scheduled_time?new Date(`${a.visit_date}T${a.scheduled_time}`).toISOString():null,{data:p,error:h}=await b.from("field_service_visits").insert({tenant_id:t,client_id:d,visit_date:a.visit_date,scheduled_time:l,location:a.location||null,assigned_user_id:a.assigned_user_id||null,report_notes:a.notes||null,status:"scheduled"}).select().single();if(h)throw h;const{error:C}=await b.from("visit_links").insert({tenant_id:t,visit_id:p.id,linked_module:"support_tickets",linked_record_id:s,link_type:"related"});if(C)throw C;c(!1),o({visit_date:N(new Date,"yyyy-MM-dd"),scheduled_time:"10:00",location:"",assigned_user_id:"",notes:""}),n.invalidateQueries({queryKey:["ticket-visits",s]})}catch(l){alert(l.message)}finally{f(!1)}}};return e.jsxs(j,{className:"p-4 space-y-3",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{className:"text-sm font-semibold flex items-center gap-2",children:[e.jsx(G,{className:"h-4 w-4"})," Site Visits"]}),e.jsx(y,{size:"sm",onClick:()=>c(!0),children:"+ Schedule Visit"})]}),u.length===0?e.jsx("p",{className:"text-sm text-muted-foreground text-center py-6",children:"No site visits scheduled yet."}):e.jsx("div",{className:"space-y-2",children:u.map(l=>{const p=l.visit;return p?e.jsxs("div",{className:"border rounded p-3 text-sm",children:[e.jsxs("div",{className:"flex items-center justify-between mb-1",children:[e.jsx("div",{className:"font-medium",children:N(new Date(p.scheduled_time||p.visit_date),"PPp")}),e.jsx(k,{variant:"outline",className:"capitalize",children:p.status?.replace("_"," ")})]}),p.location&&e.jsxs("div",{className:"text-xs text-muted-foreground",children:["📍 ",p.location]}),p.profiles?.full_name&&e.jsxs("div",{className:"text-xs text-muted-foreground",children:["👤 ",p.profiles.full_name]}),p.report_notes&&e.jsx("div",{className:"text-xs mt-1 text-muted-foreground",children:p.report_notes})]},l.id):null})}),r&&e.jsx("div",{className:"fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4",onClick:()=>!x&&c(!1),children:e.jsxs(j,{className:"w-full max-w-md p-5 space-y-3",onClick:l=>l.stopPropagation(),children:[e.jsx("div",{className:"text-base font-semibold",children:"Schedule Site Visit"}),e.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Date *"}),e.jsx("input",{type:"date",className:"w-full border rounded h-9 px-2 text-sm",value:a.visit_date,onChange:l=>o(p=>({...p,visit_date:l.target.value}))})]}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Time"}),e.jsx("input",{type:"time",className:"w-full border rounded h-9 px-2 text-sm",value:a.scheduled_time,onChange:l=>o(p=>({...p,scheduled_time:l.target.value}))})]})]}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Location"}),e.jsx("input",{className:"w-full border rounded h-9 px-2 text-sm",placeholder:"Client office address",value:a.location,onChange:l=>o(p=>({...p,location:l.target.value}))})]}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Assign Engineer"}),e.jsxs(E,{value:a.assigned_user_id,onValueChange:l=>o(p=>({...p,assigned_user_id:l})),children:[e.jsx(A,{className:"h-9 text-sm",children:e.jsx(L,{placeholder:"Select engineer"})}),e.jsx(R,{children:m.map(l=>e.jsx($,{value:l.id,children:l.full_name},l.id))})]})]}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Notes"}),e.jsx(I,{rows:2,placeholder:"Purpose of visit...",value:a.notes,onChange:l=>o(p=>({...p,notes:l.target.value}))})]}),e.jsxs("div",{className:"flex justify-end gap-2 pt-2",children:[e.jsx(y,{variant:"outline",onClick:()=>c(!1),disabled:x,children:"Cancel"}),e.jsx(y,{onClick:i,disabled:x||!a.visit_date,children:x?"Scheduling...":"Schedule"})]})]})})]})},We=({ticket:s})=>{const d=new Date(s.created_at),t=new Date(d.getTime()+(s.response_sla_hours||4)*36e5),n=s.sla_deadline?new Date(s.sla_deadline):new Date(d.getTime()+(s.sla_hours||24)*36e5);return e.jsxs(j,{className:"p-4 space-y-4",children:[e.jsx(K,{label:"Response SLA",deadline:t,hours:s.response_sla_hours,breached:s.response_breached,achievedAt:s.first_response_at}),e.jsx(V,{}),e.jsx(K,{label:"Resolution SLA",deadline:n,hours:s.sla_hours,breached:s.sla_breached,achievedAt:s.resolved_at})]})},K=({label:s,deadline:d,hours:t,breached:n,achievedAt:r})=>e.jsxs("div",{className:"space-y-1",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsx("span",{className:"text-sm font-medium",children:s}),r?e.jsx(k,{className:"bg-emerald-500/10 text-emerald-700 border-emerald-200",variant:"outline",children:"Met"}):n?e.jsx(k,{variant:"destructive",children:"Breached"}):e.jsx(k,{variant:"outline",children:Z(d,{addSuffix:!0})})]}),e.jsxs("div",{className:"text-xs text-muted-foreground",children:[t,"h target · deadline ",N(d,"PPp")]})]});export{Ss as default};
