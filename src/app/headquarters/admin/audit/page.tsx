"use client";
import {useEffect,useState} from "react";
import {callInnerCircleApi} from "@/lib/supabase/edge";
type Event={id:string;action:string;target_type:string;target_id:string|null;created_at:string;metadata:Record<string,unknown>};
export default function AuditPage(){
 const [events,setEvents]=useState<Event[]>([]);const [error,setError]=useState("");
 useEffect(()=>{void callInnerCircleApi<{events:Event[]}>({action:"list_audit"}).then(d=>setEvents(d.events??[])).catch(e=>setError(e instanceof Error?e.message:"Unable to load audit log."));},[]);
 return <section><h2 className="font-decorative text-2xl text-[#d5c8b4]">Administrative record</h2>{error&&<p className="mt-4 text-sm text-[#e7aab0]">{error}</p>}<div className="mt-5 space-y-2">{events.map(e=><article key={e.id} className="border border-[#765238]/25 bg-[#0b0809]/75 p-4"><p className="font-cinzel text-[10px] tracking-[.12em] text-[#c5a77a]">{e.action}</p><p className="mt-1 text-sm text-[#a99c8e]">{e.target_type} · {e.target_id??"—"} · {new Date(e.created_at).toLocaleString()}</p></article>)}</div></section>;
}