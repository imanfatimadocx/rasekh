"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ClientLeadModal from "@/components/ClientLeadModal";

// ─── Data ─────────────────────────────────────────────────────────────────────

const CLIENT_REVIEWS = [
  {
    name: "Muhammad Najam ul Islam",
    company: "The Pickle Shop",
    text: "I got my website developed by Rasekh and I am 100% satisfied and happy with their services. They developed it perfectly like how it was designed on Figma, which was my main requirement. The communication was on point, I didn't have to explain to them anything more than once, and the delivery was right on time. I would recommend Rasekh to anyone willing to get their website developed. I'm sure their other services would be as good as their website development. 10/10.",
    rating: 5,
  },
  {
    name: "Zainab Haroon",
    company: "Zameen Par",
    text: "Rasekh does not play about fetching the best solutions out there. They developed the website for Zameen Per with great efficiency and detail. We had Iman as our very first workshop host as well; she picked up the details from our meetings about the program agenda and incorporated them effortlessly. Any additions or changes throughout the process were efficiently dealt with. Rasekh has been a truly reliable partner, thorough in their research, swift in their assistance, an excellent service provider, and a great friend throughout!",
    rating: 5,
  },
  {
    name: "Imtiaz Ahmad",
    company: "Pride of Pakistan",
    text: "An Outstanding Website Transformation – Highly Recommended. Rasekh has done an exceptional job of completely rebuilding the Pride of Pakistan website, www.prideofpakistan.com transforming it into a modern, professional and user-friendly platform while carefully preserving everything we had developed over the years. As someone who does not have an extensive technical background, what impressed me most was Rasekh's patience, professionalism and willingness to explain every stage of the process in a clear and understandable manner. They listened carefully to my requirements, paid exceptional attention to detail and ensured that even the smallest preferences, including the precise colour scheme and overall appearance, were implemented exactly as requested.The finished website www.prideofpakistan.com looks fantastic. It is clean, modern, easy to navigate and works beautifully across mobile phones, tablets and computers. Equally importantly, I now have the confidence and ability to manage and update the website myself.One of the biggest challenges was transferring our website hosting, domain and email services after more than 25 years with our previous provider. Rasekh managed the entire transition professionally and efficiently, ensuring that our valuable content and yearsof hard work were preserved.Throughout the project, Rasekh demonstrated excellent technical expertise, reliability, dedication and a genuine commitment to customer satisfaction.I am extremely pleased with the final result and would wholeheartedly recommend Rasekh to anyone looking for a professional, trustworthy and highly capable web developer. It has been an absolute pleasure working with them.",
    rating: 5,
  },
];

const PROJECTS = [
  {
    title: "The Pickle Shop",
    category: "Front-end Web App",
    desc: "A custom website for a local pickle business, featuring a product gallery, contact form, and responsive design.",
    tags: ["HTML", "Tailwind CSS", "JavaScript"],
    image: "/images/pickle-shop.png",
    link: "https://thepickleshop.store",
  },
  {
    title: "Zameen Par",
    category: "Web Application",
    desc: "An anti-brainrot community event website for slow-living workshops and floor-sitting circles, all editable from an admin panel.",
    tags: ["Tailwind CSS", "JavaScript", "Supabase"],
    image: "/images/zameen-par.png",
    link: "https://zameen-par.netlify.app",
  },
  {
    title: "Pride of Pakistan",
    category: "Full Stack Website",
    desc: "A full rebuild of prideofpakistan.com, celebrating notable Pakistanis worldwide. Includes a Who Is Who directory, business and product listings, member accounts, a discussion forum, Pride TV and a complete admin panel, plus a hosting, domain and email migration.",
    tags: ["Next.js", "MySQL", "Prisma", "Tailwind CSS"],
    image: "/images/prideofpakistan.png",
    link: "https://prideofpakistan.com",
  },
];

const BRANDS = [
  // { name: 'Anhar', logo: '/images/anhar-logo.png' },
  { name: "Pride of Pakistan", logo: "/images/logo-forest.png" },
  { name: "The Pickle Shop", logo: "/images/pickleshop-logo.png" },
  { name: "Zameen Par", logo: "/images/logo.jpeg" },
];

const STATS = [
  { value: "100+", label: "Students Trained" },
  { value: "6", label: "Courses Offered" },
  { value: "10", label: "Batches Completed" },
  { value: "5+", label: "Brands Partnered With" },
];

// ─── Review Modal ──────────────────────────────────────────────────────────────

type ReviewModalProps = {
  name: string;
  company: string;
  text: string;
  rating: number;
  onClose: () => void;
};

function ReviewModal({
  name,
  company,
  text,
  rating,
  onClose,
}: ReviewModalProps) {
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
          <div className="flex gap-1 mb-5">
            {Array.from({ length: rating }).map((_, i) => (
              <svg
                key={i}
                className="h-4 w-4 text-yellow-400"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
        </div>

        {/* Scrollable text */}
        <div className="px-8 overflow-y-auto flex-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-beige-100 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-forest-300 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-forest-500">
          <p className="text-chocolate-700 text-sm leading-relaxed">
            &ldquo;{text}&rdquo;
          </p>
        </div>

        {/* Fixed footer */}
        <div className="px-8 pb-8 pt-5 shrink-0">
          <div className="flex items-center gap-3 border-t border-beige-200 pt-5">
            <div className="w-10 h-10 bg-forest-600 rounded-full flex items-center justify-center shrink-0">
              <span className="text-white font-bold text-sm">{initials}</span>
            </div>
            <div>
              <p className="font-semibold text-chocolate-700 text-sm">{name}</p>
              <p className="text-xs text-chocolate-500">{company}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Subcomponents ─────────────────────────────────────────────────────────────

function StarRating({ count }: { count: number }) {
  return (
    <div className="flex gap-1 mb-3">
      {Array.from({ length: count }).map((_, i) => (
        <svg
          key={i}
          className="h-4 w-4 text-yellow-400"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

function ClientReviewCard({
  name,
  company,
  text,
  rating,
  onReadMore,
}: (typeof CLIENT_REVIEWS)[0] & { onReadMore: () => void }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const isLong = text.length > 180;
  const preview = isLong ? text.slice(0, 180).trimEnd() + "…" : text;

  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm border border-beige-300 card-hover flex flex-col">
      <StarRating count={rating} />
      <p className="text-sm text-chocolate-700 leading-relaxed mb-2">
        &ldquo;{preview}&rdquo;
      </p>
      {isLong && (
        <button
          className="text-forest-600 font-semibold text-sm hover:underline text-left mb-4"
          onClick={onReadMore}
        >
          See More
        </button>
      )}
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
  );
}

function ProjectCard({
  title,
  category,
  desc,
  tags,
  image,
  link,
}: (typeof PROJECTS)[0]) {
  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className="block">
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
          <span className="text-xs font-semibold text-forest-600 uppercase tracking-wide mb-1">
            {category}
          </span>
          <h3 className="text-lg font-bold text-chocolate-700 mb-2">{title}</h3>
          <p className="text-sm text-chocolate-600 leading-relaxed mb-4 flex-1 line-clamp-3">
            {desc}
          </p>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="bg-forest-100 text-forest-700 text-xs font-medium px-3 py-1 rounded-full"
              >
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

export default function PortfolioClient() {
  const [activeReview, setActiveReview] = useState<
    (typeof CLIENT_REVIEWS)[0] | null
  >(null);
  const [leadModalOpen, setLeadModalOpen] = useState(false);

  return (
    <>
      {activeReview && (
        <ReviewModal {...activeReview} onClose={() => setActiveReview(null)} />
      )}
      {leadModalOpen && (
        <ClientLeadModal onClose={() => setLeadModalOpen(false)} />
      )}

      {/* Hero */}
      <section
        className="section-padding px-6 h-screen md:px-12 bg-forest-900 text-white"
        style={{
          backgroundImage: "url('/images/portfolio-hero.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="max-w-4xl mx-auto mt-[4%] text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
            Every Student is{" "}
            <span className="text-beige-300">
              Proof of What&apos;s Possible
            </span>
          </h1>
          <p className="text-lg md:text-xl text-beige-200 leading-relaxed max-w-3xl mx-auto">
            From girls who had said &quot;but I don&apos;t even know what coding
            actually means&quot; to building full websites, building their own
            AI bots, and protecting the girls around them from cyber harassment,
            this is what Rasekh has made possible. And the small businesses that
            had the vision but not the right path. This is just the beginning.
          </p>
        </div>

        {/* Stats */}
        <div className="max-w-4xl mx-auto mt-16 grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-4xl font-bold text-beige-300 mb-1">
                {stat.value}
              </p>
              <p className="text-beige-400 text-sm">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Client Reviews */}
      <section className="section-padding px-6 md:px-12 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">
              Client Reviews
            </h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">
              What businesses say about working with us on their web development
              projects.
            </p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {CLIENT_REVIEWS.map((r) => (
              <ClientReviewCard
                key={r.name}
                {...r}
                onReadMore={() => setActiveReview(r)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Projects */}
      <section className="section-padding px-6 md:px-12 bg-beige-200">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">
              What We&apos;ve Built
            </span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">
              Our Projects
            </h2>
            <p className="text-lg text-chocolate-600 max-w-2xl mx-auto">
              A selection of work delivered for clients and built by our
              talented team.
            </p>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {PROJECTS.map((p) => (
              <ProjectCard key={p.title} {...p} />
            ))}
          </div>
          <p className="text-center text-sm text-chocolate-500 mt-8">
            Want to see what we can build for you?{" "}
            <button
              onClick={() => setLeadModalOpen(true)}
              className="text-forest-600 hover:underline font-medium"
            >
              Get in touch
            </button>
          </p>
        </div>
      </section>

      {/* Brands */}
      <section className="section-padding px-6 md:px-12 bg-beige-100">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block bg-forest-100 text-forest-600 px-4 py-1 rounded-full text-sm font-medium mb-4">
              Trusted By
            </span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-chocolate-700">
              Brands We&apos;ve Worked With
            </h2>
            <div className="w-24 h-1 bg-forest-500 mx-auto mt-4" />
          </div>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16">
            {BRANDS.map((brand) => (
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
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Want to Be Part of the Story?
          </h2>
          <p className="text-beige-200 text-lg mb-8 leading-relaxed">
            Whether you&apos;re here to learn or to get something built -
            there&apos;s a place for you at Rasekh.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              href="/#courses"
              className="btn-primary inline-block bg-forest-500 hover:bg-forest-600 text-white font-medium px-8 py-4 rounded-xl shadow-lg"
            >
              View Our Courses
            </Link>
            <button
              onClick={() => setLeadModalOpen(true)}
              className="btn-primary bg-beige-500 hover:bg-beige-400 text-chocolate-700 font-medium px-8 py-4 rounded-xl shadow-lg"
            >
              Get in Touch
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
