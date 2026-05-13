'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'

interface Review {
  id: string
  name: string
  course: string
  text: string
  created_at: string
}

const SEED_TESTIMONIALS = [
  { id: 'seed-1', name: 'Fatima Ubaid ur Rehman', course: 'Cyber Security', text: "Honestly, the Rasekh course turned out to be such a game-changer for me! I didn't just study stuff — I actually learned to analyze and do things practically. Plus, I got to explore how my social activities connect with cybersecurity which I never thought about before. She literally starts from zero and explains everything so clearly that you'll actually enjoy learning." },
  { id: 'seed-2', name: 'Laraib Khushnood', course: 'Web Development', text: "This course is a great starting point for anyone interested in web development. It covers all the basics you need before starting to build your own projects. Once you learn the fundamentals, it's up to your effort to explore advanced topics. I would definitely recommend it to anyone starting out." },
  { id: 'seed-3', name: 'Khansa Khan', course: 'Programming', text: 'Being a bio student, I always found computer-related stuff a bit of a mystery. This course changed that for me. In just 8 classes, I got a proper understanding of what programming is and how to actually start with it. The lectures were interactive and enjoyable, and we were always encouraged to ask questions.' },
  { id: 'seed-4', name: 'Noor ul Ain Fatima', course: 'Web Development', text: "Applying for this course was one of the best decisions I've made. I always wanted to join this field but because of my medical background I knew nothing about coding — but Rasekh changed my life in just a month. From learning basics to creating my own website, I am so thankful." },
  { id: 'seed-5', name: 'Hadia Nadeem', course: 'Programming', text: "Rasekh is a great platform for girls. It's a small yet effective step into the programming world, providing resources at a very reasonable price. I was stuck somewhere in my field and was about to quit. But it gave me direction and motivated me 💕" },
]

const COURSES = [
  {
    title: 'Web Development', description: 'Create Web Applications that actually matter.',
    topics: ['HTML5, CSS', 'JavaScript', 'Git & Github'],
    link: 'https://docs.google.com/forms/d/e/1FAIpQLScMalsOlRb0-DG0_0HxshchRREq06hWyDVT3qaIgtPsfMMRFw/viewform',
    icon: <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
  },
  {
    title: 'Programming', description: 'Learn fundamental programming concepts that solve real-world problems.',
    topics: ['Python & Java Fundamentals', 'Data Structures', 'Build your own GPT?'],
    link: 'https://docs.google.com/forms/d/e/1FAIpQLSexMCUDknMIII66nEqMWJueeY9DM5kwgtujqukjtEI6r0C5Ew/viewform',
    icon: <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>,
  },
  {
    title: 'Cybersecurity', description: 'Learn to protect those who need your protection.',
    topics: ['Kali Linux Basics', 'Ethical Hacking', 'THM and CTFs'],
    link: 'https://docs.google.com/forms/d/e/1FAIpQLSdfmm_KvJ2OlCQNLlLW0-tN0YoqMXccSsrBg6kM7IMuEh4zVQ/viewform',
    icon: <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>,
  },
]

function CheckIcon() {
  return (
    <svg className="h-5 w-5 text-forest-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  )
}

function TestimonialCard({ name, course, text }: { name: string; course: string; text: string }) {
  const [expanded, setExpanded] = useState(false)
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <div className="bg-beige-100 p-8 rounded-2xl shadow-lg card-hover shrink-0 w-95 max-[640px]:w-75 flex flex-col">
      <div className="flex items-center mb-6">
        <div className="w-14 h-14 bg-forest-100 rounded-full flex items-center justify-center mr-4 shrink-0">
          <span className="text-forest-600 font-bold text-xl">{initials}</span>
        </div>
        <div>
          <h4 className="font-semibold text-chocolate-700">{name}</h4>
          <p className="text-sm text-chocolate-500">{course}</p>
        </div>
      </div>
      <div className={`text-chocolate-700 mb-4 leading-relaxed text-sm overflow-hidden transition-all duration-300 ${expanded ? '' : 'max-h-24'}`}>
        {text}
      </div>
      <button className="text-forest-600 font-semibold text-sm hover:underline mt-auto text-left" onClick={() => setExpanded(!expanded)}>
        {expanded ? 'See Less' : 'See More'}
      </button>
    </div>
  )
}

function ReviewForm({ onSubmitted }: { onSubmitted: () => void }) {
  const [form, setForm] = useState({ name: '', course: '', batch: '', text: '' })
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const isWorkshop = form.course === 'Workshop'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (!res.ok) {
        setErrorMsg(data.error || 'Something went wrong.')
        setStatus('error')
        return
      }

      setStatus('success')
      onSubmitted()
      setForm({ name: '', course: '', batch: '', text: '' })
    } catch {
      setErrorMsg('Network error. Please try again.')
      setStatus('error')
    }
  }

  return (
    <div className="bg-white rounded-2xl p-8 shadow-lg mt-12 max-w-2xl mx-auto">
      <h3 className="text-xl font-bold text-chocolate-700 mb-1">Leave a Review</h3>
      <p className="text-sm text-chocolate-500 mb-6">Took a course with us? Share your experience!</p>

      {status === 'success' ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="h-8 w-8 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="text-forest-600 font-semibold">Thank you for your review!</p>
          <p className="text-sm text-chocolate-500 mt-1">It will appear after approval.</p>
          <button className="text-sm text-chocolate-500 mt-3 hover:underline" onClick={() => setStatus('idle')}>
            Submit another
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Name + Course */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">Your Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none bg-beige-100 text-sm"
                placeholder="Fatima Ahmed"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">Course Taken</label>
              <select
                required
                value={form.course}
                onChange={e =>
                  setForm({
                    ...form,
                    course: e.target.value,
                    batch: '', // reset batch when course changes
                  })
                }
                className="w-full px-4 py-3 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none bg-beige-100 text-sm"
              >
                <option value="" disabled>Select course</option>
                <option value="Web Development">Web Development</option>
                <option value="Programming">Programming - Intro to AI</option>
                <option value="Cyber Security">Cyber Security</option>
                <option value="Workshop">Workshop</option>
              </select>
            </div>
          </div>

          {/* Batch */}
          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">
              Batch {isWorkshop && '(Not applicable for workshop)'}
            </label>
            <select
              value={form.batch}
              onChange={e => setForm({ ...form, batch: e.target.value })}
              disabled={isWorkshop}
              className="w-full px-4 py-3 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none bg-beige-100 text-sm disabled:opacity-50"
            >
              <option value="">Select batch</option>
              <option value="Batch 1">Batch 1</option>
              <option value="Batch 2">Batch 2</option>
              <option value="Batch 3">Batch 3</option>
              <option value="Batch 4">Batch 4</option>
              <option value="Batch 5">Batch 5</option>
              <option value="Batch 6">Batch 6</option>
            </select>
          </div>

          {/* Review */}
          <div>
            <label className="block text-sm font-medium text-chocolate-700 mb-1">Your Review</label>
            <textarea
              required
              rows={4}
              value={form.text}
              onChange={e => setForm({ ...form, text: e.target.value })}
              className="w-full px-4 py-3 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none bg-beige-100 text-sm resize-none"
              placeholder="Share your experience with Rasekh..."
            />
          </div>

          {status === 'error' && <p className="text-red-500 text-sm">{errorMsg}</p>}

          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium py-3 rounded-lg transition"
          >
            {status === 'loading' ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      )}
    </div>
  )
}

function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', course: '' })
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    try {
      const res = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      setStatus(res.ok ? 'success' : 'error')
      if (res.ok) setForm({ name: '', email: '', phone: '', course: '' })
    } catch { setStatus('error') }
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-chocolate-700 mb-2">Full Name</label>
          <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
            className="w-full px-4 py-3 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none bg-white transition" />
        </div>
        <div>
          <label className="block text-sm font-medium text-chocolate-700 mb-2">Email Address</label>
          <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
            className="w-full px-4 py-3 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none bg-white transition" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-chocolate-700 mb-2">Phone Number</label>
        <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
          className="w-full px-4 py-3 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none bg-white transition" />
      </div>
      <div>
        <label className="block text-sm font-medium text-chocolate-700 mb-2">Course Interested In</label>
        <select required value={form.course} onChange={e => setForm({ ...form, course: e.target.value })}
          className="w-full px-4 py-3 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none bg-white transition">
          <option value="" disabled>Select a course</option>
          <option value="web">Web Development</option>
          <option value="programming">Programming</option>
          <option value="cyber">Cybersecurity</option>
          <option value="workshop">Free Workshop</option>
          <option value="resources">Learning Resources</option>
        </select>
      </div>
      {status === 'success' && <p className="text-forest-600 text-sm font-medium">✓ Message sent! We&apos;ll get back to you soon.</p>}
      {status === 'error' && <p className="text-red-600 text-sm font-medium">Something went wrong. Please try again.</p>}
      <button type="submit" disabled={status === 'loading'}
        className="btn-primary w-full bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium px-6 py-4 rounded-lg shadow-lg transition">
        {status === 'loading' ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  )
}

export default function HomePage() {
  const [dynamicReviews, setDynamicReviews] = useState<Review[]>([])

  useEffect(() => {
    const supabase = createClient()
    supabase.from('reviews').select('*').eq('approved', true)
      .order('created_at', { ascending: false }).limit(10)
      .then(({ data }) => { if (data) setDynamicReviews(data) })
  }, [])

  const allTestimonials = [
    ...SEED_TESTIMONIALS,
    ...dynamicReviews.map(r => ({ id: r.id, name: r.name, course: r.course, text: r.text })),
  ]

  return (
    <>
      {/* Hero */}
      <section id="home" className="relative min-h-screen flex items-center justify-center parallax-hero" style={{ backgroundImage: 'url(/images/services-hero.png)' }}>
        <div className="absolute inset-0 bg-forest-900 opacity-60 z-0" />
        <div className="relative z-10 max-w-6xl mx-auto px-6 py-20 text-center text-white">
          <h1 className="text-5xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
            Crack the Code <span className="text-beige-300">Break the Bias</span>
          </h1>
          <p className="text-xl md:text-2xl mb-10 max-w-3xl mx-auto leading-relaxed">
            Rasekh believes in building muslimahs with knowledge as sure footed as mountains &apos;Rasekhoon-fil-Ilm&apos;, as named in Quran.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <a href="#courses" className="btn-primary inline-block bg-forest-600 hover:bg-forest-700 text-white font-medium px-8 py-4 rounded-xl shadow-lg">Explore Our Courses</a>
            <a href="#contact" className="btn-primary inline-block bg-beige-500 hover:bg-beige-600 text-chocolate-700 font-medium px-8 py-4 rounded-xl shadow-lg">Get Started</a>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="section-padding px-6 md:px-12 bg-beige-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">Our Journey</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">About Rasekh</h2>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="rounded-2xl overflow-hidden h-96 shadow-lg relative">
              <Image src="/images/1.jpg" alt="Students learning" fill loading="eager" className="object-cover transition duration-500 hover:scale-105" />
            </div>
            <div>
              <p className="text-lg text-chocolate-700 mb-6 leading-relaxed">Rasekh was founded with one goal in mind: to empower young girls and help them make their mark in the world. We equip you with the skills you need, and you, in return, help make the digital world a better place for women.</p>
              <p className="text-chocolate-700 mb-6 leading-relaxed">It does not matter <strong>how old you are</strong> or what is your <strong>educational background</strong> — all you need is the passion to do something big.</p>
              <div className="bg-forest-100 p-6 rounded-lg border-l-4 border-forest-500 shadow-sm">
                <p className="text-forest-800 font-medium italic">&ldquo;But those firm in knowledge say, &apos;We believe in it. All [of it] is from our rabb.&apos;&rdquo; — Surah Aal-e-Imran (3:7)</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Rasekh */}
      <section id="why-rasekh" className="section-padding px-6 md:px-12 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">You must be Wondering</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Why Rasekh?</h2>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="rounded-2xl overflow-hidden h-96 shadow-lg relative">
              <Image src="/images/philosophy.jpg" alt="Philosophy of Rasekh" fill className="object-cover transition duration-500 hover:scale-105" />
            </div>
            <div>
              <p className="text-lg text-chocolate-700 mb-6 leading-relaxed">When applying for my degree in <strong>Cyber Security</strong>, I had one goal, to help the <strong>women</strong> in general and <strong>Muslim women</strong> in specific. To accomplish it, I needed girls with the same vision. That gave me the idea: Why not find those girls and teach them?</p>
              <p className="text-chocolate-700 mb-6 leading-relaxed">One thing my degree taught me was the bias our community holds for women in tech. Rasekh is the answer for all the girls who ever thought <strong>maybe in an alternate universe</strong>.</p>
              <div className="bg-forest-100 p-6 rounded-lg border-l-4 border-forest-500 shadow-sm">
                <p className="text-forest-800 font-medium italic">&ldquo;My Lord! Open my heart, and make my task easy for me.&rdquo; (20:25-29)</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Courses */}
      <section id="courses" className="section-padding px-6 md:px-12 bg-beige-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">Learning Paths</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Our Beginner Courses</h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">Comprehensive programs designed to take you from zero to hero.</p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {COURSES.map((course) => (
              <div key={course.title} className="bg-beige-100 p-8 rounded-2xl border border-beige-300 shadow-sm card-hover flex flex-col">
                <div className="w-16 h-16 bg-forest-100 rounded-xl flex items-center justify-center mb-6 mx-auto">{course.icon}</div>
                <h3 className="text-xl font-semibold mb-3 text-center text-chocolate-700">{course.title}</h3>
                <p className="text-chocolate-600 mb-6 text-center leading-relaxed">{course.description}</p>
                <ul className="space-y-3 mb-8 text-sm text-chocolate-700 flex-1">
                  {course.topics.map(t => (
                    <li key={t} className="flex items-start gap-2"><CheckIcon />{t}</li>
                  ))}
                </ul>
                <a href={course.link} target="_blank" rel="noopener noreferrer"
                  className="btn-primary block text-center bg-forest-600 hover:bg-forest-700 text-white font-medium px-6 py-3 rounded-lg transition mt-auto">
                  Register Now
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Overview */}
<section id="services" className="section-padding px-6 md:px-12 bg-white">
  <div className="max-w-6xl mx-auto">
    <div className="text-center mb-16">
      <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">What We Offer</span>
      <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Our Services</h2>
      <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">From beginner courses to advanced tracks and web development services — here is everything Rasekh offers.</p>
      <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

      {/* Beginner Courses */}
      <div className="bg-beige-100 rounded-2xl border border-beige-300 p-8 shadow-sm card-hover flex flex-col">
        <div className="w-14 h-14 bg-forest-100 rounded-xl flex items-center justify-center mb-5">
          <svg className="h-7 w-7 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        <span className="inline-block bg-forest-100 text-forest-600 text-xs font-semibold px-3 py-1 rounded-full mb-3 self-start">Beginner</span>
        <h3 className="text-lg font-bold text-chocolate-700 mb-3">Beginner Courses</h3>
        <p className="text-sm text-chocolate-600 leading-relaxed mb-4 flex-1">
          Three beginner tracks — Web Development, Programming & Intro to AI, and Cyber Security. Built from zero for girls with no prior experience. Live classes, recordings, quizzes, and assignments included.
        </p>
        <ul className="space-y-1.5 mb-6 text-sm text-chocolate-600">
          <li className="flex items-center gap-2"><CheckIcon />Web Development</li>
          <li className="flex items-center gap-2"><CheckIcon />Programming — Intro to AI</li>
          <li className="flex items-center gap-2"><CheckIcon />Cyber Security</li>
        </ul>
        <a href="/services#beginner"
          className="mt-auto inline-block text-center bg-forest-600 hover:bg-forest-700 text-white font-medium px-6 py-3 rounded-lg transition btn-primary text-sm">
          View Beginner Courses
        </a>
      </div>

      {/* Advanced Courses */}
      <div className="bg-beige-100 rounded-2xl border border-beige-300 p-8 shadow-sm card-hover flex flex-col">
        <div className="w-14 h-14 bg-forest-100 rounded-xl flex items-center justify-center mb-5">
          <svg className="h-7 w-7 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <span className="inline-block bg-forest-100 text-forest-600 text-xs font-semibold px-3 py-1 rounded-full mb-3 self-start">Advanced</span>
        <h3 className="text-lg font-bold text-chocolate-700 mb-3">Advanced Courses</h3>
        <p className="text-sm text-chocolate-600 leading-relaxed mb-4 flex-1">
          For students who have completed a beginner course and are ready to go deeper. Advanced Web Technologies and Cyber Range take your skills to a professional level with real projects and challenges.
        </p>
        <ul className="space-y-1.5 mb-6 text-sm text-chocolate-600">
          <li className="flex items-center gap-2"><CheckIcon />Advanced Web Technologies</li>
          <li className="flex items-center gap-2"><CheckIcon />Cyber Range</li>
          <li className="flex items-center gap-2"><CheckIcon />Prerequisite: any beginner course</li>
        </ul>
        <a href="/services#advanced"
          className="mt-auto inline-block text-center bg-forest-600 hover:bg-forest-800 text-forest-100 font-medium px-6 py-3 rounded-lg transition btn-primary text-sm">
          View Advanced Courses
        </a>
      </div>

      {/* Web Dev Services */}
      <div className="bg-beige-100 rounded-2xl border border-beige-300 p-8 shadow-sm card-hover flex flex-col">
        <div className="w-14 h-14 bg-forest-100 rounded-xl flex items-center justify-center mb-5">
          <svg className="h-7 w-7 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <span className="inline-block bg-forest-100 text-forest-600 text-xs font-semibold px-3 py-1 rounded-full mb-3 self-start">For Businesses</span>
        <h3 className="text-lg font-bold text-chocolate-700 mb-3">Web Development Services</h3>
        <p className="text-sm text-chocolate-600 leading-relaxed mb-4 flex-1">
          Need a website or web application built? Our team delivers clean, modern, and performant solutions — from simple business sites to full-stack platforms — tailored to your requirements.
        </p>
        <ul className="space-y-1.5 mb-6 text-sm text-chocolate-600">
          <li className="flex items-center gap-2"><CheckIcon />Business websites</li>
          <li className="flex items-center gap-2"><CheckIcon />E-commerce stores</li>
          <li className="flex items-center gap-2"><CheckIcon />Custom web applications</li>
        </ul>
        <a href="/services#packages"
          className="mt-auto inline-block text-center bg-forest-600 hover:bg-forest-800 text-forest-100 font-medium px-6 py-3 rounded-lg transition btn-primary text-sm">
          View Packages
        </a>
      </div>

    </div>

    {/* Bottom CTA strip */}
    <div className="mt-12 bg-forest-900 rounded-2xl px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-white">
      <div>
        <p className="font-bold text-lg">Not sure which is right for you?</p>
        <p className="text-forest-300 text-sm mt-0.5">Read about each course in detail and find your best fit.</p>
      </div>
      <a href="/services"
        className="btn-primary inline-block bg-forest-500 hover:bg-forest-600 text-white font-medium px-8 py-3 rounded-xl transition shrink-0">
        Explore All Services →
      </a>
    </div>
  </div>
</section>

      {/* Free Resources */}
      <section className="section-padding px-6 md:px-12 bg-beige-100">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">Ilm for All</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Free Content</h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">Don&apos;t think you&apos;re cut out for tech? Try your luck with our free resources.</p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { img: '/images/3.jpg', title: 'Cyber Awareness - Intro to Rasekh Workshop', desc: 'Join our monthly free workshop to understand what we do and why we need more girls in tech.', cta: 'Register Now', href: 'https://forms.gle/RQoaaEeZv8t1n1zFA', sub: 'Next session: May 22, 2026' },
              { img: '/images/4.jpg', title: 'Free Learning Resources', desc: 'Gain limited access to what we are teaching to get an understanding beforehand.', cta: 'Get Access', href: 'https://www.whatsapp.com/channel/0029Vb6atDk4NVidcLVU6M31', sub: 'Join our WhatsApp Channel' },
            ].map(item => (
              <div key={item.title} className="bg-white rounded-2xl overflow-hidden shadow-lg card-hover">
                <div className="h-48 relative overflow-hidden">
                  <Image src={item.img} alt={item.title} fill className="object-cover" />
                  <div className="absolute inset-0 bg-forest-800 opacity-60" />
                  <h3 className="absolute inset-0 flex items-center justify-center text-2xl font-semibold text-white z-10 px-4 text-center">{item.title}</h3>
                </div>
                <div className="p-8">
                  <p className="text-chocolate-600 mb-6 leading-relaxed">{item.desc}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-forest-600 font-medium">{item.sub}</span>
                    <a href={item.href} target="_blank" rel="noopener noreferrer"
                      className="btn-primary inline-block bg-forest-600 hover:bg-forest-700 text-white font-medium px-6 py-2 rounded-lg transition">{item.cta}</a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials + Review Form */}
      <section id="testimonials" className="section-padding px-6 md:px-12 bg-beige-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">You want Proof?</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">What Our Students Say</h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">Hear from the talented girls who are breaking barriers with Rasekh.</p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="testimonials-scroll-container">
            <div className="flex space-x-6 pb-4" style={{ minWidth: 'max-content' }}>
              {allTestimonials.map((t) => (
                <TestimonialCard key={t.id} name={t.name} course={t.course} text={t.text} />
              ))}
            </div>
          </div>
          <ReviewForm onSubmitted={() => {}} />
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="section-padding px-6 md:px-12 bg-beige-300">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">So, convinced yet?</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Contact Us</h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">Have questions about our programs? Want to enroll? Reach out to us!</p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="bg-white rounded-2xl p-8 md:p-12 shadow-lg">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  )
}