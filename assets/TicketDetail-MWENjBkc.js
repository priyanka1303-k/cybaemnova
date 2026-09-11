import{h as J,E as X,_ as ee}from"./docs-BLmEFGFN.js";import{r as w,j as e}from"./react-DgzVPHlG.js";import{M as q}from"./MainLayout-COgzydeb.js";import{u as se,b as te,s as N,D as ae,k as ie,l as ne,m as re,L as v,I as B,T as M,S as D,c as A,d as L,e as R,f as $,q as le,o as de,B as j,g as k,C as b}from"./index-BGPROjLF.js";import{T as ce,a as oe,b as P,c as E}from"./tabs-DFQ-ii3n.js";import{S as H}from"./separator-Bu3Nrw_4.js";import{T as K,P as I,S as z,g as me,h as F,b as pe,f as ue,e as xe,d as he,i as fe,j as ge}from"./useItsmTickets-DFoq0caL.js";import{u as U,a as O,b as W}from"./query-C-S9MnH1.js";import{A as ve}from"./AiAssistPanel-CnjLO-zp.js";import{A as _e}from"./AssignEngineersDialog-l3BfKmD5.js";import{L as Y,d as Q,a7 as be,J as je,aV as ye,ay as Ne,bc as we,aq as ke,a8 as Ce,ak as Se,be as G,S as Te,U as $e,X as Pe,e as Ee,bZ as De,dg as Ae}from"./icons-DHCRLzJd.js";import{u as Le}from"./useItsmRole-BFTfN2Be.js";import{C as y,F as Z}from"./datefns-BMGbSpwj.js";import{a as Re,c as Ie}from"./router-H9nmct1-.js";import"./vendor-DRJqnUAU.js";import"./radix-DQ8KqE6v.js";import"./useSubscriptionEnforcement-CrpxRJ2I.js";import"./NotificationBell-CdAPU8Ph.js";import"./dropdown-menu-B2Y8lQf7.js";import"./use-mobile-JWaHgyaz.js";import"./avatar-ApiKONbK.js";import"./progress-N61u_YOo.js";import"./AIDisclaimer-DbdUHly5.js";import"./alert-Kczdki_I.js";import"./supabase-D7T7AM2t.js";import"./motion-Chhb0Q7W.js";import"./useTenantFilter-D6ij3rtT.js";import"./moduleNotifications-BBE2Htab.js";import"./notificationEmail-Nqphe8OA.js";import"./sendEmail-Dc6mM0-W.js";import"./itsmNotify-DTeM_Ari.js";const Oe=({ticket:s,open:l,onOpenChange:t})=>{const n=U(),{user:r}=se(),{toast:c}=te(),[a,o]=w.useState({subject:s.subject||"",description:s.description||"",priority:s.priority,end_user_id:s.end_user_id||"",company_admin_user_id:s.company_admin_user_id||"",is_locked:!!s.is_locked,locked_reason:s.locked_reason||""});w.useEffect(()=>{l&&o({subject:s.subject||"",description:s.description||"",priority:s.priority,end_user_id:s.end_user_id||"",company_admin_user_id:s.company_admin_user_id||"",is_locked:!!s.is_locked,locked_reason:s.locked_reason||""})},[l,s]);const{data:x=[],isLoading:f}=O({queryKey:["portal-company-members-for-ticket",s.company_id],enabled:l&&!!s.company_id,queryFn:async()=>{const{data:i,error:d}=await N.from("portal_company_members").select("portal_user_id, member_role, status").eq("company_id",s.company_id).eq("status","active");if(d)throw d;const m=Array.from(new Set((i||[]).map(C=>C.portal_user_id).filter(Boolean)));if(!m.length)return[];const{data:h}=await N.from("portal_users").select("id, full_name, email, role, is_active").in("id",m),S=Object.fromEntries((h||[]).map(C=>[C.id,C]));return(i||[]).map(C=>({...C,user:S[C.portal_user_id]})).filter(C=>C.user?.is_active!==!1)}}),u=x.filter(i=>i.member_role==="company_admin"||i.user?.role==="company_admin"),_=x,p=W({mutationFn:async()=>{const i={subject:a.subject.trim(),description:a.description.trim()||null,priority:a.priority,end_user_id:a.end_user_id||null,company_admin_user_id:a.company_admin_user_id||null,is_locked:a.is_locked,locked_reason:a.is_locked&&a.locked_reason||null},d=!!a.is_locked!=!!s.is_locked;a.is_locked&&!s.is_locked?(i.locked_at=new Date().toISOString(),i.locked_by=r?.id):!a.is_locked&&s.is_locked&&(i.locked_at=null,i.locked_by=null);const{error:m}=await N.from("support_tickets").update(i).eq("id",s.id);if(m)throw m;if(d){const h=a.is_locked?"🔒 Ticket locked for end user":"🔓 Ticket unlocked for end user",S=a.is_locked&&a.locked_reason?` — Reason: ${a.locked_reason}`:"";await N.from("ticket_comments").insert({ticket_id:s.id,author_id:r?.id,content:`${h}${S}`,is_internal:!0})}},onSuccess:()=>{n.invalidateQueries({queryKey:["itsm-ticket",s.id]}),n.invalidateQueries({queryKey:["itsm-tickets"]}),n.invalidateQueries({queryKey:["ticket-comments",s.id]}),c({title:"Ticket updated"}),t(!1)},onError:i=>c({title:"Update failed",description:i.message,variant:"destructive"})});return e.jsx(ae,{open:l,onOpenChange:t,children:e.jsxs(ie,{className:"max-w-2xl max-h-[90vh] overflow-y-auto",children:[e.jsx(ne,{children:e.jsxs(re,{children:["Edit Ticket · ",s.ticket_number]})}),e.jsxs("div",{className:"space-y-4 py-2",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"Subject"}),e.jsx(B,{value:a.subject,onChange:i=>o({...a,subject:i.target.value})})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"Description"}),e.jsx(M,{rows:4,value:a.description,onChange:i=>o({...a,description:i.target.value})})]}),e.jsx("div",{className:"grid grid-cols-2 gap-3",children:e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"Priority"}),e.jsxs(D,{value:a.priority,onValueChange:i=>o({...a,priority:i}),children:[e.jsx(A,{children:e.jsx(L,{})}),e.jsx(R,{children:K.map(i=>e.jsx($,{value:i,children:I[i]},i))})]})]})}),s.company_id?e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-3",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"End User (Client)"}),e.jsxs(D,{value:a.end_user_id||"__none__",onValueChange:i=>o({...a,end_user_id:i==="__none__"?"":i}),disabled:f,children:[e.jsx(A,{children:e.jsx(L,{placeholder:f?"Loading…":"Select end user"})}),e.jsxs(R,{children:[e.jsx($,{value:"__none__",children:"— None —"}),_.map(i=>e.jsxs($,{value:i.portal_user_id,children:[i.user?.full_name||i.user?.email," ",i.user?.role==="company_admin"&&"(admin)"]},i.portal_user_id))]})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{children:"Company Admin"}),e.jsxs(D,{value:a.company_admin_user_id||"__none__",onValueChange:i=>o({...a,company_admin_user_id:i==="__none__"?"":i}),disabled:f,children:[e.jsx(A,{children:e.jsx(L,{placeholder:f?"Loading…":"Select admin"})}),e.jsxs(R,{children:[e.jsx($,{value:"__none__",children:"— None —"}),u.length===0&&e.jsx("div",{className:"px-2 py-1.5 text-xs text-muted-foreground",children:"No company admins"}),u.map(i=>e.jsx($,{value:i.portal_user_id,children:i.user?.full_name||i.user?.email},i.portal_user_id))]})]})]})]}):e.jsx("div",{className:"rounded border bg-amber-50 text-amber-800 p-3 text-xs",children:"No company linked to this ticket — assign a company first to pick end user / admin."}),e.jsxs("div",{className:"rounded-lg border p-3 space-y-3 bg-muted/30",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{className:"space-y-0.5",children:[e.jsxs(v,{className:"flex items-center gap-2",children:[e.jsx(Y,{className:"h-3.5 w-3.5"})," Lock ticket for end user"]}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"When locked, the client end user cannot edit or comment from the portal."})]}),e.jsx(le,{checked:a.is_locked,onCheckedChange:i=>o({...a,is_locked:i})})]}),a.is_locked&&e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(v,{className:"text-xs",children:"Reason (shown to end user)"}),e.jsx(B,{placeholder:"e.g. Under engineer investigation",value:a.locked_reason,onChange:i=>o({...a,locked_reason:i.target.value})})]})]})]}),e.jsxs(de,{children:[e.jsx(j,{variant:"outline",onClick:()=>t(!1),children:"Cancel"}),e.jsxs(j,{onClick:()=>p.mutate(),disabled:p.isPending||!a.subject.trim(),children:[p.isPending&&e.jsx(Q,{className:"h-4 w-4 mr-1 animate-spin"}),"Save Changes"]})]})]})})},g=s=>(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),ze=s=>({open:{bg:"#dbeafe",text:"#1e40af"},assigned:{bg:"#e0e7ff",text:"#3730a3"},in_progress:{bg:"#fef3c7",text:"#92400e"},waiting_customer:{bg:"#f3e8ff",text:"#7c3aed"},on_hold:{bg:"#f3f4f6",text:"#4b5563"},resolved:{bg:"#dcfce7",text:"#166534"},closed:{bg:"#e2e8f0",text:"#334155"}})[s]||{bg:"#e2e8f0",text:"#334155"},Me=s=>({low:{bg:"#f3f4f6",text:"#4b5563"},medium:{bg:"#dbeafe",text:"#1e40af"},high:{bg:"#fed7aa",text:"#c2410c"},critical:{bg:"#fecaca",text:"#991b1b"}})[s]||{bg:"#dbeafe",text:"#1e40af"},qe=s=>{const l=s.brandColor||"#1e40af",t="#0f172a",n=s.ticket,r=s.companyName||"Cybaem Nova Support",c=n.created_at?y(new Date(n.created_at),"dd MMMM yyyy, HH:mm"):"—",a=y(new Date,"dd MMM yyyy, HH:mm"),o=ze(n.status),x=Me(n.priority),f=n.sla_breached||n.response_breached,u=n.client?.business_name||"—",_=n.contact_person_name||"—",p=n.contact_person_phone||"—",i=s.assignedEngineers&&s.assignedEngineers.length>0?s.assignedEngineers.join(", "):"Unassigned";return`<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', -apple-system, Arial, sans-serif; font-size: 11px; color: #1e293b; line-height: 1.5; width: 794px; background: #fff; }

  /* ===== HEADER ===== */
  .header { background: ${t}; padding: 26px 40px 22px; position: relative; overflow: hidden; }
  .header::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, ${l}, ${l}88, transparent); }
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
  .section-accent { width: 4px; height: 18px; background: ${l}; border-radius: 2px; margin-right: 10px; flex-shrink: 0; }
  .section-title { font-size: 11px; font-weight: 700; color: ${l}; text-transform: uppercase; letter-spacing: 0.8px; }

  /* ===== TABLE ===== */
  .data-table { width: 100%; border-collapse: collapse; font-size: 10.5px; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; }
  .data-table th { background: #f1f5f9; color: #475569; font-weight: 600; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; padding: 6px 12px; text-align: left; border-bottom: 2px solid #e2e8f0; }
  .data-table td { padding: 6px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; line-height: 1.4; }
  .data-table tr:nth-child(even) td { background: #fafbfc; }
  .data-table .label { color: #64748b; font-weight: 600; width: 150px; white-space: nowrap; }
  .data-table .value { color: #0f172a; }

  /* ===== CONTENT CARDS ===== */
  .content-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; font-size: 11px; white-space: pre-wrap; line-height: 1.6; color: #334155; }
  .content-card.highlighted { background: linear-gradient(135deg, ${l}08, ${l}04); border-color: ${l}30; border-left: 3px solid ${l}; }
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
  .footer-brand { color: ${l}; font-weight: 700; }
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
          ${[s.companyAddress,s.companyPhone,s.companyEmail,s.companyWebsite].filter(Boolean).map(d=>g(d)).join(" &bull; ")}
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
      <span class="badge" style="background:${x.bg}; color:${x.text};">${I[n.priority]||n.priority}</span>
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
    <tr><td class="label">Priority</td><td class="value"><span class="badge" style="background:${x.bg}; color:${x.text};">${I[n.priority]||n.priority}</span></td><td class="label">SLA Target</td><td class="value">${n.sla_hours} Hours ${f?"(Breached)":"(On Track)"}</td></tr>
    <tr><td class="label">Client / Company</td><td class="value">${g(u)}</td><td class="label">Contact Phone</td><td class="value">${g(p)}</td></tr>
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
  ${s.comments.slice(0,5).map(d=>`
    <div class="comment-item">
      <div class="comment-author">
        <span>${g(d.author_name||"System / User")} ${d.is_internal?'<span style="color:#7c3aed; font-size:8px; font-weight:600;">[INTERNAL]</span>':""}</span>
        <span class="comment-date">${d.created_at?y(new Date(d.created_at),"dd MMM yyyy, HH:mm"):""}</span>
      </div>
      <div class="comment-body">${g(d.content)}</div>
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

</body></html>`},Fe=async s=>{const l=qe(s),n=`Ticket_Report_${(s.ticket.ticket_number||"TICKET").replace(/[^a-zA-Z0-9-]/g,"_")}.pdf`,r=document.createElement("div");r.style.position="fixed",r.style.top="-10000px",r.style.left="-10000px",r.style.width="794px",r.style.background="#fff";const c=l.replace(/<!DOCTYPE html>[\s\S]*?<body>/,"").replace(/<\/body>[\s\S]*<\/html>/,""),a=l.match(/<style>([\s\S]*?)<\/style>/);if(a){const x=document.createElement("style");x.textContent=a[1],r.appendChild(x)}const o=document.createElement("div");o.innerHTML=c,r.appendChild(o),document.body.appendChild(r);try{await new Promise(S=>setTimeout(S,400));const x=await J(r,{scale:2,useCORS:!0,logging:!1,backgroundColor:"#ffffff",width:794,windowWidth:794}),f=x.toDataURL("image/png"),u=new X("p","mm","a4"),_=210,p=297,i=_,d=x.height*i/x.width;let m=d,h=0;for(u.addImage(f,"PNG",0,h,i,d),m-=p;m>0;)h-=p,u.addPage(),u.addImage(f,"PNG",0,h,i,d),m-=p;u.save(n)}finally{document.body.removeChild(r)}},Cs=()=>{const{id:s}=Re(),l=Ie(),{data:t,isLoading:n}=me(s),{data:r=[]}=F(s),c=pe(),[a,o]=w.useState(!1),[x,f]=w.useState(!1),u=async()=>{if(t){f(!0);try{await Fe({ticket:t,companyName:"Cybaem Nova Support",comments:(r||[]).map(p=>({author_name:p.author?.full_name||"Support Staff",content:p.content,created_at:p.created_at,is_internal:p.is_internal}))})}catch(p){console.error("Failed to generate PDF",p)}finally{f(!1)}}};if(n)return e.jsx(q,{children:e.jsx("div",{className:"p-6 text-muted-foreground",children:"Loading…"})});if(!t)return e.jsx(q,{children:e.jsx("div",{className:"p-6",children:"Ticket not found."})});const _=t.sla_breached||t.response_breached;return e.jsx(q,{children:e.jsxs("div",{className:"space-y-4",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsxs(j,{variant:"ghost",size:"sm",onClick:()=>l("/itsm/support/tickets"),children:[e.jsx(be,{className:"h-4 w-4 mr-1"})," Back"]}),e.jsxs("div",{className:"flex-1",children:[e.jsxs("div",{className:"flex items-center gap-2 flex-wrap",children:[e.jsx("span",{className:"font-mono text-xs text-muted-foreground",children:t.ticket_number}),e.jsx(k,{variant:"outline",className:ue[t.status],children:z[t.status]}),e.jsx(k,{variant:"outline",className:xe[t.priority],children:I[t.priority]}),_&&e.jsxs(k,{variant:"destructive",className:"gap-1",children:[e.jsx(je,{className:"h-3 w-3"}),"SLA Breached"]}),t.escalation_level>0&&e.jsxs(k,{variant:"outline",children:["Escalated L",t.escalation_level]}),t.is_locked&&e.jsxs(k,{variant:"outline",className:"gap-1 border-amber-500 text-amber-700 bg-amber-50",children:[e.jsx(Y,{className:"h-3 w-3"})," Locked for client"]})]}),e.jsx("h1",{className:"text-2xl font-bold tracking-tight mt-1",children:t.subject})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs(j,{variant:"outline",size:"sm",onClick:u,disabled:x,children:[x?e.jsx(Q,{className:"h-4 w-4 mr-1 animate-spin"}):e.jsx(ye,{className:"h-4 w-4 mr-1"}),"Download PDF"]}),e.jsxs(j,{variant:"outline",size:"sm",onClick:()=>o(!0),children:[e.jsx(Ne,{className:"h-4 w-4 mr-1"})," Edit"]})]})]}),e.jsx(Oe,{ticket:t,open:a,onOpenChange:o}),e.jsxs("div",{className:"grid grid-cols-1 lg:grid-cols-3 gap-4",children:[e.jsxs("div",{className:"lg:col-span-2 space-y-4",children:[e.jsxs(ce,{defaultValue:"overview",children:[e.jsxs(oe,{className:"grid grid-cols-7 w-full",children:[e.jsxs(P,{value:"overview",children:[e.jsx(we,{className:"h-3.5 w-3.5 mr-1"}),"Overview"]}),e.jsx(P,{value:"timeline",children:"Timeline"}),e.jsxs(P,{value:"comments",children:[e.jsx(ke,{className:"h-3.5 w-3.5 mr-1"}),"Comments"]}),e.jsxs(P,{value:"attachments",children:[e.jsx(Ce,{className:"h-3.5 w-3.5 mr-1"}),"Files"]}),e.jsxs(P,{value:"assets",children:[e.jsx(Se,{className:"h-3.5 w-3.5 mr-1"}),"Assets"]}),e.jsxs(P,{value:"visits",children:[e.jsx(G,{className:"h-3.5 w-3.5 mr-1"}),"Visits"]}),e.jsxs(P,{value:"sla",children:[e.jsx(Te,{className:"h-3.5 w-3.5 mr-1"}),"SLA"]})]}),e.jsx(E,{value:"overview",className:"mt-4",children:e.jsxs(b,{className:"p-4 space-y-3",children:[e.jsxs("div",{children:[e.jsx(v,{className:"text-xs text-muted-foreground",children:"Description"}),e.jsx("p",{className:"mt-1 text-sm whitespace-pre-wrap",children:t.description||e.jsx("em",{className:"text-muted-foreground",children:"No description provided"})})]}),t.resolution_notes&&e.jsxs(e.Fragment,{children:[e.jsx(H,{}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs text-muted-foreground",children:"Resolution Notes"}),e.jsx("p",{className:"mt-1 text-sm whitespace-pre-wrap",children:t.resolution_notes})]})]})]})}),e.jsx(E,{value:"timeline",className:"mt-4",children:e.jsx(Be,{ticketId:t.id,createdAt:t.created_at})}),e.jsx(E,{value:"comments",className:"mt-4",children:e.jsx(Ve,{ticketId:t.id})}),e.jsx(E,{value:"attachments",className:"mt-4",children:e.jsx(He,{ticketId:t.id})}),e.jsx(E,{value:"assets",className:"mt-4",children:e.jsx(Ke,{ticketId:t.id,primaryAssetId:t.asset_id})}),e.jsx(E,{value:"visits",className:"mt-4",children:e.jsx(We,{ticketId:t.id,clientId:t.client_id,tenantId:t.tenant_id})}),e.jsx(E,{value:"sla",className:"mt-4",children:e.jsx(Ye,{ticket:t})})]}),t.status==="resolved"||t.status==="closed"?null:e.jsxs(b,{className:"p-4 space-y-3",children:[e.jsx(v,{className:"text-sm font-semibold",children:"Resolve / Update Ticket"}),e.jsx(M,{rows:3,placeholder:"Resolution notes (required to mark as resolved)",defaultValue:t.resolution_notes||"",onBlur:p=>{p.target.value!==(t.resolution_notes||"")&&c.mutate({id:t.id,resolution_notes:p.target.value})}}),e.jsxs("div",{className:"flex gap-2",children:[e.jsx(j,{size:"sm",variant:"outline",onClick:()=>c.mutate({id:t.id,status:"resolved"}),children:"Mark Resolved"}),e.jsx(j,{size:"sm",variant:"outline",onClick:()=>c.mutate({id:t.id,status:"in_progress"}),children:"Mark In Progress"})]})]})]}),e.jsxs("div",{className:"space-y-4",children:[e.jsxs(b,{className:"p-4 space-y-3",children:[e.jsx("div",{className:"text-sm font-semibold",children:"Properties"}),e.jsx(T,{label:"Status",children:e.jsxs(D,{value:t.status,onValueChange:p=>c.mutate({id:t.id,status:p}),children:[e.jsx(A,{className:"h-8 text-xs",children:e.jsx(L,{})}),e.jsx(R,{children:he.map(p=>e.jsx($,{value:p,children:z[p]},p))})]})}),e.jsx(T,{label:"Priority",children:e.jsxs(D,{value:t.priority,onValueChange:p=>c.mutate({id:t.id,priority:p}),children:[e.jsx(A,{className:"h-8 text-xs",children:e.jsx(L,{})}),e.jsx(R,{children:K.map(p=>e.jsx($,{value:p,children:I[p]},p))})]})}),e.jsx(T,{label:"Client",children:e.jsx("div",{className:"text-sm",children:t.client?.business_name||"—"})}),e.jsx(T,{label:"Contact",children:e.jsxs("div",{className:"text-sm",children:[t.contact_person_name||"—",t.contact_person_phone&&e.jsx("div",{className:"text-xs text-muted-foreground",children:t.contact_person_phone})]})}),e.jsx(T,{label:"Source",children:e.jsx("div",{className:"text-sm capitalize",children:t.source})}),e.jsx(T,{label:"Created",children:e.jsx("div",{className:"text-xs",children:y(new Date(t.created_at),"PPp")})}),t.due_date&&e.jsx(T,{label:"Due",children:e.jsx("div",{className:"text-xs",children:y(new Date(t.due_date),"PPp")})}),t.resolved_at&&e.jsx(T,{label:"Resolved",children:e.jsx("div",{className:"text-xs",children:y(new Date(t.resolved_at),"PPp")})})]}),e.jsx(Ue,{ticketId:t.id}),e.jsx(ve,{subject:t.subject,description:t.description||"",context:`Status:${t.status} Priority:${t.priority} Client:${t.client?.business_name||""}`,modes:["categorize","resolve","kb_suggest"]})]})]})]})})},T=({label:s,children:l})=>e.jsxs("div",{className:"space-y-1",children:[e.jsx(v,{className:"text-[10px] uppercase tracking-wide text-muted-foreground",children:s}),l]}),Ue=({ticketId:s})=>{const[l,t]=w.useState(!1),n=U(),{isSuperAdmin:r,isItManager:c,isTeamLead:a}=Le(),o=r||c||a,{data:x=[]}=O({queryKey:["support_ticket_assignees-all",s],queryFn:async()=>{const{data:u,error:_}=await N.from("support_ticket_assignees").select("id, user_id").eq("ticket_id",s);if(_)throw _;const p=u||[],i=Array.from(new Set(p.map(h=>h.user_id).filter(Boolean)));if(!i.length)return[];const{data:d}=await N.from("profiles").select("id, full_name, email").in("id",i),m=Object.fromEntries((d||[]).map(h=>[h.id,h]));return p.map(h=>({...h,profiles:m[h.user_id]||null}))}}),f=W({mutationFn:async u=>{const{error:_}=await N.from("support_ticket_assignees").delete().eq("id",u);if(_)throw _},onSuccess:()=>n.invalidateQueries({queryKey:["support_ticket_assignees-all",s]})});return e.jsxs(b,{className:"p-4 space-y-3",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{className:"text-sm font-semibold flex items-center gap-2",children:[e.jsx($e,{className:"h-4 w-4"})," Assigned Engineers"]}),o&&e.jsx(j,{size:"sm",variant:"outline",onClick:()=>t(!0),children:"Assign"})]}),x.length===0?e.jsx("p",{className:"text-xs text-muted-foreground",children:o?"No engineers assigned yet.":"No engineers assigned."}):e.jsx("div",{className:"space-y-1.5",children:x.map(u=>e.jsxs("div",{className:"flex items-center justify-between gap-2 text-sm bg-muted/40 rounded px-2 py-1",children:[e.jsxs("div",{className:"min-w-0 flex-1",children:[e.jsx("p",{className:"truncate",children:u.profiles?.full_name||"Unnamed"}),u.profiles?.email&&!u.profiles.email.endsWith(".local")&&e.jsx("p",{className:"text-[10px] text-muted-foreground truncate",children:u.profiles.email})]}),o&&e.jsx("button",{onClick:()=>f.mutate(u.id),className:"text-muted-foreground hover:text-destructive",title:"Remove",children:e.jsx(Pe,{className:"h-3.5 w-3.5"})})]},u.id))}),o&&e.jsx(_e,{ticketId:s,open:l,onOpenChange:t,table:"support_ticket_assignees",parentTable:"support_tickets"})]})},Be=({ticketId:s,createdAt:l})=>{const{data:t=[]}=F(s),n=[{ts:l,label:"Ticket created"},...t.map(r=>({ts:r.created_at,label:r.is_internal?"Internal note added":"Comment posted"}))].sort((r,c)=>new Date(r.ts).getTime()-new Date(c.ts).getTime());return e.jsx(b,{className:"p-4",children:e.jsx("div",{className:"space-y-3",children:n.map((r,c)=>e.jsxs("div",{className:"flex gap-3 text-sm",children:[e.jsx("div",{className:"w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0"}),e.jsxs("div",{className:"flex-1",children:[e.jsx("div",{children:r.label}),e.jsxs("div",{className:"text-xs text-muted-foreground",children:[y(new Date(r.ts),"PPp")," · ",Z(new Date(r.ts),{addSuffix:!0})]})]})]},c))})})},Ve=({ticketId:s})=>{const{data:l=[],add:t}=F(s),[n,r]=w.useState(""),[c,a]=w.useState(!1);return e.jsxs("div",{className:"space-y-3",children:[e.jsxs(b,{className:"p-3 space-y-2",children:[e.jsx(M,{rows:3,placeholder:"Write a comment...",value:n,onChange:o=>r(o.target.value)}),e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("label",{className:"flex items-center gap-2 text-xs",children:[e.jsx("input",{type:"checkbox",checked:c,onChange:o=>a(o.target.checked)}),"Internal note (hidden from client)"]}),e.jsxs(j,{size:"sm",disabled:!n.trim()||t.isPending,onClick:async()=>{await t.mutateAsync({content:n,isInternal:c}),r("")},children:[e.jsx(Ee,{className:"h-3.5 w-3.5 mr-1"}),"Post"]})]})]}),e.jsx("div",{className:"space-y-2",children:l.length===0?e.jsx("div",{className:"text-sm text-muted-foreground text-center py-6",children:"No comments yet"}):l.map(o=>e.jsxs(b,{className:`p-3 ${o.is_internal?"bg-amber-50 border-amber-200":""}`,children:[e.jsxs("div",{className:"flex items-center justify-between text-xs text-muted-foreground mb-1",children:[e.jsx("span",{children:o.is_internal?"Internal note":"Comment"}),e.jsx("span",{children:y(new Date(o.created_at),"PPp")})]}),e.jsx("p",{className:"text-sm whitespace-pre-wrap",children:o.content})]},o.id))})]})},He=({ticketId:s})=>{const{data:l=[],upload:t}=fe(s),n=w.useRef(null);return e.jsxs("div",{className:"space-y-3",children:[e.jsxs(b,{className:"p-4 border-dashed flex items-center justify-center gap-3",children:[e.jsx("input",{ref:n,type:"file",className:"hidden",onChange:r=>{const c=r.target.files?.[0];c&&t.mutate(c),r.currentTarget.value=""}}),e.jsxs(j,{variant:"outline",onClick:()=>n.current?.click(),disabled:t.isPending,children:[e.jsx(De,{className:"h-4 w-4 mr-2"}),"Upload File"]})]}),e.jsx("div",{className:"space-y-2",children:l.length===0?e.jsx("div",{className:"text-sm text-muted-foreground text-center py-6",children:"No attachments"}):l.map(r=>e.jsxs(b,{className:"p-3 flex items-center gap-3",children:[e.jsx(Ae,{className:"h-5 w-5 text-muted-foreground"}),e.jsxs("div",{className:"flex-1 min-w-0",children:[e.jsx("div",{className:"text-sm truncate",children:r.file_name}),e.jsxs("div",{className:"text-xs text-muted-foreground",children:[(r.file_size/1024).toFixed(1)," KB · ",y(new Date(r.created_at),"PP")]})]})]},r.id))})]})},Ke=({ticketId:s,primaryAssetId:l})=>{const{data:t=[]}=ge(s),{data:n}=O({queryKey:["itsm-primary-asset",l],queryFn:async()=>{if(!l)return null;const{data:c}=await N.from("assets").select("id, name, asset_tag, category, status, serial_number").eq("id",l).maybeSingle();return c},enabled:!!l}),r=[...n?[{asset:n,isPrimary:!0}]:[],...t.filter(c=>c.asset?.id!==l).map(c=>({asset:c.asset,isPrimary:!1}))];return e.jsx("div",{className:"space-y-2",children:r.length===0?e.jsx(b,{className:"p-6 text-center text-sm text-muted-foreground",children:"No assets linked"}):r.map(({asset:c,isPrimary:a})=>e.jsx(b,{className:"p-3 flex items-center justify-between",children:e.jsxs("div",{children:[e.jsxs("div",{className:"font-medium text-sm",children:[c.name," ",a&&e.jsx(k,{variant:"secondary",className:"ml-2 text-[10px]",children:"Primary"})]}),e.jsxs("div",{className:"text-xs text-muted-foreground",children:[c.asset_tag," · ",c.category," · ",c.status]})]})},c.id))})},We=({ticketId:s,clientId:l,tenantId:t})=>{const n=U(),[r,c]=w.useState(!1),[a,o]=w.useState({visit_date:y(new Date,"yyyy-MM-dd"),scheduled_time:"10:00",location:"",assigned_user_id:"",notes:""}),[x,f]=w.useState(!1),{data:u=[],refetch:_}=O({queryKey:["ticket-visits",s],queryFn:async()=>{const{data:d,error:m}=await N.from("visit_links").select("id, visit_id, visit:field_service_visits(id, visit_date, scheduled_time, status, location, assigned_user_id, report_notes, profiles:assigned_user_id(full_name))").eq("linked_module","support_tickets").eq("linked_record_id",s);if(m)throw m;return d||[]}}),{data:p=[]}=O({queryKey:["tenant-engineers",t,r],queryFn:async()=>{const{data:d}=await N.from("profiles").select("id, full_name, email").eq("tenant_id",t).order("full_name"),{filterActiveUsers:m}=await ee(async()=>{const{filterActiveUsers:h}=await import("./filterDeletedUsers-BxE3mGCZ.js");return{filterActiveUsers:h}},[]);return m(d)},enabled:r}),i=async()=>{if(a.visit_date){f(!0);try{const d=a.scheduled_time?new Date(`${a.visit_date}T${a.scheduled_time}`).toISOString():null,{data:m,error:h}=await N.from("field_service_visits").insert({tenant_id:t,client_id:l,visit_date:a.visit_date,scheduled_time:d,location:a.location||null,assigned_user_id:a.assigned_user_id||null,report_notes:a.notes||null,status:"scheduled"}).select().single();if(h)throw h;const{error:S}=await N.from("visit_links").insert({tenant_id:t,visit_id:m.id,linked_module:"support_tickets",linked_record_id:s,link_type:"related"});if(S)throw S;c(!1),o({visit_date:y(new Date,"yyyy-MM-dd"),scheduled_time:"10:00",location:"",assigned_user_id:"",notes:""}),n.invalidateQueries({queryKey:["ticket-visits",s]})}catch(d){alert(d.message)}finally{f(!1)}}};return e.jsxs(b,{className:"p-4 space-y-3",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{className:"text-sm font-semibold flex items-center gap-2",children:[e.jsx(G,{className:"h-4 w-4"})," Site Visits"]}),e.jsx(j,{size:"sm",onClick:()=>c(!0),children:"+ Schedule Visit"})]}),u.length===0?e.jsx("p",{className:"text-sm text-muted-foreground text-center py-6",children:"No site visits scheduled yet."}):e.jsx("div",{className:"space-y-2",children:u.map(d=>{const m=d.visit;return m?e.jsxs("div",{className:"border rounded p-3 text-sm",children:[e.jsxs("div",{className:"flex items-center justify-between mb-1",children:[e.jsx("div",{className:"font-medium",children:y(new Date(m.scheduled_time||m.visit_date),"PPp")}),e.jsx(k,{variant:"outline",className:"capitalize",children:m.status?.replace("_"," ")})]}),m.location&&e.jsxs("div",{className:"text-xs text-muted-foreground",children:["📍 ",m.location]}),m.profiles?.full_name&&e.jsxs("div",{className:"text-xs text-muted-foreground",children:["👤 ",m.profiles.full_name]}),m.report_notes&&e.jsx("div",{className:"text-xs mt-1 text-muted-foreground",children:m.report_notes})]},d.id):null})}),r&&e.jsx("div",{className:"fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4",onClick:()=>!x&&c(!1),children:e.jsxs(b,{className:"w-full max-w-md p-5 space-y-3",onClick:d=>d.stopPropagation(),children:[e.jsx("div",{className:"text-base font-semibold",children:"Schedule Site Visit"}),e.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Date *"}),e.jsx("input",{type:"date",className:"w-full border rounded h-9 px-2 text-sm",value:a.visit_date,onChange:d=>o(m=>({...m,visit_date:d.target.value}))})]}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Time"}),e.jsx("input",{type:"time",className:"w-full border rounded h-9 px-2 text-sm",value:a.scheduled_time,onChange:d=>o(m=>({...m,scheduled_time:d.target.value}))})]})]}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Location"}),e.jsx("input",{className:"w-full border rounded h-9 px-2 text-sm",placeholder:"Client office address",value:a.location,onChange:d=>o(m=>({...m,location:d.target.value}))})]}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Assign Engineer"}),e.jsxs(D,{value:a.assigned_user_id,onValueChange:d=>o(m=>({...m,assigned_user_id:d})),children:[e.jsx(A,{className:"h-9 text-sm",children:e.jsx(L,{placeholder:"Select engineer"})}),e.jsx(R,{children:p.map(d=>e.jsx($,{value:d.id,children:d.full_name},d.id))})]})]}),e.jsxs("div",{children:[e.jsx(v,{className:"text-xs",children:"Notes"}),e.jsx(M,{rows:2,placeholder:"Purpose of visit...",value:a.notes,onChange:d=>o(m=>({...m,notes:d.target.value}))})]}),e.jsxs("div",{className:"flex justify-end gap-2 pt-2",children:[e.jsx(j,{variant:"outline",onClick:()=>c(!1),disabled:x,children:"Cancel"}),e.jsx(j,{onClick:i,disabled:x||!a.visit_date,children:x?"Scheduling...":"Schedule"})]})]})})]})},Ye=({ticket:s})=>{const l=new Date(s.created_at),t=new Date(l.getTime()+(s.response_sla_hours||4)*36e5),n=s.sla_deadline?new Date(s.sla_deadline):new Date(l.getTime()+(s.sla_hours||24)*36e5);return e.jsxs(b,{className:"p-4 space-y-4",children:[e.jsx(V,{label:"Response SLA",deadline:t,hours:s.response_sla_hours,breached:s.response_breached,achievedAt:s.first_response_at}),e.jsx(H,{}),e.jsx(V,{label:"Resolution SLA",deadline:n,hours:s.sla_hours,breached:s.sla_breached,achievedAt:s.resolved_at})]})},V=({label:s,deadline:l,hours:t,breached:n,achievedAt:r})=>e.jsxs("div",{className:"space-y-1",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsx("span",{className:"text-sm font-medium",children:s}),r?e.jsx(k,{className:"bg-emerald-500/10 text-emerald-700 border-emerald-200",variant:"outline",children:"Met"}):n?e.jsx(k,{variant:"destructive",children:"Breached"}):e.jsx(k,{variant:"outline",children:Z(l,{addSuffix:!0})})]}),e.jsxs("div",{className:"text-xs text-muted-foreground",children:[t,"h target · deadline ",y(l,"PPp")]})]});export{Cs as default};
