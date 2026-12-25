import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export async function callInnerCircleApi<T = Record<string, unknown>>(body: Record<string, unknown>): Promise<T> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.functions.invoke("inner-circle-api", { body });
  if (error) throw new Error(error.message || "The request could not be completed.");
  if (data?.error) throw new Error(String(data.error));
  return data as T;
}