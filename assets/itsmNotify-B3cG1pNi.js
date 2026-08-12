import{s as i}from"./index-0fxqb0yl.js";const w=async s=>{try{let t="IT Support",n="support@cybaemtech.com";const{data:{user:u}}=await i.auth.getUser(),m=s.actor_user_id||u?.id;if(m){const{data:e}=await i.from("profiles").select("full_name, email").eq("id",m).maybeSingle();e?.full_name&&!e.full_name.toLowerCase().includes("sujay")&&(t=e.full_name),e?.email&&(n=e.email)}const v=t.includes("IT Support")?t:`${t} (IT Support)`;if(s.ticket_id){let e=null;const{data:g}=await i.from("support_tickets").select("*, client:clients(business_name, email)").eq("id",s.ticket_id).maybeSingle();if(g)e=g;else{const{data:o}=await i.from("it_tickets").select("*, client:clients(business_name, email)").eq("id",s.ticket_id).maybeSingle();o&&(e=o)}if(e){const o=new Set,d=[],a=new Set;e.assigned_to&&a.add(e.assigned_to),e.raised_by&&a.add(e.raised_by);const[b,y]=await Promise.all([i.from("support_ticket_assignees").select("user_id").eq("ticket_id",e.id),i.from("it_ticket_assignees").select("user_id").eq("ticket_id",e.id)]);if((b.data||[]).forEach(c=>a.add(c.user_id)),(y.data||[]).forEach(c=>a.add(c.user_id)),a.size>0){const{data:c}=await i.from("profiles").select("id, email, full_name").in("id",Array.from(a));(c||[]).forEach(r=>{r.email&&o.add(r.email),r.full_name&&r.id!==e.raised_by&&(d.includes(r.full_name)||d.push(r.full_name))})}e.contact_person_email&&o.add(e.contact_person_email),e.client?.email&&o.add(e.client.email),o.delete("support@cybaemtech.com");const f=Array.from(o);f.length===0&&f.push(n||"support@cybaemtech.com");const l=d.length>0?d.join(", "):"Unassigned",p=e.ticket_number||`TKT-${e.id.slice(0,6)}`,_=(e.priority||"medium").toUpperCase(),h={"ticket.created":"New Ticket Created","ticket.assigned":`Ticket Assigned to ${l}`,"ticket.status_changed":`Ticket Status Updated (${e.status})`,"ticket.resolved":"Ticket Resolved","ticket.closed":"Ticket Closed"}[s.event_key]||`Ticket Notification (${s.event_key})`,x=`[Nova ITSM] ${p} assigned to ${l} by ${t}`,k=`<!DOCTYPE html>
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
      <h1 style="margin:16px 0 6px;font-size:24px;font-weight:700;color:#ffffff;">${h}</h1>
      <div style="font-size:13px;color:#e9d5ff;">
        Ticket <strong>${p}</strong> &nbsp;|&nbsp; 
        <span style="background:#f59e0b;color:#ffffff;padding:2px 8px;border-radius:4px;font-weight:700;font-size:11px;letter-spacing:0.5px;">${_} PRIORITY</span>
      </div>
    </div>

    <!-- Main Content Area -->
    <div style="padding:32px 32px 24px;">
      <p style="font-size:15px;line-height:1.6;color:#1f2937;margin:0 0 20px;font-weight:600;">
        Ticket <strong>${p}</strong> has been assigned to <strong>${l}</strong> by <strong>${t}</strong> &lt;<a href="mailto:${n}" style="color:#7c3aed;text-decoration:none;">${n}</a>&gt;.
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
        <span><strong>Assigned by:</strong> ${t}</span>
        <span><strong>Support Desk CC:</strong> support@cybaemtech.com</span>
      </div>
    </div>

  </div>
</body>
</html>`;await i.functions.invoke("send-email",{body:{to:f.join(", "),cc:["support@cybaemtech.com"],from:n||"support@cybaemtech.com",sender_name:t,reply_to:n||"support@cybaemtech.com",allow_alias_from:!0,system_email:!0,subject:x,html:k,email_type:"itsm_notification",notification_type:s.event_key,module_source:"itsm"}})}}i.functions.invoke("itsm-notify",{body:s}).catch(()=>{})}catch(t){console.error("[itsm-notify] client dispatch error:",t)}};export{w as f};
