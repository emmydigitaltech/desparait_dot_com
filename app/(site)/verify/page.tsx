"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import LiveCamera from "@/lib/ui/LiveCamera";
import { announceVerificationRequest } from "@/lib/email/admin-alerts";

type Req = { status: "pending" | "approved" | "rejected"; note: string | null };

export default function VerifyPage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [req, setReq] = useState<Req | null>(null);
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [matric, setMatric] = useState("");
  const [idCard, setIdCard] = useState<File | null>(null);
  const [headshot, setHeadshot] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace("/");
    const { data: me } = await supabase
      .from("profiles")
      .select("is_verified,full_name")
      .eq("id", user.id)
      .single();
    setIsVerified(!!me?.is_verified);
    setFullName((v) => v || me?.full_name || "");
    const { data: r } = await supabase
      .from("verification_requests")
      .select("status,note")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1);
    setReq((r?.[0] as Req) ?? null);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !address.trim() || !matric.trim()) {
      return setErr("Fill in your full name, address and matric number.");
    }
    if (!idCard) return setErr("Upload your student ID card.");
    if (!headshot) return setErr("Take your headshot with the camera.");
    setBusy(true);
    setErr("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      return router.replace("/");
    }

    try {
      const idPath = `${user.id}/id-${crypto.randomUUID()}-${idCard.name.replace(/\s+/g, "_")}`;
      const a = await supabase.storage.from("verification-docs").upload(idPath, idCard);
      if (a.error) throw a.error;

      const headPath = `${user.id}/headshot-${crypto.randomUUID()}.jpg`;
      const b = await supabase.storage
        .from("verification-docs")
        .upload(headPath, headshot, { contentType: "image/jpeg" });
      if (b.error) throw b.error;

      const { error } = await supabase.from("verification_requests").insert({
        user_id: user.id,
        id_card_path: idPath,
        headshot_path: headPath,
        full_name: fullName.trim(),
        address: address.trim(),
        matric_number: matric.trim(),
      });
      if (error) throw error;
      void announceVerificationRequest().catch(() => {});
      await load();
    } catch (e: any) {
      setErr(e.message ?? "Upload failed");
    }
    setBusy(false);
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-md p-4">
        <p className="dp-mut">Loading...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md p-4">
      <div className="dp-vcard">
        <h1>Get verified</h1>
        <p className="dp-vsub">
          Verified sellers get a blue tick, which builds trust with buyers. Your details and
          documents are private and only reviewed by the Despariat team.
        </p>

        {isVerified ? (
          <p className="dp-vmsg ok">&#10003; You are a verified seller.</p>
        ) : req?.status === "pending" ? (
          <p className="dp-vmsg wait">
            Your request is pending review. We will verify you soon.
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5">
            {req?.status === "rejected" && (
              <p className="dp-vmsg bad">
                Your last request was rejected{req.note ? `: ${req.note}` : "."} You can submit
                again.
              </p>
            )}

            <label className="flex flex-col gap-1">
              <span className="dp-vlabel">Full name</span>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="As on your student ID"
                autoComplete="name"
                style={{ padding: 10, borderRadius: 8, border: "1px solid var(--dp-line)", background: "var(--dp-soft)", color: "var(--dp-fg)" }}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="dp-vlabel">Address</span>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Hostel or home address"
                autoComplete="street-address"
                style={{ padding: 10, borderRadius: 8, border: "1px solid var(--dp-line)", background: "var(--dp-soft)", color: "var(--dp-fg)" }}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="dp-vlabel">Matric number</span>
              <input
                value={matric}
                onChange={(e) => setMatric(e.target.value)}
                placeholder="e.g. U23/CS/9999"
                style={{ padding: 10, borderRadius: 8, border: "1px solid var(--dp-line)", background: "var(--dp-soft)", color: "var(--dp-fg)" }}
              />
            </label>

            <div>
              <span className="dp-vlabel">
                Current student ID card
                <small>Clear photo, all text readable</small>
              </span>
              <label className={`dp-vdrop${idCard ? " has-file" : ""}`}>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setIdCard(e.target.files?.[0] ?? null)}
                />
                <span className="dp-vbtn">{idCard ? "Change" : "Choose file"}</span>
                <span className="dp-vname">{idCard ? idCard.name : "No file chosen"}</span>
              </label>
            </div>

            <div>
              <span className="dp-vlabel">
                Live headshot
                <small>Take it now with your camera. Face clearly visible</small>
              </span>
              <LiveCamera onCapture={setHeadshot} />
            </div>

            {err && <p className="dp-vmsg bad">{err}</p>}
            <button disabled={busy} className="dp-vsubmit">
              {busy ? "Uploading..." : "Submit for verification"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
