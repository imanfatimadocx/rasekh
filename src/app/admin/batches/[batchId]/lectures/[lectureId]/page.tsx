"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import type { Lecture, Quiz, QuizQuestion, Assignment } from "@/types";

type Tab = "lecture" | "quiz" | "assignment";
type QuizMode = "build" | "preview" | "results";

// ── helpers ──────────────────────────────────────────────────────────────────

function getDriveEmbedUrl(url: string): string | null {
  if (!url) return null;
  // Google Drive share link: https://drive.google.com/file/d/FILE_ID/view?...
  const driveMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch)
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  // YouTube: https://www.youtube.com/watch?v=ID  or https://youtu.be/ID
  const ytMatch = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  return null;
}

function getDrivePdfEmbedUrl(url: string): string | null {
  if (!url) return null;
  const driveMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch)
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  return url; // direct URL fallback
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function LectureManagePage() {
  const { batchId, lectureId } = useParams<{
    batchId: string;
    lectureId: string;
  }>();
  const supabase = createClient();

  const [tab, setTab] = useState<Tab>("lecture");
  const [lecture, setLecture] = useState<Lecture | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);

  // Lecture edit form
  const [lectureForm, setLectureForm] = useState({
    title: "",
    recording_url: "",
    pdf_url: "",
  });
  const [savingLecture, setSavingLecture] = useState(false);
  const [lectureSaved, setLectureSaved] = useState(false);
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfUploadProgress, setPdfUploadProgress] = useState(0);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  // Quiz form
  const [quizTitle, setQuizTitle] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([
    { q: "", options: ["", "", "", ""], answer: 0 },
  ]);
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [quizSaved, setQuizSaved] = useState(false);
  const [quizMode, setQuizMode] = useState<QuizMode>("build");

  // Quiz solve state
  const [studentAnswers, setStudentAnswers] = useState<(number | null)[]>([]);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Assignment form
  const [assignForm, setAssignForm] = useState({
    title: "",
    instructions: "",
    due_date: "",
  });
  const [savingAssign, setSavingAssign] = useState(false);
  const [assignSaved, setAssignSaved] = useState(false);

  async function fetchData() {
    const [lRes, qRes, aRes] = await Promise.all([
      supabase.from("lectures").select("*").eq("id", lectureId).single(),
      supabase
        .from("quizzes")
        .select("*")
        .eq("lecture_id", lectureId)
        .maybeSingle(),
      supabase
        .from("assignments")
        .select("*")
        .eq("lecture_id", lectureId)
        .maybeSingle(),
    ]);
    const l = lRes.data;
    setLecture(l);
    if (l)
      setLectureForm({
        title: l.title,
        recording_url: l.recording_url ?? "",
        pdf_url: l.pdf_url ?? "",
      });

    const q = qRes.data;
    setQuiz(q);
    if (q) {
      setQuizTitle(q.title);
      setQuestions(q.questions);
      setStudentAnswers(new Array(q.questions.length).fill(null));
    }

    const a = aRes.data;
    setAssignment(a);
    if (a)
      setAssignForm({
        title: a.title,
        instructions: a.instructions ?? "",
        due_date: a.due_date ? a.due_date.split("T")[0] : "",
      });

    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, [lectureId]);

  // ── PDF Upload ──
  async function handlePdfUpload(file: File) {
    if (!file || file.type !== "application/pdf") {
      alert("Please select a valid PDF file.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      alert("PDF must be under 50 MB.");
      return;
    }
    setUploadingPdf(true);
    setPdfUploadProgress(10);

    const fileName = `lectures/${lectureId}/notes-${Date.now()}.pdf`;
    const { data, error } = await supabase.storage
      .from("lecture-assets")
      .upload(fileName, file, { upsert: true });

    setPdfUploadProgress(80);

    if (error) {
      alert("Upload failed: " + error.message);
      setUploadingPdf(false);
      setPdfUploadProgress(0);
      return;
    }

    const { data: urlData } = supabase.storage
      .from("lecture-assets")
      .getPublicUrl(fileName);

    const publicUrl = urlData.publicUrl;
    setLectureForm((prev) => ({ ...prev, pdf_url: publicUrl }));
    setPdfUploadProgress(100);

    // Auto-save PDF URL to DB
    await supabase
      .from("lectures")
      .update({ pdf_url: publicUrl })
      .eq("id", lectureId);

    setTimeout(() => {
      setUploadingPdf(false);
      setPdfUploadProgress(0);
    }, 800);
  }

  // ── Lecture save ──
  async function saveLecture(e: React.FormEvent) {
    e.preventDefault();
    setSavingLecture(true);
    await supabase
      .from("lectures")
      .update({
        title: lectureForm.title,
        recording_url: lectureForm.recording_url || null,
        pdf_url: lectureForm.pdf_url || null,
      })
      .eq("id", lectureId);
    setSavingLecture(false);
    setLectureSaved(true);
    setTimeout(() => setLectureSaved(false), 3000);
    fetchData();
  }

  // ── Quiz helpers ──
  function addQuestion() {
    const newQ = { q: "", options: ["", "", "", ""], answer: 0 };
    setQuestions((prev) => [...prev, newQ]);
    setStudentAnswers((prev) => [...prev, null]);
  }
  function removeQuestion(i: number) {
    setQuestions((prev) => prev.filter((_, idx) => idx !== i));
    setStudentAnswers((prev) => prev.filter((_, idx) => idx !== i));
  }
  function updateQ(i: number, value: string) {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === i ? { ...q, q: value } : q)),
    );
  }
  function updateOption(qi: number, oi: number, value: string) {
    setQuestions((prev) =>
      prev.map((q, idx) =>
        idx === qi
          ? {
              ...q,
              options: q.options.map((o, oidx) => (oidx === oi ? value : o)),
            }
          : q,
      ),
    );
  }
  function setAnswer(qi: number, oi: number) {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qi ? { ...q, answer: oi } : q)),
    );
  }

  async function saveQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!quizTitle.trim()) {
      alert("Quiz title is required");
      return;
    }
    for (const q of questions) {
      if (!q.q.trim()) {
        alert("All questions must have text");
        return;
      }
      if (q.options.some((o) => !o.trim())) {
        alert("All options must be filled in");
        return;
      }
    }
    setSavingQuiz(true);
    const payload = { lecture_id: lectureId, title: quizTitle, questions };
    if (quiz) {
      await supabase.from("quizzes").update(payload).eq("id", quiz.id);
    } else {
      await supabase.from("quizzes").insert(payload);
    }
    setSavingQuiz(false);
    setQuizSaved(true);
    setTimeout(() => setQuizSaved(false), 3000);
    fetchData();
  }

  async function deleteQuiz() {
    if (
      !quiz ||
      !confirm(
        "Delete this quiz? All student submissions will also be deleted.",
      )
    )
      return;
    await supabase.from("quizzes").delete().eq("id", quiz.id);
    setQuiz(null);
    setQuizTitle("");
    setQuestions([{ q: "", options: ["", "", "", ""], answer: 0 }]);
    setStudentAnswers([null]);
    setQuizMode("build");
  }

  // ── Quiz solve ──
  function selectAnswer(qi: number, oi: number) {
    if (quizSubmitted) return;
    setStudentAnswers((prev) => prev.map((a, idx) => (idx === qi ? oi : a)));
  }

  function submitQuiz() {
    if (studentAnswers.some((a) => a === null)) {
      alert("Please answer all questions before submitting.");
      return;
    }
    let correct = 0;
    questions.forEach((q, i) => {
      if (studentAnswers[i] === q.answer) correct++;
    });
    const score = Math.round((correct / questions.length) * 100);
    setQuizScore(score);
    setQuizSubmitted(true);
    setQuizMode("results");
  }

  function retakeQuiz() {
    setStudentAnswers(new Array(questions.length).fill(null));
    setQuizSubmitted(false);
    setQuizScore(0);
    setQuizMode("preview");
  }

  // ── Assignment save ──
  async function saveAssignment(e: React.FormEvent) {
    e.preventDefault();
    setSavingAssign(true);
    const payload = {
      lecture_id: lectureId,
      title: assignForm.title,
      instructions: assignForm.instructions || null,
      due_date: assignForm.due_date || null,
    };
    if (assignment) {
      await supabase
        .from("assignments")
        .update(payload)
        .eq("id", assignment.id);
    } else {
      await supabase.from("assignments").insert(payload);
    }
    setSavingAssign(false);
    setAssignSaved(true);
    setTimeout(() => setAssignSaved(false), 3000);
    fetchData();
  }

  async function deleteAssignment() {
    if (
      !assignment ||
      !confirm(
        "Delete this assignment? All student submissions will also be deleted.",
      )
    )
      return;
    await supabase.from("assignments").delete().eq("id", assignment.id);
    setAssignment(null);
    setAssignForm({ title: "", instructions: "", due_date: "" });
  }

  const videoEmbedUrl = getDriveEmbedUrl(lectureForm.recording_url);
  const pdfEmbedUrl = getDrivePdfEmbedUrl(lectureForm.pdf_url);

  if (loading)
    return (
      <div className="py-16 text-center text-chocolate-500 text-sm">
        Loading...
      </div>
    );
  if (!lecture)
    return (
      <div className="py-16 text-center text-red-500 text-sm">
        Lecture not found.
      </div>
    );

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <Link
          href={`/admin/batches/${batchId}`}
          className="text-sm text-forest-600 hover:underline"
        >
          ← Back to Batch
        </Link>
        <h2 className="text-2xl font-bold text-chocolate-700 mt-1">
          Manage Lecture
        </h2>
        <p className="text-sm text-chocolate-500">
          Lecture {lecture.order_index}: {lecture.title}
        </p>
      </div>

      {/* Status badges */}
      <div className="flex gap-2 flex-wrap">
        {[
          {
            ok: !!lecture.recording_url,
            yes: "✓ Recording added",
            no: "○ No recording",
          },
          {
            ok: !!lecture.pdf_url,
            yes: "✓ PDF/Notes added",
            no: "○ No PDF/Notes",
          },
          {
            ok: !!quiz,
            yes: `✓ Quiz: ${quiz?.questions.length} questions`,
            no: "○ No quiz",
          },
          { ok: !!assignment, yes: "✓ Assignment set", no: "○ No assignment" },
        ].map((b, i) => (
          <span
            key={i}
            className={`text-xs font-medium px-3 py-1 rounded-full ${b.ok ? "bg-forest-100 text-forest-700" : "bg-beige-200 text-chocolate-500"}`}
          >
            {b.ok ? b.yes : b.no}
          </span>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b border-beige-300">
        {(
          [
            { key: "lecture", label: "Lecture Details" },
            { key: "quiz", label: "Quiz" },
            { key: "assignment", label: "Assignment" },
          ] as { key: Tab; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-6 py-3 text-sm font-medium border-b-2 -mb-px transition ${
              tab === t.key
                ? "border-forest-600 text-forest-700"
                : "border-transparent text-chocolate-500 hover:text-chocolate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── LECTURE DETAILS TAB ── */}
      {tab === "lecture" && (
        <form onSubmit={saveLecture} className="space-y-5">
          <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-5">
            <h3 className="font-semibold text-chocolate-700">
              Lecture Details
            </h3>

            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                Lecture Title <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="text"
                value={lectureForm.title}
                onChange={(e) =>
                  setLectureForm({ ...lectureForm, title: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="e.g. Lecture 3: CSS Flexbox"
              />
            </div>

            {/* ── Video Recording ── */}
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-chocolate-700 mb-1">
                  Recording URL
                </label>
                <p className="text-xs text-chocolate-400 mb-2">
                  Paste a YouTube or Google Drive share link. The video will be
                  embedded below.
                </p>
                <input
                  type="url"
                  value={lectureForm.recording_url}
                  onChange={(e) => {
                    setLectureForm({
                      ...lectureForm,
                      recording_url: e.target.value,
                    });
                    setShowVideoPreview(false);
                  }}
                  className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                  placeholder="https://youtube.com/watch?v=... or https://drive.google.com/file/d/..."
                />
              </div>

              {lectureForm.recording_url && videoEmbedUrl && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowVideoPreview((v) => !v)}
                    className="flex items-center gap-2 text-forest-600 hover:text-forest-700 text-sm font-medium"
                  >
                    <svg
                      className={`h-4 w-4 transition-transform ${showVideoPreview ? "rotate-90" : ""}`}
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
                    {showVideoPreview ? "Hide video player" : "Preview video"}
                  </button>

                  {showVideoPreview && (
                    <div className="rounded-xl overflow-hidden border border-beige-300 bg-black">
                      <div
                        className="relative w-full"
                        style={{ paddingBottom: "56.25%" }}
                      >
                        <iframe
                          src={videoEmbedUrl}
                          className="absolute inset-0 w-full h-full"
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                          title="Lecture recording"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {lectureForm.recording_url && !videoEmbedUrl && (
                <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  ⚠ Link format not recognised. Supported: YouTube and Google
                  Drive share links.
                </p>
              )}

              <div className="bg-beige-100 rounded-lg p-3 text-xs text-chocolate-500 space-y-1">
                <p className="font-semibold text-chocolate-600">
                  How to get the correct link:
                </p>
                <p>
                  <span className="font-medium">YouTube:</span> Open the video →
                  Share → Copy Link
                </p>
                <p>
                  <span className="font-medium">Google Drive:</span> Right-click
                  video → Get link → &quot;Anyone with the link&quot; → Copy
                </p>
              </div>
            </div>

            {/* ── PDF Upload / Link ── */}
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-chocolate-700 mb-1">
                  PDF / Notes
                </label>
                <p className="text-xs text-chocolate-400 mb-2">
                  Upload a PDF directly or paste a Google Drive link.
                </p>
              </div>

              {/* Upload area */}
              <div
                className="border-2 border-dashed border-beige-400 rounded-xl p-6 text-center cursor-pointer hover:border-forest-400 hover:bg-forest-50 transition group"
                onClick={() => pdfInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files[0];
                  if (file) handlePdfUpload(file);
                }}
              >
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePdfUpload(f);
                  }}
                />
                {uploadingPdf ? (
                  <div className="space-y-2">
                    <div className="w-full bg-beige-200 rounded-full h-2">
                      <div
                        className="bg-forest-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${pdfUploadProgress}%` }}
                      />
                    </div>
                    <p className="text-xs text-chocolate-500">
                      Uploading… {pdfUploadProgress}%
                    </p>
                  </div>
                ) : (
                  <>
                    <svg
                      className="h-8 w-8 mx-auto text-chocolate-400 group-hover:text-forest-500 transition mb-2"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                      />
                    </svg>
                    <p className="text-sm font-medium text-chocolate-600 group-hover:text-forest-600">
                      Click to upload PDF
                    </p>
                    <p className="text-xs text-chocolate-400 mt-1">
                      or drag and drop · Max 50 MB
                    </p>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-chocolate-400">
                <div className="flex-1 h-px bg-beige-300" />
                <span>or paste a Drive link</span>
                <div className="flex-1 h-px bg-beige-300" />
              </div>

              <input
                type="url"
                value={lectureForm.pdf_url}
                onChange={(e) => {
                  setLectureForm({ ...lectureForm, pdf_url: e.target.value });
                  setShowPdfPreview(false);
                }}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="https://drive.google.com/file/d/..."
              />

              {lectureForm.pdf_url && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowPdfPreview((v) => !v)}
                    className="flex items-center gap-2 text-forest-600 hover:text-forest-700 text-sm font-medium"
                  >
                    <svg
                      className={`h-4 w-4 transition-transform ${showPdfPreview ? "rotate-90" : ""}`}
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
                    {showPdfPreview ? "Hide PDF viewer" : "Preview PDF"}
                  </button>

                  {showPdfPreview && pdfEmbedUrl && (
                    <div className="rounded-xl overflow-hidden border border-beige-300">
                      <iframe
                        src={pdfEmbedUrl}
                        className="w-full"
                        style={{ height: "520px" }}
                        title="Lecture PDF"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingLecture}
              className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
            >
              {savingLecture ? "Saving..." : "Save Lecture"}
            </button>
            {lectureSaved && (
              <span className="text-forest-600 text-sm font-medium">
                ✓ Saved!
              </span>
            )}
          </div>
        </form>
      )}

      {/* ── QUIZ TAB ── */}
      {tab === "quiz" && (
        <div className="space-y-4">
          {/* Quiz mode switcher — only shown when quiz exists */}
          {quiz && (
            <div className="flex gap-1 bg-beige-100 rounded-xl p-1 w-fit">
              {(["build", "preview", "results"] as QuizMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setQuizMode(m);
                    if (m !== "results") {
                      setQuizSubmitted(false);
                      setStudentAnswers(new Array(questions.length).fill(null));
                    }
                  }}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition ${
                    quizMode === m
                      ? "bg-white text-forest-700 shadow-sm"
                      : "text-chocolate-500 hover:text-chocolate-700"
                  }`}
                >
                  {m === "build"
                    ? "⚙ Build"
                    : m === "preview"
                      ? "▶ Take Quiz"
                      : "📊 Results"}
                </button>
              ))}
            </div>
          )}

          {/* ── BUILD MODE ── */}
          {(!quiz || quizMode === "build") && (
            <form
              onSubmit={saveQuiz}
              className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-chocolate-700">
                  {quiz ? "Edit Quiz" : "Create Quiz"}
                </h3>
                {quiz && (
                  <button
                    type="button"
                    onClick={deleteQuiz}
                    className="text-red-500 hover:text-red-700 text-xs font-medium border border-red-200 px-3 py-1.5 rounded-lg transition"
                  >
                    Delete Quiz
                  </button>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-chocolate-700 mb-1">
                  Quiz Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                  placeholder="e.g. Quiz 3: CSS Flexbox Basics"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-chocolate-700">
                    Questions ({questions.length})
                  </p>
                  <p className="text-xs text-chocolate-400">
                    Each correct answer ={" "}
                    {questions.length > 0
                      ? Math.round(100 / questions.length)
                      : 0}{" "}
                    pts
                  </p>
                </div>

                {questions.map((q, qi) => (
                  <div
                    key={qi}
                    className="bg-beige-100 rounded-xl p-5 space-y-4 border border-beige-300"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-chocolate-700">
                        Question {qi + 1}
                      </p>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeQuestion(qi)}
                          className="text-red-400 hover:text-red-600 text-xs font-medium"
                        >
                          ✕ Remove
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-chocolate-600 mb-1">
                        Question Text <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={q.q}
                        onChange={(e) => updateQ(qi, e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-beige-400 outline-none text-sm bg-white focus:ring-2 focus:ring-forest-500"
                        placeholder="What is the correct HTML tag for a paragraph?"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-chocolate-600 mb-2">
                        Options —{" "}
                        <span className="text-forest-600">
                          click the circle to mark the correct answer
                        </span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oi) => (
                          <div
                            key={oi}
                            className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition ${
                              q.answer === oi
                                ? "border-forest-500 bg-forest-50"
                                : "border-beige-300 bg-white hover:border-forest-300"
                            }`}
                            onClick={() => setAnswer(qi, oi)}
                          >
                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                                q.answer === oi
                                  ? "border-forest-600 bg-forest-600"
                                  : "border-beige-400"
                              }`}
                            >
                              {q.answer === oi && (
                                <svg
                                  className="h-3 w-3 text-white"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={3}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              )}
                            </div>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => {
                                e.stopPropagation();
                                updateOption(qi, oi, e.target.value);
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className="flex-1 bg-transparent outline-none text-sm text-chocolate-700 placeholder:text-chocolate-400"
                              placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                            />
                          </div>
                        ))}
                      </div>
                      {q.answer >= 0 && (
                        <p className="text-xs text-forest-600 mt-1">
                          ✓ Correct answer: Option{" "}
                          {String.fromCharCode(65 + q.answer)} — &quot;
                          {q.options[q.answer] || "not filled yet"}&quot;
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addQuestion}
                className="flex items-center gap-2 text-forest-600 hover:text-forest-700 text-sm font-medium border border-forest-300 hover:border-forest-500 px-4 py-2 rounded-lg transition"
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
                Add Question
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={savingQuiz}
                  className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
                >
                  {savingQuiz
                    ? "Saving..."
                    : quiz
                      ? "Update Quiz"
                      : "Create Quiz"}
                </button>
                {quizSaved && (
                  <span className="text-forest-600 text-sm font-medium">
                    ✓ Saved!
                  </span>
                )}
              </div>
            </form>
          )}

          {/* ── TAKE QUIZ MODE ── */}
          {quiz && quizMode === "preview" && (
            <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-6">
              <div>
                <h3 className="font-semibold text-chocolate-700 text-lg">
                  {quizTitle}
                </h3>
                <p className="text-sm text-chocolate-400 mt-1">
                  {questions.length} questions ·{" "}
                  {questions.length > 0
                    ? Math.round(100 / questions.length)
                    : 0}{" "}
                  points each
                </p>
              </div>

              <div className="space-y-5">
                {questions.map((q, qi) => (
                  <div key={qi} className="space-y-3">
                    <p className="text-sm font-semibold text-chocolate-700">
                      {qi + 1}. {q.q}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oi) => (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => selectAnswer(qi, oi)}
                          className={`flex items-center gap-3 p-3 rounded-lg border text-left text-sm transition ${
                            studentAnswers[qi] === oi
                              ? "border-forest-500 bg-forest-50 text-forest-700"
                              : "border-beige-300 hover:border-forest-300 text-chocolate-600"
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 text-xs font-bold transition ${
                              studentAnswers[qi] === oi
                                ? "border-forest-600 bg-forest-600 text-white"
                                : "border-beige-400 text-chocolate-400"
                            }`}
                          >
                            {String.fromCharCode(65 + oi)}
                          </span>
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-beige-200">
                <p className="text-xs text-chocolate-400">
                  {studentAnswers.filter((a) => a !== null).length} /{" "}
                  {questions.length} answered
                </p>
                <button
                  type="button"
                  onClick={submitQuiz}
                  className="bg-forest-600 hover:bg-forest-700 text-white font-medium px-8 py-2.5 rounded-lg text-sm transition"
                >
                  Submit Quiz
                </button>
              </div>
            </div>
          )}

          {/* ── RESULTS MODE ── */}
          {quiz && quizMode === "results" && quizSubmitted && (
            <div className="space-y-4">
              {/* Score card */}
              <div
                className={`rounded-2xl border p-6 text-center ${
                  quizScore >= 80
                    ? "bg-forest-50 border-forest-200"
                    : quizScore >= 50
                      ? "bg-amber-50 border-amber-200"
                      : "bg-red-50 border-red-200"
                }`}
              >
                <div
                  className={`text-5xl font-bold mb-1 ${
                    quizScore >= 80
                      ? "text-forest-600"
                      : quizScore >= 50
                        ? "text-amber-600"
                        : "text-red-500"
                  }`}
                >
                  {quizScore}%
                </div>
                <p className="text-sm font-medium text-chocolate-600">
                  {
                    studentAnswers.filter((a, i) => a === questions[i].answer)
                      .length
                  }{" "}
                  out of {questions.length} correct
                </p>
                <p
                  className={`text-xs mt-1 ${
                    quizScore >= 80
                      ? "text-forest-600"
                      : quizScore >= 50
                        ? "text-amber-600"
                        : "text-red-500"
                  }`}
                >
                  {quizScore >= 80
                    ? "🎉 Excellent work!"
                    : quizScore >= 50
                      ? "📚 Good effort — review the mistakes below."
                      : "❌ Keep studying and try again."}
                </p>
              </div>

              {/* Per-question breakdown */}
              <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-5">
                <h3 className="font-semibold text-chocolate-700">
                  Question Breakdown
                </h3>
                {questions.map((q, qi) => {
                  const studentAns = studentAnswers[qi];
                  const isCorrect = studentAns === q.answer;
                  return (
                    <div
                      key={qi}
                      className={`rounded-xl p-4 border space-y-2 ${
                        isCorrect
                          ? "bg-forest-50 border-forest-200"
                          : "bg-red-50 border-red-200"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 ${
                            isCorrect
                              ? "bg-forest-500 text-white"
                              : "bg-red-400 text-white"
                          }`}
                        >
                          {isCorrect ? "✓" : "✕"}
                        </span>
                        <p className="text-sm font-medium text-chocolate-700">
                          {qi + 1}. {q.q}
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-2">
                        {q.options.map((opt, oi) => (
                          <div
                            key={oi}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs ${
                              oi === q.answer
                                ? "bg-forest-100 text-forest-700 font-semibold"
                                : oi === studentAns && !isCorrect
                                  ? "bg-red-100 text-red-700"
                                  : "text-chocolate-500"
                            }`}
                          >
                            <span className="font-bold">
                              {String.fromCharCode(65 + oi)}.
                            </span>
                            {opt}
                            {oi === q.answer && (
                              <span className="ml-auto">✓ correct</span>
                            )}
                            {oi === studentAns && !isCorrect && (
                              <span className="ml-auto">your answer</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={retakeQuiz}
                className="w-full border border-forest-300 text-forest-600 hover:bg-forest-50 font-medium py-2.5 rounded-lg text-sm transition"
              >
                ↩ Retake Quiz
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── ASSIGNMENT TAB ── */}
      {tab === "assignment" && (
        <form
          onSubmit={saveAssignment}
          className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-chocolate-700">
              {assignment ? "Edit Assignment" : "Create Assignment"}
            </h3>
            {assignment && (
              <div className="flex items-center gap-3">
                <Link
                  href={`/admin/assignments/${assignment.id}`}
                  className="text-forest-600 hover:underline text-xs font-medium border border-forest-300 px-3 py-1.5 rounded-lg transition"
                >
                  View Submissions
                </Link>
                <button
                  type="button"
                  onClick={deleteAssignment}
                  className="text-red-500 hover:text-red-700 text-xs font-medium border border-red-200 px-3 py-1.5 rounded-lg transition"
                >
                  Delete
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              Assignment Title <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              value={assignForm.title}
              onChange={(e) =>
                setAssignForm({ ...assignForm, title: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
              placeholder="e.g. Build a responsive navbar"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              Instructions
            </label>
            <p className="text-xs text-chocolate-400 mb-2">
              Be specific about what the student needs to submit.
            </p>
            <textarea
              rows={5}
              value={assignForm.instructions}
              onChange={(e) =>
                setAssignForm({ ...assignForm, instructions: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100 resize-none"
              placeholder="Create a fully responsive navigation bar using HTML and CSS Flexbox..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              Due Date (optional)
            </label>
            <input
              type="date"
              value={assignForm.due_date}
              onChange={(e) =>
                setAssignForm({ ...assignForm, due_date: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
            />
          </div>

          <div className="bg-beige-100 rounded-lg p-3 text-xs text-chocolate-500">
            <p className="font-semibold text-chocolate-600 mb-1">
              How student submissions work:
            </p>
            <p>
              Students write their answer or paste a link in the student portal.
              You then grade each submission (0–100) and optionally leave
              feedback.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingAssign}
              className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
            >
              {savingAssign
                ? "Saving..."
                : assignment
                  ? "Update Assignment"
                  : "Create Assignment"}
            </button>
            {assignSaved && (
              <span className="text-forest-600 text-sm font-medium">
                ✓ Saved!
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
