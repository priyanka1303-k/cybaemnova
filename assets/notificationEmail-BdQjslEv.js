import{s as o}from"./index-B4ML0Xgm.js";function d(e){if(!e||typeof e!="string")return!0;const t=e.trim().toLowerCase();return t.endsWith("@contact.local")||t.endsWith("@company.local")||t.endsWith("@removed.local")||t.endsWith(".local")||t.includes("test@")||t.includes("example.com")||!t.includes("@")}async function p(e){try{const{data:{user:t}}=await o.auth.getUser();let n="IT Support",l="cybaemtech.com";if(t){const{data:i}=await o.from("profiles").select("full_name, email").eq("id",t.id).maybeSingle();n=i?.full_name||t.email||"IT Support"}const s=`noreply@${l}`,c=["support@cybaemtech.com"],r=e.user_email,a=r.split(",").map(i=>i.trim()).filter(i=>!d(i));if(a.length===0){console.log(`[notificationEmail] All recipient emails are test/dummy/invalid, skipping: ${r}`);return}const m=a.join(", ");await o.functions.invoke("send-email",{body:{to:m,cc:c,sender_name:n,from:s,reply_to:s,system_email:!0,subject:`[Nova ITSM] ${e.title}`,html:`<!DOCTYPE html>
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
        <strong>Assigned / Action by:</strong> ${n} &nbsp;|&nbsp; <strong>Support Desk:</strong> support@cybaemtech.com
      </div>
    </div>
  </div>
</body>
</html>`}})}catch(t){console.error("Error sending module notification email:",t)}}const u=async e=>p({user_email:e.user_email,title:e.title,message:e.message,module:e.module,entityId:e.entity_id||e.entityId}),g=e=>o.functions.invoke("send-welcome-email",{body:{action:"send_all",tenant_id:e}});export{u as f,g as s};
