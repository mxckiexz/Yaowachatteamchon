import { useEffect, useRef, useState } from "react";
import { ApiError, createDepartment, listAdminDepartments, updateDepartment, type Department } from "./api";

export default function Departments() {
  const [departments, setDepartments] = useState<Department[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [actionBusy, setActionBusy] = useState(false);
  const [editId, setEditId] = useState<number | null>(null); const [editCode, setEditCode] = useState(""); const [editName, setEditName] = useState("");
  const [code, setCode] = useState(""); const [name, setName] = useState("");
  const addRef = useRef<HTMLButtonElement>(null);
  const editRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const pendingFocus = useRef<number | "add" | null>(null);
  const load = async () => { setError(null); try { const r = await listAdminDepartments(); setDepartments(r.departments); } catch (e) { setError(e instanceof Error ? e.message : "Could not load departments."); } };
  useEffect(() => { void load(); }, []);
  useEffect(() => { if (actionBusy || pendingFocus.current === null) return; const target = pendingFocus.current === "add" ? addRef.current : editRefs.current[pendingFocus.current]; if (target) { target.focus(); pendingFocus.current = null; } }, [actionBusy, departments, editId]);
  function showError(e: unknown, fallback: string) { setMessageError(true); setMessage(e instanceof ApiError ? e.message : fallback); setFieldErrors(e instanceof ApiError ? e.fields ?? {} : {}); }
  async function add() { if (actionBusy) return; setMessage(""); setFieldErrors({}); setActionBusy(true); try { await createDepartment({ code, name }); setCode(""); setName(""); setMessageError(false); setMessage("Department created."); pendingFocus.current = "add"; await load(); } catch (e) { showError(e, "Could not create department."); } finally { setActionBusy(false); } }
  async function saveEdit(id: number) { if (actionBusy) return; setMessage(""); setFieldErrors({}); setActionBusy(true); try { await updateDepartment(id, { code: editCode, name: editName }); setMessageError(false); setMessage("Department updated."); setEditId(null); pendingFocus.current = id; await load(); } catch (e) { showError(e, "Could not update department."); } finally { setActionBusy(false); } }
  function beginEdit(d: Department) { setMessage(""); setFieldErrors({}); setEditId(d.id); setEditCode(d.code); setEditName(d.name); }
  function cancelEdit(id: number) { setEditId(null); setFieldErrors({}); pendingFocus.current = id; }
  return <>
    <h1 className="h4 mb-3">Departments</h1>
    {error && <div role="alert" className="alert alert-danger">{error} <button className="btn btn-sm btn-outline-danger ms-2" onClick={load}>Retry</button></div>}
    {message && messageError && <div role="alert" className="alert alert-danger">{message}</div>}
    <div role="status" aria-live="polite" aria-atomic="true">{message && !messageError ? message : ""}</div>
    <form className="row g-2 mb-4" onSubmit={(e) => { e.preventDefault(); void add(); }}>
      <div className="col-md-4"><label className="form-label" htmlFor="department-code">Code</label><input id="department-code" className={`form-control${fieldErrors.code ? " is-invalid" : ""}`} aria-invalid={Boolean(fieldErrors.code)} value={code} onChange={(e) => setCode(e.target.value)} />{fieldErrors.code && <div className="invalid-feedback">{fieldErrors.code}</div>}</div>
      <div className="col-md-5"><label className="form-label" htmlFor="department-name">Name</label><input id="department-name" className={`form-control${fieldErrors.name ? " is-invalid" : ""}`} aria-invalid={Boolean(fieldErrors.name)} value={name} onChange={(e) => setName(e.target.value)} />{fieldErrors.name && <div className="invalid-feedback">{fieldErrors.name}</div>}</div>
      <div className="col-md-3 d-flex align-items-end"><button ref={addRef} className="btn btn-primary" disabled={actionBusy}>Add department</button></div>
    </form>
    {!error && departments === null && <p>Loading departments...</p>}
    {departments?.length === 0 && <p>No departments yet.</p>}
    {departments && departments.length > 0 && <div className="table-responsive"><table className="table"><thead><tr><th>Code</th><th>Name</th><th>Status</th><th>Users</th><th /></tr></thead><tbody>{departments.map((d) => <tr key={d.id}><td>{editId === d.id ? <><input aria-label={`Code for ${d.code}`} className={`form-control${fieldErrors.code ? " is-invalid" : ""}`} aria-invalid={Boolean(fieldErrors.code)} value={editCode} onChange={(e) => setEditCode(e.target.value)} />{fieldErrors.code && <div className="invalid-feedback">{fieldErrors.code}</div>}</> : d.code}</td><td>{editId === d.id ? <><input aria-label={`Name for ${d.code}`} className={`form-control${fieldErrors.name ? " is-invalid" : ""}`} aria-invalid={Boolean(fieldErrors.name)} value={editName} onChange={(e) => setEditName(e.target.value)} />{fieldErrors.name && <div className="invalid-feedback">{fieldErrors.name}</div>}</> : d.name}</td><td>{d.isActive ? "Active" : "Inactive"}</td><td>{d.userCount}</td><td>{editId === d.id ? <><button disabled={actionBusy} className="btn btn-sm btn-primary me-2" onClick={() => void saveEdit(d.id)}>Save changes</button><button disabled={actionBusy} className="btn btn-sm btn-outline-secondary" onClick={() => cancelEdit(d.id)}>Cancel</button></> : <button ref={(el) => { editRefs.current[d.id] = el; }} className="btn btn-sm btn-outline-secondary" aria-label={`Edit ${d.code}`} onClick={() => beginEdit(d)}>Edit</button>}</td></tr>)}</tbody></table></div>}
  </>;
}
