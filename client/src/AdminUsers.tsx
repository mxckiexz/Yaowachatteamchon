import { useEffect, useRef, useState } from "react";
import { ApiError, listActiveDepartments, listUsers, updateUser, type AdminUser, type Role, type Department } from "./api";
import { useAuth } from "./AuthContext";
import { formatDateTime } from "./format";

const ROLE_LABEL: Record<Role, string> = { REQUESTER: "Requester", APPROVER: "Approver", ADMIN: "Administrator" };

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentError, setDepartmentError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const controls = useRef<Record<string, HTMLElement | null>>({});
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (busyId !== null || pendingFocus.current === null) return;
    controls.current[pendingFocus.current]?.focus();
    pendingFocus.current = null;
  }, [busyId, users]);

  function load() {
    setError(null);
    listUsers()
      .then((r) => setUsers(r.users))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load users."));
  }
  useEffect(load, []);
  useEffect(() => { listActiveDepartments().then((r) => setDepartments(r.departments)).catch((e) => setDepartmentError(e instanceof Error ? e.message : "Could not load departments.")); }, []);

  async function change(target: AdminUser, patch: { isActive?: boolean; role?: Role; departmentId?: number }) {
    if (busyId !== null) return;
    const control = patch.role !== undefined ? "role" : patch.departmentId !== undefined ? "department" : "active";
    pendingFocus.current = `${target.id}:${control}`;
    setMessage(null); setActionError(null); setDepartmentError(null); setBusyId(target.id);
    try {
      const result = await updateUser(target.id, patch);
      setUsers((list) => (list ?? []).map((u) => (u.id === target.id ? result.user : u)));
      setMessage(`${result.user.name} updated.`);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not update the user.");
    } finally { setBusyId(null); }
  }

  return (
    <>
      <h1 className="h4 mb-3">Users</h1>
      {error && <div role="alert" className="alert alert-danger">{error} <button className="btn btn-sm btn-outline-danger ms-2" onClick={load}>Retry</button></div>}
      {departmentError && <div role="alert" className="alert alert-danger">{departmentError}</div>}
      {actionError && <div role="alert" className="alert alert-danger">{actionError}</div>}
      {message && <div role="status" className="alert alert-info">{message}</div>}
      {!error && users === null && <p>Loading...</p>}
      {users && (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead><tr><th>Name</th><th>E-mail</th><th>Role</th><th>Department</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map((u) => {
                const own = u.id === me?.id;
                return (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      {own ? ROLE_LABEL[u.role] : (
                        <select ref={(element) => { controls.current[`${u.id}:role`] = element; }} className="form-select form-select-sm" aria-label={`Role of ${u.name}`} value={u.role} disabled={busyId === u.id} onChange={(e) => void change(u, { role: e.target.value as Role })}>
                          {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                        </select>
                      )}
                    </td>
                    <td>{u.department?.name ?? "—"}</td>
                    <td data-testid={`status-${u.id}`}>{u.isActive ? "Active" : "Inactive"}</td>
                    <td>{formatDateTime(u.createdAt)}</td>
                    <td>
                      <select ref={(element) => { controls.current[`${u.id}:department`] = element; }} className="form-select form-select-sm mb-2" aria-label={`Department of ${u.name}`} value={u.department?.id ?? ""} disabled={own || departments.length === 0 || busyId === u.id} onChange={(e) => void change(u, { departmentId: Number(e.target.value) })}>
                        {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                      {own ? (
                        <span className="text-muted">Your own account cannot be changed</span>
                      ) : (
                        <button ref={(element) => { controls.current[`${u.id}:active`] = element; }} disabled={busyId === u.id} className={`btn btn-sm ${u.isActive ? "btn-outline-danger" : "btn-outline-success"}`} aria-label={`${u.isActive ? "Deactivate" : "Activate"} ${u.name}`} onClick={() => void change(u, { isActive: !u.isActive })}>
                          {u.isActive ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
