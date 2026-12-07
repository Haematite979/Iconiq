"use client";

import { useState } from "react";
import { AdminErrorBanner, adminTd, adminTh, useAdminApi } from "@/components/admin/ui";
import { ngn } from "@/lib/format";

export type AdminLesson = {
  id: string;
  title: string;
  durationMin: number;
  isPreview: boolean;
  body: string;
  videoUrl: string | null;
  sort: number;
};

export type AdminCourse = {
  id: string;
  slug: string;
  title: string;
  outcome: string;
  priceNgn: number;
  coverImage: string;
  published: boolean;
  sort: number;
  lessons: AdminLesson[];
};

const EMPTY_COURSE = {
  title: "",
  slug: "",
  outcome: "",
  price: "",
  coverImage: "",
};
const EMPTY_LESSON = { title: "", duration: "", isPreview: false, body: "", videoUrl: "" };

/** Courses CRUD + per-course lesson manager (add/edit title, duration, preview flag, body). */
export function AdminCourses({ courses }: { courses: AdminCourse[] }) {
  const { call, error, setError, busy } = useAdminApi();
  const [form, setForm] = useState(EMPTY_COURSE);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_COURSE);
  const [openLessons, setOpenLessons] = useState<string | null>(null);
  const [lessonForm, setLessonForm] = useState<{ courseId: string } & typeof EMPTY_LESSON>({
    courseId: "",
    ...EMPTY_LESSON,
  });
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [editLesson, setEditLesson] = useState<{ courseId: string } & typeof EMPTY_LESSON>({
    courseId: "",
    ...EMPTY_LESSON,
  });

  async function addCourse(e: React.FormEvent) {
    e.preventDefault();
    const ok = await call("/api/admin/courses", "POST", {
      title: form.title,
      slug: form.slug || undefined,
      outcome: form.outcome,
      priceNgn: form.price === "" ? null : Number(form.price),
      coverImage: form.coverImage || undefined,
      published: true,
    });
    if (ok) setForm(EMPTY_COURSE);
  }

  async function saveCourseEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    const ok = await call("/api/admin/courses", "PATCH", {
      id: editingId,
      title: editForm.title,
      slug: editForm.slug,
      outcome: editForm.outcome,
      priceNgn: editForm.price === "" ? null : Number(editForm.price),
      coverImage: editForm.coverImage,
    });
    if (ok) setEditingId(null);
  }

  async function addLesson(e: React.FormEvent) {
    e.preventDefault();
    const ok = await call("/api/admin/lessons", "POST", {
      courseId: lessonForm.courseId,
      title: lessonForm.title,
      durationMin: lessonForm.duration === "" ? null : Number(lessonForm.duration),
      isPreview: lessonForm.isPreview,
      body: lessonForm.body,
      videoUrl: lessonForm.videoUrl,
    });
    if (ok) setLessonForm({ courseId: "", ...EMPTY_LESSON });
  }

  async function saveLessonEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLessonId) return;
    const ok = await call("/api/admin/lessons", "PATCH", {
      id: editingLessonId,
      title: editLesson.title,
      durationMin: editLesson.duration === "" ? null : Number(editLesson.duration),
      isPreview: editLesson.isPreview,
      body: editLesson.body,
      videoUrl: editLesson.videoUrl,
    });
    if (ok) setEditingLessonId(null);
  }

  return (
    <div>
      <AdminErrorBanner error={error} onClear={() => setError(null)} />

      <form onSubmit={addCourse} className="card mt-4 p-6">
        <p className="caption">Add course</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="cr-title" className="label">Title</label>
            <input id="cr-title" className="input" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="cr-slug" className="label">Slug (optional)</label>
            <input id="cr-slug" className="input" placeholder="auto from title" value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="cr-outcome" className="label">Outcome</label>
            <textarea id="cr-outcome" className="input min-h-20 py-3" value={form.outcome}
              onChange={(e) => setForm({ ...form, outcome: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="cr-price" className="label">Price (₦)</label>
            <input id="cr-price" className="input" inputMode="numeric" value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, "") })} required />
          </div>
          <div>
            <label htmlFor="cr-cover" className="label">Cover image path</label>
            <input id="cr-cover" className="input" placeholder="/images/covers/…" value={form.coverImage}
              onChange={(e) => setForm({ ...form, coverImage: e.target.value })} />
          </div>
        </div>
        <button type="submit" className="btn-primary mt-6" disabled={busy}>Add course</button>
      </form>

      {/* Courses list */}
      <div className="mt-8 space-y-6">
        {courses.map((c) => (
          <article key={c.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-black p-6">
              <div className="min-w-0">
                {editingId === c.id ? (
                  <form onSubmit={saveCourseEdit} id={`cr-edit-${c.id}`} className="grid gap-3 md:grid-cols-2">
                    <input aria-label="Title" className="input min-h-11" value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} required />
                    <input aria-label="Slug" className="input min-h-11" value={editForm.slug}
                      onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })} />
                    <textarea aria-label="Outcome" className="input min-h-20 py-3 md:col-span-2" value={editForm.outcome}
                      onChange={(e) => setEditForm({ ...editForm, outcome: e.target.value })} required />
                    <input aria-label="Price in naira" className="input min-h-11" inputMode="numeric" value={editForm.price}
                      onChange={(e) => setEditForm({ ...editForm, price: e.target.value.replace(/\D/g, "") })} />
                    <input aria-label="Cover image path" className="input min-h-11" value={editForm.coverImage}
                      onChange={(e) => setEditForm({ ...editForm, coverImage: e.target.value })} />
                  </form>
                ) : (
                  <>
                    <h3 className="h3" style={{ fontFamily: "var(--font-display)" }}>{c.title}</h3>
                    <p className="mt-1 text-[13px]">/{c.slug} · {ngn(c.priceNgn)} · {c.lessons.length} lessons · sort {c.sort}</p>
                    <p className="mt-2 max-w-2xl text-[14px]">{c.outcome}</p>
                  </>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {editingId === c.id ? (
                  <>
                    <button type="submit" form={`cr-edit-${c.id}`} className="btn-primary min-h-11 px-3 text-[12px]">Save</button>
                    <button type="button" className="btn-secondary min-h-11 px-3 text-[12px]" onClick={() => setEditingId(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className={`chip min-h-11 px-3 text-[12px] ${c.published ? "" : "chip-active"}`}
                      onClick={() => call("/api/admin/courses", "PATCH", { id: c.id, published: !c.published })}
                      aria-pressed={c.published}
                    >
                      {c.published ? "Published" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary min-h-11 px-3 text-[12px]"
                      onClick={() => {
                        setEditingId(c.id);
                        setError(null);
                        setEditForm({
                          title: c.title,
                          slug: c.slug,
                          outcome: c.outcome,
                          price: String(c.priceNgn),
                          coverImage: c.coverImage,
                        });
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-secondary min-h-11 px-3 text-[12px]"
                      onClick={() => setOpenLessons(openLessons === c.id ? null : c.id)}
                    >
                      {openLessons === c.id ? "Close lessons" : `Lessons (${c.lessons.length})`}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary min-h-11 px-3 text-[12px]"
                      onClick={() => {
                        if (confirm(`Delete course "${c.title}" and all its lessons?`)) {
                          call("/api/admin/courses", "DELETE", { id: c.id });
                        }
                      }}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Lessons manager */}
            {openLessons === c.id && (
              <div className="p-6">
                <p className="caption">Lessons · {c.title}</p>
                <ul className="mt-4 divide-y-2 divide-black overflow-hidden rounded-2xl border-2 border-black">
                  {c.lessons.map((l) => (
                    <li key={l.id} className="p-4">
                      {editingLessonId === l.id ? (
                        <form onSubmit={saveLessonEdit} id={`ls-edit-${l.id}`} className="grid gap-3">
                          <div className="grid gap-3 md:grid-cols-[1fr_140px_160px]">
                            <input aria-label="Lesson title" className="input min-h-11" value={editLesson.title}
                              onChange={(e) => setEditLesson({ ...editLesson, title: e.target.value })} required />
                            <input aria-label="Duration minutes" className="input min-h-11" inputMode="numeric" value={editLesson.duration}
                              onChange={(e) => setEditLesson({ ...editLesson, duration: e.target.value.replace(/\D/g, "") })} required />
                            <label className="flex min-h-11 items-center gap-3 text-[14px] font-medium">
                              <input type="checkbox" className="checkbox" checked={editLesson.isPreview}
                                onChange={(e) => setEditLesson({ ...editLesson, isPreview: e.target.checked })} />
                              Free preview
                            </label>
                          </div>
                          <input aria-label="Video URL (optional)" className="input min-h-11" placeholder="https://… (optional)"
                            value={editLesson.videoUrl}
                            onChange={(e) => setEditLesson({ ...editLesson, videoUrl: e.target.value })} />
                          <textarea aria-label="Lesson body" className="input min-h-40 py-3 font-mono text-[13px]" value={editLesson.body}
                            onChange={(e) => setEditLesson({ ...editLesson, body: e.target.value })} />
                          <div className="flex gap-2">
                            <button type="submit" className="btn-primary min-h-11 px-4 text-[12px]">Save lesson</button>
                            <button type="button" className="btn-secondary min-h-11 px-4 text-[12px]" onClick={() => setEditingLessonId(null)}>
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold">
                              {String(l.sort).padStart(2, "0")} · {l.title}
                              {l.isPreview && (
                                <span className="caption ml-3 rounded-full border-2 border-black px-2 py-0.5 text-[10px]">Preview</span>
                              )}
                            </p>
                            <p className="mt-1 text-[13px]">{l.durationMin} min · body {l.body.length} chars</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn-secondary min-h-11 px-3 text-[12px]"
                              onClick={() => {
                                setEditingLessonId(l.id);
                                setError(null);
                                setEditLesson({
                                  courseId: c.id,
                                  title: l.title,
                                  duration: String(l.durationMin),
                                  isPreview: l.isPreview,
                                  body: l.body,
                                  videoUrl: l.videoUrl ?? "",
                                });
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn-secondary min-h-11 px-3 text-[12px]"
                              onClick={() => {
                                if (confirm(`Delete lesson "${l.title}"?`)) call("/api/admin/lessons", "DELETE", { id: l.id });
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>

                {/* Add lesson form */}
                <form onSubmit={addLesson} className="mt-6 rounded-2xl border-2 border-black p-4">
                  <p className="caption">Add lesson to {c.title}</p>
                  <div className="mt-3 grid gap-3 md:grid-cols-[1fr_140px_160px]">
                    <div>
                      <label htmlFor={`ls-title-${c.id}`} className="label">Title</label>
                      <input id={`ls-title-${c.id}`} className="input min-h-11" value={lessonForm.title}
                        onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} required />
                    </div>
                    <div>
                      <label htmlFor={`ls-dur-${c.id}`} className="label">Minutes</label>
                      <input id={`ls-dur-${c.id}`} className="input min-h-11" inputMode="numeric" value={lessonForm.duration}
                        onChange={(e) => setLessonForm({ ...lessonForm, duration: e.target.value.replace(/\D/g, "") })} required />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex min-h-11 items-center gap-3 text-[14px] font-medium">
                        <input type="checkbox" className="checkbox" checked={lessonForm.isPreview}
                          onChange={(e) => setLessonForm({ ...lessonForm, isPreview: e.target.checked })} />
                        Free preview
                      </label>
                    </div>
                  </div>
                  <div className="mt-3">
                    <label htmlFor={`ls-body-${c.id}`} className="label">Lesson body</label>
                    <textarea id={`ls-body-${c.id}`} className="input min-h-32 py-3 font-mono text-[13px]"
                      placeholder="Teaching paragraphs. Blank line between paragraphs. End with 'Key points:' and '- item' lines."
                      value={lessonForm.body}
                      onChange={(e) => setLessonForm({ ...lessonForm, body: e.target.value })} required />
                  </div>
                  <div className="mt-3">
                    <label htmlFor={`ls-video-${c.id}`} className="label">Video URL (optional)</label>
                    <input id={`ls-video-${c.id}`} className="input min-h-11" value={lessonForm.videoUrl}
                      onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })} />
                  </div>
                  <button type="submit" className="btn-primary mt-4" disabled={busy}>Add lesson</button>
                </form>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
