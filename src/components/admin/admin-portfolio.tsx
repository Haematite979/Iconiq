"use client";

import { useState } from "react";
import { AdminErrorBanner, adminTd, adminTh, useAdminApi } from "@/components/admin/ui";

export type AdminPortfolio = {
  id: string;
  title: string;
  type: string;
  imageUrl: string;
  hidden: boolean;
  sort: number;
};

const EMPTY = { title: "", type: "", imageUrl: "/images/portfolio/fliers.jpg" };

/** Portfolio CRUD: add, edit inline title/type/image, hide, delete. */
export function AdminPortfolioItems({ items }: { items: AdminPortfolio[] }) {
  const { call, error, setError, busy } = useAdminApi();
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(EMPTY);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const ok = await call("/api/admin/portfolio", "POST", form);
    if (ok) setForm(EMPTY);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    const ok = await call("/api/admin/portfolio", "PATCH", { id: editingId, ...editForm });
    if (ok) setEditingId(null);
  }

  return (
    <div>
      <AdminErrorBanner error={error} onClear={() => setError(null)} />

      <form onSubmit={add} className="card mt-4 p-6">
        <p className="caption">Add portfolio item</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="pf-title" className="label">Title</label>
            <input id="pf-title" className="input" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="pf-type" className="label">Type (e.g. Fliers)</label>
            <input id="pf-type" className="input" value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="pf-img" className="label">Image path</label>
            <input id="pf-img" className="input" value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} required />
          </div>
        </div>
        <button type="submit" className="btn-primary mt-6" disabled={busy}>Add item</button>
      </form>

      <div className="card mt-8 overflow-x-auto scroll-thin">
        <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b-2 border-black">
              <th scope="col" className={adminTh}>Title</th>
              <th scope="col" className={adminTh}>Type</th>
              <th scope="col" className={adminTh}>Image</th>
              <th scope="col" className={adminTh}>Visible</th>
              <th scope="col" className={adminTh}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id} className="border-b border-black last:border-b-0">
                <td className={adminTd}>
                  {editingId === p.id ? (
                    <form onSubmit={saveEdit} id={`pf-edit-${p.id}`} className="grid gap-3 md:grid-cols-3">
                      <input aria-label="Title" className="input min-h-11" value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} required />
                      <input aria-label="Type" className="input min-h-11" value={editForm.type}
                        onChange={(e) => setEditForm({ ...editForm, type: e.target.value })} required />
                      <input aria-label="Image path" className="input min-h-11" value={editForm.imageUrl}
                        onChange={(e) => setEditForm({ ...editForm, imageUrl: e.target.value })} required />
                    </form>
                  ) : (
                    <>
                      <span className="font-semibold">{p.title}</span>
                      <span className="mt-1 block text-[13px]">{p.imageUrl}</span>
                    </>
                  )}
                </td>
                <td className={adminTd}>{editingId === p.id ? "" : p.type}</td>
                <td className={adminTd}>{editingId === p.id ? "" : p.sort}</td>
                <td className={adminTd}>
                  <button
                    type="button"
                    className={`chip min-h-11 px-3 text-[12px] ${p.hidden ? "chip-active" : ""}`}
                    onClick={() => call("/api/admin/portfolio", "PATCH", { id: p.id, hidden: !p.hidden })}
                    aria-pressed={p.hidden}
                  >
                    {p.hidden ? "Hidden" : "Visible"}
                  </button>
                </td>
                <td className={adminTd}>
                  <div className="flex flex-wrap gap-2">
                    {editingId === p.id ? (
                      <>
                        <button type="submit" form={`pf-edit-${p.id}`} className="btn-primary min-h-11 px-3 text-[12px]">Save</button>
                        <button type="button" className="btn-secondary min-h-11 px-3 text-[12px]" onClick={() => setEditingId(null)}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn-secondary min-h-11 px-3 text-[12px]"
                          onClick={() => {
                            setEditingId(p.id);
                            setError(null);
                            setEditForm({ title: p.title, type: p.type, imageUrl: p.imageUrl });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-secondary min-h-11 px-3 text-[12px]"
                          onClick={() => {
                            if (confirm(`Delete "${p.title}"?`)) call("/api/admin/portfolio", "DELETE", { id: p.id });
                          }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
