import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminRole } from "@/lib/admin";
import { can } from "@/lib/admin-roles";
import DecisionButtons from "./DecisionButtons";

type P = Promise<{ id: string }>;

export default function VerificationDetailPage({ params }: { params: P }) {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 16 }}>
      <Suspense fallback={<p>Loading request...</p>}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}

async function Detail({ params }: { params: P }) {
  await connection();
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const myRole = await getAdminRole();
  if (!can(myRole, ["moderator"])) redirect("/");

  const admin = await createAdminClient();
  const { data: row } = await admin
    .from("verification_requests")
    .select("*")
    .eq("id", id)
    .single();
  if (!row) notFound();

  const [prof, au, idUrl, headUrl] = await Promise.all([
    admin.from("profiles").select("*").eq("id", row.user_id).single(),
    admin.auth.admin.getUserById(row.user_id),
    admin.storage.from("verification-docs").createSignedUrl(row.id_card_path, 600),
    admin.storage.from("verification-docs").createSignedUrl(row.headshot_path, 600),
  ]);
  const p: any = prof.data;
  const email = au.data?.user?.email ?? "-";

  const field = (label: string, value: string | null | undefined) => (
    <div style={{ padding: "8px 0", borderBottom: "1px solid var(--dp-line)" }}>
      <div style={{ fontSize: 12, opacity: 0.7 }}>{label}</div>
      <div style={{ fontWeight: 600 }}>{value || "Not provided"}</div>
    </div>
  );

  const img = (url: string | undefined, alt: string) =>
    url ? (
      <a href={url} target="_blank" rel="noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={alt} style={{ width: "100%", borderRadius: 10, border: "1px solid var(--dp-line)" }} />
      </a>
    ) : (
      <p style={{ color: "#e5484d", fontSize: 13 }}>Can not load image</p>
    );

  return (
    <>
      <Link href="/admin" style={{ fontSize: 14, textDecoration: "underline" }}>
        &larr; Back to requests
      </Link>
      <h1 style={{ fontSize: 20, fontWeight: 700, margin: "12px 0" }}>Verification request</h1>

      <div style={{ marginBottom: 20 }}>
        {field("Full name", row.full_name ?? p?.full_name)}
        {field("Matric number", row.matric_number)}
        {field("Address", row.address)}
        {field("Email", email)}
        {field("Phone", p?.phone)}
        {field("Campus", p?.campus)}
        {field("Submitted", new Date(row.created_at).toLocaleString())}
        {field("Status", row.status)}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div>
          <p style={{ fontSize: 12, opacity: 0.7, marginBottom: 6 }}>Live headshot</p>
          {img(headUrl.data?.signedUrl, "Headshot")}
        </div>
        <div>
          <p style={{ fontSize: 12, opacity: 0.7, marginBottom: 6 }}>Student ID card</p>
          {img(idUrl.data?.signedUrl, "Student ID card")}
        </div>
      </div>

      {row.status === "pending" ? (
        <DecisionButtons requestId={row.id} />
      ) : (
        <p style={{ marginTop: 16, fontWeight: 600 }}>
          Already {row.status}
          {row.note ? `: ${row.note}` : ""}
        </p>
      )}
    </>
  );
}
