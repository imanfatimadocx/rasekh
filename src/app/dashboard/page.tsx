"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import LiveSessions from "@/components/LiveSessions";
import type {
  Enrollment,
  Batch,
  Course,
  Performance,
  Lecture,
  Quiz,
  Assignment,
} from "@/types";

interface EnrollmentFull extends Enrollment {
  batch: Batch & { course: Course };
}

interface RawLecture extends Lecture {
  quizzes: Quiz[];
  assignments: Assignment[];
}

interface LectureWithStatus extends Lecture {
  hasQuiz: boolean;
  hasAssignment: boolean;
  quizSubmitted: boolean;
  assignmentSubmitted: boolean;
}

export default function DashboardPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentFull[]>([]);
  const [activeEnrollment, setActiveEnrollment] =
    useState<EnrollmentFull | null>(null);
  const [lectures, setLectures] = useState<LectureWithStatus[]>([]);
  const [performance, setPerformance] = useState<Performance | null>(null);
  const [loading, setLoading] = useState(true);
  const [lecturesLoading, setLecturesLoading] = useState(false);

  // Step 2: fetch lectures + performance for the selected enrollment
  const fetchDetails = useCallback(async (enrollment: EnrollmentFull) => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [perfRes, lectureRes, quizSubsRes, assignSubsRes] = await Promise.all(
      [
        supabase
          .from("performance")
          .select("*")
          .eq("enrollment_id", enrollment.id)
          .single(),
        supabase
          .from("lectures")
          .select("*, quizzes(*), assignments(*)")
          .eq("batch_id", enrollment.batch_id)
          .order("order_index"),
        supabase
          .from("quiz_submissions")
          .select("quiz_id")
          .eq("student_id", user.id),
        supabase
          .from("assignment_submissions")
          .select("assignment_id")
          .eq("student_id", user.id),
      ],
    );

    setPerformance(perfRes.data ?? null);

    const submittedQuizIds = new Set(
      (quizSubsRes.data ?? []).map((s: { quiz_id: string }) => s.quiz_id),
    );
    const submittedAssignIds = new Set(
      (assignSubsRes.data ?? []).map(
        (s: { assignment_id: string }) => s.assignment_id,
      ),
    );

    const mapped: LectureWithStatus[] = (
      (lectureRes.data ?? []) as RawLecture[]
    ).map((l) => ({
      ...l,
      hasQuiz: l.quizzes?.length > 0,
      hasAssignment: l.assignments?.length > 0,
      quizSubmitted:
        l.quizzes?.some((q) => submittedQuizIds.has(q.id)) ?? false,
      assignmentSubmitted:
        l.assignments?.some((a) => submittedAssignIds.has(a.id)) ?? false,
    }));

    setLectures(mapped);
    setLoading(false);
    setLecturesLoading(false);
  }, []);

  // Step 1: fetch all enrollments once
  useEffect(() => {
    async function fetchEnrollments() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from("enrollments")
        .select("*, batch:batches(*, course:courses(*))")
        .eq("student_id", user.id)
        .order("enrolled_at", { ascending: false });

      const all = (data ?? []) as EnrollmentFull[];
      setEnrollments(all);
      if (all.length > 0) {
        setActiveEnrollment(all[0]);
        void fetchDetails(all[0]);
      } else {
        setLoading(false);
      }
    }
    fetchEnrollments();
  }, [fetchDetails]);

  function switchEnrollment(e: EnrollmentFull) {
    setActiveEnrollment(e);
    setLecturesLoading(true);
    void fetchDetails(e);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (enrollments.length === 0) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 bg-beige-300 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="h-8 w-8 text-chocolate-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-chocolate-700 mb-2">
            Not enrolled yet
          </h2>
          <p className="text-sm text-chocolate-500 leading-relaxed">
            You haven&apos;t been enrolled in a course yet. Contact Rasekh to
            get started.
          </p>
          <Link
            href="/#contact"
            className="inline-block mt-4 bg-forest-600 hover:bg-forest-700 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
          >
            Contact Us
          </Link>
        </div>
      </div>
    );
  }

  const enrollment = activeEnrollment!;
  const percent = performance?.overall_percent ?? 0;
  const certUnlocked = performance?.certificate_unlocked ?? false;
  const completedCount = lectures.filter(
    (l) =>
      (!l.hasQuiz || l.quizSubmitted) &&
      (!l.hasAssignment || l.assignmentSubmitted),
  ).length;

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Course switcher — only shown when enrolled in multiple */}
      {enrollments.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {enrollments.map((e) => (
            <button
              key={e.id}
              onClick={() => switchEnrollment(e)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition ${
                e.id === enrollment.id
                  ? "bg-forest-600 text-white border-forest-600"
                  : "bg-white text-chocolate-600 border-beige-300 hover:border-forest-400"
              }`}
            >
              {e.batch.course.title}
              <span className="ml-1.5 opacity-70 text-xs">{e.batch.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Course header */}
      <div className="bg-forest-900 rounded-2xl p-8 text-white">
        <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
          <div>
            <span
              className={`inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3 ${
                enrollment.batch.course.level === "beginner"
                  ? "bg-forest-600 text-beige-200"
                  : "bg-chocolate-500 text-white"
              }`}
            >
              {enrollment.batch.course.level}
            </span>
            <h2 className="text-2xl font-bold mb-1">
              {enrollment.batch.course.title}
            </h2>
            <p className="text-forest-300 text-sm">{enrollment.batch.name}</p>
            {(enrollment.batch.start_date || enrollment.batch.end_date) && (
              <p className="text-forest-400 text-xs mt-1">
                {enrollment.batch.start_date
                  ? new Date(enrollment.batch.start_date).toLocaleDateString(
                      "en-GB",
                      { day: "numeric", month: "short" },
                    )
                  : ""}
                {enrollment.batch.start_date && enrollment.batch.end_date
                  ? " → "
                  : ""}
                {enrollment.batch.end_date
                  ? new Date(enrollment.batch.end_date).toLocaleDateString(
                      "en-GB",
                      { day: "numeric", month: "short", year: "numeric" },
                    )
                  : "Ongoing"}
              </p>
            )}
          </div>
          <Link
            href="/dashboard/performance"
            className="bg-forest-700 hover:bg-forest-600 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition shrink-0"
          >
            View Progress →
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            {
              label: "Lectures",
              value: lecturesLoading ? "—" : lectures.length,
            },
            {
              label: "Completed",
              value: lecturesLoading ? "—" : completedCount,
            },
            {
              label: "Remaining",
              value: lecturesLoading ? "—" : lectures.length - completedCount,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-forest-800 rounded-xl p-4 text-center"
            >
              <p className="text-2xl font-bold text-beige-200">{stat.value}</p>
              <p className="text-xs text-forest-400 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-forest-300">Overall Progress</span>
            <span className="text-sm font-bold text-beige-200">{percent}%</span>
          </div>
          <div className="w-full bg-forest-700 rounded-full h-3">
            <div
              className="h-3 rounded-full transition-all duration-700"
              style={{
                width: `${percent}%`,
                backgroundColor:
                  percent >= 80
                    ? "#bad1ab"
                    : percent >= 50
                      ? "#f59e0b"
                      : "#fca5a5",
              }}
            />
          </div>
          <p className="text-xs text-forest-400 mt-2">
            {certUnlocked
              ? "Course complete! Your certificate is ready."
              : "Complete every quiz and assignment to unlock your certificate."}
          </p>
        </div>
      </div>

      {/* Live sessions for every batch the student is enrolled in */}
      <LiveSessions
        batches={enrollments.map((e) => ({
          id: e.batch_id,
          label: `${e.batch.course.title} - ${e.batch.name}`,
        }))}
      />

      {/* Certificate banner */}
      {certUnlocked && (
        <div className="bg-yellow-50 border border-yellow-300 rounded-2xl p-6 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center shrink-0">
              <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>
            <div>
              <p className="font-bold text-chocolate-700">
                Certificate Unlocked!
              </p>
              <p className="text-sm text-chocolate-500">
                Congratulations on completing {enrollment.batch.course.title}!
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/performance"
            className="bg-yellow-400 hover:bg-yellow-500 text-chocolate-700 font-semibold px-5 py-2.5 rounded-xl text-sm transition shrink-0"
          >
            Download Certificate
          </Link>
        </div>
      )}

      {/* Lecture list */}
      <div>
        <h3 className="text-lg font-bold text-chocolate-700 mb-4">
          Course Content ·{" "}
          {lecturesLoading
            ? "…"
            : `${lectures.length} Lecture${lectures.length !== 1 ? "s" : ""}`}
        </h3>

        {lecturesLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
          </div>
        ) : lectures.length === 0 ? (
          <div className="bg-white rounded-2xl border border-beige-300 py-12 text-center text-chocolate-500 text-sm">
            No lectures uploaded yet. Check back soon!
          </div>
        ) : (
          <div className="space-y-3">
            {lectures.map((lecture, idx) => {
              const isComplete =
                (!lecture.hasQuiz || lecture.quizSubmitted) &&
                (!lecture.hasAssignment || lecture.assignmentSubmitted);
              return (
                <Link
                  key={lecture.id}
                  href={`/dashboard/lectures/${lecture.id}`}
                  className="block bg-white rounded-xl border border-beige-300 p-5 hover:border-forest-300 hover:shadow-md transition group"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition ${
                        isComplete
                          ? "bg-forest-600"
                          : "bg-forest-100 group-hover:bg-forest-600"
                      }`}
                    >
                      {isComplete ? (
                        <svg
                          className="h-5 w-5 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2.5}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      ) : (
                        <span className="text-forest-700 group-hover:text-white font-bold text-sm transition">
                          {idx + 1}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-chocolate-700 truncate">
                        {lecture.title}
                      </p>
                      <div className="flex gap-3 mt-1 flex-wrap">
                        {lecture.recording_url && (
                          <span className="text-xs text-chocolate-400">
                            ▶ Recording
                          </span>
                        )}
                        {lecture.pdf_url && (
                          <span className="text-xs text-chocolate-400">
                            Notes
                          </span>
                        )}
                        {lecture.hasQuiz && (
                          <span
                            className={`text-xs font-medium ${
                              lecture.quizSubmitted
                                ? "text-forest-600"
                                : "text-yellow-600"
                            }`}
                          >
                            {lecture.quizSubmitted
                              ? "✓ Quiz done"
                              : "Quiz pending"}
                          </span>
                        )}
                        {lecture.hasAssignment && (
                          <span
                            className={`text-xs font-medium ${
                              lecture.assignmentSubmitted
                                ? "text-forest-600"
                                : "text-yellow-600"
                            }`}
                          >
                            {lecture.assignmentSubmitted
                              ? "✓ Assignment done"
                              : "Assignment pending"}
                          </span>
                        )}
                      </div>
                    </div>
                    <svg
                      className="h-5 w-5 text-chocolate-400 group-hover:text-forest-600 shrink-0 transition"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
