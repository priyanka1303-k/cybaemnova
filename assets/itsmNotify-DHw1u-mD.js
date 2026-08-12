import{s as t}from"./index-Dv9GfwyN.js";const S=async i=>{try{let s="IT Support",c="support@cybaemtech.com";const{data:{user:b}}=await t.auth.getUser(),m=i.actor_user_id||b?.id;if(m){const{data:e}=await t.from("profiles").select("full_name, email").eq("id",m).maybeSingle();e?.full_name&&!e.full_name.toLowerCase().includes("sujay")&&(s=e.full_name),e?.email&&(c=e.email)}const _=s.includes("IT Support")?s:`${s} (IT Support)`;if(i.ticket_id){let e=null;const{data:f}=await t.from("support_tickets").select("*, client:clients(business_name, email)").eq("id",i.ticket_id).maybeSingle();if(f)e=f;else{const{data:o}=await t.from("it_tickets").select("*, client:clients(business_name, email)").eq("id",i.ticket_id).maybeSingle();o&&(e=o)}if(e){const o=new Set,d=[],a=new Set;e.assigned_to&&a.add(e.assigned_to),e.raised_by&&a.add(e.raised_by);const[y,x]=await Promise.all([t.from("support_ticket_assignees").select("user_id").eq("ticket_id",e.id),t.from("it_ticket_assignees").select("user_id").eq("ticket_id",e.id)]);if((y.data||[]).forEach(r=>a.add(r.user_id)),(x.data||[]).forEach(r=>a.add(r.user_id)),a.size>0){const{data:r}=await t.from("profiles").select("id, email, full_name").in("id",Array.from(a));(r||[]).forEach(n=>{n.email&&o.add(n.email),n.full_name&&n.id!==e.raised_by&&(d.includes(n.full_name)||d.push(n.full_name))})}e.contact_person_email&&o.add(e.contact_person_email),e.client?.email&&o.add(e.client.email),o.delete("support@cybaemtech.com");const p=Array.from(o);p.length===0&&p.push(c||"support@cybaemtech.com");const u=d.length>0?d.join(", "):"Unassigned",l=e.ticket_number||`TKT-${e.id.slice(0,6)}`,g={"ticket.created":"New Ticket Created","ticket.assigned":`Ticket Assigned to ${u}`,"ticket.status_changed":`Ticket Status Updated (${e.status})`,"ticket.resolved":"Ticket Resolved","ticket.closed":"Ticket Closed"}[i.event_key]||`Ticket Notification (${i.event_key})`,k=`[Nova ITSM] ${l} ${g} by ${s}`,h=`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:Segoe UI,Helvetica,Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);border-top:6px solid #7c3aed;">
    <div style="background:#7c3aed;padding:24px;color:#ffffff;">
      <p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">Nova ITSM • Support & Service Desk</p>
      <h2 style="margin:8px 0 0;font-size:22px;font-weight:700;">${g}</h2>
      <p style="margin:4px 0 0;font-size:14px;opacity:0.95;">Ticket ${l} • <span style="background:rgba(255,255,255,0.2);padding:2px 8px;border-radius:4px;text-transform:uppercase;font-size:11px;">${e.priority||"medium"} Priority</span></p>
    </div>

    <div style="padding:28px;">
      <div style="background:#f1f5f9;border-left:4px solid #7c3aed;padding:14px 18px;border-radius:0 8px 8px 0;margin-bottom:24px;">
        <p style="margin:0;font-size:15px;color:#1e293b;font-weight:600;">
          Ticket <strong>${l}</strong> has been updated by <strong>${s}</strong> &lt;${c}&gt;.
        </p>
        <p style="margin:6px 0 0;font-size:13px;color:#475569;">Assigned Engineer(s): <strong>${u}</strong></p>
      </div>

      <div style="margin-bottom:20px;">
        <h3 style="margin:0 0 8px;font-size:16px;color:#0f172a;">${e.subject||"No Subject"}</h3>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">${e.description||"No description provided."}</p>
      </div>

      <div style="border-top:1px solid #e2e8f0;padding-top:16px;margin-top:24px;font-size:13px;color:#64748b;">
        <span><strong>Status:</strong> ${e.status||"open"}</span> &nbsp;|&nbsp; 
        <span><strong>Priority:</strong> ${e.priority||"medium"}</span> &nbsp;|&nbsp; 
        <span><strong>Support Desk CC:</strong> support@cybaemtech.com</span>
      </div>
    </div>
  </div>
</body>
</html>`;await t.functions.invoke("send-email",{body:{to:p.join(", "),cc:["support@cybaemtech.com"],from:"support@cybaemtech.com",sender_name:_,reply_to:c,allow_alias_from:!0,system_email:!0,subject:k,html:h,email_type:"itsm_notification",notification_type:i.event_key,module_source:"itsm"}})}}t.functions.invoke("itsm-notify",{body:i}).catch(()=>{})}catch(s){console.error("[itsm-notify] client dispatch error:",s)}};export{S as f};
