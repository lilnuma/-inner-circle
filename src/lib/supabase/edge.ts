import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export async function callInnerCircleApi<T = Record<string, unknown>>(body: Record<string, unknown>): Promise<T> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.functions.invoke("inner-circle-api", { body });
  if (error) {
    // Supabase wraps non-2xx function responses in FunctionsHttpError.
    // Read the JSON response so the UI can show the actual server-side reason.
    const context = (error as { context?: unknown }).context;
    if (context instanceof Response) {
      try {
        const payload = await context.clone().json() as { error?: string; message?: string };
        throw new Error(payload.error || payload.message || error.message || "The request could not be completed.");
      } catch (readError) {
        if (readError instanceof Error && readError.message !== "Unexpected end of JSON input") throw readError;
      }
    }
    throw new Error(error.message || "The request could not be completed.");
  }
  if (data?.error) throw new Error(String(data.error));
  return data as T;
}
