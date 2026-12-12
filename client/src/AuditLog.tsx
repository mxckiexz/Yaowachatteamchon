import { useEffect, useRef, useState } from "react";
import { ApiError, listAuditEvents, type AuditAction, type AuditEvent } from "./api";

const ACTIONS: AuditAction[] = ["REQUEST_SUBMITTED", "REQUEST_APPROVED", "REQUEST_REJECTED", "REQUEST_RETURNED", "REQUEST_REOPENED", "REQUEST_CANCELLED", "STEP_APPROVED", "USER_CHANGED", "DEPARTMENT_CREATED", "DEPARTMENT_CHANGED", "DELEGATION_CREATED", "DELEGATION_CANCELLED"];
const label = (action: string) => action.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

export default function AuditLog() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [action, setAction] = useState("");
  const [actorId, setActorId] = useState("");
  const [targetType, setTargetType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const applyRef = useRef<HTMLButtonElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);

  const load = async (nextCursor?: string | null, filters = { action, actorId, targetType, from, to }) => {
    setLoading(true); setMessage("Loading audit log...");
    const params = new URLSearchParams();
    if (filters.action) params.set("action", filters.action);
    if (filters.actorId) params.set("actorId", filters.actorId);
    if (filters.targetType) params.set("targetType", filters.targetType);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    if (nextCursor) params.set("cursor", nextCursor);
    try {
      const result = await listAuditEvents(params);
      setEvents(nextCursor ? [...events, ...result.events] : result.events);
      setError("");
      setCursor(result.page.nextCursor);
      setMessage(result.events.length ? `Loaded ${nextCursor ? events.length + result.events.length : result.events.length} audit events.` : "No audit events match these filters.");
    } catch (e) {
      setMessage("");
      setError(e instanceof ApiError ? e.message : "Unable to load the audit log.");
    } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const submit = (event: React.FormEvent) => { event.preventDefault(); void load(); applyRef.current?.focus(); };
  return <main aria-labelledby="audit-heading">
    <h1 id="audit-heading">Audit log</h1>
    <form onSubmit={submit} className="row g-2 mb-3">
      <div className="col-md-3"><label className="form-label" htmlFor="audit-action">Action</label><select id="audit-action" className="form-select" value={action} onChange={(e) => setAction(e.target.value)}><option value="">All</option>{ACTIONS.map((item) => <option key={item} value={item}>{label(item)}</option>)}</select></div>
      <div className="col-md-2"><label className="form-label" htmlFor="audit-actor">Actor ID</label><input id="audit-actor" className="form-control" inputMode="numeric" pattern="[0-9]*" value={actorId} onChange={(e) => setActorId(e.target.value)} /></div>
      <div className="col-md-2"><label className="form-label" htmlFor="audit-target-type">Target type</label><select id="audit-target-type" className="form-select" value={targetType} onChange={(e) => setTargetType(e.target.value)}><option value="">All</option>{["request", "user", "department", "delegation"].map((item) => <option key={item} value={item}>{label(item)}</option>)}</select></div>
      <div className="col-md-2"><label className="form-label" htmlFor="audit-from">From</label><input id="audit-from" className="form-control" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
      <div className="col-md-2"><label className="form-label" htmlFor="audit-to">To</label><input id="audit-to" className="form-control" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      <div className="col-md-3 d-flex align-items-end gap-2"><button ref={applyRef} className="btn btn-primary" type="submit">Apply filters</button><button className="btn btn-outline-secondary" type="button" onClick={() => { setAction(""); setActorId(""); setTargetType(""); setFrom(""); setTo(""); void load(null, { action: "", actorId: "", targetType: "", from: "", to: "" }); }}>Clear filters</button></div>
    </form>
    <p className={loading ? "" : "visually-hidden"} role="status" aria-live="polite">{message}</p>
    {error && <div className="alert alert-danger" role="alert">{error} <button ref={retryRef} className="btn btn-sm btn-danger ms-2" onClick={() => { void load(); retryRef.current?.focus(); }}>Retry</button></div>}
    {loading ? null : !error && events.length === 0 ? <p>No audit events match these filters.</p> : !error && <div className="table-responsive" role="region" aria-label="Audit events" tabIndex={0}><table className="table"><caption>Audit events</caption><thead><tr><th>Action</th><th>Actor</th><th>Target</th><th>Context</th><th>Time</th></tr></thead><tbody>{events.map((event) => <tr key={event.id}><td>{label(event.action)}</td><td>{event.actor?.name ?? "System"}</td><td>{event.targetType}{event.targetId ? ` #${event.targetId}` : ""}</td><td><code>{JSON.stringify(event.context)}</code></td><td>{new Date(event.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Bangkok" })}</td></tr>)}</tbody></table>{cursor && <button className="btn btn-outline-primary" onClick={() => void load(cursor)}>Next page</button>}</div>}
  </main>;
}
