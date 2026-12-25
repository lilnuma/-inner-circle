"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, LockKeyhole, LoaderCircle } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setError("");
    const form=new FormData(event.currentTarget);
    try{
      const supabase=getSupabaseBrowserClient();
      const {error:authError}=await supabase.auth.signInWithPassword({
        email:String(form.get("email")??"").trim().toLowerCase(),
        password:String(form.get("password")??"")
      });
      if(authError) throw new Error("Email or password is incorrect, or the account is not yet active.");
      const {data:{user}}=await supabase.auth.getUser();
      window.location.assign(user?.user_metadata?.must_change_password?"/set-password":"/headquarters/home");
    }catch(e){setError(e instanceof Error?e.message:"Unable to sign in.");}
    finally{setBusy(false);}
  }
  return <main className="site-shell flex min-h-svh items-center justify-center px-5 py-10">
    <section className="relative z-10 w-full max-w-md border border-[#765238]/35 bg-[#0b0809]/90 p-7 md:p-10">
      <Link href="/" className="font-cinzel inline-flex items-center gap-2 text-[10px] tracking-[.18em] text-[#a98e76]"><ArrowLeft size={14}/> BACK</Link>
      <div className="seal mx-auto mt-10"><LockKeyhole size={27} className="text-[#c5a77a]"/></div>
      <p className="eyebrow mt-9 text-center">Members only</p>
      <h1 className="font-blackletter mt-3 text-center text-5xl text-[#e0d2bd]">Welcome back.</h1>
      <p className="mt-3 text-center text-lg text-[#a99c8e]">The circle remains closed to the public.</p>
      <form onSubmit={submit} className="mt-9 space-y-5">
        <div><label className="font-cinzel text-[9px] tracking-[.18em] text-[#b79c7d]">EMAIL ADDRESS</label><input className="mt-2 w-full border border-[#68404a]/50 bg-[#100b0d] px-4 py-3 text-[#e0d2bd] outline-none focus:border-[#a5162b]" name="email" type="email" autoComplete="username" required/></div>
        <div><label className="font-cinzel text-[9px] tracking-[.18em] text-[#b79c7d]">PASSWORD</label><input className="mt-2 w-full border border-[#68404a]/50 bg-[#100b0d] px-4 py-3 text-[#e0d2bd] outline-none focus:border-[#a5162b]" name="password" type="password" autoComplete="current-password" required/></div>
        {error&&<p role="alert" className="border border-[#a5162b]/50 bg-[#3b0712]/30 p-3 text-sm text-[#e7aab0]">{error}</p>}
        <button disabled={busy} className="primary-cta font-cinzel flex min-h-12 w-full items-center justify-center gap-3 text-[10px] tracking-[.2em] disabled:opacity-60">{busy?<LoaderCircle className="animate-spin" size={15}/>:null} {busy?"VERIFYING":"ENTER THE CIRCLE"}</button>
      </form>
      <p className="mt-6 text-center text-xs text-[#786b60]">Membership is by invitation only.</p>
    </section>
  </main>;
}