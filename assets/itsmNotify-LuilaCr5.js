import{s as o}from"./index-B4ML0Xgm.js";import{s as A}from"./sendEmail-BtCYOZyl.js";const q=async a=>{try{let n=a.actor_user_id;if(!n){const{data:{user:e}}=await o.auth.getUser();n=e?.id}return await z(a,n)}catch(n){return console.warn("[itsmNotify] Non-blocking dispatch warning:",n),{success:!0,emailSent:!1,emailCount:0,toEmails:[],fromEmail:"noreply@cybaemtech.com"}}};async function z(a,n){try{if(!a.ticket_id)return{success:!1,emailSent:!1,emailCount:0,toEmails:[],fromEmail:"noreply@cybaemtech.com",error:"No ticket_id provided"};let e=null,b=!1;const{data:y}=await o.from("support_tickets").select("id, ticket_number, subject, priority, status, assigned_to, contact_person_email, client_id, tenant_id").eq("id",a.ticket_id).maybeSingle();if(y)e=y;else{const{data:t}=await o.from("it_tickets").select("id, ticket_number, title, priority, status, assigned_to, tenant_id").eq("id",a.ticket_id).maybeSingle();t&&(e={...t,subject:t.title},b=!0)}if(!e)return{success:!1,emailSent:!1,emailCount:0,toEmails:[],fromEmail:"noreply@cybaemtech.com",error:"Ticket not found"};let g="IT Support";if(n){const{data:t}=await o.from("profiles").select("full_name, email").eq("id",n).maybeSingle();t?.full_name&&(g=t.full_name)}const d=new Set;e.assigned_to&&d.add(e.assigned_to);const h=b?"it_ticket_assignees":"support_ticket_assignees",{data:w}=await o.from(h).select("user_id").eq("ticket_id",a.ticket_id);for(const t of w||[])t.user_id&&d.add(t.user_id);const s=[];if(d.size>0){const{data:t}=await o.from("profiles").select("full_name, email").in("id",Array.from(d));for(const i of t||[])i.email&&i.email.includes("@")&&!i.email.endsWith(".local")&&s.push({full_name:i.full_name||i.email.split("@")[0],email:i.email})}const c=new Set;if(e.contact_person_email&&c.add(e.contact_person_email.trim().toLowerCase()),e.client_id){const{data:t}=await o.from("clients").select("email, contact_email, contact_person_email").eq("id",e.client_id).maybeSingle();t&&(t.email&&c.add(t.email.trim().toLowerCase()),t.contact_email&&c.add(t.contact_email.trim().toLowerCase()),t.contact_person_email&&c.add(t.contact_person_email.trim().toLowerCase()))}const f=Array.from(c).filter(t=>t&&t.includes("@")&&!t.endsWith(".local"));if(s.length===0&&f.length===0)return{success:!0,emailSent:!1,emailCount:0,toEmails:[],fromEmail:"noreply@cybaemtech.com"};const k=s.length>0?s.map(t=>`${t.full_name} <${t.email}>`).join(", "):f.join(", "),x=s.length>0?s.map(t=>t.full_name).join(", "):"Unassigned",S=s.map(t=>t.email),v=Array.from(new Set(["support@cybaemtech.com",...f]));let T="cybaemtech.com";if(e.tenant_id){const{data:t}=await o.from("tenants").select("company_domain, subdomain").eq("id",e.tenant_id).maybeSingle(),i=t?.company_domain||t?.subdomain;if(i)try{const l=i.replace(/^https?:\/\//i,"").split("/")[0].split(":")[0].trim();l&&l.includes(".")&&!l.endsWith(".local")&&(T=l)}catch{}}let u="nova@cybaemtech.com";try{const{data:t}=await o.from("integration_settings").select("from_email, is_enabled").or("integration_name.eq.smtp_itsm,integration_name.eq.smtp").order("is_enabled",{ascending:!1}),i=(t||[]).find(l=>l.from_email);i?.from_email&&(u=i.from_email)}catch{}const m=e.ticket_number||a.ticket_id.slice(0,8),C=`[Nova ITSM] ${m} assigned to ${x||"engineer"}`,r=(e.priority||"medium").toUpperCase(),E=r==="CRITICAL"?"#ef4444":r==="HIGH"?"#f97316":"#fbbf24",$=r==="CRITICAL"||r==="HIGH"?"#ffffff":"#78350f",I=e.due_date?new Date(e.due_date).toLocaleString():"N/A",N=`
      <div style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:650px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background-color:#ffffff;">
        <!-- Header Banner (Table-based layout for Outlook compatibility) -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#7c3aed;color:#ffffff;width:100%;">
          <tr>
            <td style="padding:24px 28px;vertical-align:middle;text-align:left;">
              <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#e9d5ff;font-weight:700;">NOVA ITSM DESK</p>
              <h2 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;line-height:1.2;">Ticket Assigned</h2>
              <div style="margin-top:12px;">
                <span style="background:rgba(255,255,255,0.2);color:#ffffff;padding:4px 10px;border-radius:4px;font-size:12px;font-weight:600;font-family:Consolas,monospace;display:inline-block;">Ticket ${m}</span>
                <span style="background:${E};color:${$};padding:4px 10px;border-radius:4px;font-size:11px;font-weight:700;margin-left:8px;text-transform:uppercase;display:inline-block;">${r} PRIORITY</span>
              </div>
            </td>
            <td style="padding:24px 28px;vertical-align:middle;text-align:right;white-space:nowrap;">
              <div style="font-size:12px;color:#e9d5ff;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;">
                Support &amp; Service Desk
              </div>
            </td>
          </tr>
        </table>

        <!-- Main Body Content -->
        <div style="padding:28px;">
          <p style="font-size:15px;color:#334155;line-height:1.6;margin:0 0 16px;">
            Ticket <strong>${m}</strong> has been assigned to <strong>${x}</strong> by <strong>${g}</strong>.
          </p>

          <p style="font-size:13px;color:#64748b;margin:0 0 24px;">
            Priority: <strong>${r}</strong> &nbsp;|&nbsp; Due: <strong>${I}</strong>
          </p>

          <div style="margin:24px 0 28px 0;text-align:left;">
            <a href="${window.location.origin}/itsm/support/tickets/${e.id}" style="background:#7c3aed;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block;">Open Ticket</a>
          </div>

          <!-- Structured Details Table -->
          <div style="margin-top:32px;border-top:1px solid #e2e8f0;padding-top:20px;">
            <h4 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:700;">TICKET DETAILS</h4>
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;width:120px;font-weight:600;border-bottom:1px solid #e2e8f0;">Ticket #</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${m}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">Subject</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${e.subject||""}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;">Priority</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${r}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;background:#ffffff;">Status</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;background:#ffffff;">${(e.status||"ASSIGNED").toUpperCase()}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>`,p=await A({to:k,cc:v,subject:C,html:N,from:u,reply_to:"support@cybaemtech.com",sender_name:g||"Cybaem Tech Support",allow_alias_from:!0,system_email:!0,email_type:"itsm_notification",module_source:"itsm"}),_=Array.from(new Set([...S,...f]));return{success:!0,emailSent:p.success,emailCount:_.length,toEmails:_,fromEmail:u,error:p.success?void 0:p.message||p.error}}catch(e){return console.error("[itsm-notify] Fallback notification failed:",e),{success:!1,emailSent:!1,emailCount:0,toEmails:[],fromEmail:"noreply@cybaemtech.com",error:e?.message||String(e)}}}export{q as f};
