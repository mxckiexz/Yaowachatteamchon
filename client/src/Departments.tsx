import { useEffect, useRef, useState } from "react";
import { ApiError, createDepartment, listAdminDepartments, updateDepartment, type Department } from "./api";

export default function Departments() {
  const [departments, setDepartments] = useState<Department[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [editId, setEditId] = useState<number | null>(null); const [editCode, setEditCode] = useState(""); const [editName, setEditName] = useState("");
  const [code, setCode] = useState(""); const [name, setName] = useState("");
  const addRef = useRef<HTMLButtonElement>(null);
  const load = () => { setError(null); listAdminDepartments().then((r) => setDepartments(r.departments)).catch((e) => setError(e instanceof Error ? e.message : "Could not load departments.")); };
  useEffect(load, []);
  async function add() { setMessage(""); try { await createDepartment({ code, name }); setCode(""); setName(""); setMessage("Department created."); load(); addRef.current?.focus(); } catch (e) { setMessage(e instanceof ApiError ? e.message : "Could not create department."); } }
  async function saveEdit(id: number) { try { await updateDepartment(id, { code: editCode, name: editName }); setMessage("Department updated."); setEditId(null); load(); } catch (e) { setMessage(e instanceof ApiError ? e.message : "Could not update department."); } }
  return <>
    <h1 className="h4 mb-3">Departments</h1>
    {error && <div role="alert" className="alert alert-danger">{error} <button className="btn btn-sm btn-outline-danger ms-2" onClick={load}>Retry</button></div>}
    <div role="status" aria-live="polite">{message}</div>
    <form className="row g-2 mb-4" onSubmit={(e) => { e.preventDefault(); void add(); }}>
      <div className="col-md-4"><label className="form-label" htmlFor="department-code">Code</label><input id="department-code" className="form-control" value={code} onChange={(e) => setCode(e.target.value)} /></div>
      <div className="col-md-5"><label className="form-label" htmlFor="department-name">Name</label><input id="department-name" className="form-control" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="col-md-3 d-flex align-items-end"><button ref={addRef} className="btn btn-primary">Add department</button></div>
    </form>
    {!error && departments === null && <p>Loading departments...</p>}
    {departments?.length === 0 && <p>No departments yet.</p>}
    {departments && departments.length > 0 && <div className="table-responsive"><table className="table"><thead><tr><th>Code</th><th>Name</th><th>Status</th><th>Users</th><th /></tr></thead><tbody>{departments.map((d) => <tr key={d.id}><td>{editId === d.id ? <input aria-label={`Code for ${d.code}`} className="form-control" value={editCode} onChange={(e) => setEditCode(e.target.value)} /> : d.code}</td><td>{editId === d.id ? <input aria-label={`Name for ${d.code}`} className="form-control" value={editName} onChange={(e) => setEditName(e.target.value)} /> : d.name}</td><td>{d.isActive ? "Active" : "Inactive"}</td><td>{d.userCount}</td><td>{editId === d.id ? <><button className="btn btn-sm btn-primary me-2" onClick={() => void saveEdit(d.id)}>Save changes</button><button className="btn btn-sm btn-outline-secondary" onClick={() => setEditId(null)}>Cancel</button></> : <button className="btn btn-sm btn-outline-secondary" aria-label={`Edit ${d.code}`} onClick={() => { setEditId(d.id); setEditCode(d.code); setEditName(d.name); }}>Edit</button>}</td></tr>)}</tbody></table></div>}
  </>;
}
