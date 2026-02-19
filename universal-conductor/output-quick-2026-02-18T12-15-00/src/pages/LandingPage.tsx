import { ContactForm } from "@/components/ContactForm";
import { Footer } from "@/components/Footer";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 selection:bg-blue-500 selection:text-white">
      {/* Hero Section */}
      <header className="relative h-[70vh] flex items-center justify-center overflow-hidden border-b border-zinc-900">
        <div className="absolute inset-0 z-0 opacity-20">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#3b82f6,transparent_70%)]" />
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-50 brightness-100 contrast-150" />
        </div>
        
        <div className="container relative z-10 px-4 text-center space-y-8">
          <div className="inline-block px-3 py-1 text-[10px] font-mono tracking-[0.3em] uppercase border border-blue-500/30 text-blue-400 bg-blue-500/5 backdrop-blur-sm mb-4">
            Next Gen Digital Agency
          </div>
          <h1 className="text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter uppercase italic leading-none">
            Architects of <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-600">Digital Flow.</span>
          </h1>
          <p className="max-w-2xl mx-auto text-zinc-400 text-lg md:text-xl font-light">
            We craft high-performance digital experiences that bridge the gap between human intuition and machine precision.
          </p>
        </div>
      </header>

      {/* Content Section */}
      <section className="py-24 container px-4 mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {[
            { title: "Strategy", desc: "Deep market analysis and positioning to ensure your brand stands out in the noise." },
            { title: "Design", desc: "Brutal minimalism meets high-impact motion. We design for the future." },
            { title: "Engineering", desc: "Robust, scalable, and lightning-fast codebases built with the latest stack." }
          ].map((item, i) => (
            <div key={i} className="group p-8 border border-zinc-900 hover:border-blue-500/50 transition-all duration-500 bg-zinc-900/50 backdrop-blur-sm">
              <span className="text-blue-500 font-mono text-sm mb-4 block italic">0{i + 1} //</span>
              <h3 className="text-2xl font-bold uppercase tracking-tight mb-4 group-hover:text-blue-400 transition-colors">{item.title}</h3>
              <p className="text-zinc-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* The Requested Section */}
      <ContactForm />

      <Footer />
    </div>
  );
}
