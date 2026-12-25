"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {LoaderCircle,ShieldCheck} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";
import {callInnerCircleApi} from "@/lib/supabase/edge";

export default function InviteAcceptPage(){
 const router=useRouter();const [ready,setReady]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [password,setPassword]=useState("");const [confirmPassword,setConfirmPassword]=useState("");
 useEffect(()=>{let live=true;const run=async()=>{
  const s=getSupabaseBrowserClient();
  const params=new URLSearchParams(window.location.search);
  const code=params.get("code");
  try{
   let {data:{user},error:userError}=await s.auth.getUser();
   if(userError)throw userError;
   if(!user&&code){
    const {error}=await s.auth.exchangeCodeForSession(code);
    if(error)throw error;
    ({data:{user},error:userError}=await s.auth.getUser());
    if(userError)throw userError;
   }
   // Supabase may return invite links using the implicit hash format.
   // Consume the fragment explicitly instead of assuming localhost is the callback.
   if(!user){
    const hash=new URLSearchParams(window.location.hash.replace(/^#/,""));
    const access_token=hash.get("access_token");
    const refresh_token=hash.get("refresh_token");
    if(access_token&&refresh_token){
     const {error}=await s.auth.setSession({access_token,refresh_token});
     if(error)throw error;
     window.history.replaceState(null,"",window.location.pathname+window.location.search);
     ({data:{user},error:userError}=await s.auth.getUser());
     if(userError)throw userError;
    }
   }
   if(!user){if(live)setError("This invitation link is invalid or expired. Ask the leader to send a new one.");return;}
   if(live)setReady(true);
  }catch(error){if(live)setError(error instanceof Error?error.message:"Invitation verification failed.");}
 };void run();return()=>{live=false};},[]);
 async function accept(){setBusy(true);setError("");if(password.length<10){setError("Use a password with at least 10 characters.");setBusy(false);return;}if(password!==confirmPassword){setError("The passwords do not match.");setBusy(false);return;}const s=getSupabaseBrowserClient();const {error:pwError}=await s.auth.updateUser({password});if(pwError){setError(pwError.message);setBusy(false);return;}try{await callInnerCircleApi({action:"complete_invitation"});router.replace("/headquarters/home");}catch(e){setError(e instanceof Error?e.message:"Invitation could not be completed.");}finally{setBusy(false);}}
 return <main className="site-shell flex min-h-svh items-center justify-center px-5 py-10"><section className="relative z-10 w-full max-w-md border border-[#765238]/35 bg-[#0b0809]/90 p-8 text-center"><ShieldCheck className="mx-auto text-[#a48650]" size={30}/><p className="eyebrow mt-6">Invitation acceptance</p><h1 className="font-blackletter mt-3 text-5xl text-[#e0d2bd]">Your place awaits.</h1>{ready?<><p className="mt-4 text-lg text-[#a99c8e]">Set a password to complete your membership.</p><input className="mt-7 w-full border border-[#68404a]/50 bg-[#100b0d] p-3 text-[#e0d2bd]" type="password" autoComplete="new-password" placeholder="Password · at least 10 characters" value={password} onChange={e=>setPassword(e.target.value)}/><input className="mt-3 w-full border border-[#68404a]/50 bg-[#100b0d] p-3 text-[#e0d2bd]" type="password" autoComplete="new-password" placeholder="Confirm password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/><button disabled={busy} onClick={accept} className="primary-cta font-cinzel mt-5 flex min-h-12 w-full items-center justify-center gap-2 text-[10px] tracking-[.18em]">{busy?<LoaderCircle className="animate-spin" size={15}/>:null} COMPLETE MEMBERSHIP</button></>:<p className="mt-5 text-base text-[#a99c8e]">Verifying your invitation link…</p>}{error&&<p role="alert" className="mt-4 text-sm text-[#e7aab0]">{error}</p>}<Link href="/" className="mt-6 inline-block text-xs text-[#927044]">Return to entrance</Link></section></main>;
}