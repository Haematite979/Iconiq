"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export type LessonNavItem = {
  id: string;
  title: string;
  durationMin: number;
  isPreview: boolean;
};

export type LearnProps = {
  courseSlug: string;
  courseTitle: string;
  lessons: LessonNavItem[];
  current: LessonNavItem;
  completedIds: string[];
  enrolled: boolean;
  bodyParagraphs: string[];
  keyPoints: string[];
  videoUrl: string | null;
};

/** Lesson player: curriculum sidebar + video frame + notes + progress toggle. */
export function LearnClient({
  courseSlug,
  courseTitle,
  lessons,
  current,
  completedIds: initialCompleted,
  enrolled,
  bodyParagraphs,
  keyPoints,
  videoUrl,
}: LearnProps) {
  const router = useRouter();
  const [completed, setCompleted] = useState<string[]>(initialCompleted);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const idx = lessons.findIndex((l) => l.id === current.id);
  const prev = idx > 0 ? lessons[idx - 1] : null;
  const next = idx >= 0 && idx < lessons.length - 1 ? lessons[idx + 1] : null;
  const isComplete = completed.includes(current.id);

  function goTo(lessonId: string) {
    router.push(`/courses/${courseSlug}/learn/${lessonId}`);
  }

  async function toggleComplete() {
    if (!enrolled) return;
    setBusy(true);
    setError(null);
    const markComplete = !isComplete;
    try {
      // Optimistic update
      setCompleted((c) =>
        markComplete ? [...new Set([...c, current.id])] : c.filter((id) => id !== current.id)
      );
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: current.id, completed: markComplete }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not save progress.");
      }
      router.refresh();
    } catch (e) {
      setCompleted((c) =>
        markComplete ? c.filter((id) => id !== current.id) : [...new Set([...c, current.id])]
      );
      setError(e instanceof Error ? e.message : "Could not save progress.");
    } finally {
      setBusy(false);
    }
  }

  const doneCount = completed.length;
  const pct = lessons.length > 0 ? Math.round((doneCount / lessons.length) * 100) : 0;

  return (
    <div className="grid gap-0 lg:grid-cols-[320px_1fr]">
      {/* Curriculum sidebar */}
      <aside
        className="border-b-2 border-black lg:border-b-0 lg:border-r-2"
        aria-label="Course curriculum"
      >
        <div className="border-b-2 border-black p-6">
          <p className="caption">Course</p>
          <Link
            href={`/courses/${courseSlug}`}
            className="mt-2 block font-display text-[20px] font-bold leading-tight underline decoration-2 underline-offset-4"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {courseTitle}
          </Link>
          <p className="caption mt-3 text-[11px]">
            {doneCount}/{lessons.length} complete · {pct}%
          </p>
          <div className="progress-track mt-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <ol className="max-h-[480px] overflow-y-auto scroll-thin lg:max-h-[560px]">
          {lessons.map((l, i) => {
            const done = completed.includes(l.id);
            const isCurrent = l.id === current.id;
            const locked = !enrolled && !l.isPreview;
            const clickable = !locked;
            return (
              <li key={l.id}>
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && goTo(l.id)}
                  aria-current={isCurrent ? "true" : undefined}
                  className={`flex min-h-14 w-full items-center gap-3 border-b-2 border-black px-4 py-2 text-left last:border-b-0 ${
                    isCurrent ? "bg-black text-white" : "bg-white text-black"
                  } ${clickable ? "hover:bg-black hover:text-white" : "opacity-100"}`}
                >
                  <span className="w-6 shrink-0 text-center text-[13px] font-bold">
                    {done ? (
                      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="mx-auto">
                        <rect x="1" y="1" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" />
                        <path d="M4 8.5 7 11.5 12 5" fill="none" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    ) : locked ? (
                      <svg width="14" height="16" viewBox="0 0 12 14" aria-hidden="true" className="mx-auto" aria-label="Locked">
                        <rect x="1" y="6" width="10" height="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    ) : (
                      String(i + 1).padStart(2, "0")
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{l.title}</span>
                    <span className={`caption block text-[10px] ${isCurrent ? "text-white" : ""}`}>
                      {l.durationMin} min{l.isPreview && !enrolled ? " · free preview" : ""}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>

      {/* Player */}
      <div className="p-4 sm:p-8 lg:p-12">
        {!enrolled && (
          <div className="card mb-8 flex flex-wrap items-center justify-between gap-4 p-4">
            <p className="text-[14px] font-semibold">Free preview — enroll to unlock all lessons.</p>
            <Link href={`/courses/${courseSlug}/checkout`} className="btn-primary min-h-11 px-4 text-[13px]">
              Enroll now
            </Link>
          </div>
        )}

        {/* Video frame */}
        <div className="overflow-hidden rounded-2xl border-2 border-black">
          {videoUrl ? (
            <div className="aspect-video w-full bg-black">
              <iframe
                src={videoUrl}
                title={`Video for ${current.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          ) : (
            <div className="flex aspect-video w-full flex-col items-center justify-center gap-4 bg-black text-white">
              <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
                <rect x="1" y="1" width="70" height="70" fill="none" stroke="currentColor" strokeWidth="2.5" />
                <path d="M29 24l20 12-20 12z" fill="currentColor" />
              </svg>
              <p className="caption">Video coming soon</p>
            </div>
          )}
        </div>

        {/* Lesson text */}
        <article className="mt-10 max-w-2xl">
          <p className="caption">
            Lesson {String(idx + 1).padStart(2, "0")} · {current.durationMin} min
          </p>
          <h1 className="h2 mt-3" style={{ fontFamily: "var(--font-display)" }}>
            {current.title}
          </h1>

          <div className="mt-6 space-y-4 text-[16px] leading-relaxed">
            {bodyParagraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          {keyPoints.length > 0 && (
            <div className="card mt-8 p-6">
              <h2 className="caption">Key points</h2>
              <ul className="mt-4 space-y-3">
                {keyPoints.map((k, i) => (
                  <li key={i} className="flex items-start gap-3 text-[15px] font-medium">
                    <span className="mt-1 size-4 shrink-0 bg-black" aria-hidden="true" />
                    {k}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#"
              aria-disabled="true"
              onClick={(e) => e.preventDefault()}
              className="btn-secondary"
              title="Worksheet resource — coming soon"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 1.5v9M4.5 7 8 10.5 11.5 7M2.5 13h11" fill="none" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              Lesson worksheet (PDF)
            </a>
            <span className="text-[13px]">Drops with the video for this lesson.</span>
          </div>

          {error && (
            <p role="alert" className="mt-6 rounded-xl border-2 border-black bg-black px-4 py-3 text-[14px] font-semibold text-white">
              {error}
            </p>
          )}

          {/* Mark complete + prev/next */}
          <div className="mt-12 border-t-2 border-black pt-8">
            {enrolled && (
              <button
                type="button"
                onClick={toggleComplete}
                disabled={busy}
                aria-pressed={isComplete}
                className={isComplete ? "btn-primary" : "btn-secondary"}
              >
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                  <rect
                    x="1"
                    y="1"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  {isComplete && <path d="M4 9.5 8 13.5 14.5 5" fill="none" stroke="currentColor" strokeWidth="2.2" />}
                </svg>
                {isComplete ? "Completed — undo" : busy ? "Saving…" : "Mark complete"}
              </button>
            )}
            <div className="mt-8 flex items-center justify-between gap-4">
              {prev ? (
                <Link href={`/courses/${courseSlug}/learn/${prev.id}`} className="btn-secondary">
                  ← Previous
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link href={`/courses/${courseSlug}/learn/${next.id}`} className="btn-primary">
                  Next lesson →
                </Link>
              ) : (
                <span />
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
