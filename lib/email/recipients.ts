import { serviceClient } from "@/lib/supabase/service";

// Moderators and super admins from admin_roles; falls back to MODERATOR_EMAILS
export async function moderatorEmails(): Promise<string[]> {
  try {
    const admin = serviceClient();
    const { data } = await admin
      .from("admin_roles")
      .select("user_id")
      .in("role", ["moderator", "super_admin"]);

    const emails = await Promise.all(
      (data ?? []).map(async (r: { user_id: string }) => {
        const res = await admin.auth.admin.getUserById(r.user_id);
        return res.data.user?.email ?? null;
      })
    );
    const found = Array.from(new Set(emails.filter((e): e is string => !!e)));
    if (found.length) return found;
  } catch (err) {
    console.error("[email] moderator lookup failed:", err);
  }

  return (process.env.MODERATOR_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}