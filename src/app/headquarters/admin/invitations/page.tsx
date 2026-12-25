"use client";
import {useEffect,useState} from "react";
import {callInnerCircleApi} from "@/lib/supabase/edge";
type Invitation={id:string;email:string;status:string;expires_at:string;created_at:string;applications?:{full_name?:string}|null};
export default function InvitationsAdmin(){
 const [items,setItems]=useState<Invitation[]>([]);const [error,setError]=useState("");const [busy,setBusy]=useState("");
 async function load(){try{const d=await callInnerCircleApi<{invitations:Invitation[]}>({action:"list_invitations"});setItems(d.invitations??[]);}catch(e){setError(e instanceof Error?e.message:"Unable to load invitations.");}}
 useEffect(()=>{void load();},[]);
 async function retry(id:string){setBusy(id);setError("");try{await callInnerCircleApi({action:"retry_invitation",invitation_id:id});await load();}catch(e){setError(e instanceof Error?e.message:"Retry failed.");}finally{setBusy("");}}
 return <section><h2 className="font-decorative text-2xl text-[#d5c8b4]">Invitation register</h2>{error&&<p className="mt-4 text-sm text-[#e7aab0]">{error}</p>}<div className="mt-5 space-y-3">{items.map(i=><article key={i.id} className="flex flex-wrap items-center justify-between gap-4 border border-[#765238]/30 bg-[#0b0809]/80 p-5"><div><p className="text-[#e0d2bd]">{i.email}</p><p className="mt-1 text-xs text-[#928477]">{i.applications?.full_name??"Direct invitation"} · {i.status.toUpperCase()} · Expires {new Date(i.expires_at).toLocaleDateString()}</p></div>{["delivery_failed","pending"].includes(i.status)&&<button disabled={!!busy} onClick={()=>void retry(i.id)} className="secondary-cta px-4 py-2 font-cinzel text-[9px] tracking-[.12em]">{busy===i.id?"SENDING":"RETRY EMAIL"}</button>}</article>)}{items.length===0&&<p className="text-[#928477]">No invitations yet.</p>}</div></section>;
}