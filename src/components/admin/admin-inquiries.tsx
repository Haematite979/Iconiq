"use client";

import { useState } from "react";
import { AdminErrorBanner, adminTd, adminTh, useAdminApi } from "@/components/admin/ui";
import { formatDate } from "@/lib/format";

export type AdminInquiry = {
  id: string;
  name: string;
  contact: string;
  brief: string;
  types: string;
  deadline: string | null;
  budget: string | null;
  preferredChannel: string;
  status: string;
  createdAt: string;
};

const STATUSES = [
  { value: "new", label: "New" },
  { value: "in-progress", label: "In progress" },
  { value: "done", label: "Done" },
];

export function AdminInquiries({ inquiries }: { inquiries: AdminInquiry[] }) {
  const { call, error, setError } = useAdminApi();

  async function setStatus(id: string, status: string) {
    await call("/api/admin/inquiries", "PATCH", { id, status });
  }

  return (
    <div>
      <AdminErrorBanner error={error} onClear={() => setError(null)} />
      {inquiries.length === 0 ? (
        <p className="card mt-4 p-6 text-[15px]">No inquiries yet.</p>
      ) : (
        <div className="card mt-4 overflow-x-auto scroll-thin">
          <table className="w-full min-w-[900px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b-2 border-black">
                <th scope="col" className={adminTh}>From</th>
                <th scope="col" className={adminTh}>Types</th>
                <th scope="col" className={adminTh}>Brief</th>
                <th scope="col" className={adminTh}>Deadline</th>
                <th scope="col" className={adminTh}>Channel</th>
                <th scope="col" className={adminTh}>Received</th>
                <th scope="col" className={adminTh}>Status</th>
              </tr>
            </thead>
            <tbody>
              {inquiries.map((i) => (
                <tr key={i.id} className="border-b border-black last:border-b-0">
                  <td className={adminTd}>
                    <span className="font-semibold">{i.name}</span>
                    <span className="mt-1 block text-[13px]">{i.contact}</span>
                  </td>
                  <td className={adminTd}>{i.types.split(",").join(", ")}</td>
                  <td className={`${adminTd} max-w-[280px]`}>
                    <span className="line-clamp-3">{i.brief}</span>
                  </td>
                  <td className={`${adminTd} whitespace-nowrap`}>
                    {i.deadline ? formatDate(i.deadline) : "—"}
                    {i.budget ? <span className="mt-1 block text-[13px]">{i.budget}</span> : null}
                  </td>
                  <td className={`${adminTd} capitalize`}>{i.preferredChannel}</td>
                  <td className={`${adminTd} whitespace-nowrap`}>{formatDate(i.createdAt)}</td>
                  <td className={adminTd}>
                    <label className="sr-only" htmlFor={`inq-${i.id}`}>
                      Status for {i.name}
                    </label>
                    <select
                      id={`inq-${i.id}`}
                      value={i.status}
                      onChange={(e) => setStatus(i.id, e.target.value)}
                      className="input min-h-11 w-40 py-1.5 text-[14px]"
                    >
                      {STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
