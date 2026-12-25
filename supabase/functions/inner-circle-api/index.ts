import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.90.0";

// The API authenticates and authorizes every privileged action itself.
// Wildcard CORS is safe here (no cookies/credentials are allowed) and avoids
// stale deployment-specific origins breaking preview and production forms.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
};
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type":"application/json", "Cache-Control":"no-store" } });
const url = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, serviceKey, { auth: { persistSession:false, autoRefreshToken:false } });
const validEmail = (value:string) => { const parts=value.split("@"); return parts.length===2 && parts[0].length>0 && parts[1].includes(".") && !parts[1].startsWith(".") && !parts[1].endsWith(".") && !Array.from(value).some(c=>c.charCodeAt(0)<=32); };
async function audit(actor:string,action:string,target_type:string,target_id:string,metadata:Record<string,unknown>={}) { await admin.from("admin_audit_log").insert({actor_id:actor,action,target_type,target_id,metadata}); }
const digest = async (value:string) => {
 const bytes = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
 return Array.from(new Uint8Array(bytes)).map(b=>b.toString(16).padStart(2,"0")).join("");
};
async function leaderFrom(req:Request) {
 const auth = req.headers.get("Authorization") ?? "";
 const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
 if (!token) return null;
 const { data:{user}, error } = await admin.auth.getUser(token);
 if (error || !user) return null;
 const { data:membership } = await admin.from("memberships").select("role,status").eq("user_id",user.id).maybeSingle();
 if (!membership || membership.status!=="active" || membership.role!=="leader") return null;
 return user;
}

function temporaryPassword(){const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";const bytes=crypto.getRandomValues(new Uint8Array(24));return Array.from(bytes,b=>alphabet[b%alphabet.length]).join("")+"aA7!";}
async function deliverMemberCredentials(email:string,displayName:string,invitationId:string,existingAuthId?:string|null){
 const siteUrl=(Deno.env.get("SITE_URL")??"https://inner-circle-git-build-foundation-lilnumas-projects.vercel.app").replace(/\/$/,"");
 const apiKey=Deno.env.get("RESEND_API_KEY");const from=Deno.env.get("RESEND_FROM_EMAIL");
 if(!apiKey||!from) return {ok:false as const,error:"Email service is not configured. Check RESEND_API_KEY and RESEND_FROM_EMAIL in Supabase secrets."};
 const password=temporaryPassword();
 let authUser:any=null;
 if(existingAuthId){const {data,error}=await admin.auth.admin.updateUserById(existingAuthId,{password,email_confirm:true,user_metadata:{display_name:displayName,must_change_password:true,inner_circle_invitation_id:invitationId}});if(error)return {ok:false as const,error:error.message};authUser=data.user;}
 else {
  const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{display_name:displayName,must_change_password:true,inner_circle_invitation_id:invitationId}});
  if(error){
   // Recover accounts created by the previous invitation flow so retries do not create duplicates.
   const {data:list}=await admin.auth.admin.listUsers({page:1,perPage:1000});
   const existing=list?.users?.find((u:any)=>u.email?.toLowerCase()===email.toLowerCase());
   if(!existing)return {ok:false as const,error:error.message};
   const {data:updated,error:updateError}=await admin.auth.admin.updateUserById(existing.id,{password,email_confirm:true,user_metadata:{...existing.user_metadata,display_name:displayName,must_change_password:true,inner_circle_invitation_id:invitationId}});
   if(updateError)return {ok:false as const,error:updateError.message};authUser=updated.user;
  }else authUser=data.user;
 }
 const html=`<!doctype html><html><body style="margin:0;background:#080506;color:#e7d8c4;font-family:Georgia,serif;padding:36px"><div style="max-width:560px;margin:auto;border:1px solid #79533b;padding:36px;background:#10090c"><p style="color:#c4a77b;letter-spacing:4px;font-size:11px">THE INNER CIRCLE</p><h1 style="font-size:34px;font-weight:normal">Your place awaits.</h1><p>Welcome, ${displayName.replace(/[&<>"]/g,(c:string)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]!))}. Your membership has been approved.</p><p><a href="${siteUrl}/login" style="display:inline-block;background:#741326;color:#fff;padding:14px 22px;text-decoration:none">ENTER THE CIRCLE</a></p><p style="color:#c4a77b">LOGIN DETAILS</p><p>Email: <strong>${email}</strong></p><p>Temporary password: <strong style="font-size:18px;letter-spacing:1px">${password}</strong></p><p style="color:#b5a495;font-size:13px">For your security, you must choose a new password immediately after your first login. This temporary password should not be shared.</p></div></body></html>`;
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},body:JSON.stringify({from,to:[email],subject:"Welcome to The Inner Circle — your access details",html})});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)return {ok:false as const,error:String(result?.message??result?.name??("Resend returned HTTP "+response.status))};
 return {ok:true as const,userId:authUser.id};
}

Deno.serve(async (req:Request) => {
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 if(req.method!=="POST") return json({error:"Method not allowed"},405);
 let body:Record<string,unknown>;
 try { body=await req.json(); } catch { return json({error:"Invalid JSON"},400); }
 const action=String(body.action??"");
 if(action==="submit_application") {
   const forwarded=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
   const email=String(body.email??"").trim().toLowerCase();
   const fingerprint=await digest(forwarded+"|"+email);
   const {data:allowed,error:limitError}=await admin.rpc("consume_application_rate_limit",{p_fingerprint:fingerprint});
   if(limitError) return json({error:"Submission service unavailable"},503);
   if(!allowed) return json({error:"Too many proposals from this connection. Please try again later."},429);
   const full_name=String(body.full_name??"").trim();
   const reason=String(body.reason??"").trim();
   const personality=String(body.personality??"").trim();
   const contribution=String(body.contribution??"").trim();
   const additional_notes=String(body.additional_notes??"").trim();
   const password=String(body.password??"");
   if(full_name.length<2||full_name.length>120||!validEmail(email)||email.length>254||
      password.length<12||password.length>128||
      reason.length<20||reason.length>2000||personality.length<10||personality.length>1200||
      contribution.length<10||contribution.length>1200||additional_notes.length>2000) return json({error:"Please check the required fields. Passwords must be 12–128 characters."},400);
   const {data:authResult,error:authCreateError}=await admin.auth.admin.createUser({email,password,email_confirm:false,user_metadata:{display_name:full_name,inner_circle_pending_application:"true"}});
   if(authCreateError||!authResult.user) { const detail=String(authCreateError?.message??"").toLowerCase(); const duplicate=detail.includes("already")||detail.includes("registered")||detail.includes("exists")||authCreateError?.code==="user_already_exists"; console.error("pending account creation failed",{code:authCreateError?.code,status:authCreateError?.status,message:authCreateError?.message}); return json({error:duplicate?"An account already exists for this email. Sign in if it is already approved, or contact the leader if you previously submitted an application.":"Supabase could not create this account. Check the email address and password, then try again. If it continues, contact the leader."},409); }
   const {error}=await admin.from("applications").insert({full_name,email,reason,personality,contribution,additional_notes,auth_user_id:authResult.user.id});
   if(error){
     await admin.auth.admin.deleteUser(authResult.user.id);
     if(error.code==="23505") return json({error:"A proposal for this email is already being reviewed."},409);
     return json({error:"We could not submit your proposal. Please try again later."},500);
   }
   return json({ok:true});
 }
 if(action==="complete_invitation") {
   const auth=req.headers.get("Authorization")??"";
   const token=auth.startsWith("Bearer ")?auth.slice(7):"";
   const {data:{user},error}=await admin.auth.getUser(token);
   if(error||!user) return json({error:"Sign in through the invitation link first"},401);
   const invitationId=String(body.invitation_id??user.user_metadata?.inner_circle_invitation_id??"");
   const {data:invitation}=await admin.from("invitations").select("*").eq("id",invitationId).maybeSingle();
   if(!invitation||invitation.email!==user.email||invitation.status!=="pending"||new Date(invitation.expires_at)<new Date()) return json({error:"This invitation is invalid or expired"},403);
   const {error:memberError}=await admin.from("memberships").upsert({user_id:user.id,role:"member",status:"active",joined_at:new Date().toISOString(),deactivated_at:null},{onConflict:"user_id",ignoreDuplicates:true});
   if(memberError) return json({error:"Could not activate membership"},500);
   await admin.from("invitations").update({status:"accepted",accepted_at:new Date().toISOString()}).eq("id",invitation.id);
   await audit(user.id,"invitation.accepted","invitation",invitation.id,{});
   return json({ok:true});
 }
 const user=await leaderFrom(req);
 if(!user) return json({error:"Unauthorized"},401);

 if(action==="list_applications") {
   const {data,error}=await admin.from("applications").select("*").order("created_at",{ascending:false}).limit(200);
   if(error) return json({error:"Could not load proposals"},500);
   return json({applications:data});
 }
 if(action==="review_application") {
   const id=String(body.application_id??"");
   const decision=String(body.decision??"");
   if(!id||!["accept","reject"].includes(decision)) return json({error:"Invalid review request"},400);
   const {data:application,error:readError}=await admin.from("applications").select("*").eq("id",id).maybeSingle();
   if(readError||!application) return json({error:"Proposal not found"},404);
   if(decision==="reject") {
     const {error}=await admin.from("applications").update({status:"rejected",reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("id",id).eq("status","pending");
     if(error) return json({error:"Could not reject proposal"},500);
     if(application.auth_user_id) await admin.auth.admin.deleteUser(application.auth_user_id);
     await audit(user.id,"application.rejected","application",id,{email:application.email});
     return json({ok:true});
   }
   if(!application.auth_user_id) return json({error:"This proposal predates password registration. Ask the applicant to submit a new proposal with a password."},409);
   const {data:authUpdate,error:authUpdateError}=await admin.auth.admin.updateUserById(application.auth_user_id,{email_confirm:true,app_metadata:{membership_approved:true}});
   if(authUpdateError||!authUpdate.user) return json({error:"Could not activate the applicant's sign-in account."},500);
   const {error:memberError}=await admin.from("memberships").upsert({user_id:application.auth_user_id,role:"member",status:"active",joined_at:new Date().toISOString(),deactivated_at:null},{onConflict:"user_id"});
   if(memberError) return json({error:"Account verified, but membership activation failed. Retry approval."},500);
   const {error:profileError}=await admin.from("profiles").upsert({id:application.auth_user_id,display_name:application.full_name},{onConflict:"id"});
   if(profileError) return json({error:"Membership activated, but profile creation failed. Contact the leader."},500);
   const {error:updateError}=await admin.from("applications").update({status:"accepted",reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("id",id).eq("status","pending");
   if(updateError) return json({error:"Membership activated, but proposal status could not be updated."},500);
   await audit(user.id,"application.accepted","application",id,{user_id:application.auth_user_id,delivery:"no-email-password-set-at-application"});
   return json({ok:true,delivery:"not-required",message:"Approved. The applicant can now sign in with the password they chose."});
 }
 if(action==="create_invitation") {
   const email=String(body.email??"").trim().toLowerCase();
   const display_name=String(body.display_name??"").trim();
   if(!validEmail(email)||email.length>254||display_name.length<2||display_name.length>80) return json({error:"Enter a valid email and display name"},400);
   const {data:existing}=await admin.from("invitations").select("id,status").eq("email",email).in("status",["pending","delivery_failed"]).maybeSingle();
   if(existing) return json({error:"An invitation for this address is already pending or needs retry."},409);
   const {data:invitation,error:createError}=await admin.from("invitations").insert({email,invited_by:user.id,status:"pending",expires_at:new Date(Date.now()+72*60*60*1000).toISOString()}).select().single();
   if(createError||!invitation) return json({error:"Could not create invitation record"},500);
   const siteUrl="https://inner-circle-git-build-foundation-lilnumas-projects.vercel.app";
   const {data,error}=await admin.auth.admin.inviteUserByEmail(email,{redirectTo:siteUrl+"/invite/accept",data:{display_name,inner_circle_invitation_id:invitation.id}});
   if(error) {
     await admin.from("invitations").update({status:"delivery_failed"}).eq("id",invitation.id);
     await audit(user.id,"invitation.delivery_failed","invitation",invitation.id,{message:error.message});
     return json({ok:true,delivery:"failed",message:"Invitation record saved, but email delivery failed. Retry it from the invitation register."});
   }
   await admin.from("invitations").update({auth_invitation_id:data.user.id}).eq("id",invitation.id);
   await audit(user.id,"invitation.created","invitation",invitation.id,{});
   return json({ok:true,delivery:"sent"});
 }
 if(action==="retry_invitation") {
   const id=String(body.invitation_id??"");
   const {data:invitation}=await admin.from("invitations").select("*,applications(full_name)").eq("id",id).maybeSingle();
   if(!invitation||!["delivery_failed","pending"].includes(invitation.status)) return json({error:"Invitation cannot be retried"},404);
   const {data:app}=invitation.application_id?await admin.from("applications").select("full_name").eq("id",invitation.application_id).maybeSingle():{data:null};
   const delivery=await deliverMemberCredentials(invitation.email,invitation.applications?.full_name??app?.full_name??"Member",id,invitation.auth_invitation_id);
   if(!delivery.ok){await admin.from("invitations").update({status:"delivery_failed"}).eq("id",id);return json({ok:true,delivery:"failed",message:"Invitation email could not be sent: "+delivery.error});}
   await admin.from("invitations").update({status:"pending",auth_invitation_id:delivery.userId,expires_at:new Date(Date.now()+24*60*60*1000).toISOString()}).eq("id",id);
   return json({ok:true,delivery:"sent"});
 }
 if(action==="list_invitations") {
   const {data,error}=await admin.from("invitations").select("*,applications(full_name)").order("created_at",{ascending:false}).limit(200);
   if(error) return json({error:"Could not load invitations"},500);
   return json({invitations:data});
 }
 if(action==="list_members") {
   const {data,error}=await admin.from("memberships").select("id,user_id,role,status,joined_at,deactivated_at,profiles(display_name,codename,avatar_path,bio,personality,quote)").order("joined_at",{ascending:true});
   if(error) return json({error:"Could not load members"},500);
   return json({members:data});
 }
 if(action==="set_membership_status") {
   const userId=String(body.user_id??"");
   const status=String(body.status??"");
   if(!userId||!["active","inactive"].includes(status)||userId===user.id) return json({error:"Invalid membership change"},400);
   const {data:target}=await admin.from("memberships").select("role,status").eq("user_id",userId).maybeSingle();
   if(!target) return json({error:"Member not found"},404);
   if(target.role==="leader") return json({error:"Leader membership cannot be changed here"},403);
   const {error}=await admin.from("memberships").update({status,deactivated_at:status==="inactive"?new Date().toISOString():null}).eq("user_id",userId);
   if(error) return json({error:"Could not update membership"},500);
   await audit(user.id,"membership."+status,"membership",userId,{});
   return json({ok:true});
 }
 if(action==="update_member_role") {
   const userId=String(body.user_id??"");
   const role=String(body.role??"");
   if(!userId||!["member","leader"].includes(role)||userId===user.id) return json({error:"Invalid role change"},400);
   return json({error:"Leader role transfer is disabled. This site supports one fixed leader identity."},403);
 }
 if(action==="admin_update_profile") {
   const userId=String(body.user_id??"");
   const display_name=String(body.display_name??"").trim();
   const codename=String(body.codename??"").trim();
   const bio=String(body.bio??"").trim();
   const personality=String(body.personality??"").trim();
   const quote=String(body.quote??"").trim();
   if(!userId||display_name.length<1||display_name.length>80||codename.length>40||bio.length>1200||personality.length>800||quote.length>240) return json({error:"Profile fields are invalid"},400);
   const {data:target}=await admin.from("memberships").select("role").eq("user_id",userId).maybeSingle();
   if(!target||target.role==="leader") return json({error:"This profile cannot be edited here"},403);
   const {error}=await admin.from("profiles").update({display_name,codename:codename||null,bio,personality,quote}).eq("id",userId);
   if(error) return json({error:"Could not update profile. Codename may already be in use."},400);
   await audit(user.id,"profile.admin_updated","profile",userId,{});
   return json({ok:true});
 }
 if(action==="list_moderation") {
   const [{data:messages,error:messageError},{data:attachments,error:attachmentError}]=await Promise.all([
     admin.from("messages").select("id,sender_id,content,created_at,deleted_at").order("created_at",{ascending:false}).limit(100),
     admin.from("attachments").select("id,uploaded_by,file_name,mime_type,size_bytes,storage_path,created_at").order("created_at",{ascending:false}).limit(100)
   ]);
   if(messageError||attachmentError) return json({error:"Could not load moderation queue"},500);
   return json({messages,attachments});
 }
 if(action==="moderate_message") {
   const id=String(body.message_id??"");
   const mode=String(body.mode??"");
   if(!id||!["remove","restore"].includes(mode)) return json({error:"Invalid moderation request"},400);
   const update=mode==="remove"?{deleted_at:new Date().toISOString(),content:"Message removed by leadership"}:{deleted_at:null};
   const {error}=await admin.from("messages").update(update).eq("id",id);
   if(error) return json({error:"Could not moderate message"},500);
   await audit(user.id,"message."+mode,"message",id,{});
   return json({ok:true});
 }
 if(action==="remove_attachment") {
   const id=String(body.attachment_id??"");
   const {data:attachment}=await admin.from("attachments").select("storage_path,file_name").eq("id",id).maybeSingle();
   if(!attachment) return json({error:"File not found"},404);
   const {error:storageError}=await admin.storage.from("inner-circle-private").remove([attachment.storage_path]);
   if(storageError) return json({error:"Storage deletion failed"},500);
   const {error}=await admin.from("attachments").delete().eq("id",id);
   if(error) return json({error:"File metadata could not be removed"},500);
   await audit(user.id,"attachment.removed","attachment",id,{file_name:attachment.file_name});
   return json({ok:true});
 }
 if(action==="list_audit") {
   const {data,error}=await admin.from("admin_audit_log").select("*").order("created_at",{ascending:false}).limit(200);
   if(error) return json({error:"Could not load audit log"},500);
   return json({events:data});
 }
 return json({error:"Unknown action"},400);
});