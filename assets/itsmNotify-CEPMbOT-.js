import{s as a}from"./index-KBdbtOPd.js";const g=async o=>{try{let t="IT Support",n="support@cybaemtech.com";const{data:{user:c}}=await a.auth.getUser();if(c?.id){const{data:e}=await a.from("profiles").select("full_name, email").eq("id",c.id).maybeSingle();e?.full_name&&!e.full_name.toLowerCase().includes("sujay")&&(t=e.full_name),e?.email&&(n=e.email)}const p=t.includes("IT Support")?t:`${t} (IT Support)`;if(o.ticket_id){const{data:e}=await a.from("support_tickets").select("*, client:clients(business_name, email)").eq("id",o.ticket_id).maybeSingle();if(e){const s=new Set;let r="Unassigned";if(e.assigned_to){const{data:i}=await a.from("profiles").select("email, full_name").eq("id",e.assigned_to).maybeSingle();i?.email&&s.add(i.email),i?.full_name&&(r=i.full_name)}if(e.raised_by){const{data:i}=await a.from("profiles").select("email").eq("id",e.raised_by).maybeSingle();i?.email&&s.add(i.email)}e.contact_person_email&&s.add(e.contact_person_email),e?.client?.email&&s.add(e.client.email),s.delete("support@cybaemtech.com");const l=Array.from(s);if(l.length>0){const d={"ticket.created":"New Ticket Created","ticket.assigned":`Ticket Assigned to ${r}`,"ticket.status_changed":`Ticket Status Updated (${e.status})`,"ticket.resolved":"Ticket Resolved","ticket.closed":"Ticket Closed"}[o.event_key]||`Ticket Notification (${o.event_key})`,m=`[Nova ITSM] ${e.ticket_number} ${d} by ${t}`,f=`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:Segoe UI,Helvetica,Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);border-top:6px solid #7c3aed;">
    <div style="background:#7c3aed;padding:24px;color:#ffffff;">
      <p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">Nova ITSM • Support & Service Desk</p>
      <h2 style="margin:8px 0 0;font-size:22px;font-weight:700;">${d}</h2>
      <p style="margin:4px 0 0;font-size:14px;opacity:0.95;">Ticket ${e.ticket_number} • <span style="background:rgba(255,255,255,0.2);padding:2px 8px;border-radius:4px;text-transform:uppercase;font-size:11px;">${e.priority} Priority</span></p>
    </div>

    <div style="padding:28px;">
      <div style="background:#f1f5f9;border-left:4px solid #7c3aed;padding:14px 18px;border-radius:0 8px 8px 0;margin-bottom:24px;">
        <p style="margin:0;font-size:15px;color:#1e293b;font-weight:600;">
          Ticket <strong>${e.ticket_number}</strong> has been updated by <strong>${t}</strong> &lt;${n}&gt;.
        </p>
        ${r!=="Unassigned"?`<p style="margin:4px 0 0;font-size:13px;color:#475569;">Assigned Engineer: <strong>${r}</strong></p>`:""}
      </div>

      <div style="margin-bottom:20px;">
        <h3 style="margin:0 0 8px;font-size:16px;color:#0f172a;">${e.subject}</h3>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">${e.description||"No description provided."}</p>
      </div>

      <div style="border-top:1px solid #e2e8f0;padding-top:16px;margin-top:24px;font-size:13px;color:#64748b;">
        <span><strong>Status:</strong> ${e.status}</span> &nbsp;|&nbsp; 
        <span><strong>Priority:</strong> ${e.priority}</span> &nbsp;|&nbsp; 
        <span><strong>Support Desk CC:</strong> support@cybaemtech.com</span>
      </div>
    </div>
  </div>
</body>
</html>`;await a.functions.invoke("send-email",{body:{to:l.join(", "),cc:["support@cybaemtech.com"],from:"support@cybaemtech.com",sender_name:p,reply_to:n,allow_alias_from:!0,system_email:!0,subject:m,html:f,email_type:"itsm_notification",notification_type:o.event_key,module_source:"itsm"}});return}}}await a.functions.invoke("send-email",{body:{to:"support@cybaemtech.com",cc:["support@cybaemtech.com"],from:"support@cybaemtech.com",sender_name:p,reply_to:n,allow_alias_from:!0,system_email:!0,subject:`[Nova ITSM] Notification: ${o.event_key}`,html:`<p>Event: ${o.event_key} triggered by ${t} (${n}).</p>`,email_type:"itsm_notification",module_source:"itsm"}})}catch(t){console.error("[itsm-notify] client dispatch error:",t)}};export{g as f};
