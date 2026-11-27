import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { ScrollProgress } from "@/components/motion";
import { BackButton, ScrollTopButton } from "@/components/page-controls";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ScrollProgress />
      <Navbar />
      <main className="min-h-[70vh] pt-24">
        <div className="relative z-10 mx-auto max-w-6xl px-4">
          <BackButton />
        </div>
        {children}
      </main>
      <Footer />
      <ScrollTopButton />
    </>
  );
}
