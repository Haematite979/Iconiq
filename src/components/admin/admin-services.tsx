"use client";

import { useState } from "react";
import { AdminErrorBanner, adminTd, adminTh, useAdminApi } from "@/components/admin/ui";
import { ngn } from "@/lib/format";

export type AdminService = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceNgn: number | null;
  quoteOnRequest: boolean;
  imageUrl: string;
  hidden: boolean;
  sort: number;
};

const EMPTY_FORM = {
  name: "",
  slug: "",
  description: "",
  price: "",
  quoteOnRequest: false,
  imageUrl: "",
};

/** Services CRUD: add, edit inline, hide/show, delete. */
export function AdminServices({ services }: { services: AdminService[] }) {
  const { call, error, setError, busy } = useAdminApi();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);

  async function addService(e: React.FormEvent) {
    e.preventDefault();
    const ok = await call("/api/admin/services", "POST", {
      name: form.name,
      slug: form.slug || undefined,
      description: form.description,
      priceNgn: form.price === "" ? null : Number(form.price),
      quoteOnRequest: form.quoteOnRequest,
      imageUrl: form.imageUrl || undefined,
    });
    if (ok) setForm(EMPTY_FORM);
  }

  function startEdit(s: AdminService) {
    setEditingId(s.id);
    setError(null);
    setEditForm({
      name: s.name,
      slug: s.slug,
      description: s.description,
      price: s.priceNgn === null ? "" : String(s.priceNgn),
      quoteOnRequest: s.quoteOnRequest,
      imageUrl: s.imageUrl,
    });
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    const ok = await call("/api/admin/services", "PATCH", {
      id: editingId,
      name: editForm.name,
      slug: editForm.slug,
      description: editForm.description,
      priceNgn: editForm.price === "" ? null : Number(editForm.price),
      quoteOnRequest: editForm.quoteOnRequest,
      imageUrl: editForm.imageUrl,
    });
    if (ok) setEditingId(null);
  }

  return (
    <div>
      <AdminErrorBanner error={error} onClear={() => setError(null)} />

      {/* Add form */}
      <form onSubmit={addService} className="card mt-4 p-6">
        <p className="caption">Add service</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="svc-name" className="label">Name</label>
            <input id="svc-name" className="input" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="svc-slug" className="label">Slug (optional)</label>
            <input id="svc-slug" className="input" placeholder="auto from name" value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="svc-desc" className="label">Description</label>
            <input id="svc-desc" className="input" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="svc-price" className="label">Price (₦)</label>
            <input id="svc-price" className="input" inputMode="numeric" value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, "") })} />
          </div>
          <div>
            <label htmlFor="svc-img" className="label">Image path</label>
            <input id="svc-img" className="input" placeholder="/images/portfolio/fliers.jpg" value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          </div>
          <label className="flex min-h-12 items-center gap-3 text-[15px] font-medium">
            <input type="checkbox" className="checkbox" checked={form.quoteOnRequest}
              onChange={(e) => setForm({ ...form, quoteOnRequest: e.target.checked })} />
            Quote on request
          </label>
        </div>
        <button type="submit" className="btn-primary mt-6" disabled={busy}>Add service</button>
      </form>

      {/* Table */}
      <div className="card mt-8 overflow-x-auto scroll-thin">
        <table className="w-full min-w-[900px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b-2 border-black">
              <th scope="col" className={adminTh}>Service</th>
              <th scope="col" className={adminTh}>Price</th>
              <th scope="col" className={adminTh}>Sort</th>
              <th scope="col" className={adminTh}>Visible</th>
              <th scope="col" className={adminTh}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id} className="border-b border-black last:border-b-0">
                <td className={adminTd}>
                  {editingId === s.id ? (
                    <form onSubmit={saveEdit} id={`svc-edit-${s.id}`} className="grid gap-3 md:grid-cols-2">
                      <input aria-label="Name" className="input min-h-11" value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
                      <input aria-label="Slug" className="input min-h-11" value={editForm.slug}
                        onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })} />
                      <input aria-label="Description" className="input min-h-11 md:col-span-2" value={editForm.description}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} required />
                      <input aria-label="Price in naira" className="input min-h-11" inputMode="numeric" value={editForm.price}
                        onChange={(e) => setEditForm({ ...editForm, price: e.target.value.replace(/\D/g, "") })} />
                      <input aria-label="Image path" className="input min-h-11" value={editForm.imageUrl}
                        onChange={(e) => setEditForm({ ...editForm, imageUrl: e.target.value })} />
                      <label className="flex min-h-11 items-center gap-3 text-[14px] font-medium">
                        <input type="checkbox" className="checkbox" checked={editForm.quoteOnRequest}
                          onChange={(e) => setEditForm({ ...editForm, quoteOnRequest: e.target.checked })} />
                        Quote on request
                      </label>
                    </form>
                  ) : (
                    <>
                      <span className="font-semibold">{s.name}</span>
                      <span className="mt-1 block text-[13px]">/{s.slug}</span>
                      <span className="mt-1 block text-[13px]">{s.description}</span>
                    </>
                  )}
                </td>
                <td className={`${adminTd} whitespace-nowrap`}>
                  {s.quoteOnRequest || s.priceNgn === null ? "Quote on request" : ngn(s.priceNgn)}
                </td>
                <td className={adminTd}>{s.sort}</td>
                <td className={adminTd}>
                  <button
                    type="button"
                    className={`chip min-h-11 px-3 text-[12px] ${s.hidden ? "chip-active" : ""}`}
                    onClick={() => call("/api/admin/services", "PATCH", { id: s.id, hidden: !s.hidden })}
                    aria-pressed={s.hidden}
                  >
                    {s.hidden ? "Hidden" : "Visible"}
                  </button>
                </td>
                <td className={adminTd}>
                  <div className="flex flex-wrap gap-2">
                    {editingId === s.id ? (
                      <>
                        <button type="submit" form={`svc-edit-${s.id}`} className="btn-primary min-h-11 px-3 text-[12px]">
                          Save
                        </button>
                        <button type="button" className="btn-secondary min-h-11 px-3 text-[12px]" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="btn-secondary min-h-11 px-3 text-[12px]" onClick={() => startEdit(s)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-secondary min-h-11 px-3 text-[12px]"
                          onClick={() => {
                            if (confirm(`Delete service "${s.name}"?`)) {
                              call("/api/admin/services", "DELETE", { id: s.id });
                            }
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
