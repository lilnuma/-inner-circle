import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, LogOut, MessageSquare, Megaphone, Shield, Users, UserRound } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function HeadquartersLayout({children}:{children:React.ReactNode}) {
  const supabase=await createSupabaseServerClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  if(user.user_metadata?.must_change_password) redirect("/set-password");
  const {data:membership}=await supabase.from("memberships").select("role,status").eq("user_id",user.id).maybeSingle();
  if(!membership||membership.status!=="active") redirect("/login?inactive=1");
  const links=[{href:"/headquarters/home",label:"Home",icon:Shield},{href:"/headquarters/members",label:"Members",icon:Users},{href:"/headquarters/chat",label:"Common room",icon:MessageSquare},{href:"/headquarters/archives",label:"Archives",icon:BookOpen},{href:"/headquarters/announcements",label:"Announcements",icon:Megaphone},{href:"/headquarters/profile",label:"Your dossier",icon:UserRound}];
  return <div className="site-shell min-h-svh"><header className="relative z-10 border-b border-[#765238]/25 bg-[#080506]/85"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-8"><Link href="/headquarters/home" className="font-blackletter text-2xl text-[#e0d2bd]">The Inner Circle</Link><nav className="flex flex-wrap items-center gap-x-5 gap-y-3">{links.map(({href,label,icon:Icon})=><Link key={href} href={href} className="font-cinzel flex items-center gap-2 text-[9px] tracking-[.12em] text-[#a99c8e] hover:text-[#e0d2bd]"><Icon size={13}/>{label}</Link>)}{membership.role==="leader"&&<Link href="/headquarters/admin" className="font-cinzel flex items-center gap-2 text-[9px] tracking-[.12em] text-[#c19a62]"><Shield size={13}/>Admin</Link>}<form action="/auth/signout" method="post"><button aria-label="Sign out" className="text-[#a99c8e] hover:text-white"><LogOut size={15}/></button></form></nav></div></header><div className="relative z-10">{children}</div></div>;
}