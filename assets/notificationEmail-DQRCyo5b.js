import{s as i}from"./index-DM-cKrfm.js";const c=async e=>{try{const{data:{user:o}}=await i.auth.getUser();let a=e.user_name||"IT Support";if(o?.id){const{data:t}=await i.from("profiles").select("full_name").eq("id",o.id).maybeSingle();t?.full_name&&!t.full_name.toLowerCase().includes("sujay")&&(a=t.full_name)}const s=["support@cybaemtech.com"],r=e.user_email;i.functions.invoke("send-email",{body:{to:r,cc:s,from:"support@cybaemtech.com",sender_name:a,allow_alias_from:!0,system_email:!0,subject:`[Nova ITSM] ${e.title}`,html:`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:sans-serif;background:#f8fafc;padding:20px;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);border-top:5px solid #7c3aed;">
    <div style="background:#7c3aed;padding:20px 24px;color:#fff;">
      <p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">Nova ITSM Support</p>
      <h2 style="margin:6px 0 0;font-size:20px;">${e.title}</h2>
    </div>
    <div style="padding:24px;">
      <p style="font-size:14px;line-height:1.6;color:#334155;margin:0 0 16px;">${e.message}</p>
      <div style="padding:12px 16px;background:#f1f5f9;border-radius:8px;font-size:13px;color:#475569;margin-top:16px;">
        <strong>Assigned / Action by:</strong> ${a} &nbsp;|&nbsp; <strong>Support Desk:</strong> support@cybaemtech.com
      </div>
    </div>
  </div>
</body>
</html>`,email_type:"notification",notification_type:e.event_type,module_source:e.module}}).catch(t=>{console.error("Notification email fire-and-forget failed:",t)})}catch(o){console.error("fireNotificationEmail error:",o)}},l=e=>i.functions.invoke("send-welcome-email",{body:{action:"send_all",tenant_id:e}});export{c as f,l as s};
