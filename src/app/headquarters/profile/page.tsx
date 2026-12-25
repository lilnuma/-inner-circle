"use client";
import {useEffect,useState} from "react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";

export default function ProfilePage(){
 const [values,setValues]=useState({display_name:"",codename:"",bio:"",personality:"",quote:""});
 const [avatarPath,setAvatarPath]=useState("");const [avatarUrl,setAvatarUrl]=useState("");
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 useEffect(()=>{let cancelled=false;const load=async()=>{try{const s=getSupabaseBrowserClient();const {data:{user},error:authError}=await s.auth.getUser();if(authError)throw authError;if(!user)throw new Error("Your session has expired.");const {data,error}=await s.from("profiles").select("display_name,codename,bio,personality,quote,avatar_path").eq("id",user.id).single();if(error)throw error;if(!cancelled&&data){setValues({display_name:data.display_name??"",codename:data.codename??"",bio:data.bio??"",personality:data.personality??"",quote:data.quote??""});setAvatarPath(data.avatar_path??"");if(data.avatar_path){const {data:signed,error:signedError}=await s.storage.from("inner-circle-private").createSignedUrl(data.avatar_path,3600);if(signedError)throw signedError;if(!cancelled)setAvatarUrl(signed?.signedUrl??"");}}}catch(error){if(!cancelled)setMessage("Could not load your dossier: "+(error instanceof Error?error.message:"Unknown error"));}};void load();return()=>{cancelled=true;};},[]);
 const update=(key:keyof typeof values,value:string)=>setValues(v=>({...v,[key]:value}));
 async function save(){setBusy(true);setMessage("");const s=getSupabaseBrowserClient();const {data:{user}}=await s.auth.getUser();if(!user){setMessage("Session expired.");setBusy(false);return;}const {error}=await s.from("profiles").update({...values,codename:values.codename.trim()||null}).eq("id",user.id);setMessage(error?error.message:"Dossier updated.");setBusy(false);}
 async function uploadAvatar(file?:File){
  if(!file)return;
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>5*1024*1024){setMessage("Choose a PNG, JPG or WebP image under 5 MB.");return;}
  setBusy(true);setMessage("");
  let uploadedPath="";
  try{
   const s=getSupabaseBrowserClient();
   const {data:{user},error:authError}=await s.auth.getUser();
   if(authError)throw authError;
   if(!user)throw new Error("Your session has expired. Sign in again.");
   const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
   uploadedPath=user.id+"/avatars/"+crypto.randomUUID()+"."+ext;
   const {error:uploadError}=await s.storage.from("inner-circle-private").upload(uploadedPath,file,{upsert:false,contentType:file.type,cacheControl:"0"});
   if(uploadError)throw uploadError;
   const {data:signed,error:signedError}=await s.storage.from("inner-circle-private").createSignedUrl(uploadedPath,3600);
   if(signedError)throw signedError;
   const {error:updateError}=await s.from("profiles").update({avatar_path:uploadedPath}).eq("id",user.id);
   if(updateError)throw updateError;
   const oldPath=avatarPath;
   setAvatarPath(uploadedPath);setAvatarUrl(signed.signedUrl);setMessage("Portrait updated successfully.");
   if(oldPath&&oldPath!==uploadedPath){const {error:removeError}=await s.storage.from("inner-circle-private").remove([oldPath]);if(removeError)console.warn("Old portrait cleanup failed",removeError.message);}
   uploadedPath="";
  }catch(error){
   if(uploadedPath){await getSupabaseBrowserClient().storage.from("inner-circle-private").remove([uploadedPath]);}
   const detail=error instanceof Error?error.message:"Unknown upload error";
   setMessage("Portrait upload failed: "+detail);
  }finally{setBusy(false);}
 }
 const field=(key:keyof typeof values,label:string,multi=false)=><label className="block"><span className="font-cinzel text-[9px] tracking-[.18em] text-[#b79c7d]">{label}</span>{multi?<textarea className="mt-2 min-h-28 w-full border border-[#68404a]/50 bg-[#100b0d] p-3 text-[#e0d2bd]" value={values[key]} onChange={e=>update(key,e.target.value)}/>:<input className="mt-2 w-full border border-[#68404a]/50 bg-[#100b0d] p-3 text-[#e0d2bd]" value={values[key]} onChange={e=>update(key,e.target.value)}/>}</label>;
 return <main className="mx-auto max-w-2xl px-5 py-12"><p className="eyebrow">Your dossier</p><h1 className="font-blackletter mt-3 text-6xl text-[#e0d2bd]">Your record.</h1><div className="mt-8 space-y-5 border border-[#765238]/30 bg-[#0b0809]/80 p-7"><div className="flex items-center gap-5"><div className="grid size-20 place-items-center overflow-hidden rounded-full border border-[#927044]/50 bg-[#25070b] font-decorative text-3xl text-[#c5a77a]">{avatarUrl?<img src={avatarUrl} alt="Your portrait" className="size-full object-cover"/>:values.display_name.slice(0,1).toUpperCase()||"?"}</div><label className="secondary-cta cursor-pointer px-4 py-3 font-cinzel text-[9px] tracking-[.14em]">{busy?"PLEASE WAIT":"CHANGE PORTRAIT"}<input type="file" className="hidden" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.currentTarget.value="";void uploadAvatar(file);}}/></label></div>{field("display_name","DISPLAY NAME")}{field("codename","CODENAME")}{field("bio","BIOGRAPHY",true)}{field("personality","PERSONALITY",true)}{field("quote","PERSONAL QUOTE",true)}{message&&<p className="text-sm text-[#c5a77a]">{message}</p>}<button onClick={save} disabled={busy} className="primary-cta font-cinzel min-h-11 w-full text-[10px] tracking-[.2em]">{busy?"SAVING":"SAVE DOSSIER"}</button><p className="text-xs text-[#76675d]">Your role, membership status and account identity cannot be changed here.</p></div></main>;
}