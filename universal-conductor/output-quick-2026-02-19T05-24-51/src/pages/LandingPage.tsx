import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 font-sans antialiased text-zinc-900 dark:text-zinc-50">
      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-zinc-950/50 to-zinc-950 z-10" />
          <img 
            src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop" 
            alt="Minimalist workspace" 
            className="w-full h-full object-cover grayscale opacity-80"
          />
        </div>
        
        <div className="relative z-20 max-w-4xl px-6 text-center">
          <h1 className="text-5xl md:text-8xl font-black tracking-tighter mb-6 uppercase italic">
            Design <span className="text-blue-600">Reimagined</span>
          </h1>
          <p className="text-lg md:text-2xl text-zinc-300 max-w-2xl mx-auto font-light leading-relaxed">
            Crafting digital experiences that transcend the ordinary. We build for the future of the web.
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <main>
        <section className="py-24 px-6 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="space-y-4">
            <h3 className="text-xl font-bold uppercase tracking-widest">Innovation</h3>
            <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Pushing boundaries with cutting-edge technology and avant-garde design principles.
            </p>
          </div>
          <div className="space-y-4">
            <h3 className="text-xl font-bold uppercase tracking-widest">Precision</h3>
            <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Every pixel, every interaction, meticulously crafted for peak performance and beauty.
            </p>
          </div>
          <div className="space-y-4">
            <h3 className="text-xl font-bold uppercase tracking-widest">Legacy</h3>
            <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Building enduring digital assets that stand the test of time and evolving trends.
            </p>
          </div>
        </section>

        {/* The requested Email Form Section */}
        <ContactSection />
      </main>

      <Footer />
    </div>
  );
}
