'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import RegistrationModal, { type ModalCourseKey } from '@/components/RegistrationModal'

// ── Types ─────────────────────────────────────────────────────────────────────

type Settings = {
  wd_registration_open: boolean; wd_fee_above_16: number; wd_fee_under_16: number
  wd_batch_start: string; wd_class_days: string; wd_class_time: string; wd_seats_left: number; wd_free_slots_available: boolean
  prog_registration_open: boolean; prog_fee_above_16: number; prog_fee_under_16: number
  prog_batch_start: string; prog_class_days: string; prog_class_time: string; prog_seats_left: number; prog_free_slots_available: boolean
  cyber_registration_open: boolean; cyber_fee_above_16: number; cyber_fee_under_16: number
  cyber_batch_start: string; cyber_class_days: string; cyber_class_time: string; cyber_seats_left: number; cyber_free_slots_available: boolean
  adv_web_registration_open: boolean; adv_web_fee: number
  adv_web_batch_start: string; adv_web_class_days: string; adv_web_class_time: string; adv_web_seats_left: number; adv_web_free_slots_available: boolean
  cyber_range_registration_open: boolean; cyber_range_fee: number
  cyber_range_batch_start: string; cyber_range_class_days: string; cyber_range_class_time: string; cyber_range_seats_left: number; cyber_range_free_slots_available: boolean
}

type ModalState = {
  courseKey: ModalCourseKey; courseName: string
  isWaitlist: boolean; freeSlotAvailable: boolean; fee: number
} | null

// ── Static data ───────────────────────────────────────────────────────────────

const BEGINNER_STATIC = [
  {
    key: 'web_dev' as ModalCourseKey, title: 'Web Development', tag: 'Beginner',
    whoFor: 'For those who look at a website and wonder how it was built, and wish they had their own corner of the internet.',
    howHelps: 'You will go from not knowing what HTML stands for to building and deploying fully functional, styled websites. Every concept is taught from scratch.',
    outcomes: ['Build and deploy your own website', 'Understand how the web works', 'Portfolio-ready projects', 'Foundation for advanced web tech'],
    roadmap: [
      { n: '01', title: 'HTML5 Foundations', desc: 'Structure, semantics, forms, and accessibility.' },
      { n: '02', title: 'CSS & Design', desc: 'Styling, Flexbox, Grid, and responsive layouts.' },
      { n: '03', title: 'JavaScript Basics', desc: 'Variables, functions, DOM manipulation, and events.' },
      { n: '04', title: 'Git & GitHub', desc: 'Version control, collaboration, and deploying projects.' },
      { n: '05', title: 'Final Project', desc: 'Build and deploy a complete portfolio website.' },
    ],
    icon: (
      <svg className="h-8 w-8 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    key: 'programming' as ModalCourseKey, title: 'Programming - Intro to AI', tag: 'Beginner',
    whoFor: 'For students who wonder if AI will take over their job, and want to be on the building side, not the replaced side.',
    howHelps: 'Introduces logical thinking and programming fundamentals through Python and Java. You will learn to write programs that solve real problems.',
    outcomes: ['Write Python and Java programs', 'Understand core programming concepts', 'Solve problems using data structures', 'Foundation for AI and machine learning'],
    roadmap: [
      { n: '01', title: 'Python Fundamentals', desc: 'Variables, loops, conditions, functions.' },
      { n: '02', title: 'Java Basics', desc: 'OOP concepts, classes, and methods.' },
      { n: '03', title: 'Data Structures', desc: 'Lists, dictionaries, stacks, and queues.' },
      { n: '04', title: 'Problem Solving', desc: 'Real-world problems and logical thinking.' },
      { n: '05', title: 'Mini Project', desc: 'Build a small functional program end-to-end.' },
    ],
    icon: (
      <svg className="h-8 w-8 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
  },
  {
    key: 'cyber' as ModalCourseKey, title: 'Cyber Security', tag: 'Beginner',
    whoFor: 'For anyone who ever wondered if they were safe online, and for every girl who secretly always wanted to be a hacker.',
    howHelps: 'Breaks down cybersecurity from scratch. You will understand how attacks happen and how to defend against them, with practical labs using real tools.',
    outcomes: ['Understand how hackers think', 'Use Kali Linux for security tasks', 'Complete beginner-level CTF challenges', 'Career roadmap in cybersecurity'],
    roadmap: [
      { n: '01', title: 'Networking Basics', desc: 'IP, DNS, TCP/IP, and how the internet works.' },
      { n: '02', title: 'Linux & Kali', desc: 'Terminal, file system, and Kali Linux setup.' },
      { n: '03', title: 'Ethical Hacking Intro', desc: 'Reconnaissance, scanning, and vulnerability basics.' },
      { n: '04', title: 'TryHackMe Labs', desc: 'Hands-on practice with guided CTF rooms.' },
      { n: '05', title: 'Defence Fundamentals', desc: 'Firewalls, encryption, and safe practices.' },
    ],
    icon: (
      <svg className="h-8 w-8 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
  },
]

const ADVANCED_STATIC = [
  {
    key: 'adv_web' as ModalCourseKey, title: 'Advanced Web Technologies', tag: 'Advanced',
    prereq: 'Beginner Web Development (or equivalent)',
    whoFor: 'Students who have completed the beginner Web Development course and are ready to build real full-stack applications.',
    howHelps: 'Takes you from static websites to full-stack web applications with React, Next.js, and databases. You will build projects you once thought were impossible.',
    outcomes: ['Build full-stack web applications', 'Work with React and Next.js', 'Connect apps to databases and APIs', 'Deploy production-ready projects'],
    roadmap: [
      { n: '01', title: 'Advanced JavaScript', desc: 'ES6+, async/await, fetch API, and modules.' },
      { n: '02', title: 'React Fundamentals', desc: 'Components, state, props, and hooks.' },
      { n: '03', title: 'Next.js', desc: 'App router, server components, and SSR.' },
      { n: '04', title: 'Backend & Databases', desc: 'APIs, Supabase, and data management.' },
      { n: '05', title: 'Capstone Project', desc: 'Full-stack app with auth and deployment.' },
    ],
    icon: (
      <svg className="h-8 w-8 text-forest-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    key: 'cyber_range' as ModalCourseKey, title: 'Cyber Range', tag: 'Advanced',
    prereq: 'Beginner Cyber Security course',
    whoFor: 'Students who have completed the beginner Cyber Security course and want to move into professional-level ethical hacking and penetration testing.',
    howHelps: 'Simulates real attack and defence scenarios in a safe environment. You will work on advanced CTF challenges and professional penetration testing methodologies.',
    outcomes: ['Perform penetration tests', 'Compete in CTF competitions', 'Understand advanced attack vectors', 'Prepare for certifications like eJPT or CEH'],
    roadmap: [
      { n: '01', title: 'Advanced Recon', desc: 'OSINT, Shodan, and advanced scanning.' },
      { n: '02', title: 'Exploitation', desc: 'Metasploit, buffer overflows, and web vulns.' },
      { n: '03', title: 'Post Exploitation', desc: 'Privilege escalation and persistence.' },
      { n: '04', title: 'CTF Competitions', desc: 'Live competitive challenges and write-ups.' },
      { n: '05', title: 'Pentest Report', desc: 'Full professional penetration testing report.' },
    ],
    icon: (
      <svg className="h-8 w-8 text-forest-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
]

const PACKAGES = [
  { name: 'Starter', price: 'Get a Quote', desc: 'A clean, professional site for individuals or small businesses.', features: ['Up to 5 pages', 'Responsive design', 'Contact form', 'Basic SEO', '1 revision round'] },
  { name: 'Growth', price: 'Get a Quote', desc: 'A complete digital presence with dynamic content and blog.', features: ['Up to 10 pages', 'CMS integration', 'Blog or portfolio', 'SEO optimisation', 'Analytics', '2 revision rounds'] },
  { name: 'Custom', price: "Let's Talk", desc: 'Full-stack applications, dashboards, or complex platforms.', features: ['Unlimited pages', 'Full-stack development', 'Database & auth', 'Custom integrations', 'Ongoing support', 'Unlimited revisions'] },
]

const POLICY_ITEMS = [
  { title: 'Attendance', desc: 'Regular attendance is expected. Students missing more than 3 consecutive sessions without notice may lose access to materials.' },
  { title: 'Refund Policy', desc: 'Full refund within 24 hours of the first session if the course is not a fit. No refunds after the first 24 hours.' },
  { title: 'Recordings', desc: 'Lecture recordings are for enrolled students only and must not be shared outside the batch.' },
  { title: 'Code of Conduct', desc: 'Rasekh is a safe, respectful space. Harassment or misconduct results in immediate removal with no refund.' },
  { title: 'Certificates', desc: 'Completion certificates are issued only to students who pass all assignments and quizzes.' },
  { title: 'Content Standards', desc: 'All submitted content must comply with Islamic principles. Depictions of living beings and inappropriate material are prohibited.' },
  { title: 'Client Liability', desc: 'Clients are solely responsible for ensuring submitted content meets our standards. Violations may result in project termination.' },
  { title: 'Termination', desc: 'Rasekh reserves the right to terminate any project or enrollment if content standards are breached, with no obligation to refund completed work.' },
]

// ── Subcomponents ─────────────────────────────────────────────────────────────

function CheckIcon() {
  return (
    <svg className="h-5 w-5 text-forest-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  )
}

function SeatsBadge({ seats }: { seats: number }) {
  const urgent = seats <= 2
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${urgent ? 'bg-red-100 text-red-600' : 'bg-forest-100 text-forest-700'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${urgent ? 'bg-red-500' : 'bg-forest-500'}`} />
      {seats} seat{seats !== 1 ? 's' : ''} left
    </span>
  )
}

type BeginnerData = typeof BEGINNER_STATIC[0] & {
  isOpen: boolean; feeAbove: number; feeUnder: number; batchStart: string
  classDays: string; classTime: string; seats: number; freeSlots: boolean
}

type AdvancedData = typeof ADVANCED_STATIC[0] & {
  isOpen: boolean; fee: number; batchStart: string
  classDays: string; classTime: string; seats: number; freeSlots: boolean
}

function BeginnerCard({ course, onRegister }: { course: BeginnerData; onRegister: () => void }) {
  return (
    <article className="bg-beige-50 rounded-2xl border border-beige-200 shadow-sm overflow-hidden" id={`course-${course.key}`}>
      {/* Header */}
      <div className="px-8 py-6 border-b border-beige-200 bg-white">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 bg-forest-50 border border-forest-100 rounded-xl flex items-center justify-center shrink-0">
            {course.icon}
          </div>
          <div className="flex-1 min-w-0">
            <span className="inline-block bg-forest-100 text-forest-700 text-xs font-semibold px-3 py-1 rounded-full mb-1.5">{course.tag}</span>
            <h3 className="text-xl font-bold text-chocolate-700 leading-tight">{course.title}</h3>
          </div>
        </div>

        {/* Live info */}
        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="bg-forest-50 border border-forest-100 rounded-xl px-4 py-3">
            <p className="text-xs font-semibold text-forest-700 mb-2">Course fee</p>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-forest-600">Above 16</span>
                <strong className="text-forest-800">₨{course.feeAbove.toLocaleString()}</strong>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-forest-600">16 &amp; under</span>
                <strong className="text-forest-800">₨{course.feeUnder.toLocaleString()}</strong>
              </div>
            </div>
          </div>
          <div className="bg-beige-100 border border-beige-200 rounded-xl px-4 py-3">
            <p className="text-xs font-semibold text-chocolate-600 mb-2">Schedule</p>
            <p className="text-sm text-chocolate-700">{course.classDays}</p>
            <p className="text-sm text-chocolate-600">{course.classTime}</p>
          </div>
        </div>

        {/* Batch + seats */}
        <div className="flex items-center justify-between mt-3">
          <p className="text-sm text-chocolate-500">
            {course.batchStart !== 'TBA' ? `🗓 Batch starts ${course.batchStart}` : 'Next batch date TBA'}
          </p>
          {course.batchStart !== 'TBA' && <SeatsBadge seats={course.seats} />}
        </div>

        {course.freeSlots && (
          <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-800">
            Limited free slots available for students who qualify
          </div>
        )}
      </div>

      {/* Body */}
      <div className="px-8 py-7 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div>
            <h4 className="text-xs font-bold text-chocolate-600 uppercase tracking-wider mb-2">Who it&apos;s for</h4>
            <p className="text-sm text-chocolate-600 leading-relaxed">{course.whoFor}</p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-chocolate-600 uppercase tracking-wider mb-2">How it helps</h4>
            <p className="text-sm text-chocolate-600 leading-relaxed">{course.howHelps}</p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-chocolate-600 uppercase tracking-wider mb-3">What you&apos;ll achieve</h4>
            <ul className="space-y-2">
              {course.outcomes.map(o => (
                <li key={o} className="flex items-start gap-2 text-sm text-chocolate-700"><CheckIcon />{o}</li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold text-chocolate-600 uppercase tracking-wider mb-4">Course roadmap</h4>
          <ol className="space-y-0">
            {course.roadmap.map((step, i) => (
              <li key={step.n} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-forest-700 text-white text-xs font-bold flex items-center justify-center shrink-0">{step.n}</div>
                  {i < course.roadmap.length - 1 && <div className="w-px flex-1 bg-forest-200 my-1" style={{ minHeight: '16px' }} aria-hidden="true" />}
                </div>
                <div className="pb-4">
                  <p className="text-sm font-semibold text-chocolate-700">{step.title}</p>
                  <p className="text-xs text-chocolate-500 mt-0.5">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="px-8 pb-8">
        <button onClick={onRegister}
          className={`inline-block font-semibold px-8 py-3.5 rounded-xl transition text-white text-sm ${
            course.isOpen ? 'bg-forest-600 hover:bg-forest-700' : 'bg-chocolate-600 hover:bg-chocolate-700'
          }`}>
          {course.isOpen ? `Register for ${course.title}` : `Join Waitlist - ${course.title}`}
        </button>
      </div>
    </article>
  )
}

function AdvancedCard({ course, onRegister }: { course: AdvancedData; onRegister: () => void }) {
  return (
    <article className="bg-white rounded-2xl border border-beige-200 shadow-sm overflow-hidden" id={`course-${course.key}`}>
      <div className="px-8 py-6 border-b border-beige-200 bg-beige-50">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 bg-forest-100 border border-forest-200 rounded-xl flex items-center justify-center shrink-0">
            {course.icon}
          </div>
          <div className="flex-1 min-w-0">
            <span className="inline-block bg-chocolate-100 text-white text-xs font-semibold px-3 py-1 rounded-full mb-1.5">{course.tag}</span>
            <h3 className="text-xl font-bold text-chocolate-700 leading-tight">{course.title}</h3>
            <p className="text-xs text-chocolate-500 mt-1">Prerequisite: {course.prereq}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="bg-white border border-beige-200 rounded-xl px-4 py-3">
            <p className="text-xs font-semibold text-chocolate-600 mb-1">Course fee</p>
            <p className="text-lg font-bold text-chocolate-700">₨{course.fee.toLocaleString()}</p>
          </div>
          <div className="bg-white border border-beige-200 rounded-xl px-4 py-3">
            <p className="text-xs font-semibold text-chocolate-600 mb-1">Schedule</p>
            <p className="text-sm text-chocolate-700">{course.classDays}</p>
            <p className="text-xs text-chocolate-500">{course.classTime}</p>
          </div>
        </div>

        <div className="flex items-center justify-between mt-3">
          <p className="text-sm text-chocolate-500">
            {course.batchStart !== 'TBA' ? `🗓 Starts ${course.batchStart}` : 'Batch date TBA'}
          </p>
          {course.batchStart !== 'TBA' && <SeatsBadge seats={course.seats} />}
        </div>
      </div>

      <div className="px-8 py-7 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div>
            <h4 className="text-xs font-bold text-chocolate-600 uppercase tracking-wider mb-2">Who it&apos;s for</h4>
            <p className="text-sm text-chocolate-600 leading-relaxed">{course.whoFor}</p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-chocolate-600 uppercase tracking-wider mb-2">How it helps</h4>
            <p className="text-sm text-chocolate-600 leading-relaxed">{course.howHelps}</p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-chocolate-600 uppercase tracking-wider mb-3">What you&apos;ll achieve</h4>
            <ul className="space-y-2">
              {course.outcomes.map(o => (
                <li key={o} className="flex items-start gap-2 text-sm text-chocolate-700"><CheckIcon />{o}</li>
              ))}
            </ul>
          </div>
        </div>
        <div>
          <h4 className="text-xs font-bold text-chocolate-600 uppercase tracking-wider mb-4">Course roadmap</h4>
          <ol className="space-y-0">
            {course.roadmap.map((step, i) => (
              <li key={step.n} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-chocolate-600 text-white text-xs font-bold flex items-center justify-center shrink-0">{step.n}</div>
                  {i < course.roadmap.length - 1 && <div className="w-px flex-1 bg-chocolate-200 my-1" style={{ minHeight: '16px' }} aria-hidden="true" />}
                </div>
                <div className="pb-4">
                  <p className="text-sm font-semibold text-chocolate-700">{step.title}</p>
                  <p className="text-xs text-chocolate-500 mt-0.5">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="px-8 pb-8">
        <button onClick={onRegister}
          className={`inline-block font-semibold px-8 py-3.5 rounded-xl transition text-white text-sm ${
            course.isOpen ? 'bg-forest-600 hover:bg-forest-700' : 'bg-chocolate-600 hover:bg-chocolate-700'
          }`}>
          {course.isOpen ? `Register for ${course.title}` : `Join Waitlist - ${course.title}`}
        </button>
      </div>
    </article>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function ServicesClient() {
  const supabase = createClient()
  const [settings, setSettings] = useState<Settings | null>(null)
  const [modal, setModal] = useState<ModalState>(null)

  const fetchSettings = useCallback(async () => {
    const { data } = await supabase.from('site_settings').select('*').single()
    if (data) setSettings(data as Settings)
  }, [supabase])

  useEffect(() => { fetchSettings() }, [fetchSettings])

  function openModal(courseKey: ModalCourseKey, courseName: string, isOpen: boolean, fee: number, freeSlotAvailable: boolean) {
    setModal({ courseKey, courseName, isWaitlist: !isOpen, freeSlotAvailable, fee })
  }

  // Merge static + live data
  const beginnerCourses: BeginnerData[] = settings ? BEGINNER_STATIC.map(c => ({
    ...c,
    isOpen: settings[`${c.key.replace('web_dev','wd')}_registration_open` as keyof Settings] as boolean ?? false,
    feeAbove: settings[`${c.key.replace('web_dev','wd')}_fee_above_16` as keyof Settings] as number ?? 0,
    feeUnder: settings[`${c.key.replace('web_dev','wd')}_fee_under_16` as keyof Settings] as number ?? 0,
    batchStart: settings[`${c.key.replace('web_dev','wd')}_batch_start` as keyof Settings] as string ?? 'TBA',
    classDays: settings[`${c.key.replace('web_dev','wd')}_class_days` as keyof Settings] as string ?? 'TBA',
    classTime: settings[`${c.key.replace('web_dev','wd')}_class_time` as keyof Settings] as string ?? 'TBA',
    seats: settings[`${c.key.replace('web_dev','wd')}_seats_left` as keyof Settings] as number ?? 5,
    freeSlots: settings[`${c.key.replace('web_dev','wd')}_free_slots_available` as keyof Settings] as boolean ?? false,
  })) : []

  const advancedCourses: AdvancedData[] = settings ? ADVANCED_STATIC.map(c => ({
    ...c,
    isOpen: settings[`${c.key}_registration_open` as keyof Settings] as boolean ?? false,
    fee: settings[`${c.key}_fee` as keyof Settings] as number ?? 0,
    batchStart: settings[`${c.key}_batch_start` as keyof Settings] as string ?? 'TBA',
    classDays: settings[`${c.key}_class_days` as keyof Settings] as string ?? 'TBA',
    classTime: settings[`${c.key}_class_time` as keyof Settings] as string ?? 'TBA',
    seats: settings[`${c.key}_seats_left` as keyof Settings] as number ?? 5,
    freeSlots: settings[`${c.key}_free_slots_available` as keyof Settings] as boolean ?? false,
  })) : []

  return (
    <>
      {modal && (
        <RegistrationModal
          courseKey={modal.courseKey} courseName={modal.courseName}
          isWaitlist={modal.isWaitlist} freeSlotAvailable={modal.freeSlotAvailable}
          fee={modal.fee} onClose={() => setModal(null)}
        />
      )}

      <main>
        {/* ── HERO ─────────────────────────────────────────────────────── */}
     <section
  className="section-padding px-6 md:px-12 h-screen text-white bg-cover bg-center bg-no-repeat relative"
  style={{ backgroundImage: "url('/images/services-hero.png')" }}
>
  <div className="absolute inset-0 bg-black/50" />
  <div className="relative max-w-4xl h-full mx-auto text-center flex flex-col justify-center">
    <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
      Building Individuals That <p className="text-beige-300">Make a Difference</p>
    </h1>
    <p className="text-lg md:text-xl text-beige-200 leading-relaxed max-w-3xl mx-auto">
      Every course and service at Rasekh is built around one goal; <i>empower muslims to achieve the goals Allah has assigned us.</i>
    </p>
    <div className="flex flex-col sm:flex-row justify-center gap-4 mt-10">
      <a href="#beginner" className="bg-forest-500 hover:bg-forest-600 px-8 py-4 rounded-xl">
        View Courses
      </a>
      <a href="https://linktr.ee/rasekh.pk" className="bg-beige-500 hover:bg-beige-600 text-chocolate-700 px-8 py-4 rounded-xl">
        Register Now
      </a>
    </div>
  </div>
</section>


        {/* ── BEGINNER COURSES ─────────────────────────────────────────── */}
        <section id="beginner" aria-labelledby="beginner-heading" className="py-24 px-6 md:px-12 bg-beige-100">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-3">Start here</p>
              <h2 id="beginner-heading" className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-4">Beginner Courses</h2>
              <p className="text-chocolate-500 max-w-xl mx-auto">
                No prior experience required. If you can use a smartphone, you can start.
              </p>
            </div>
            <div className="space-y-10">
              {beginnerCourses.length > 0 ? beginnerCourses.map(c => (
                <BeginnerCard key={c.key} course={c}
                  onRegister={() => openModal(c.key, c.title, c.isOpen, c.feeAbove, c.freeSlots)} />
              )) : (
                [1,2,3].map(i => <div key={i} className="bg-white rounded-2xl border border-beige-200 h-64 animate-pulse" />)
              )}
            </div>
          </div>
        </section>

        {/* ── ADVANCED COURSES ─────────────────────────────────────────── */}
        <section id="advanced" aria-labelledby="advanced-heading" className="py-24 px-6 md:px-12 bg-white">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-chocolate-500 text-sm font-semibold uppercase tracking-widest mb-3">Level up</p>
              <h2 id="advanced-heading" className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-4">Advanced Courses</h2>
              <p className="text-chocolate-500 max-w-xl mx-auto">
                For students who have completed a beginner course and are ready to go professional.
              </p>
            </div>
            <div className="space-y-10">
              {advancedCourses.length > 0 ? advancedCourses.map(c => (
                <AdvancedCard key={c.key} course={c}
                  onRegister={() => openModal(c.key, c.title, c.isOpen, c.fee, c.freeSlots)} />
              )) : (
                [1,2].map(i => <div key={i} className="bg-white rounded-2xl border border-beige-200 h-64 animate-pulse" />)
              )}
            </div>
          </div>
        </section>

        {/* ── WEB DEV PACKAGES ─────────────────────────────────────────── */}
        <section id="packages" aria-labelledby="packages-heading" className="py-24 px-6 md:px-12 bg-beige-100">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-3">For businesses</p>
              <h2 id="packages-heading" className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-4">Web Development Services</h2>
              <p className="text-chocolate-500 max-w-xl mx-auto">
                Need a website or web app built? Clean, modern, and performant, tailored to your requirements.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {PACKAGES.map(pkg => (
                <div key={pkg.name} className="bg-white rounded-2xl border border-beige-200 p-8 shadow-sm flex flex-col">
                  <h3 className="text-2xl font-bold text-chocolate-700 mb-1">{pkg.name}</h3>
                  <p className="text-2xl font-bold text-forest-600 mb-4">{pkg.price}</p>
                  <p className="text-sm text-chocolate-500 leading-relaxed mb-6">{pkg.desc}</p>
                  <ul className="space-y-3 mb-8 flex-1">
                    {pkg.features.map(f => (
                      <li key={f} className="flex items-start gap-2 text-sm text-chocolate-700"><CheckIcon />{f}</li>
                    ))}
                  </ul>
                  <a href="./#contact" target="_blank" rel="noopener noreferrer"
                    className="block text-center bg-forest-600 hover:bg-forest-700 text-white font-semibold px-6 py-3 rounded-lg transition text-sm">
                    Get in Touch
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── POLICY ───────────────────────────────────────────────────── */}
        <section aria-labelledby="policy-heading" className="py-24 px-6 md:px-12 bg-white">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-forest-600 text-sm font-semibold uppercase tracking-widest mb-3">Good to know</p>
              <h2 id="policy-heading" className="text-3xl md:text-4xl font-bold text-chocolate-700 mb-4">Our Policies</h2>
              <p className="text-chocolate-500 max-w-xl mx-auto">
                Plain-language summary of what we expect and what you can expect from us.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {POLICY_ITEMS.map(item => (
                <div key={item.title} className="bg-beige-50 border border-beige-200 rounded-xl p-5">
                  <h3 className="font-semibold text-chocolate-700 mb-1.5 text-sm">{item.title}</h3>
                  <p className="text-xs text-chocolate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ────────────────────────────────────────────────── */}
        <section aria-labelledby="cta-heading" className="py-20 px-6 md:px-12 bg-forest-900 text-white">
          <div className="max-w-3xl mx-auto text-center">
            <h2 id="cta-heading" className="text-3xl md:text-4xl font-bold mb-4">Ready to start?</h2>
            <p className="text-forest-300 text-lg mb-8 leading-relaxed">
              Pick a course, register in 2 minutes, and we&apos;ll handle the rest.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <a href="#beginner" className="bg-forest-600 hover:bg-forest-500 text-white font-semibold px-8 py-4 rounded-xl transition text-sm">
                Browse Courses ↑
              </a>
              <Link href="/#contact" className="bg-white/10 hover:bg-white/20 border border-white/30 text-white font-semibold px-8 py-4 rounded-xl transition text-sm">
                Ask a Question
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}