'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <nav className="flex items-center justify-between px-6 py-3 md:px-12 bg-beige-500 shadow-md sticky top-0 z-50">
      {/* Logo */}
      <Link href="/" className="flex items-center space-x-3">
        <Image
          src="/images/image.png"
          alt="RASEKH.pk Logo"
          width={64}
          height={64}
          className="rounded-lg"
        />
        <span className="text-2xl font-bold text-chocolate-700">Rasekh</span>
      </Link>

      {/* Desktop nav */}
      <div className="space-x-8 hidden md:flex items-center">
        <Link href="/#home" className="font-medium hover:text-forest-600 transition text-chocolate-700">Home</Link>
        <Link href="/#courses" className="font-medium hover:text-forest-600 transition text-chocolate-700">Courses</Link>
        <Link href="/#about" className="font-medium hover:text-forest-600 transition text-chocolate-700">About</Link>
        <Link href="/services" className="font-medium hover:text-forest-600 transition text-chocolate-700">Services</Link>
        <Link href="/portfolio" className="font-medium hover:text-forest-600 transition text-chocolate-700">Portfolio</Link>
        <Link href="/newsletter" className="font-medium hover:text-forest-600 transition text-chocolate-700">Newsletter</Link>
        <Link href="/#contact" className="font-medium hover:text-forest-600 transition text-chocolate-700">Contact Us</Link>
        <Link
          href="/login"
          className="bg-forest-600 hover:bg-forest-700 text-white font-medium px-5 py-2 rounded-lg transition"
        >
          Login
        </Link>
      </div>

      {/* Mobile hamburger */}
      <button
        className="md:hidden text-chocolate-700 text-3xl focus:outline-none z-9999"
        aria-label="Toggle menu"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? '✕' : '☰'}
      </button>

      {/* Mobile menu overlay */}
      <div
        className={`fixed top-0 right-0 h-full w-64 bg-beige-500 shadow-lg transition-transform duration-300 ease-in-out md:hidden z-50 px-6 pt-20 space-y-6 ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <Link href="/#home" onClick={() => setMenuOpen(false)} className="block font-medium hover:text-forest-600 transition text-chocolate-700">Home</Link>
        <Link href="/#courses" onClick={() => setMenuOpen(false)} className="block font-medium hover:text-forest-600 transition text-chocolate-700">Courses</Link>
        <Link href="/#about" onClick={() => setMenuOpen(false)} className="block font-medium hover:text-forest-600 transition text-chocolate-700">About</Link>
        <Link href="/services" onClick={() => setMenuOpen(false)} className="block font-medium hover:text-forest-600 transition text-chocolate-700">Services</Link>
        <Link href="/newsletter" onClick={() => setMenuOpen(false)} className="block font-medium hover:text-forest-600 transition text-chocolate-700">Newsletter</Link>
        <Link href="/#contact" onClick={() => setMenuOpen(false)} className="block font-medium hover:text-forest-600 transition text-chocolate-700">Contact Us</Link>
        <Link
          href="/login"
          onClick={() => setMenuOpen(false)}
          className="block bg-forest-600 hover:bg-forest-700 text-white font-medium px-5 py-2 rounded-lg transition text-center"
        >
          Login
        </Link>
      </div>
    </nav>
  )
}