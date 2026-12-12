import { FormEvent, useEffect, useRef, useState } from "react";
import { ApiError, cancelDelegation, createDelegation, listDelegationCandidates, listDelegations, type Delegation } from "./api";

function statusText(value: Delegation["status"]) { return value[0] + value.slice(1).toLowerCase(); }

export default function Delegations() {
  const [candidates, setCandidates] = useState<{ id: number; name: string; email: string }[]>([]);
  const [given, setGiven] = useState<Delegation[]>([]);
  const [received, setReceived] = useState<Delegation[]>([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  const [delegateId, setDelegateId] = useState(""); const [startDate, setStartDate] = useState(""); const [endDate, setEndDate] = useState("");
  const firstRef = useRef<HTMLSelectElement>(null);
  async function load() { setLoading(true); setError(null); try { const [c, d] = await Promise.all([listDelegationCandidates(), listDelegations()]); setCandidates(c.candidates); setGiven(d.given); setReceived(d.received); } catch (e) { setError(e instanceof Error ? e.message : "Could not load delegations."); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); setMessage(""); try { await createDelegation({ delegateId: Number(delegateId), startDate, endDate }); setMessage("Delegation created."); setDelegateId(""); await load(); firstRef.current?.focus(); } catch (e) { setError(e instanceof ApiError ? e.message : "Could not create delegation."); } finally { setBusy(false); } }
  async function cancel(id: number) { if (!window.confirm("Cancel this delegation?")) return; setBusy(true); setError(null); try { await cancelDelegation(id); setMessage("Delegation cancelled."); await load(); } catch (e) { setError(e instanceof ApiError ? e.message : "Could not cancel delegation."); } finally { setBusy(false); } }
  if (loading) return <p>Loading...</p>;
  return <main aria-labelledby="delegations-heading">
    <h1 id="delegations-heading">Delegations</h1>
    <p className="text-muted">Delegate your approval authority to another active approver for up to 30 days.</p>
    {message && <p role="status" aria-live="polite" className="alert alert-success">{message}</p>}
    {error && <div role="alert" className="alert alert-danger">{error} <button className="btn btn-sm btn-outline-danger" onClick={() => void load()}>Retry</button></div>}
    <section className="border rounded p-3 mb-4" aria-label="Create delegation">
      <h2 className="h5">Create delegation</h2>
      <form onSubmit={submit} className="row g-2 align-items-end">
        <div className="col-md-4"><label className="form-label" htmlFor="delegate">Delegate</label><select ref={firstRef} id="delegate" className="form-select" required value={delegateId} onChange={e => setDelegateId(e.target.value)}><option value="">Choose an approver</option>{candidates.map(c => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}</select></div>
        <div className="col-md-3"><label className="form-label" htmlFor="start">Start date</label><input id="start" type="date" className="form-control" required value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
        <div className="col-md-3"><label className="form-label" htmlFor="end">End date</label><input id="end" type="date" className="form-control" required value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
        <div className="col-md-2"><button className="btn btn-primary w-100" disabled={busy}>Create</button></div>
      </form>
    </section>
    <DelegationTable title="Delegations I created" rows={given} canCancel onCancel={cancel} busy={busy} empty="You have not created any delegations." />
    <DelegationTable title="Delegations to me" rows={received} busy={busy} empty="No one has delegated to you." />
  </main>;
}
function DelegationTable({ title, rows, canCancel, onCancel, busy, empty }: { title: string; rows: Delegation[]; canCancel?: boolean; onCancel?: (id: number) => void; busy: boolean; empty: string }) { return <section className="mb-4" aria-label={title}><h2 className="h5">{title}</h2>{rows.length === 0 ? <p className="text-muted">{empty}</p> : <div className="table-responsive"><table className="table"><thead><tr><th>Delegator</th><th>Delegate</th><th>Period</th><th>Status</th>{canCancel && <th>Action</th>}</tr></thead><tbody>{rows.map(row => <tr key={row.id}><td>{row.delegator.name}</td><td>{row.delegate.name}</td><td>{row.startDate} – {row.endDate}</td><td>{statusText(row.status)}</td>{canCancel && <td>{row.status !== "CANCELLED" && row.status !== "ENDED" ? <button className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => onCancel?.(row.id)}>Cancel</button> : null}</td>}</tr>)}</tbody></table></div>}</section>; }
