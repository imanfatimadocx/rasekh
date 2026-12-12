"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import BatchSessionsTab from "@/components/admin/BatchSessionsTab";
import type {
  Batch,
  Course,
  Profile,
  Lecture,
  Quiz,
  Assignment,
  Enrollment,
} from "@/types";

type Tab = "students" | "lectures" | "sessions" | "assignments";

interface EnrollmentWithStudent extends Enrollment {
  student: Profile;
}
interface LectureWithExtras extends Lecture {
  quizzes: Quiz[];
  assignments: Assignment[];
}

export default function BatchDetailPage() {
  const { batchId } = useParams<{ batchId: string }>();
  const supabase = createClient();

  const [batch, setBatch] = useState<(Batch & { course: Course }) | null>(null);
  const [tab, setTab] = useState<Tab>("students");
  const [enrollments, setEnrollments] = useState<EnrollmentWithStudent[]>([]);
  const [lectures, setLectures] = useState<LectureWithExtras[]>([]);
  const [allStudents, setAllStudents] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  // Multi-select enrollment
  const [showEnrollForm, setShowEnrollForm] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(
    new Set(),
  );
  const [enrollSearch, setEnrollSearch] = useState("");
  const [enrolling, setEnrolling] = useState(false);

  // Lecture form
  const [lectureTitle, setLectureTitle] = useState("");
  const [showLectureForm, setShowLectureForm] = useState(false);
  const [saving, setSaving] = useState(false);

  async function fetchAll() {
    const [batchRes, enrollRes, lectureRes, studentsRes] = await Promise.all([
      supabase
        .from("batches")
        .select("*, course:courses(*)")
        .eq("id", batchId)
        .single(),
      supabase
        .from("enrollments")
        .select("*, student:profiles(*)")
        .eq("batch_id", batchId),
      supabase
        .from("lectures")
        .select("*, quizzes(*), assignments(*)")
        .eq("batch_id", batchId)
        .order("order_index"),
      supabase
        .from("profiles")
        .select("*")
        .eq("role", "student")
        .order("full_name"),
    ]);
    setBatch(batchRes.data as Batch & { course: Course });
    setEnrollments((enrollRes.data ?? []) as EnrollmentWithStudent[]);
    setLectures((lectureRes.data ?? []) as LectureWithExtras[]);
    setAllStudents(studentsRes.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    fetchAll();
  }, [batchId]);

  // Students not yet in this batch
  const unenrolledStudents = allStudents.filter(
    (s) => !enrollments.some((e) => e.student_id === s.id),
  );

  const filteredUnenrolled = unenrolledStudents.filter(
    (s) =>
      s.full_name.toLowerCase().includes(enrollSearch.toLowerCase()) ||
      s.email.toLowerCase().includes(enrollSearch.toLowerCase()),
  );

  function toggleStudent(id: string) {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selectedStudentIds.size === filteredUnenrolled.length) {
      setSelectedStudentIds(new Set());
    } else {
      setSelectedStudentIds(new Set(filteredUnenrolled.map((s) => s.id)));
    }
  }

  async function enrollSelected() {
    if (selectedStudentIds.size === 0) return;
    setEnrolling(true);

    for (const studentId of selectedStudentIds) {
      const { data: existing } = await supabase
        .from("enrollments")
        .select("id")
        .eq("student_id", studentId)
        .eq("batch_id", batchId)
        .maybeSingle();

      if (!existing) {
        const { data: enrollment } = await supabase
          .from("enrollments")
          .insert({ student_id: studentId, batch_id: batchId })
          .select("id")
          .single();
        if (enrollment) {
          await supabase
            .from("performance")
            .insert({ enrollment_id: enrollment.id });
        }
      }
    }

    setEnrolling(false);
    setSelectedStudentIds(new Set());
    setEnrollSearch("");
    setShowEnrollForm(false);
    fetchAll();
  }

  async function addLecture(e: React.FormEvent) {
    e.preventDefault();
    if (!lectureTitle.trim()) return;
    setSaving(true);
    await supabase.from("lectures").insert({
      batch_id: batchId,
      title: lectureTitle.trim(),
      recording_url: null,
      pdf_url: null,
      order_index: lectures.length + 1,
    });
    setSaving(false);
    setLectureTitle("");
    setShowLectureForm(false);
    fetchAll();
  }

  async function removeEnrollment(enrollmentId: string) {
    if (!confirm("Remove this student from the batch?")) return;
    await supabase.from("enrollments").delete().eq("id", enrollmentId);
    fetchAll();
  }

  async function deleteLecture(lectureId: string) {
    if (!confirm("Delete this lecture and all its quizzes/assignments?"))
      return;
    await supabase.from("lectures").delete().eq("id", lectureId);
    fetchAll();
  }

  if (loading)
    return (
      <div className="py-16 text-center text-chocolate-500 text-sm">
        Loading batch...
      </div>
    );
  if (!batch)
    return (
      <div className="py-16 text-center text-red-500 text-sm">
        Batch not found.
      </div>
    );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link
            href="/admin/batches"
            className="text-sm text-forest-600 hover:underline"
          >
            ← All Batches
          </Link>
          <h2 className="text-2xl font-bold text-chocolate-700 mt-1">
            {batch.name}
          </h2>
          <p className="text-sm text-chocolate-500">
            {batch.course?.title} · {batch.course?.level}
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${batch.is_active ? "bg-forest-100 text-forest-700" : "bg-beige-300 text-chocolate-600"}`}
        >
          {batch.is_active ? "Active" : "Inactive"}
        </span>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-beige-300 pb-0">
        {(["students", "lectures", "sessions", "assignments"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-2.5 text-sm font-medium capitalize border-b-2 -mb-px transition ${tab === t ? "border-forest-600 text-forest-700" : "border-transparent text-chocolate-500 hover:text-chocolate-700"}`}
          >
            {t}
            {t === "students" && ` (${enrollments.length})`}
            {t === "lectures" && ` (${lectures.length})`}
          </button>
        ))}
      </div>

      {/* ── STUDENTS TAB ── */}
      {tab === "students" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setShowEnrollForm(!showEnrollForm);
                setSelectedStudentIds(new Set());
                setEnrollSearch("");
              }}
              className="bg-forest-600 hover:bg-forest-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition flex items-center gap-2"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Enroll Students
            </button>
          </div>

          {/* Multi-select enroll panel */}
          {showEnrollForm && (
            <div className="bg-white rounded-xl border border-beige-300 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-chocolate-700">
                  Select Students to Enroll
                </h4>
                {selectedStudentIds.size > 0 && (
                  <span className="text-xs bg-forest-100 text-forest-700 px-2.5 py-1 rounded-full font-semibold">
                    {selectedStudentIds.size} selected
                  </span>
                )}
              </div>

              {/* Search */}
              <input
                type="text"
                value={enrollSearch}
                onChange={(e) => setEnrollSearch(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
              />

              {/* Student list */}
              {filteredUnenrolled.length === 0 ? (
                <p className="text-sm text-chocolate-400 text-center py-4">
                  {unenrolledStudents.length === 0
                    ? "All students are already enrolled."
                    : "No students match your search."}
                </p>
              ) : (
                <div className="border border-beige-200 rounded-lg overflow-hidden max-h-64 overflow-y-auto">
                  {/* Select all row */}
                  <div
                    className="flex items-center gap-3 px-4 py-2.5 bg-beige-100 border-b border-beige-200 cursor-pointer hover:bg-beige-200 transition"
                    onClick={toggleAll}
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={
                        selectedStudentIds.size === filteredUnenrolled.length &&
                        filteredUnenrolled.length > 0
                      }
                      className="accent-forest-600 w-4 h-4"
                    />
                    <span className="text-xs font-semibold text-chocolate-600">
                      Select all ({filteredUnenrolled.length})
                    </span>
                  </div>
                  {filteredUnenrolled.map((s) => (
                    <div
                      key={s.id}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-beige-50 transition border-b border-beige-100 last:border-0 ${selectedStudentIds.has(s.id) ? "bg-forest-50" : ""}`}
                      onClick={() => toggleStudent(s.id)}
                    >
                      <input
                        type="checkbox"
                        readOnly
                        checked={selectedStudentIds.has(s.id)}
                        className="accent-forest-600 w-4 h-4 shrink-0"
                      />
                      <div className="w-7 h-7 rounded-full bg-forest-100 text-forest-700 flex items-center justify-center text-xs font-bold shrink-0">
                        {s.full_name[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-chocolate-700 truncate">
                          {s.full_name}
                        </p>
                        <p className="text-xs text-chocolate-400 truncate">
                          {s.email}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={enrollSelected}
                  disabled={selectedStudentIds.size === 0 || enrolling}
                  className="bg-forest-600 hover:bg-forest-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition"
                >
                  {enrolling
                    ? "Enrolling..."
                    : `Enroll ${selectedStudentIds.size > 0 ? selectedStudentIds.size : ""} Student${selectedStudentIds.size !== 1 ? "s" : ""}`}
                </button>
                <button
                  onClick={() => {
                    setShowEnrollForm(false);
                    setSelectedStudentIds(new Set());
                    setEnrollSearch("");
                  }}
                  className="bg-beige-200 text-chocolate-700 text-sm font-medium px-4 py-2.5 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Enrolled students table */}
          <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden">
            {enrollments.length === 0 ? (
              <div className="py-12 text-center text-chocolate-500 text-sm">
                No students enrolled yet.
              </div>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-beige-100">
                    <th className="px-6 py-3 text-left font-semibold text-chocolate-600">
                      Student
                    </th>
                    <th className="px-6 py-3 text-left font-semibold text-chocolate-600">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left font-semibold text-chocolate-600">
                      Enrolled
                    </th>
                    <th className="px-6 py-3 text-left font-semibold text-chocolate-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige-200">
                  {enrollments.map((e) => (
                    <tr key={e.id} className="hover:bg-beige-100 transition">
                      <td className="px-6 py-4 font-medium text-chocolate-700">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-forest-100 text-forest-700 flex items-center justify-center text-xs font-bold shrink-0">
                            {e.student?.full_name[0]?.toUpperCase()}
                          </div>
                          {e.student?.full_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-chocolate-600">
                        {e.student?.email}
                      </td>
                      <td className="px-6 py-4 text-chocolate-500">
                        {new Date(e.enrolled_at).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-6 py-4 flex gap-3">
                        <Link
                          href={`/admin/students/${e.student_id}/progress?enrollment=${e.id}`}
                          className="text-forest-600 hover:underline text-sm font-medium"
                        >
                          Progress
                        </Link>
                        <button
                          onClick={() => removeEnrollment(e.id)}
                          className="text-red-500 hover:text-red-700 text-sm font-medium"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── LECTURES TAB ── */}
      {tab === "lectures" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowLectureForm(!showLectureForm)}
              className="bg-forest-600 hover:bg-forest-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition flex items-center gap-2"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Add Lecture
            </button>
          </div>

          {showLectureForm && (
            <form
              onSubmit={addLecture}
              className="bg-white rounded-xl border border-beige-300 p-5 space-y-4"
            >
              <div>
                <h4 className="font-semibold text-chocolate-700 mb-1">
                  New Lecture
                </h4>
                <p className="text-xs text-chocolate-400">
                  Give it a title, add recording, PDF, quiz, and assignment
                  from the Manage page after saving.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-chocolate-700 mb-1">
                  Lecture Title <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  type="text"
                  value={lectureTitle}
                  onChange={(e) => setLectureTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                  placeholder="e.g. Lecture 1: Introduction to HTML"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition"
                >
                  {saving ? "Saving..." : "Add Lecture"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLectureForm(false);
                    setLectureTitle("");
                  }}
                  className="bg-beige-200 text-chocolate-700 text-sm font-medium px-4 py-2.5 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {lectures.length === 0 ? (
              <div className="bg-white rounded-2xl border border-beige-300 py-12 text-center text-chocolate-500 text-sm">
                No lectures yet.
              </div>
            ) : (
              lectures.map((lecture) => (
                <div
                  key={lecture.id}
                  className="bg-white rounded-xl border border-beige-300 p-5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-chocolate-700">
                        {lecture.order_index}. {lecture.title}
                      </p>
                      <div className="flex gap-3 mt-2 flex-wrap">
                        {[
                          { ok: !!lecture.recording_url, label: "Recording" },
                          { ok: !!lecture.pdf_url, label: "PDF/Notes" },
                          {
                            ok: !!lecture.quizzes?.length,
                            label: `Quiz${lecture.quizzes?.length ? ` (${lecture.quizzes.length})` : ""}`,
                          },
                          {
                            ok: !!lecture.assignments?.length,
                            label: "Assignment",
                          },
                        ].map(({ ok, label }) => (
                          <span
                            key={label}
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${ok ? "bg-forest-100 text-forest-700" : "bg-beige-200 text-chocolate-400"}`}
                          >
                            {ok ? `✓ ${label}` : `○ No ${label.toLowerCase()}`}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-3 shrink-0 ml-4">
                      <Link
                        href={`/admin/batches/${batchId}/lectures/${lecture.id}`}
                        className="text-forest-600 hover:underline text-sm font-medium"
                      >
                        Manage
                      </Link>
                      <button
                        onClick={() => deleteLecture(lecture.id)}
                        className="text-red-500 hover:text-red-700 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── SESSIONS TAB ── */}
      {tab === "sessions" && <BatchSessionsTab batchId={batchId} />}

      {/* ── ASSIGNMENTS TAB ── */}
      {tab === "assignments" && (
        <div className="space-y-4">
          {enrollments.length === 0 ? (
            <div className="bg-white rounded-2xl border border-beige-300 py-12 text-center text-chocolate-500 text-sm">
              No students enrolled yet.
            </div>
          ) : (
            <div className="space-y-6">
              {lectures.map(
                (lecture) =>
                  lecture.assignments?.length > 0 && (
                    <div
                      key={lecture.id}
                      className="bg-white rounded-2xl border border-beige-300 overflow-hidden"
                    >
                      <div className="px-6 py-4 bg-beige-100 border-b border-beige-200">
                        <p className="font-semibold text-chocolate-700">
                          {lecture.title}
                        </p>
                      </div>
                      {lecture.assignments.map((assignment) => (
                        <div
                          key={assignment.id}
                          className="px-6 py-4 border-b border-beige-100 last:border-0"
                        >
                          <div className="flex items-center justify-between">
                            <p className="font-medium text-chocolate-700 text-sm">
                              {assignment.title}
                            </p>
                            <Link
                              href={`/admin/assignments/${assignment.id}`}
                              className="text-forest-600 hover:underline text-sm font-medium"
                            >
                              View Submissions
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  ),
              )}
              {lectures.every((l) => !l.assignments?.length) && (
                <div className="bg-white rounded-2xl border border-beige-300 py-12 text-center text-chocolate-500 text-sm">
                  No assignments yet. Add them from the Lectures tab.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
