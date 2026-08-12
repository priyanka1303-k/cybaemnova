import{s as t}from"./index-B4RJ2a58.js";const w=async i=>{try{let s="IT Support",r="support@cybaemtech.com";const{data:{user:u}}=await t.auth.getUser(),m=i.actor_user_id||u?.id;if(m){const{data:e}=await t.from("profiles").select("full_name, email").eq("id",m).maybeSingle();e?.full_name&&!e.full_name.toLowerCase().includes("sujay")&&(s=e.full_name),e?.email&&(r=e.email)}const b=s.includes("IT Support")?s:`${s} (IT Support)`;if(i.ticket_id){let e=null;const{data:g}=await t.from("support_tickets").select("*, client:clients(business_name, email)").eq("id",i.ticket_id).maybeSingle();if(g)e=g;else{const{data:o}=await t.from("it_tickets").select("*, client:clients(business_name, email)").eq("id",i.ticket_id).maybeSingle();o&&(e=o)}if(e){const o=new Set,d=[],n=new Set;e.assigned_to&&n.add(e.assigned_to),e.raised_by&&n.add(e.raised_by);const[_,h]=await Promise.all([t.from("support_ticket_assignees").select("user_id").eq("ticket_id",e.id),t.from("it_ticket_assignees").select("user_id").eq("ticket_id",e.id)]);if((_.data||[]).forEach(c=>n.add(c.user_id)),(h.data||[]).forEach(c=>n.add(c.user_id)),n.size>0){const{data:c}=await t.from("profiles").select("id, email, full_name").in("id",Array.from(n));(c||[]).forEach(a=>{a.email&&o.add(a.email),a.full_name&&a.id!==e.raised_by&&(d.includes(a.full_name)||d.push(a.full_name))})}e.contact_person_email&&o.add(e.contact_person_email),e.client?.email&&o.add(e.client.email),o.delete("support@cybaemtech.com");const f=Array.from(o);f.length===0&&f.push(r||"support@cybaemtech.com");const l=d.length>0?d.join(", "):"Unassigned",p=e.ticket_number||`TKT-${e.id.slice(0,6)}`,y=(e.priority||"medium").toUpperCase(),x={"ticket.created":"New Ticket Created","ticket.assigned":`Ticket Assigned to ${l}`,"ticket.status_changed":`Ticket Status Updated (${e.status})`,"ticket.resolved":"Ticket Resolved","ticket.closed":"Ticket Closed"}[i.event_key]||`Ticket Notification (${i.event_key})`,k=`[Nova ITSM] ${p} assigned to ${l}`,v=`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:Segoe UI,Arial,sans-serif;background:#f3f4f6;padding:20px;color:#111827;margin:0;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);">
    
    <!-- Purple Header Banner -->
    <div style="background:#7c3aed;padding:24px 32px;color:#ffffff;">
      <table width="100%" border="0" cellPadding="0" cellSpacing="0">
        <tr>
          <td style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#ddd6fe;">NOVA ITSM</td>
          <td style="text-align:right;font-size:12px;color:#ddd6fe;">Support & Service Desk</td>
        </tr>
      </table>
      <h1 style="margin:16px 0 6px;font-size:24px;font-weight:700;color:#ffffff;">${x}</h1>
      <div style="font-size:13px;color:#e9d5ff;">
        Ticket <strong>${p}</strong> &nbsp;|&nbsp; 
        <span style="background:#f59e0b;color:#ffffff;padding:2px 8px;border-radius:4px;font-weight:700;font-size:11px;letter-spacing:0.5px;">${y} PRIORITY</span>
      </div>
    </div>

    <!-- Main Content Area -->
    <div style="padding:32px 32px 24px;">
      <p style="font-size:15px;line-height:1.6;color:#1f2937;margin:0 0 20px;font-weight:600;">
        Ticket <strong>${p}</strong> has been assigned to <strong>${l}</strong> by <strong>${s}</strong> &lt;<a href="mailto:${r}" style="color:#7c3aed;text-decoration:none;">${r}</a>&gt;.
      </p>

      <!-- Ticket Details Card -->
      <div style="background:#faf5ff;border:1px solid #e9d5ff;border-radius:8px;padding:20px;margin-bottom:24px;">
        <h2 style="margin:0 0 8px;font-size:18px;color:#6b21a8;">Ticket Details</h2>
        <p style="margin:0 0 10px;font-size:14px;color:#374151;line-height:1.5;">
          Ticket <strong>${p}</strong> (${e.subject||"No Subject"}) has been assigned to <strong>${l}</strong>.
        </p>
        <div style="font-size:13px;color:#6b7280;line-height:1.6;">
          <strong>Priority:</strong> ${e.priority||"medium"} &nbsp;|&nbsp; 
          <strong>Due:</strong> ${e.due_date?new Date(e.due_date).toLocaleString():"N/A"}
        </div>
        ${e.description?`<p style="margin:12px 0 0;padding-top:12px;border-top:1px solid #f3e8ff;font-size:13px;color:#4b5563;line-height:1.5;">${e.description}</p>`:""}
      </div>

      <!-- CC & Support Desk Footer -->
      <div style="border-top:1px solid #e5e7eb;padding-top:16px;font-size:12px;color:#6b7280;display:flex;justify-content:space-between;align-items:center;">
        <span><strong>Assigned by:</strong> ${s}</span>
        <span><strong>Support Desk CC:</strong> support@cybaemtech.com</span>
      </div>
    </div>

  </div>
</body>
</html>`;await t.functions.invoke("send-email",{body:{to:f.join(", "),cc:["support@cybaemtech.com"],from:"support@cybaemtech.com",sender_name:b,reply_to:r,allow_alias_from:!0,system_email:!0,subject:k,html:v,email_type:"itsm_notification",notification_type:i.event_key,module_source:"itsm"}})}}t.functions.invoke("itsm-notify",{body:i}).catch(()=>{})}catch(s){console.error("[itsm-notify] client dispatch error:",s)}};export{w as f};
