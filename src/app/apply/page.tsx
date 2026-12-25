"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowUpRight, LoaderCircle, ShieldCheck } from "lucide-react";
import { callInnerCircleApi } from "@/lib/supabase/edge";

const inputClass = "mt-2 w-full border border-[#68404a]/50 bg-[#100b0d] px-4 py-3 text-[17px] text-[#e0d2bd] outline-none placeholder:text-[#71645d] focus:border-[#a5162b]";
const labelClass = "font-cinzel text-[9px] tracking-[.18em] text-[#b79c7d]";

export default function ApplyPage() {
  const [busy,setBusy]=useState(false); const [done,setDone]=useState(false); const [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form=new FormData(event.currentTarget);
    const password=String(form.get("password")??""); const confirmPassword=String(form.get("confirm_password")??"");
    if(password.length<12){setError("Choose a password with at least 12 characters.");setBusy(false);return;}
    if(password!==confirmPassword){setError("Your passwords do not match.");setBusy(false);return;}
    const payload={full_name:String(form.get("full_name")??"").trim(),email:String(form.get("email")??"").trim().toLowerCase(),password,reason:String(form.get("reason")??"").trim(),personality:String(form.get("personality")??"").trim(),contribution:String(form.get("contribution")??"").trim(),additional_notes:String(form.get("additional_notes")??"").trim()};
    try { await callInnerCircleApi({action:"submit_application",...payload}); setDone(true); }
    catch(e) { setError(e instanceof Error?e.message:"Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }
  return <main className="site-shell min-h-svh px-5 py-8 md:px-8"><div className="relative z-10 mx-auto max-w-2xl">
    <Link href="/" className="font-cinzel inline-flex items-center gap-2 text-[10px] tracking-[.18em] text-[#a98e76]"><ArrowLeft size={14}/> RETURN TO THE ENTRANCE</Link>
    <div className="mt-12 border border-[#765238]/35 bg-[#0b0809]/85 p-6 shadow-2xl md:p-10"><div className="eyebrow">Private membership · Proposal</div><h1 className="font-blackletter mt-5 text-5xl text-[#e0d2bd] md:text-6xl">A place among us.</h1>
    {done?<div className="mt-10 border-t border-[#765238]/30 pt-8"><ShieldCheck className="mb-5 text-[#a48650]" size={28}/><h2 className="font-decorative text-xl text-[#d5c8b4]">Proposal received.</h2><p className="mt-4 text-lg leading-relaxed text-[#a99c8e]">Your proposal has been received. It will be reviewed by the leadership. Your sign-in account remains inactive while your proposal is reviewed. Approval activates it; rejection removes the pending account.</p><Link href="/" className="primary-cta font-cinzel mt-8 inline-flex min-h-11 items-center gap-2 px-6 text-[10px] tracking-[.18em]">RETURN <ArrowUpRight size={13}/></Link></div>:
    <><p className="mt-4 text-lg leading-relaxed text-[#a99c8e]">Tell us who you are, why you wish to join, and what you would bring to the circle.</p>
    <form onSubmit={submit} className="mt-8 space-y-6">
      <div><label className={labelClass}>FULL NAME</label><input className={inputClass} name="full_name" autoComplete="name" minLength={2} maxLength={120} required/></div>
      <div><label className={labelClass}>EMAIL ADDRESS</label><input className={inputClass} name="email" type="email" autoComplete="email" maxLength={254} required/></div>
      <div><label className={labelClass}>CREATE A PASSWORD (12+ CHARACTERS)</label><input className={inputClass} name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/><p className="mt-2 text-xs text-[#786b60]">Your password is stored securely by the sign-in system, never in your proposal. You can use it if your application is approved.</p></div>
      <div><label className={labelClass}>CONFIRM PASSWORD</label><input className={inputClass} name="confirm_password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></div>
      <div><label className={labelClass}>WHY DO YOU WANT TO JOIN?</label><textarea className={inputClass} name="reason" rows={4} minLength={20} maxLength={2000} required/></div>
      <div><label className={labelClass}>DESCRIBE YOUR PERSONALITY</label><textarea className={inputClass} name="personality" rows={3} minLength={10} maxLength={1200} required/></div>
      <div><label className={labelClass}>WHAT WOULD YOU CONTRIBUTE?</label><textarea className={inputClass} name="contribution" rows={3} minLength={10} maxLength={1200} required/></div>
      <div><label className={labelClass}>ANYTHING ELSE? (OPTIONAL)</label><textarea className={inputClass} name="additional_notes" rows={3} maxLength={2000}/></div>
      {error&&<p role="alert" className="border border-[#a5162b]/50 bg-[#3b0712]/30 p-3 text-sm text-[#e7aab0]">{error}</p>}
      <button disabled={busy} className="primary-cta font-cinzel inline-flex min-h-12 w-full items-center justify-center gap-3 px-6 text-[10px] tracking-[.2em] disabled:opacity-60">{busy?<LoaderCircle className="animate-spin" size={15}/>:null}{busy?"SUBMITTING":"SUBMIT PROPOSAL"} <ArrowUpRight size={14}/></button>
      <p className="text-center text-xs leading-relaxed text-[#786b60]">Your sign-in is held inactive until the leader approves your proposal. Rejection silently removes the pending account.</p>
    </form></>}
    </div></div></main>;
}