"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import type { Lecture, Quiz, QuizQuestion, Assignment } from "@/types";

type Tab = "lecture" | "quiz" | "assignment";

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

  // Quiz form
  const [quizTitle, setQuizTitle] = useState("");
  const [quizTotalMarks, setQuizTotalMarks] = useState<number | "">("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([
    { q: "", options: ["", "", "", ""], answer: 0 },
  ]);
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [quizSaved, setQuizSaved] = useState(false);

  // Assignment form
  const [assignForm, setAssignForm] = useState({
    title: "",
    instructions: "",
    due_date: "",
  });
  const [assignTotalMarks, setAssignTotalMarks] = useState<number | "">("");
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
      setQuizTotalMarks(q.total_marks ?? "");
    }

    const a = aRes.data;
    setAssignment(a);
    if (a) {
      setAssignForm({
        title: a.title,
        instructions: a.instructions ?? "",
        due_date: a.due_date ? a.due_date.split("T")[0] : "",
      });
      setAssignTotalMarks(a.total_marks ?? "");
    }

    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, [lectureId]);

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
    setQuestions((prev) => [
      ...prev,
      { q: "", options: ["", "", "", ""], answer: 0 },
    ]);
  }
  function removeQuestion(i: number) {
    setQuestions((prev) => prev.filter((_, idx) => idx !== i));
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
    const payload = {
      lecture_id: lectureId,
      title: quizTitle,
      questions,
      total_marks: quizTotalMarks !== "" ? quizTotalMarks : null,
    };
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
    setQuizTotalMarks("");
    setQuestions([{ q: "", options: ["", "", "", ""], answer: 0 }]);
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
      total_marks: assignTotalMarks !== "" ? assignTotalMarks : null,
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
    setAssignTotalMarks("");
  }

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
        <span
          className={`text-xs font-medium px-3 py-1 rounded-full ${lecture.recording_url ? "bg-forest-100 text-forest-700" : "bg-beige-200 text-chocolate-500"}`}
        >
          {lecture.recording_url ? "✓ Recording added" : "○ No recording"}
        </span>
        <span
          className={`text-xs font-medium px-3 py-1 rounded-full ${lecture.pdf_url ? "bg-forest-100 text-forest-700" : "bg-beige-200 text-chocolate-500"}`}
        >
          {lecture.pdf_url ? "✓ PDF/Notes added" : "○ No PDF/Notes"}
        </span>
        <span
          className={`text-xs font-medium px-3 py-1 rounded-full ${quiz ? "bg-forest-100 text-forest-700" : "bg-beige-200 text-chocolate-500"}`}
        >
          {quiz
            ? `✓ Quiz: ${quiz.questions.length} questions${quiz.total_marks ? ` · ${quiz.total_marks} marks` : ""}`
            : "○ No quiz"}
        </span>
        <span
          className={`text-xs font-medium px-3 py-1 rounded-full ${assignment ? "bg-forest-100 text-forest-700" : "bg-beige-200 text-chocolate-500"}`}
        >
          {assignment
            ? `✓ Assignment set${assignment.total_marks ? ` · ${assignment.total_marks} marks` : ""}`
            : "○ No assignment"}
        </span>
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
        <form
          onSubmit={saveLecture}
          className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-5"
        >
          <h3 className="font-semibold text-chocolate-700">Lecture Details</h3>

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

          {/* Recording URL */}
          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              Recording URL
            </label>
            <p className="text-xs text-chocolate-400 mb-2">
              Paste a YouTube or Google Drive link. The video will be embedded
              directly in the student portal.
            </p>
            <input
              type="url"
              value={lectureForm.recording_url}
              onChange={(e) =>
                setLectureForm({
                  ...lectureForm,
                  recording_url: e.target.value,
                })
              }
              className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
              placeholder="https://youtube.com/watch?v=... or https://drive.google.com/file/d/..."
            />
            <div className="mt-2 bg-beige-100 rounded-lg p-3 text-xs text-chocolate-500 space-y-1">
              <p className="font-semibold text-chocolate-600">
                How to get the correct link:
              </p>
              <p>
                <span className="font-medium">YouTube:</span> Open the video →
                Share → Copy Link → paste here
              </p>
              <p>
                <span className="font-medium">Google Drive:</span> Right-click
                the video → Get link → Change to &quot;Anyone with the
                link&quot; → Copy → paste here
              </p>
            </div>
          </div>

          {/* PDF URL */}
          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              PDF / Notes URL
            </label>
            <p className="text-xs text-chocolate-400 mb-2">
              Paste a Google Drive link to your lecture notes or PDF. Students
              will be able to open it directly.
            </p>
            <input
              type="url"
              value={lectureForm.pdf_url}
              onChange={(e) =>
                setLectureForm({ ...lectureForm, pdf_url: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
              placeholder="https://drive.google.com/file/d/..."
            />
            <div className="mt-2 bg-beige-100 rounded-lg p-3 text-xs text-chocolate-500 space-y-1">
              <p className="font-semibold text-chocolate-600">
                How to get a shareable Drive link:
              </p>
              <p>1. Upload your PDF to Google Drive</p>
              <p>2. Right-click the file → &quot;Get link&quot;</p>
              <p>
                3. Set access to &quot;Anyone with the link&quot; → Copy → paste
                here
              </p>
            </div>
          </div>

          {/* Preview links */}
          {(lectureForm.recording_url || lectureForm.pdf_url) && (
            <div className="bg-forest-50 border border-forest-200 rounded-lg p-3 space-y-1">
              <p className="text-xs font-semibold text-forest-700">
                Preview links:
              </p>
              {lectureForm.recording_url && (
                <a
                  href={lectureForm.recording_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-xs text-forest-600 hover:underline"
                >
                  🎬 Test recording link →
                </a>
              )}
              {lectureForm.pdf_url && (
                <a
                  href={lectureForm.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-xs text-forest-600 hover:underline"
                >
                  📄 Test PDF link →
                </a>
              )}
            </div>
          )}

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

          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              Total Marks (optional)
            </label>
            <p className="text-xs text-chocolate-400 mb-2">
              Leave blank to score by number of correct answers (e.g. 7/10
              questions correct = score of 7). Set a total to scale scores —
              e.g. total 10 with 5 questions means each correct answer = 2
              marks.
            </p>
            <input
              type="number"
              min="1"
              value={quizTotalMarks}
              onChange={(e) =>
                setQuizTotalMarks(
                  e.target.value === "" ? "" : parseInt(e.target.value),
                )
              }
              className="w-40 px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
              placeholder="e.g. 10"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-chocolate-700">
                Questions ({questions.length})
              </p>
              {quizTotalMarks !== "" ? (
                <p className="text-xs text-chocolate-400">
                  Each correct answer ≈{" "}
                  {questions.length > 0
                    ? (quizTotalMarks / questions.length).toFixed(1)
                    : 0}{" "}
                  marks
                </p>
              ) : (
                <p className="text-xs text-chocolate-400">
                  Score = number of correct answers
                </p>
              )}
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
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${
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

          {/* Preview */}
          <div className="bg-beige-50 border border-beige-300 rounded-xl p-4">
            <p className="text-xs font-semibold text-chocolate-600 mb-2">
              Quiz Preview (student view)
            </p>
            <p className="text-sm font-bold text-chocolate-700 mb-3">
              {quizTitle || "Untitled Quiz"}
            </p>
            {questions.map((q, qi) => (
              <div key={qi} className="mb-3">
                <p className="text-xs font-medium text-chocolate-600">
                  Q{qi + 1}. {q.q || "(empty question)"}
                </p>
                <div className="grid grid-cols-2 gap-1 mt-1">
                  {q.options.map((opt, oi) => (
                    <p
                      key={oi}
                      className={`text-xs px-2 py-1 rounded ${q.answer === oi ? "bg-forest-100 text-forest-700 font-medium" : "text-chocolate-500"}`}
                    >
                      {String.fromCharCode(65 + oi)}. {opt || "(empty)"}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingQuiz}
              className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
            >
              {savingQuiz ? "Saving..." : quiz ? "Update Quiz" : "Create Quiz"}
            </button>
            {quizSaved && (
              <span className="text-forest-600 text-sm font-medium">
                ✓ Saved!
              </span>
            )}
          </div>
        </form>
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
              Describe clearly what the student needs to submit. Be specific
              about the requirements.
            </p>
            <textarea
              rows={5}
              value={assignForm.instructions}
              onChange={(e) =>
                setAssignForm({ ...assignForm, instructions: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100 resize-none"
              placeholder="Create a fully responsive navigation bar using HTML and CSS Flexbox. It should include:&#10;- A logo on the left&#10;- Navigation links on the right&#10;- A hamburger menu for mobile&#10;Submit your GitHub link or paste your code below."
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

          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              Total Marks (optional)
            </label>
            <p className="text-xs text-chocolate-400 mb-2">
              Set the maximum marks for this assignment. Students will be graded
              out of this number. Leave blank if you don&apos;t need a specific
              total.
            </p>
            <input
              type="number"
              min="1"
              value={assignTotalMarks}
              onChange={(e) =>
                setAssignTotalMarks(
                  e.target.value === "" ? "" : parseInt(e.target.value),
                )
              }
              className="w-40 px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
              placeholder="e.g. 100"
            />
          </div>

          <div className="bg-beige-100 rounded-lg p-3 text-xs text-chocolate-500">
            <p className="font-semibold text-chocolate-600 mb-1">
              How student submissions work:
            </p>
            <p>
              Students write their answer or paste a link directly in the
              student portal. You then grade each submission and optionally
              leave feedback. The grade counts toward their overall performance
              score.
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
