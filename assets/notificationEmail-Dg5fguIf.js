import{s}from"./index-C98vHYgR.js";const c=async e=>{console.log("[fireNotificationEmail] Invoking send-email directly for:",e.user_email,e.event_type);try{const o=e.details?Object.entries(e.details).map(([r,i])=>`<tr><td style="padding:6px 12px;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb;">${r}</td><td style="padding:6px 12px;color:#1f2937;border-bottom:1px solid #e5e7eb;">${i}</td></tr>`).join(""):"",a=`
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;background:#ffffff;">
        <div style="background:linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%);color:#ffffff;padding:24px;text-align:center;">
          <h1 style="margin:0;font-size:20px;font-weight:700;">${e.title}</h1>
        </div>
        <div style="padding:24px;color:#111827;font-size:14px;line-height:1.6;">
          <p style="font-size:15px;margin-top:0;">${e.message}</p>
          ${o?`
            <div style="margin-top:20px;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
              <table style="width:100%;border-collapse:collapse;font-size:13px;">
                <tbody>${o}</tbody>
              </table>
            </div>
          `:""}
          <div style="margin-top:24px;padding-top:16px;border-top:1px solid #f3f4f6;color:#6b7280;font-size:12px;text-align:center;">
            Sent by <strong>Cybaem Nova ITSM</strong>
          </div>
        </div>
      </div>
    `,t=await s.functions.invoke("send-email",{body:{to:e.user_email,subject:`🔔 ${e.title}`,html:a,email_type:"notification",notification_type:e.event_type,module_source:e.module,sender_name:e.sender_name||"IT Support",from:"sujay.palande@cybaemtech.com",reply_to:e.reply_to||e.from||e.user_email||"support@cybaemtech.com",cc:e.cc||(e.user_email.toLowerCase()!=="support@cybaemtech.com"?["support@cybaemtech.com"]:void 0)}});if(t.error){let r=t.error.message||"SMTP Email Dispatch Failed";try{if(t.error.context?.json){const i=await t.error.context.json();(i?.error||i?.message)&&(r=i.error||i.message)}}catch{}return t.data&&(t.data.error||t.data.message)&&(r=t.data.error||t.data.message),console.warn("[fireNotificationEmail] send-email returned error:",r),{success:!1,error:r}}if(t.data?.success===!1){const r=t.data?.error||t.data?.message||"Email dispatch rejected";return console.warn("[fireNotificationEmail] send-email returned success=false:",r),{success:!1,error:r}}return console.log("[fireNotificationEmail] Direct SMTP send-email success response for",e.user_email,":",t),{success:!0,data:t.data}}catch(o){return console.error("[fireNotificationEmail] Direct SMTP send-email failed:",o),{success:!1,error:o?.message||"Notification email dispatch failed"}}},d=e=>s.functions.invoke("send-welcome-email",{body:{action:"send_all",tenant_id:e}});export{c as f,d as s};
