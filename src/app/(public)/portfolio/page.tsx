'use client'
import { link } from 'fs'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'

// ─── Data ─────────────────────────────────────────────────────────────────────

const STUDENT_REVIEWS = [
  {
    name: 'Fatima Ubaid ur Rehman',
    course: 'Cyber Security',
    batch: 'Batch 1',
    text: "Honestly, the Rasekh course turned out to be such a game-changer for me! I didn't just study stuff — I actually learned to analyze and do things practically. She literally starts from zero and explains everything so clearly that you'll actually enjoy learning. Trust me, she'll open up a totally new path for you — both knowledge-wise and financially.",
  },
  {
    name: 'Laraib Khushnood',
    course: 'Web Development',
    batch: 'Batch 2',
    text: "This course is a great starting point for anyone interested in web development. It covers all the basics you need before starting to build your own projects. Once you learn the fundamentals, it's up to your effort to explore advanced topics. I would definitely recommend it to anyone starting out.",
  },
  {
    name: 'Khansa Khan',
    course: 'Programming',
    batch: 'Batch 1',
    text: 'Being a bio student, I always found computer-related stuff a bit of a mystery. This course changed that for me. In just 8 classes, I got a proper understanding of what programming is. I truly appreciate how the sessions were started with a Hadith or Quranic verse, which set a motivating and meaningful tone.',
  },
]

const CLIENT_REVIEWS = [
  {
    name: 'Muhammad Najam ul Islam',
    company: 'The Pickle Shop',
    text: "I got my website developed by Rasekh and I am 100% satisfied and happy with their services. They developed it perfectly like how it was designed on Figma, which was my main requirement. The communication was on point, I didn't have to explain to them anything more than once, and the delivery was right on time. I would recommend Rasekh to anyone willing to get their website developed. I'm sure their other services would be as good as their website development. 10/10.",
    rating: 5,
  },

  {
    name: 'Noor Fatima',
    company: 'Lumos Book Tours',
    text: "I hired them in first month of launching my business, and i had no clear vision in my head of what i want, i just gave them vague ideas, and content to be added, but the website they developed had me in awe, they did full research in my market and added everything accordingly, honestly I was really impressed and since then, they've been my go to person for anything related to my website, whenever i want any changes, want additions, have new content or new pages added, i just go to them, and they've never disappointed, my life's really been so much easier just because of them, as they're quick to respond, trustworthy, and very talented, their communication is brilliant&excl; 10/10 recommended if you want someone affordable, and reliable to build your website for you!!",
    rating: 5

  },
  {
    name: 'Fatima',
    company: 'Hunargah',
    text: 'Design and overall performance achi rhi hai website ki and aap n timely deliver bhi kr dia and jo bhi issues aye mujhay laptop mein run krnay mein even aik month baad bhi mein n jb msg kia aap n wo issue bhi resolve kr dia. Aik mah pehlay jb mein n aapko msg kia tha, tb mein bohat stress mein thi k mujh s project nhi ho rha aur ye k ainda kbhi coding s related Kuch nhi kroon gi, lakin aapkay project delivere krnay k baad, mein n aapki website aur Instagram visit kia aur mujhay pta nhi lakin Sirf aapki posts dekhnay s hi aik umeed mili hai k mein In Sha Allah within 2-3 months Aapka koi course zaroor join kroon gi. May Allah bless you with success and barakah in your life🌸',
    rating: 5,
  },
]

const PROJECTS = [
  {
    title: 'The Pickle Shop',
    category: 'Front-end Web App',
    desc: 'A custom website for a local pickle business, featuring a product gallery, contact form, and responsive design.',
    tags: ['HTML', 'Tailwind CSS', 'JavaScript'],
    image: '/images/pickle-shop.png',
    link: 'https://thepickleshop.store',
  },
  {
    title: 'Lumos Book Tour',
    category: 'Web Application',
    desc: 'A custom and responsive online book tour services platform for authors and readers, with booking and functionality.',
    tags: ['HTML', 'Tailwind CSS', 'JavaScript'],
    image: '/images/lumosbooktour.png',
    link: 'https://lumosbooktour.com',
  },
  {
    title: 'Hunargah',
    category: 'Full Stack Website',
    desc: 'An AI based comprehensive website to encourage education for underprivileged children in Pakistan, in Urdu and Punjabi.',
    tags: ['Next.js', 'Supabase', 'Groq AI'],
    image: '/images/hunargah.png',
    link: 'https://hunargah.vercel.app',
  },
]

const BRANDS = [
  // { name: 'Anhar', logo: '/images/anhar-logo.png' },
  { name: 'Hunargah', logo: '/images/hunargah-logo.png' },
  { name: 'The Pickle Shop', logo: '/images/pickleshop-logo.png' },
  { name: 'Lumos Book Tour', logo: '/images/lumos-logo.jpeg' },
]

const STATS = [
  { value: '50+', label: 'Students Trained' },
  { value: '5', label: 'Courses Offered' },
  { value: '5+', label: 'Batches Completed' },
  { value: '3+', label: 'Brands Partnered With' },
]

// ─── Subcomponents ─────────────────────────────────────────────────────────────

function StarRating({ count }: { count: number }) {
  return (
    <div className="flex gap-1 mb-3">
      {Array.from({ length: count }).map((_, i) => (
        <svg key={i} className="h-4 w-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  )
}

function StudentReviewCard({ name, course, batch, text }: typeof STUDENT_REVIEWS[0]) {
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <div className="bg-beige-100 p-8 rounded-2xl shadow-sm border border-beige-300 card-hover flex flex-col h-full">
      <div className="flex items-center mb-6">
        <div className="w-12 h-12 bg-forest-100 rounded-full flex items-center justify-center mr-4 shrink-0">
          <span className="text-forest-600 font-bold">{initials}</span>
        </div>
        <div>
          <h4 className="font-semibold text-chocolate-700">{name}</h4>
          <p className="text-xs text-chocolate-500">{course} · {batch}</p>
        </div>
      </div>
      <div className="flex mb-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <svg key={i} className="h-4 w-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
      </div>
      <p className="text-sm text-chocolate-700 leading-relaxed flex-1">&ldquo;{text}&rdquo;</p>
    </div>
  )
}

function ClientReviewCard({ name, company, text, rating }: typeof CLIENT_REVIEWS[0]) {
  const [expanded, setExpanded] = useState(false)
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm border border-beige-300 card-hover flex flex-col">
      <StarRating count={rating} />
      <div className={`text-sm text-chocolate-700 leading-relaxed mb-2 overflow-hidden transition-all duration-300 ${expanded ? '' : 'max-h-24'}`}>
        &ldquo;{text}&rdquo;
      </div>
      <button
        className="text-forest-600 font-semibold text-sm hover:underline text-left mb-4"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? 'See Less' : 'See More'}
      </button>
      <div className="flex items-center gap-3 border-t border-beige-300 pt-5 mt-auto">
        <div className="w-10 h-10 bg-forest-600 rounded-full flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-sm">{initials}</span>
        </div>
        <div>
          <p className="font-semibold text-chocolate-700 text-sm">{name}</p>
          <p className="text-xs text-chocolate-500">{company}</p>
        </div>
      </div>
    </div>
  )
}

function ProjectCard({ title, category, desc, tags, image, link }: typeof PROJECTS[0]) {
  return (
    <a 
      href={link} 
      target="_blank" 
      rel="noopener noreferrer"
      className="block"
    >
      <div className="bg-beige-100 rounded-2xl overflow-hidden shadow-sm border border-beige-300 card-hover flex flex-col">
        
        <div className="relative h-48 w-full">
          <Image
            src={image}
            alt={title}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        <div className="p-6 flex flex-col flex-1">
          <span className="text-xs font-semibold text-forest-600 uppercase tracking-wide mb-1">{category}</span>
          <h3 className="text-lg font-bold text-chocolate-700 mb-2">{title}</h3>
          <p className="text-sm text-chocolate-600 leading-relaxed mb-4 flex-1">{desc}</p>

          <div className="flex flex-wrap gap-2">
            {tags.map(tag => (
              <span key={tag} className="bg-forest-100 text-forest-700 text-xs font-medium px-3 py-1 rounded-full">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </a>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PortfolioPage() {
  return (
    <>
      {/* Hero */}
      <section className="section-padding px-6 h-screen md:px-12 bg-forest-900 text-white" style={{ backgroundImage: "url('/images/portfolio-hero.png')", backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }}>
        <div className="max-w-4xl mx-auto mt-[4%] text-center">
          <span className="inline-block bg-forest-700 text-beige-300 px-4 py-1 rounded-full text-sm font-medium mb-6">Our Legacy</span>
          <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
            Every Student is <span className="text-beige-300">Proof of What&apos;s Possible</span>
          </h1>
          <p className="text-lg md:text-xl text-beige-200 leading-relaxed max-w-3xl mx-auto">
            From girls who had said "but  I don't even know what coding actually means" to building full websites, building their own AI bots, and protecting the girls around them from cyber harassment, this is what Rasekh has made possible. And the small businesses that had the vision but not the right path. This is just the beginning.
          </p>
        </div>

        {/* Stats */}
        <div className="max-w-4xl mx-auto mt-16 grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map(stat => (
            <div key={stat.label} className="text-center">
              <p className="text-4xl font-bold text-beige-300 mb-1">{stat.value}</p>
              <p className="text-beige-400 text-sm">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Student Reviews */}
      <section className="section-padding px-6 md:px-12 bg-beige-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">From Our Students</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Student Reviews</h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">Real words from real girls who showed up, put in the work, and changed their trajectory.</p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {STUDENT_REVIEWS.map(r => (
              <StudentReviewCard key={r.name} {...r} />
            ))}
          </div>
        </div>
      </section>

      {/* Client Reviews */}
      <section className="section-padding px-6 md:px-12 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">From Our Clients</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Client Reviews</h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">What businesses say about working with us on their web development projects.</p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CLIENT_REVIEWS.map(r => (
              <ClientReviewCard key={r.name} {...r} />
            ))}
          </div>
        </div>
      </section>

      {/* Projects */}
   <section className="section-padding px-6 md:px-12 bg-beige-200">
  <div className="max-w-6xl mx-auto">
    <div className="text-center mb-16">
      <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">What We&apos;ve Built</span>
      <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Our Projects</h2>
      <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">A selection of work delivered for clients and built by our talented team.</p>
      <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {PROJECTS.map(p => (
        <ProjectCard key={p.title} {...p} />
      ))}
    </div>
    <p className="text-center text-sm text-chocolate-500 mt-8">
      Want to see what we can build for you?{' '}
      <Link href="/#contact" className="text-forest-600 hover:underline font-medium">Get in touch</Link>
    </p>
  </div>
</section>

      {/* Brands */}
      <section className="section-padding px-6 md:px-12 bg-beige-100">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">Trusted By</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">Brands We&apos;ve Worked With</h2>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>

          {/* Placeholder brand logos */}
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16">
         {BRANDS.map(brand => (
  <div
    key={brand.name}
    className="w-32 h-32 relative rounded-xl flex items-center justify-center p-3 opacity-100 hover:opacity-80 transition"
  >
    <Image
      src={brand.logo}
      alt={brand.name}
      fill
      sizes="128px"
      className="object-contain"
    />
  </div>
))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-padding px-6 md:px-12 bg-forest-800 text-white">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Want to Be Part of the Story?</h2>
          <p className="text-beige-200 text-lg mb-8 leading-relaxed">
            Whether you&apos;re here to learn or to get something built — there&apos;s a place for you at Rasekh.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link href="/#courses"
              className="btn-primary inline-block bg-forest-500 hover:bg-forest-600 text-white font-medium px-8 py-4 rounded-xl shadow-lg">
              View Our Courses
            </Link>
            <Link href="/#contact"
              className="btn-primary inline-block bg-beige-500 hover:bg-beige-400 text-chocolate-700 font-medium px-8 py-4 rounded-xl shadow-lg">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}