import { FormEvent, useEffect, useRef, useState } from "react";
import { ApiError, cancelDelegation, createDelegation, listDelegationCandidates, listDelegations, type Delegation } from "./api";

type FieldName = "delegateId" | "startDate" | "endDate";

function statusText(value: Delegation["status"]) { return value[0] + value.slice(1).toLowerCase(); }

export default function Delegations() {
  const [candidates, setCandidates] = useState<{ id: number; name: string }[]>([]);
  const [given, setGiven] = useState<Delegation[]>([]);
  const [received, setReceived] = useState<Delegation[]>([]);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [delegateId, setDelegateId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const sending = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const cancelButtons = useRef(new Map<number, HTMLButtonElement>());
  const keepButtons = useRef(new Map<number, HTMLButtonElement>());
  const focusAfter = useRef<{ kind: "cancel" | "keep"; id: number } | null>(null);

  async function load(): Promise<boolean> {
    try {
      const [c, d] = await Promise.all([listDelegationCandidates(), listDelegations()]);
      setCandidates(c.approvers); setGiven(d.given); setReceived(d.received);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load delegations.");
      return false;
    } finally { setInitialLoad(false); }
  }
  useEffect(() => { void load(); }, []);

  // Moves focus after the rows have been rendered again.
  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    focusAfter.current = null;
    if (target.kind === "cancel") cancelButtons.current.get(target.id)?.focus();
    else keepButtons.current.get(target.id)?.focus();
  });

  async function retry() { setError(null); setMessage("Loading delegations."); const ok = await load(); setMessage(ok ? "Delegations loaded." : ""); }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true; setBusy(true); setError(null); setFieldErrors({}); setMessage("");
    try {
      await createDelegation({ delegateId: Number(delegateId), startDate, endDate });
      setDelegateId(""); setStartDate(""); setEndDate("");
      await load();
      setMessage("Delegation created.");
    } catch (e) {
      const known = e instanceof ApiError && e.fields ? { delegateId: e.fields.delegateId, startDate: e.fields.startDate, endDate: e.fields.endDate } : {};
      if (Object.values(known).some(Boolean)) {
        setFieldErrors(known);
      } else {
        setError(e instanceof ApiError ? e.message : "Could not create the delegation.");
      }
    } finally { sending.current = false; setBusy(false); }
  }

  async function confirmCancel(id: number) {
    if (sending.current) return;
    sending.current = true; setBusy(true); setError(null); setMessage("");
    try {
      await cancelDelegation(id);
      setConfirmId(null);
      await load();
      setMessage("Delegation cancelled.");
      headingRef.current?.focus();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not cancel the delegation.");
      focusAfter.current = { kind: "cancel", id };
      setConfirmId(null);
    } finally { sending.current = false; setBusy(false); }
  }

  const field = (name: FieldName) => ({
    "aria-invalid": fieldErrors[name] ? true : undefined,
    "aria-describedby": fieldErrors[name] ? `${name}-error` : undefined,
  });
  const fieldError = (name: FieldName) => fieldErrors[name] ? <div id={`${name}-error`} className="invalid-feedback d-block">{fieldErrors[name]}</div> : null;

  return <main aria-labelledby="delegations-heading">
    <h1 id="delegations-heading">Delegations</h1>
    <div role="status" aria-live="polite">{message && <p className="alert alert-success py-2">{message}</p>}</div>
    {initialLoad ? <p>Loading...</p> : <>
      <p className="text-muted">Delegate your approval authority to another active approver for up to 30 days.</p>
      {error && <div role="alert" className="alert alert-danger">{error} <button type="button" className="btn btn-sm btn-danger ms-2" onClick={() => void retry()}>Retry</button></div>}
      <section className="border rounded p-3 mb-4" aria-labelledby="new-delegation-heading">
        <h2 className="h5" id="new-delegation-heading">New delegation</h2>
        <form onSubmit={submit} noValidate className="row g-2 align-items-start">
          <div className="col-md-4"><label className="form-label" htmlFor="delegate">Delegate</label>
            <select id="delegate" className={`form-select${fieldErrors.delegateId ? " is-invalid" : ""}`} value={delegateId} onChange={e => setDelegateId(e.target.value)} {...field("delegateId")}>
              <option value="">Choose an approver</option>{candidates.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>{fieldError("delegateId")}</div>
          <div className="col-md-3"><label className="form-label" htmlFor="start">Start date</label>
            <input id="start" type="date" className={`form-control${fieldErrors.startDate ? " is-invalid" : ""}`} value={startDate} onChange={e => setStartDate(e.target.value)} {...field("startDate")} />{fieldError("startDate")}</div>
          <div className="col-md-3"><label className="form-label" htmlFor="end">End date</label>
            <input id="end" type="date" className={`form-control${fieldErrors.endDate ? " is-invalid" : ""}`} value={endDate} onChange={e => setEndDate(e.target.value)} {...field("endDate")} />{fieldError("endDate")}</div>
          <div className="col-md-2"><label className="form-label d-none d-md-block" aria-hidden="true">&nbsp;</label><button type="submit" className="btn btn-primary w-100" disabled={busy}>Delegate</button></div>
        </form>
      </section>
      <section className="mb-4" aria-labelledby="given-heading">
        <h2 className="h5" id="given-heading" tabIndex={-1} ref={headingRef}>Delegated by you</h2>
        {given.length === 0 ? <p className="text-muted">You have not delegated to anyone.</p> :
          <div className="table-responsive" role="region" aria-labelledby="given-heading" tabIndex={0}>
            <table className="table"><thead><tr><th scope="col">Delegate</th><th scope="col">Start</th><th scope="col">End</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
              <tbody>{given.map(row => <tr key={row.id}>
                <td>{row.delegate.name}</td><td>{row.startDate}</td><td>{row.endDate}</td><td>{statusText(row.status)}</td>
                <td>{row.status === "SCHEDULED" || row.status === "ACTIVE" ? (confirmId === row.id
                  ? <span className="d-flex flex-wrap gap-1">
                    <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={() => void confirmCancel(row.id)}>Confirm cancel</button>
                    <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy} ref={el => { if (el) keepButtons.current.set(row.id, el); else keepButtons.current.delete(row.id); }} onClick={() => { focusAfter.current = { kind: "cancel", id: row.id }; setConfirmId(null); }}>Keep delegation</button>
                  </span>
                  : <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy} ref={el => { if (el) cancelButtons.current.set(row.id, el); else cancelButtons.current.delete(row.id); }} onClick={() => { focusAfter.current = { kind: "keep", id: row.id }; setConfirmId(row.id); }}>Cancel</button>) : null}</td>
              </tr>)}</tbody></table>
          </div>}
      </section>
      <section className="mb-4" aria-labelledby="received-heading">
        <h2 className="h5" id="received-heading">Delegated to you</h2>
        {received.length === 0 ? <p className="text-muted">Nobody has delegated to you.</p> :
          <div className="table-responsive" role="region" aria-labelledby="received-heading" tabIndex={0}>
            <table className="table"><thead><tr><th scope="col">Delegator</th><th scope="col">Start</th><th scope="col">End</th><th scope="col">Status</th></tr></thead>
              <tbody>{received.map(row => <tr key={row.id}><td>{row.delegator.name}</td><td>{row.startDate}</td><td>{row.endDate}</td><td>{statusText(row.status)}</td></tr>)}</tbody></table>
          </div>}
      </section>
    </>}
  </main>;
}
