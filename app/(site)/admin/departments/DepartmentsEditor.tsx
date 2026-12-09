"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveDepartment, assignCode, deleteDepartment, saveSchoolDefault } from "./actions";

type Dept = { id: string; school_id: string; code: string | null; name: string; faculty: string; program_years: number };
type School = { id: string; name: string; program_years: number };
type Unmapped = { code: string; students: number };
type Msg = { ok: boolean; text: string } | null;

const box = {
  padding: "8px 10px", borderRadius: 8, border: "1px solid var(--dp-line)",
  background: "var(--dp-bg)", color: "var(--dp-fg)", font: "inherit", width: "100%", boxSizing: "border-box",
} as const;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "grid", gap: 4, fontSize: 12 }}>
      <span className="dp-mut">{label}</span>
      {children}
    </label>
  );
}

function Row({ d, schoolId }: { d?: Dept; schoolId: string }) {
  const router = useRouter();
  const [code, setCode] = useState(d?.code ?? "");
  const [name, setName] = useState(d?.name ?? "");
  const [faculty, setFaculty] = useState(d?.faculty ?? "");
  const [years, setYears] = useState(String(d?.program_years ?? 4));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  async function save() {
    setBusy(true);
    setMsg(null);
    const res = await saveDepartment({
      id: d?.id, school_id: schoolId, code, name, faculty, program_years: Number(years),
    });
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: res.error });
    if (!d) { setCode(""); setName(""); } // keep faculty and years for quick entry
    setMsg({ ok: true, text: d ? "Saved." : "Added." });
    router.refresh();
  }

  async function remove() {
    if (!d) return;
    if (!window.confirm(`Delete ${d.name}? Students with this code fall back to the school default length.`)) return;
    setBusy(true);
    const res = await deleteDepartment(d.id);
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: res.error });
    router.refresh();
  }

  return (
    <div className="dp-panel" style={{ marginBottom: 8 }}>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}>
        <Field label="Code"><input style={box} value={code} maxLength={5} placeholder="e.g. CS"
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))} /></Field>
        <Field label="Department"><input style={box} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Faculty"><input style={box} value={faculty} onChange={(e) => setFaculty(e.target.value)} /></Field>
        <Field label="Years"><input style={box} type="number" min={2} max={7} value={years}
          onChange={(e) => setYears(e.target.value)} /></Field>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10, flexWrap: "wrap" }}>
        <button type="button" className="dp-btn" disabled={busy} onClick={save}>{d ? "Save" : "Add department"}</button>
        {d && <button type="button" className="dp-btn-o" disabled={busy} onClick={remove}>Delete</button>}
        {msg && <span className={msg.ok ? "dp-ok" : "dp-err"} style={{ margin: 0 }}>{msg.text}</span>}
      </div>
    </div>
  );
}

function SchoolDefault({ school }: { school: School }) {
  const router = useRouter();
  const [years, setYears] = useState(String(school.program_years));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  async function save() {
    setBusy(true);
    setMsg(null);
    const res = await saveSchoolDefault(school.id, Number(years));
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: res.error });
    setMsg({ ok: true, text: "Saved." });
    router.refresh();
  }

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "end", flexWrap: "wrap", marginBottom: 12 }}>
      <Field label="Default length (years), used when a code is not mapped">
        <input style={{ ...box, width: 90 }} type="number" min={2} max={7} value={years}
          onChange={(e) => setYears(e.target.value)} />
      </Field>
      <button type="button" className="dp-btn-o" disabled={busy} onClick={save}>Save default</button>
      {msg && <span className={msg.ok ? "dp-ok" : "dp-err"} style={{ margin: 0 }}>{msg.text}</span>}
    </div>
  );
}

function UnmappedRow({ u, options }: { u: Unmapped; options: Dept[] }) {
  const router = useRouter();
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  async function assign() {
    if (!pick) return setMsg({ ok: false, text: "Pick a department first." });
    setBusy(true);
    setMsg(null);
    const res = await assignCode(pick, u.code);
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: res.error });
    router.refresh();
  }

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
      <strong style={{ minWidth: 56 }}>{u.code}</strong>
      <span className="dp-mut" style={{ minWidth: 90 }}>{u.students} student{u.students === 1 ? "" : "s"}</span>
      <select style={{ ...box, width: "auto", minWidth: 220 }} value={pick} onChange={(e) => setPick(e.target.value)}>
        <option value="">Assign to...</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.name} ({o.faculty})</option>
        ))}
      </select>
      <button type="button" className="dp-btn" disabled={busy} onClick={assign}>Assign</button>
      {msg && <span className={msg.ok ? "dp-ok" : "dp-err"} style={{ margin: 0 }}>{msg.text}</span>}
    </div>
  );
}

export default function DepartmentsEditor({
  schools, departments, unmapped, unreadable,
}: {
  schools: School[];
  departments: Dept[];
  unmapped: Unmapped[];
  unreadable: number;
}) {
  const free = departments.filter((d) => !d.code);

  return (
    <div>
      <h2 style={{ fontSize: 16, margin: "0 0 8px" }}>Codes found in matric numbers</h2>
      {unmapped.length === 0 ? (
        <p className="dp-mut">Every code in your students&apos; matric numbers is mapped.</p>
      ) : free.length === 0 ? (
        <p className="dp-mut">
          These codes are not mapped, but every department already has a code. Add the missing department below.
        </p>
      ) : null}
      {unmapped.map((u) => <UnmappedRow key={u.code} u={u} options={free} />)}
      {unreadable > 0 && (
        <p className="dp-mut" style={{ fontSize: 13 }}>
          {unreadable} matric number(s) did not match the expected format (U + year + letters + digits), so no code was
          read from them.
        </p>
      )}

      {schools.map((s) => (
        <section key={s.id} style={{ marginTop: 28 }}>
          <h2 style={{ fontSize: 18, margin: "0 0 10px" }}>{s.name}</h2>
          <SchoolDefault school={s} />
          {departments.filter((d) => d.school_id === s.id).map((d) => (
            <Row key={d.id} d={d} schoolId={s.id} />
          ))}
          <h3 style={{ fontSize: 14, margin: "14px 0 8px" }}>Add a department</h3>
          <Row schoolId={s.id} />
        </section>
      ))}
    </div>
  );
}
