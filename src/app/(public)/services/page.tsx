import Link from 'next/link'

// ─── Data ─────────────────────────────────────────────────────────────────────

const BEGINNER_COURSES = [
  {
    title: 'Web Development',
    tag: 'Beginner',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
    whoFor: 'For those who look at the web and wonder how it all works, and wish they had a corner of their own on the internet. For those who believe they can build zionist control free platforms',
    howHelps: 'You will go from not knowing what HTML stands for to building fully functional, styled websites. Every concept is taught from scratch with hands-on practice every session.',
    outcomes: ['Build and deploy your own website', 'Understand how the web works', 'Portfolio-ready projects to show clients', 'Foundation for advanced web technologies'],
    roadmap: [
      { step: '01', title: 'HTML5 Foundations', desc: 'Structure, semantics, forms, and accessibility.' },
      { step: '02', title: 'CSS & Design', desc: 'Styling, Flexbox, Grid, and responsive layouts.' },
      { step: '03', title: 'JavaScript Basics', desc: 'Variables, functions, DOM manipulation, and events.' },
      { step: '04', title: 'Git & GitHub', desc: 'Version control, collaboration, and deploying projects.' },
      { step: '05', title: 'Final Project', desc: 'Build and deploy a complete portfolio website.' },
    ],
    registerLink: 'https://docs.google.com/forms/d/e/1FAIpQLScMalsOlRb0-DG0_0HxshchRREq06hWyDVT3qaIgtPsfMMRFw/viewform',
  },
  {
    title: 'Programming - Intro to AI',
    tag: 'Beginner',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
    whoFor: 'Students, those who wonder if AI will take over their job, who believe they are meant to control and not be controlled.',
    howHelps: 'Introduces you to logical thinking and programming fundamentals through Python and Java. You will learn how to write programs that solve real problems.',
    outcomes: ['Understand core programming concepts', 'Write Python and Java programs', 'Solve problems using data structures', 'Foundation for AI and machine learning'],
    roadmap: [
      { step: '01', title: 'Python Fundamentals', desc: 'Variables, loops, conditions, functions.' },
      { step: '02', title: 'Java Basics', desc: 'OOP concepts, classes, and methods.' },
      { step: '03', title: 'Data Structures', desc: 'Lists, dictionaries, stacks, and queues.' },
      { step: '04', title: 'Problem Solving', desc: 'Real-world problems and logical thinking.' },
      { step: '05', title: 'Mini Project', desc: 'Build a small functional program end-to-end.' },
    ],
    registerLink: 'https://docs.google.com/forms/d/e/1FAIpQLSexMCUDknMIII66nEqMWJueeY9DM5kwgtujqukjtEI6r0C5Ew/viewform',
  },
  {
    title: 'Cybersecurity',
    tag: 'Beginner',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
    whoFor: 'For anyone who wondered if they were safe, for those who felt helpless when faced with cyber harassment, and for those girls who always wanted to become a hacker.',
    howHelps: 'Breaks down cybersecurity from scratch. You will understand how attacks happen and how to defend against them, with practical labs using real tools.',
    outcomes: ['Understand how hackers think', 'Use Kali Linux for security tasks', 'Complete beginner-level CTF challenges', 'Career roadmap in cybersecurity'],
    roadmap: [
      { step: '01', title: 'Networking Basics', desc: 'IP, DNS, TCP/IP, and how the internet works.' },
      { step: '02', title: 'Linux & Kali', desc: 'Terminal, file system, and Kali Linux setup.' },
      { step: '03', title: 'Ethical Hacking Intro', desc: 'Reconnaissance, scanning, and vulnerability basics.' },
      { step: '04', title: 'TryHackMe Labs', desc: 'Hands-on practice with guided CTF rooms.' },
      { step: '05', title: 'Defence Fundamentals', desc: 'Firewalls, encryption, and safe practices.' },
    ],
    registerLink: 'https://docs.google.com/forms/d/e/1FAIpQLSdfmm_KvJ2OlCQNLlLW0-tN0YoqMXccSsrBg6kM7IMuEh4zVQ/viewform',
  },
]

const ADVANCED_COURSES = [
  {
    title: 'Web Technologies',
    tag: 'Advanced',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-forest-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    whoFor: 'Students who have completed the beginner Web Development course or already know HTML, CSS, and basic JavaScript.',
    howHelps: 'Takes you from basic websites to full-stack web applications. You will build real projects which you think are impossible to build.',
    outcomes: ['Build full-stack web applications', 'Work with React and Next.js', 'Connect apps to databases and APIs', 'Deploy production-ready projects'],
    roadmap: [
      { step: '01', title: 'Advanced JavaScript', desc: 'ES6+, async/await, fetch API, and modules.' },
      { step: '02', title: 'React Fundamentals', desc: 'Components, state, props, and hooks.' },
      { step: '03', title: 'Next.js', desc: 'App router, server components, and SSR.' },
      { step: '04', title: 'Backend & Databases', desc: 'APIs, Supabase, and data management.' },
      { step: '05', title: 'Capstone Project', desc: 'Full-stack app with auth and deployment.' },
    ],
    registerLink: 'https://forms.gle/fdJr5GW1HQ2hMv7Y7',
  },
  {
    title: 'Cyber Range',
    tag: 'Advanced',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-forest-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    whoFor: 'Students who have completed the Cybersecurity course and want to move into professional-level ethical hacking and penetration testing.',
    howHelps: 'Simulates real attack and defence scenarios in a safe environment. You will work on advanced CTF challenges and penetration testing methodologies.',
    outcomes: ['Perform penetration tests', 'Compete in CTF competitions', 'Understand advanced attack vectors', 'Prepare for certifications like eJPT or CEH'],
    roadmap: [
      { step: '01', title: 'Advanced Recon', desc: 'OSINT, Shodan, and advanced scanning.' },
      { step: '02', title: 'Exploitation', desc: 'Metasploit, buffer overflows, and web vulns.' },
      { step: '03', title: 'Post Exploitation', desc: 'Privilege escalation and persistence.' },
      { step: '04', title: 'CTF Competitions', desc: 'Live competitive challenges and write-ups.' },
      { step: '05', title: 'Pentest Report', desc: 'Full professional penetration testing report.' },
    ],
    registerLink: 'https://forms.gle/fdJr5GW1HQ2hMv7Y7',
  },
]

const PACKAGES = [
  {
    name: 'Starter',
    price: 'Get a Quote',
    desc: 'Perfect for individuals or small businesses needing a clean, professional online presence.',
    features: ['Up to 5 pages', 'Responsive design', 'Contact form', 'Basic SEO setup', '1 round of revisions'],
    highlight: false,
  },
  {
    name: 'Growth',
    price: 'Get a Quote',
    desc: 'For businesses that need a more complete digital presence with dynamic content.',
    features: ['Up to 10 pages', 'CMS integration', 'Blog or portfolio', 'SEO optimisation', 'Analytics setup', '2 rounds of revisions'],
    highlight: false,
  },
  {
    name: 'Custom',
    price: 'Let\'s Talk',
    desc: 'Full-stack web applications, dashboards, or complex platforms built to your spec.',
    features: ['Unlimited pages', 'Full-stack development', 'Database & auth', 'Custom integrations', 'Ongoing support', 'Unlimited revisions'],
    highlight: false,
  },
]

const POLICY_ITEMS = [
  { title: 'Attendance', desc: 'Regular attendance is expected. Students who miss more than 3 consecutive sessions without notice may lose access to course materials.' },
  { title: 'Refund Policy', desc: 'Refunds are available within 24 hours of the first session if the student decides the course is not a fit. No refunds after the first 24 hours.' },
  { title: 'Recordings', desc: 'Lecture recordings are shared with enrolled students only and must not be distributed outside the batch.' },
  { title: 'Code of Conduct', desc: 'Rasekh is a safe, respectful learning space. Harassment or misconduct of any kind will result in immediate removal with no refund.' },
  { title: 'Certificates', desc: 'Completion certificates are issued only to students who complete all assignments and quizzes with a passing score.' },
  { title: 'Content Compliance', desc: 'All content, materials, and assets submitted to Rasekh must comply with Islamic principles and ethical standards. The depiction of any living beings — including humans, animals, or birds — is strictly prohibited, whether realistic, illustrative, or stylized.' },
  { title: 'Representation of Women', desc: 'No images, illustrations, animations, or visual representations depicting women shall be submitted, requested, or required in any content provided to or produced by Rasekh. Violation of this provision constitutes a material breach of this Agreement.' },
  { title: 'Prohibited Content', desc: 'The following is strictly prohibited: profanity or obscene language; adult, sexually explicit, or indecent material; gambling-related content; violence, harassment, or content promoting harm; and any content contrary to Islamic teachings. Rasekh\'s determination of non-compliance is final and binding.' },
  { title: 'Review & Termination', desc: 'All client content and project deliverables are subject to review at any stage. If non-compliant content is identified, the Client will be asked to revise it within a reasonable timeframe. Failure to comply gives Rasekh the right to suspend or terminate the project without liability or refund for completed work.' },
  { title: 'Client Liability', desc: 'The Client is solely responsible for ensuring all submitted content meets the standards set forth in this Agreement. The Client agrees to indemnify and hold Rasekh harmless from any claims, damages, or losses arising from a breach of these content standards. Violations may result in refusal of service or immediate termination.' },
]
// ─── Subcomponents ────────────────────────────────────────────────────────────

function CheckIcon() {
  return (
    <svg className="h-5 w-5 text-forest-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  )
}

function CourseCard({ course, variant }: { course: typeof BEGINNER_COURSES[0]; variant: 'beginner' | 'advanced' }) {
  const bg = variant === 'beginner' ? 'bg-beige-100' : 'bg-white'
  const tagColor = variant === 'beginner' ? 'bg-forest-100 text-forest-600' : 'bg-chocolate-400 text-white'

  return (
    <div className={`${bg} rounded-2xl border border-beige-300 shadow-sm overflow-hidden`}>
      {/* Header */}
      <div className="p-8 border-b border-beige-300">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-14 h-14 bg-forest-100 rounded-xl flex items-center justify-center shrink-0">
            {course.icon}
          </div>
          <div>
            <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full mb-1 ${tagColor}`}>{course.tag}</span>
            <h3 className="text-xl font-bold text-chocolate-700">{course.title}</h3>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left: who + help + outcomes */}
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-bold text-chocolate-700 uppercase tracking-wide mb-2">Who It&apos;s For</h4>
            <p className="text-sm text-chocolate-600 leading-relaxed">{course.whoFor}</p>
          </div>
          <div>
            <h4 className="text-sm font-bold text-chocolate-700 uppercase tracking-wide mb-2">How It Helps</h4>
            <p className="text-sm text-chocolate-600 leading-relaxed">{course.howHelps}</p>
          </div>
          <div>
            <h4 className="text-sm font-bold text-chocolate-700 uppercase tracking-wide mb-2">What You Can Achieve</h4>
            <ul className="space-y-2">
              {course.outcomes.map(o => (
                <li key={o} className="flex items-start gap-2 text-sm text-chocolate-700">
                  <CheckIcon />{o}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: roadmap */}
        <div>
          <h4 className="text-sm font-bold text-chocolate-700 uppercase tracking-wide mb-4">Course Roadmap</h4>
          <div className="relative">
            {course.roadmap.map((item, i) => (
              <div key={item.step} className="flex gap-4 mb-4 last:mb-0">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-forest-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {item.step}
                  </div>
                  {i < course.roadmap.length - 1 && <div className="w-0.5 h-full bg-forest-200 mt-1 mb-0 flex-1 min-h-4" />}
                </div>
                <div className="pb-4">
                  <p className="text-sm font-semibold text-chocolate-700">{item.title}</p>
                  <p className="text-xs text-chocolate-500 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer CTA */}
      <div className="px-8 pb-8">
        <a href={course.registerLink} target={course.registerLink.startsWith('http') ? '_blank' : undefined}
          rel={course.registerLink.startsWith('http') ? 'noopener noreferrer' : undefined}
          className="btn-primary inline-block bg-forest-600 hover:bg-forest-700 text-white font-medium px-8 py-3 rounded-lg transition">
          Register for {course.title}
        </a>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ServicesPage() {
  return (
    <>
      {/* Hero */}
<section
  className="section-padding px-6 md:px-12 h-screen text-white bg-cover bg-center bg-no-repeat relative"
  style={{ backgroundImage: "url('/images/services-hero.png')" }}
>
  <div className="absolute inset-0 bg-black/50" />
  <div className="relative max-w-4xl h-full mx-auto text-center flex flex-col justify-center">
    <span className="inline-block text-beige-300 px-4 py-1 rounded-full text-sm font-medium mb-6">
      What We Offer
    </span>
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

      {/* Beginner Courses */}
      <section id="beginner" className="section-padding px-6 md:px-12 bg-beige-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">Start Here</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Beginner Courses</h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">No prior experience required. These courses are designed to take complete beginners to confident practitioners.</p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="space-y-10">
            {BEGINNER_COURSES.map(c => <CourseCard key={c.title} course={c} variant="beginner" />)}
          </div>
        </div>
      </section>

      {/* Advanced Courses */}
      <section id="advanced" className="section-padding px-6 md:px-12 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-chocolate-400 text-white px-4 py-1 rounded-full text-sm font-medium mb-4">Level Up</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Advanced Courses</h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">For students who have completed a beginner course and are ready to go deeper into their field.</p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="space-y-10">
            {ADVANCED_COURSES.map(c => <CourseCard key={c.title} course={c} variant="advanced" />)}
          </div>
        </div>
      </section>

      {/* Web Dev Packages */}
      <section id="packages" className="section-padding px-6 md:px-12 bg-beige-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">For Businesses</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Web Development Services</h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">Need a website or web app built? Our team delivers clean, modern, and performant web solutions.</p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {PACKAGES.map(pkg => (
              <div key={pkg.name}
                className={`rounded-2xl p-8 flex flex-col shadow-sm border transition card-hover ${pkg.highlight ? 'bg-forest-600 text-white border-forest-500 scale-105' : 'bg-beige-100 border-beige-300 text-chocolate-700'}`}>
                {pkg.highlight && (
                  <span className="inline-block bg-beige-300 text-forest-700 text-xs font-bold px-3 py-1 rounded-full mb-4 self-start">Most Popular</span>
                )}
                <h3 className={`text-2xl font-bold mb-2 ${pkg.highlight ? 'text-white' : 'text-chocolate-700'}`}>{pkg.name}</h3>
                <p className={`text-3xl font-bold mb-4 ${pkg.highlight ? 'text-beige-300' : 'text-forest-600'}`}>{pkg.price}</p>
                <p className={`text-sm leading-relaxed mb-6 ${pkg.highlight ? 'text-beige-200' : 'text-chocolate-600'}`}>{pkg.desc}</p>
                <ul className="space-y-3 mb-8 flex-1">
                  {pkg.features.map(f => (
                    <li key={f} className={`flex items-start gap-2 text-sm ${pkg.highlight ? 'text-beige-100' : 'text-chocolate-700'}`}>
                      <svg className={`h-5 w-5 shrink-0 ${pkg.highlight ? 'text-beige-300' : 'text-forest-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <a href="https://forms.gle/8gumKCDentLnYvEUA"
                  className={`block text-center font-medium px-6 py-3 rounded-lg transition btn-primary ${pkg.highlight ? 'bg-white text-forest-700 hover:bg-beige-100' : 'bg-forest-600 text-white hover:bg-forest-700'}`}>
                  Get in Touch
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Policy */}
      <section className="section-padding px-6 md:px-12 bg-beige-100">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">Good to Know</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Our Services Policy</h2>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {POLICY_ITEMS.map(item => (
              <div key={item.title} className="bg-white rounded-xl p-6 shadow-sm border border-beige-300">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-forest-100 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                    <svg className="h-4 w-4 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-chocolate-700 mb-1">{item.title}</h4>
                    <p className="text-sm text-chocolate-600 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Register CTA */}
      <section id="contact-cta" className="section-padding px-6 md:px-12 bg-forest-800 text-white">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Start Your Journey?</h2>
          <p className="text-beige-200 text-lg mb-8 leading-relaxed">
            Join the girls who have already taken the first step. Pick a course, register, and we&apos;ll take care of the rest.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <a href="#beginner" className="btn-primary inline-block bg-forest-500 hover:bg-forest-600 text-white font-medium px-8 py-4 rounded-xl shadow-lg">
              Browse Courses
            </a>
            <Link href="/#contact" className="btn-primary inline-block bg-beige-500 hover:bg-beige-400 text-chocolate-700 font-medium px-8 py-4 rounded-xl shadow-lg">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}