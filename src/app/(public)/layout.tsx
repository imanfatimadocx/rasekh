import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { Analytics } from "@vercel/analytics/next"

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  )
}