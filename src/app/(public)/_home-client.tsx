"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import RegistrationModal, {
  type ModalCourseKey,
} from "@/components/RegistrationModal";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Review {
  id: string;
  name: string;
  course: string;
  text: string;
  created_at: string;
}

type Settings = {
  workshop_date: string;
  workshop_time: string;
  workshop_name: string;
  workshop_description: string;
  workshop_registration_open: boolean;
  workshop_free_slots: number;
  workshop_slots_visible: boolean;
  stat_students: number;
  stat_batches: number;
  stat_websites: number;
  wd_registration_open: boolean;
  wd_fee_above_16: number;
  wd_fee_under_16: number;
  wd_batch_start: string;
  wd_class_days: string;
  wd_class_time: string;
  wd_seats_left: number;
  wd_free_slots_available: boolean;
  prog_registration_open: boolean;
  prog_fee_above_16: number;
  prog_fee_under_16: number;
  prog_batch_start: string;
  prog_class_days: string;
  prog_class_time: string;
  prog_seats_left: number;
  prog_free_slots_available: boolean;
  cyber_registration_open: boolean;
  cyber_fee_above_16: number;
  cyber_fee_under_16: number;
  cyber_batch_start: string;
  cyber_class_days: string;
  cyber_class_time: string;
  cyber_seats_left: number;
  cyber_free_slots_available: boolean;
};

type ModalState = {
  courseKey: ModalCourseKey;
  courseName: string;
  isWaitlist: boolean;
  freeSlotAvailable: boolean;
  fee: number;
} | null;

// ── Data ─────────────────────────────────────────────────────────────────────

const SEED_TESTIMONIALS = [
  {
    id: "s1",
    name: "Fatima Ubaid ur Rehman",
    course: "Cyber Security",
    text: "Honestly, the Rasekh course turned out to be such a game-changer for me! I didn't just study stuff, I actually learned to analyze and do things practically. She literally starts from zero and explains everything so clearly that you'll actually enjoy learning.",
  },
  {
    id: "s2",
    name: "Laraib Khushnood",
    course: "Web Development",
    text: "This course is a great starting point for anyone interested in web development. It covers all the basics you need before starting to build your own projects. I would definitely recommend it to anyone starting out.",
  },
  {
    id: "s3",
    name: "Khansa Khan",
    course: "Programming",
    text: "Being a bio student, I always found computer-related stuff a bit of a mystery. This course changed that for me. In just 8 classes, I got a proper understanding of what programming is and how to actually start with it.",
  },
  {
    id: "s4",
    name: "Noor ul Ain Fatima",
    course: "Web Development",
    text: "Applying for this course was one of the best decisions I've made. From learning basics to creating my own website, Rasekh changed my life in just a month. I am so thankful.",
  },
  {
    id: "s5",
    name: "Hadia Nadeem",
    course: "Programming",
    text: "Rasekh is a great platform for girls. It's a small yet effective step into the programming world, providing resources at a very reasonable price. It gave me direction and motivated me 💕",
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function CheckIcon() {
  return (
    <svg
      className="h-5 w-5 text-forest-500 shrink-0 mt-0.5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
}

function SeatsBadge({ seats }: { seats: number }) {
  const urgent = seats <= 2;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${urgent ? "bg-red-100 text-red-600" : "bg-forest-100 text-forest-700"}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${urgent ? "bg-red-500" : "bg-forest-500"}`}
      />
      {seats} seat{seats !== 1 ? "s" : ""} left
    </span>
  );
}

// ── Testimonial Modal ─────────────────────────────────────────────────────────

function TestimonialModal({
  name,
  course,
  text,
  onClose,
}: {
  name: string;
  course: string;
  text: string;
  onClose: () => void;
}) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl max-w-lg w-full relative flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed header */}
        <div className="px-8 pt-8 pb-0 shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-chocolate-400 hover:text-chocolate-700 transition"
            aria-label="Close"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 bg-forest-100 rounded-full flex items-center justify-center shrink-0">
              <span className="text-forest-700 font-bold text-sm">
                {initials}
              </span>
            </div>
            <div>
              <p className="font-semibold text-chocolate-800 text-sm leading-tight">
                {name}
              </p>
              <p className="text-xs text-chocolate-500 mt-0.5">{course}</p>
            </div>
          </div>
        </div>

        {/* Scrollable text */}
        <div className="px-8 pb-8 overflow-y-auto flex-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-beige-100 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-forest-300 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-forest-500">
          <blockquote className="text-chocolate-700 text-sm leading-relaxed">
            &ldquo;{text}&rdquo;
          </blockquote>
        </div>
      </div>
    </div>
  );
}

// ── Testimonial Card ──────────────────────────────────────────────────────────

function TestimonialCard({
  name,
  course,
  text,
  onReadMore,
}: {
  name: string;
  course: string;
  text: string;
  onReadMore: () => void;
}) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const isLong = text.length > 180;
  const preview = isLong ? text.slice(0, 180).trimEnd() + "…" : text;

  return (
    <article className="bg-white border border-beige-200 p-7 rounded-2xl shadow-sm shrink-0 w-85 max-[640px]:w-70 flex flex-col h-64">
      <div className="flex items-center gap-3 mb-5">
        <div
          className="w-11 h-11 bg-forest-100 rounded-full flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <span className="text-forest-700 font-bold text-sm">{initials}</span>
        </div>
        <div>
          <p className="font-semibold text-chocolate-800 text-sm leading-tight">
            {name}
          </p>
          <p className="text-xs text-chocolate-500 mt-0.5">{course}</p>
        </div>
      </div>
      <blockquote className="text-chocolate-700 text-sm leading-relaxed flex-1">
        &ldquo;{preview}&rdquo;
      </blockquote>
      {isLong && (
        <button
          className="text-forest-600 font-medium text-xs mt-3 hover:underline text-left"
          onClick={onReadMore}
        >
          Read more
        </button>
      )}
    </article>
  );
}

// ── Review Form ───────────────────────────────────────────────────────────────

function ReviewForm() {
  const [form, setForm] = useState({
    name: "",
    course: "",
    batch: "",
    text: "",
  });
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const isWorkshop = form.course === "Workshop";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Something went wrong.");
        setStatus("error");
        return;
      }
      setStatus("success");
      setForm({ name: "", course: "", batch: "", text: "" });
    } catch {
      setErrorMsg("Network error. Please try again.");
      setStatus("error");
    }
  }

  if (status === "success")
    return (
      <div className="bg-white rounded-2xl p-10 shadow-sm border border-beige-200 text-center max-w-xl mx-auto mt-12">
        <div className="w-14 h-14 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            className="h-7 w-7 text-forest-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <p className="font-bold text-chocolate-700 text-lg">
          Thank you for your review!
        </p>
        <p className="text-sm text-chocolate-500 mt-1">
          It will appear on this page after approval.
        </p>
        <button
          className="text-sm text-forest-600 mt-4 hover:underline"
          onClick={() => setStatus("idle")}
        >
          Submit another
        </button>
      </div>
    );

  return (
    <div className="bg-white rounded-2xl p-8 shadow-sm border border-beige-200 mt-12 max-w-xl mx-auto">
      <h3 className="text-xl font-bold text-chocolate-700 mb-1">
        Leave a Review
      </h3>
      <p className="text-sm text-chocolate-500 mb-6">
        Took a course with us? Share your experience, it helps other girls
        decide.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              className="block text-sm font-medium text-chocolate-700 mb-1"
              htmlFor="review-name"
            >
              Your Name
            </label>
            <input
              id="review-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none bg-beige-50 text-sm"
              placeholder="Fatima Ahmed"
            />
          </div>
          <div>
            <label
              className="block text-sm font-medium text-chocolate-700 mb-1"
              htmlFor="review-course"
            >
              Course Taken
            </label>
            <select
              id="review-course"
              required
              value={form.course}
              onChange={(e) =>
                setForm({ ...form, course: e.target.value, batch: "" })
              }
              className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none bg-beige-50 text-sm"
            >
              <option value="" disabled>
                Select course
              </option>
              <option>Web Development</option>
              <option>Programming - Intro to AI</option>
              <option>Cyber Security</option>
              <option>Workshop</option>
            </select>
          </div>
        </div>
        <div>
          <label
            className="block text-sm font-medium text-chocolate-700 mb-1"
            htmlFor="review-batch"
          >
            Batch{" "}
            {isWorkshop && (
              <span className="text-chocolate-400 font-normal">
                (not applicable for workshop)
              </span>
            )}
          </label>
          <select
            id="review-batch"
            value={form.batch}
            onChange={(e) => setForm({ ...form, batch: e.target.value })}
            disabled={isWorkshop}
            className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none bg-beige-50 text-sm disabled:opacity-40"
          >
            <option value="">Select batch</option>
            {[
              "Batch 1",
              "Batch 2",
              "Batch 3",
              "Batch 4",
              "Batch 5",
              "Batch 6",
              "Batch 7",
            ].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label
            className="block text-sm font-medium text-chocolate-700 mb-1"
            htmlFor="review-text"
          >
            Your Review
          </label>
          <textarea
            id="review-text"
            required
            rows={4}
            value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })}
            className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none bg-beige-50 text-sm resize-none"
            placeholder="Share your experience with Rasekh..."
          />
        </div>
        {status === "error" && (
          <p className="text-red-500 text-sm" role="alert">
            {errorMsg}
          </p>
        )}
        <button
          type="submit"
          disabled={status === "loading"}
          className="w-full bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition text-sm"
        >
          {status === "loading" ? "Submitting..." : "Submit Review"}
        </button>
      </form>
    </div>
  );
}

// ── Contact Form ──────────────────────────────────────────────────────────────

function ContactForm() {
  const supabase = createClient();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    course: "",
    message: "",
  });
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    const { error } = await supabase.from("contact_submissions").insert({
      name: form.name,
      email: form.email,
      phone: form.phone || null,
      course: form.course,
      message: form.message || null,
    });
    if (error) {
      setStatus("error");
      return;
    }
    setStatus("success");
    setForm({ name: "", email: "", phone: "", course: "", message: "" });
  }

  if (status === "success")
    return (
      <div className="text-center py-12">
        <div className="w-14 h-14 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            className="h-7 w-7 text-forest-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <p className="font-bold text-forest-700 text-lg">Message sent!</p>
        <p className="text-sm text-chocolate-500 mt-1">
          We&apos;ll get back to you within 24 hours, in sha Allah.
        </p>
      </div>
    );

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label
            className="block text-sm font-medium text-chocolate-700 mb-1.5"
            htmlFor="contact-name"
          >
            Full Name
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none bg-white text-sm transition"
            placeholder="Fatima Ahmed"
          />
        </div>
        <div>
          <label
            className="block text-sm font-medium text-chocolate-700 mb-1.5"
            htmlFor="contact-email"
          >
            Email Address
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none bg-white text-sm transition"
            placeholder="fatima@example.com"
          />
        </div>
      </div>
      <div>
        <label
          className="block text-sm font-medium text-chocolate-700 mb-1.5"
          htmlFor="contact-phone"
        >
          WhatsApp Number{" "}
          <span className="text-chocolate-400 font-normal">(optional)</span>
        </label>
        <input
          id="contact-phone"
          type="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none bg-white text-sm transition"
          placeholder="03XX XXXXXXX"
        />
      </div>
      <div>
        <label
          className="block text-sm font-medium text-chocolate-700 mb-1.5"
          htmlFor="contact-course"
        >
          Course Interested In
        </label>
        <select
          id="contact-course"
          required
          value={form.course}
          onChange={(e) => setForm({ ...form, course: e.target.value })}
          className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none bg-white text-sm transition"
        >
          <option value="" disabled>
            Select a course
          </option>
          <option>Web Development</option>
          <option>Programming - Intro to AI</option>
          <option>Cyber Security</option>
          <option>Advanced Web Technologies</option>
          <option>Cyber Range</option>
          <option>Free Workshop</option>
          <option>Web Development Services</option>
        </select>
      </div>
      <div>
        <label
          className="block text-sm font-medium text-chocolate-700 mb-1.5"
          htmlFor="contact-message"
        >
          Message{" "}
          <span className="text-chocolate-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="contact-message"
          rows={3}
          required
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none bg-white text-sm transition resize-none"
          placeholder="Any questions or context you'd like to share..."
        />
      </div>
      {status === "error" && (
        <p className="text-red-600 text-sm" role="alert">
          Something went wrong. Please try again.
        </p>
      )}
      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-semibold px-6 py-4 rounded-lg shadow-md transition text-sm"
      >
        {status === "loading" ? "Sending..." : "Send Message →"}
      </button>
    </form>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function HomePageClient() {
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;

  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [activeTestimonial, setActiveTestimonial] = useState<{
    name: string;
    course: string;
    text: string;
  } | null>(null);

  const fetchData = useCallback(async () => {
    const [{ data: reviewData }, { data: settingsData }] = await Promise.all([
      supabase
        .from("reviews")
        .select("*")
        .eq("approved", true)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase.from("site_settings").select("*").single(),
    ]);
    if (reviewData) setReviews(reviewData);
    if (settingsData) setSettings(settingsData as Settings);
  }, [supabase]);

  useEffect(() => {
    fetchData().catch(console.error);
  }, [fetchData]);

  function openModal(
    courseKey: ModalCourseKey,
    courseName: string,
    isOpen: boolean,
    fee: number,
    freeSlotAvailable: boolean,
  ) {
    setModal({
      courseKey,
      courseName,
      isWaitlist: !isOpen,
      freeSlotAvailable,
      fee,
    });
  }

  const allTestimonials = [
    ...SEED_TESTIMONIALS,
    ...reviews.map((r) => ({
      id: r.id,
      name: r.name,
      course: r.course,
      text: r.text,
    })),
  ];

  const courses = settings
    ? [
        {
          key: "web_dev" as ModalCourseKey,
          title: "Web Development",
          tagline: "Build websites that belong to you.",
          topics: [
            "HTML5, CSS & Flexbox",
            "JavaScript fundamentals",
            "Git & GitHub",
          ],
          isOpen: settings.wd_registration_open,
          feeAbove: settings.wd_fee_above_16,
          feeUnder: settings.wd_fee_under_16,
          batchStart: settings.wd_batch_start,
          seats: settings.wd_seats_left,
          freeSlots: settings.wd_free_slots_available,
          icon: (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7 text-forest-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          ),
        },
        {
          key: "programming" as ModalCourseKey,
          title: "Programming & Intro to AI",
          tagline: "Understand how AI works, then build with it.",
          topics: [
            "Python & Java fundamentals",
            "Data structures",
            "Build your own GPT",
          ],
          isOpen: settings.prog_registration_open,
          feeAbove: settings.prog_fee_above_16,
          feeUnder: settings.prog_fee_under_16,
          batchStart: settings.prog_batch_start,
          seats: settings.prog_seats_left,
          freeSlots: settings.prog_free_slots_available,
          icon: (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7 text-forest-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
              />
            </svg>
          ),
        },
        {
          key: "cyber" as ModalCourseKey,
          title: "Cyber Security",
          tagline: "Learn to protect the people who need it most.",
          topics: [
            "Kali Linux & networking",
            "Ethical hacking basics",
            "TryHackMe CTFs",
          ],
          isOpen: settings.cyber_registration_open,
          feeAbove: settings.cyber_fee_above_16,
          feeUnder: settings.cyber_fee_under_16,
          batchStart: settings.cyber_batch_start,
          seats: settings.cyber_seats_left,
          freeSlots: settings.cyber_free_slots_available,
          icon: (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7 text-forest-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          ),
        },
      ]
    : [];

  const workshopName = settings?.workshop_name || "Free Workshop";
  const workshopDescription =
    settings?.workshop_description || "A free workshop open to everyone.";

  return (
    <>
      {modal && (
        <RegistrationModal
          courseKey={modal.courseKey}
          courseName={modal.courseName}
          isWaitlist={modal.isWaitlist}
          freeSlotAvailable={modal.freeSlotAvailable}
          fee={modal.fee}
          onClose={() => setModal(null)}
        />
      )}

      {activeTestimonial && (
        <TestimonialModal
          {...activeTestimonial}
          onClose={() => setActiveTestimonial(null)}
        />
      )}

      <main>
        {/* ── HERO ─────────────────────────────────────────────────────── */}
        <section
          id="home"
          className="relative min-h-screen flex items-center justify-center parallax-hero"
          style={{ backgroundImage: "url(/images/services-hero.png)" }}
        >
          <div className="absolute inset-0 bg-forest-900 opacity-60 z-0" />
          <div className="relative z-10 max-w-6xl mx-auto px-6 py-20 text-center text-white">
            <h1 className="text-5xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Crack the Code{" "}
              <span className="text-beige-300">Break the Bias</span>
            </h1>
            <p className="text-xl md:text-2xl mb-10 max-w-3xl mx-auto leading-relaxed">
              Rasekh believes in building muslimahs with knowledge as sure
              footed as mountains &apos;Rasekhoon-fil-Ilm&apos;, as named in
              Quran.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <a
                href="#courses"
                className="btn-primary inline-block bg-forest-600 hover:bg-forest-700 text-white font-medium px-8 py-4 rounded-xl shadow-lg"
              >
                Register Now
              </a>
              <a
                href="#contact"
                className="btn-primary inline-block bg-beige-500 hover:bg-beige-600 text-chocolate-700 font-medium px-8 py-4 rounded-xl shadow-lg"
              >
                Ask a Question
              </a>
            </div>
          </div>
        </section>

        {/* ── STATS STRIP ──────────────────────────────────────────────── */}
        {settings && (
          <section
            aria-label="Impact numbers"
            className="bg-forest-800 py-4 px-6"
          >
            <div className="max-w-3xl mx-auto grid grid-cols-3 gap-6 text-center text-white">
              <div>
                <p className="text-4xl font-bold">{settings.stat_students}+</p>
                <p className="text-forest-300 text-sm mt-1.5">Girls trained</p>
              </div>
              <div>
                <p className="text-4xl font-bold">{settings.stat_batches}</p>
                <p className="text-forest-300 text-sm mt-1.5">
                  Batches completed
                </p>
              </div>
              <div>
                <p className="text-4xl font-bold">{settings.stat_websites}+</p>
                <p className="text-forest-300 text-sm mt-1.5">Websites built</p>
              </div>
            </div>
          </section>
        )}

        {/* ── ABOUT ─────────────────────────────────────────────────────── */}
        <section
          id="about"
          aria-labelledby="about-heading"
          className="py-24 px-6 md:px-12 bg-beige-200"
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-14 items-center">
            <div className="rounded-2xl overflow-hidden h-96 shadow-md relative">
              <Image
                src="/images/1.jpg"
                alt="Rasekh students in a live class session"
                fill
                loading="eager"
                className="object-cover"
              />
            </div>
            <div>
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-4">
                Our story
              </p>
              <h2
                id="about-heading"
                className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-6 leading-tight"
              >
                Built for girls who thought tech was &ldquo;not for them&rdquo;
              </h2>
              <p className="text-chocolate-600 leading-relaxed mb-5">
                Rasekh was founded with one goal in mind: to empower young girls
                and help them make their mark in the world. We equip you with
                the skills you need, and you, in return, help make the digital
                world a better place for women.
              </p>
              <p className="text-chocolate-600 leading-relaxed mb-7">
                No prior experience. No age limit. No subject restriction. Just
                the will to learn.
              </p>
              <blockquote className="bg-forest-50 border-l-4 border-forest-500 px-5 py-4 rounded-r-lg">
                <p className="text-forest-800 italic text-sm leading-relaxed">
                  &ldquo;But those firm in knowledge say, &lsquo;We believe in
                  it. All [of it] is from our rabb.&rsquo;&rdquo;
                </p>
                <footer className="text-forest-600 text-xs mt-2">
                  - Surah Aal-e-Imran (3:7)
                </footer>
              </blockquote>
            </div>
          </div>
        </section>

        {/* ── WHY RASEKH ───────────────────────────────────────────────── */}
        <section
          id="why-rasekh"
          aria-labelledby="why-heading"
          className="py-24 px-6 md:px-12 bg-white"
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-14 items-center">
            <div className="order-2 md:order-1">
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-4">
                The why
              </p>
              <h2
                id="why-heading"
                className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-6 leading-tight"
              >
                A platform built from the inside
              </h2>
              <p className="text-chocolate-600 leading-relaxed mb-5">
                When I applied for my Cyber Security degree, I had one goal:
                help women. To do that, I needed girls who shared the same
                vision. That gave me the idea, why not find them and teach them?
              </p>
              <p className="text-chocolate-600 leading-relaxed mb-7">
                My degree showed me exactly how biased our community is toward
                women in tech. Rasekh is the answer for every girl who ever
                thought{" "}
                <strong className="text-chocolate-800">
                  &ldquo;maybe in an alternate universe.&rdquo;
                </strong>
              </p>
              <blockquote className="bg-forest-50 border-l-4 border-forest-500 px-5 py-4 rounded-r-lg">
                <p className="text-forest-800 italic text-sm leading-relaxed">
                  &ldquo;My Lord! Open my heart, and make my task easy for
                  me.&rdquo;
                </p>
                <footer className="text-forest-600 text-xs mt-2">
                  - Surah Ta-Ha (20:25-26)
                </footer>
              </blockquote>
            </div>
            <div className="order-1 md:order-2 rounded-2xl overflow-hidden h-96 shadow-md relative">
              <Image
                src="/images/philosophy.jpg"
                alt="Rasekh founder, mission and philosophy"
                fill
                className="object-cover"
              />
            </div>
          </div>
        </section>

        {/* ── COURSES ───────────────────────────────────────────────────── */}
        <section
          id="courses"
          aria-labelledby="courses-heading"
          className="py-24 px-6 md:px-12 bg-beige-100"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-3">
                Beginner tracks
              </p>
              <h2
                id="courses-heading"
                className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-4"
              >
                Pick your path, start from zero
              </h2>
              <p className="text-chocolate-500 max-w-xl mx-auto text-base">
                All three courses are designed for complete beginners. If you
                have a laptop, you can enroll.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {courses.length > 0
                ? courses.map((course) => (
                    <article
                      key={course.title}
                      className="bg-white rounded-2xl border border-beige-200 shadow-sm flex flex-col overflow-hidden"
                    >
                      <div className="bg-forest-50 border-b border-beige-200 px-6 py-5 flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm shrink-0">
                          {course.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-chocolate-700 text-base leading-tight">
                            {course.title}
                          </h3>
                          <p className="text-xs text-chocolate-500 mt-0.5">
                            {course.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="px-6 py-5 flex-1 flex flex-col gap-5">
                        <ul className="space-y-2">
                          {course.topics.map((t) => (
                            <li
                              key={t}
                              className="flex items-start gap-2 text-sm text-chocolate-700"
                            >
                              <CheckIcon />
                              {t}
                            </li>
                          ))}
                        </ul>

                        <div className="bg-beige-50 border border-beige-200 rounded-xl px-4 py-3">
                          <p className="text-xs font-semibold text-chocolate-600 mb-2">
                            Course fee
                          </p>
                          <div className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="text-chocolate-500">
                                Above 16
                              </span>
                              <span className="font-bold text-chocolate-700">
                                ₨{course.feeAbove.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-chocolate-500">
                                16 &amp; under
                              </span>
                              <span className="font-bold text-chocolate-700">
                                ₨{course.feeUnder.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          {course.freeSlots && (
                            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 mt-2">
                              Limited free slots available for those who qualify
                            </p>
                          )}
                        </div>

                        {course.batchStart && course.batchStart !== "TBA" && (
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-chocolate-500">
                              Starts {course.batchStart}
                            </span>
                            <SeatsBadge seats={course.seats} />
                          </div>
                        )}
                        {course.batchStart === "TBA" && (
                          <p className="text-xs text-chocolate-400">
                            Next batch date coming soon
                          </p>
                        )}

                        <button
                          onClick={() =>
                            openModal(
                              course.key,
                              course.title,
                              course.isOpen,
                              course.feeAbove,
                              course.freeSlots,
                            )
                          }
                          className={`mt-auto w-full font-semibold py-3 rounded-xl transition text-sm text-white ${
                            course.isOpen
                              ? "bg-forest-600 hover:bg-forest-700"
                              : "bg-chocolate-600 hover:bg-chocolate-700"
                          }`}
                        >
                          {course.isOpen ? "Register Now" : "Join Waitlist"}
                        </button>
                      </div>
                    </article>
                  ))
                : [1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="bg-white rounded-2xl border border-beige-200 h-96 animate-pulse"
                    />
                  ))}
            </div>

            <p className="text-center text-sm text-chocolate-500 mt-8">
              Looking for advanced courses or web dev services?{" "}
              <a
                href="/services"
                className="text-forest-600 hover:underline font-medium"
              >
                See all offerings →
              </a>
            </p>
          </div>
        </section>

        {/* ── FREE WORKSHOP + RESOURCES ─────────────────────────────────── */}
        <section
          aria-labelledby="free-heading"
          className="py-24 px-6 md:px-12 bg-white"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-3">
                Try before you commit
              </p>
              <h2
                id="free-heading"
                className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-4"
              >
                Free content, no strings attached
              </h2>
              <p className="text-chocolate-500 max-w-xl mx-auto">
                Not sure if tech is for you? Start here.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <article
                className="rounded-2xl overflow-hidden border border-beige-200 shadow-sm bg-white flex flex-col"
                id="workshop"
              >
                <div className="h-52 relative">
                  <Image
                    src="/images/3.jpg"
                    alt="Cyber awareness free workshop for Pakistani women"
                    fill
                    className="object-cover"
                  />
                  <div
                    className="absolute inset-0 bg-forest-900/65"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-6">
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-300 mb-2">
                      Monthly · Free
                    </span>
                    <h3 className="text-xl font-bold leading-tight">
                      &ldquo;{workshopName}&rdquo;
                    </h3>
                  </div>
                </div>
                <div className="p-7 flex flex-col flex-1">
                  <p className="text-chocolate-600 text-sm leading-relaxed mb-5">
                    {workshopDescription}
                  </p>
                  {settings ? (
                    <div className="bg-beige-50 border border-beige-200 rounded-xl px-4 py-3 mb-5 space-y-1.5">
                      <div className="flex items-center gap-2 text-sm text-chocolate-700">
                        <span aria-hidden="true"></span>
                        <strong>{settings.workshop_date}</strong>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-chocolate-600">
                        <span aria-hidden="true"></span>{" "}
                        {settings.workshop_time} · Google Meet
                      </div>
                      {settings.workshop_slots_visible && (
                        <div className="flex items-center gap-2 text-sm">
                          <span aria-hidden="true"></span>
                          <span
                            className={
                              settings.workshop_free_slots <= 3
                                ? "text-red-600 font-semibold"
                                : "text-forest-700 font-medium"
                            }
                          >
                            {settings.workshop_free_slots} free slot
                            {settings.workshop_free_slots !== 1 ? "s" : ""}{" "}
                            remaining
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="h-20 bg-beige-100 rounded-xl animate-pulse mb-5" />
                  )}
                  <div className="mt-auto">
                    {settings ? (
                      <button
                        onClick={() =>
                          setModal({
                            courseKey: "workshop",
                            courseName: workshopName,
                            isWaitlist: !settings.workshop_registration_open,
                            freeSlotAvailable: false,
                            fee: 0,
                          })
                        }
                        className={`w-full font-semibold py-3 rounded-xl transition text-sm text-white ${
                          settings.workshop_registration_open
                            ? "bg-forest-600 hover:bg-forest-700"
                            : "bg-chocolate-600 hover:bg-chocolate-700"
                        }`}
                      >
                        {settings.workshop_registration_open
                          ? "Reserve My Spot - for Free"
                          : "Join Waitlist"}
                      </button>
                    ) : (
                      <div className="h-11 bg-beige-100 rounded-xl animate-pulse" />
                    )}
                  </div>
                </div>
              </article>

              <article className="rounded-2xl overflow-hidden border border-beige-200 shadow-sm bg-white flex flex-col">
                <div className="h-52 relative">
                  <Image
                    src="/images/4.jpg"
                    alt="Free learning resources on Rasekh WhatsApp channel"
                    fill
                    className="object-cover"
                  />
                  <div
                    className="absolute inset-0 bg-forest-900/65"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-6">
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-300 mb-2">
                      Free · WhatsApp
                    </span>
                    <h3 className="text-xl font-bold leading-tight">
                      Free Learning Resources
                    </h3>
                  </div>
                </div>
                <div className="p-7 flex flex-col flex-1">
                  <p className="text-chocolate-600 text-sm leading-relaxed mb-5">
                    Get a preview of course content, tips, and resources
                    straight to your WhatsApp, before you commit to anything.
                  </p>
                  <ul className="space-y-2 mb-6">
                    {[
                      "Sample lectures and notes",
                      "Career guidance for women in tech",
                      "Monthly resource drops",
                    ].map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-sm text-chocolate-700"
                      >
                        <CheckIcon />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <a
                    href="https://www.whatsapp.com/channel/0029Vb6atDk4NVidcLVU6M31"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto block text-center bg-forest-600 hover:bg-forest-700 text-white font-semibold py-3 rounded-xl transition text-sm"
                  >
                    Join the WhatsApp Channel →
                  </a>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ── SERVICES OVERVIEW ─────────────────────────────────────────── */}
        <section
          id="services"
          aria-labelledby="services-heading"
          className="py-24 px-6 md:px-12 bg-beige-200"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-3">
                Everything we offer
              </p>
              <h2
                id="services-heading"
                className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-4"
              >
                Our Services
              </h2>
              <p className="text-chocolate-500 max-w-xl mx-auto">
                Beginner courses, advanced tracks, and web development services,
                all under one roof.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7 mb-10">
              {[
                {
                  tag: "Beginner",
                  title: "Beginner Courses",
                  href: "/services#beginner",
                  desc: "Web Dev, Programming & AI, and Cyber Security, three tracks, all starting from zero.",
                  items: [
                    "Web Development",
                    "Programming - Intro to AI",
                    "Cyber Security",
                  ],
                  cta: "View Beginner Courses",
                },
                {
                  tag: "Advanced",
                  title: "Advanced Courses",
                  href: "/services#advanced",
                  desc: "For graduates of a beginner course ready to go deeper into their field.",
                  items: [
                    "Advanced Web Technologies",
                    "Cyber Range",
                    "Prerequisite: any beginner course",
                  ],
                  cta: "View Advanced Courses",
                },
                {
                  tag: "For Businesses",
                  title: "Web Dev Services",
                  href: "/services#packages",
                  desc: "Need a website built? Our team delivers clean, performant, modern solutions.",
                  items: [
                    "Business websites",
                    "E-commerce stores",
                    "Custom web applications",
                  ],
                  cta: "View Packages",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="bg-white rounded-2xl border border-beige-200 p-7 shadow-sm flex flex-col"
                >
                  <span className="inline-block bg-forest-100 text-forest-700 text-xs font-semibold px-3 py-1 rounded-full mb-4 self-start">
                    {card.tag}
                  </span>
                  <h3 className="text-lg font-bold text-chocolate-700 mb-2">
                    {card.title}
                  </h3>
                  <p className="text-sm text-chocolate-500 leading-relaxed mb-5">
                    {card.desc}
                  </p>
                  <ul className="space-y-2 mb-6 flex-1">
                    {card.items.map((i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-chocolate-700"
                      >
                        <CheckIcon />
                        {i}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={card.href}
                    className="block text-center bg-forest-600 hover:bg-forest-700 text-white font-semibold py-2.5 rounded-lg transition text-sm"
                  >
                    {card.cta}
                  </a>
                </div>
              ))}
            </div>
            <div className="bg-forest-900 rounded-2xl px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-white">
              <div>
                <p className="font-bold text-lg">
                  Not sure which track is right for you?
                </p>
                <p className="text-forest-400 text-sm mt-0.5">
                  Read detailed breakdowns, roadmaps, and outcomes for every
                  course.
                </p>
              </div>
              <a
                href="/services"
                className="shrink-0 bg-forest-600 hover:bg-forest-500 text-white font-semibold px-8 py-3 rounded-xl transition text-sm"
              >
                Explore All Services →
              </a>
            </div>
          </div>
        </section>

        {/* ── TESTIMONIALS ──────────────────────────────────────────────── */}
        <section
          id="testimonials"
          aria-labelledby="testimonials-heading"
          className="py-24 px-6 md:px-12 bg-beige-100"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-3">
                Real students, real results
              </p>
              <h2
                id="testimonials-heading"
                className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-4"
              >
                What our students say
              </h2>
              <p className="text-chocolate-500 max-w-xl mx-auto">
                Over {settings?.stat_students ?? 150} girls trained across{" "}
                {settings?.stat_batches ?? 6} batches. Here are some of them.
              </p>
            </div>
            <div
              className="overflow-x-auto pb-4 -mx-6 px-6 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-beige-200 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-forest-400 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-forest-600"
              role="list"
              aria-label="Student testimonials"
            >
              <div className="flex gap-5" style={{ minWidth: "max-content" }}>
                {allTestimonials.map((t) => (
                  <div key={t.id} role="listitem">
                    <TestimonialCard
                      name={t.name}
                      course={t.course}
                      text={t.text}
                      onReadMore={() => setActiveTestimonial(t)}
                    />
                  </div>
                ))}
              </div>
            </div>
            <ReviewForm />
          </div>
        </section>

        {/* ── CONTACT ───────────────────────────────────────────────────── */}
        <section
          id="contact"
          aria-labelledby="contact-heading"
          className="py-24 px-6 md:px-12 bg-beige-200"
        >
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-3">
                Get in touch
              </p>
              <h2
                id="contact-heading"
                className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-4"
              >
                Still have questions?
              </h2>
              <p className="text-chocolate-500 max-w-xl mx-auto">
                We reply within 24 hours. Ask us anything, about fees,
                schedules, prerequisites, or whether this is right for you.
              </p>
            </div>
            <div className="bg-white rounded-2xl p-8 md:p-12 shadow-sm border border-beige-200">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
