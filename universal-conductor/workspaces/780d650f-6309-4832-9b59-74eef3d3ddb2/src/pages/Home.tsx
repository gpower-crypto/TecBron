import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import FeaturedWorks from "@/components/FeaturedWorks";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";

const Home = () => {
  return (
    <div className="min-h-screen bg-[#FBFBF9] text-[#1A1A1A] font-sans selection:bg-[#BC5434] selection:text-white">
      <Navbar />
      
      <main>
        <Hero />
        
        {/* Expertise Section */}
        <section className="py-32 border-y border-black/5">
          <div className="max-w-screen-2xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
              <div className="lg:col-span-4">
                <Badge variant="outline" className="rounded-none border-black/10 uppercase tracking-[0.2em] font-bold text-[10px] px-3 mb-8">
                  Expertise
                </Badge>
                <h2 className="text-4xl md:text-5xl font-serif leading-tight">WE SOLVE PROBLEMS <br /> THROUGH DESIGN.</h2>
              </div>
              
              <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-12">
                {[
                  {
                    title: "Brand Strategy",
                    desc: "Defining your purpose and positioning in a crowded marketplace."
                  },
                  {
                    title: "Visual Identity",
                    desc: "Crafting iconic visual systems that communicate your brand's essence."
                  },
                  {
                    title: "Digital Design",
                    desc: "Creating immersive web and mobile experiences with a focus on usability."
                  },
                  {
                    title: "Development",
                    desc: "Building robust, scalable, and high-performance digital products."
                  }
                ].map((item, i) => (
                  <div key={i} className="space-y-4 group">
                    <div className="w-12 h-[1px] bg-black/20 group-hover:w-24 group-hover:bg-[#BC5434] transition-all duration-500" />
                    <h3 className="text-xl font-bold uppercase tracking-widest">{item.title}</h3>
                    <p className="text-neutral-500 font-light leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <FeaturedWorks />

        {/* Philosophy Section */}
        <section className="py-40 bg-[#1A1A1A] text-white overflow-hidden relative">
          <div className="absolute top-0 right-0 w-full h-full opacity-10 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[30vw] font-serif italic whitespace-nowrap select-none">
              Aesthetic. Studio.
            </div>
          </div>
          
          <div className="max-w-screen-xl mx-auto px-6 relative z-10 text-center space-y-12">
            <p className="text-[#BC5434] uppercase tracking-[0.4em] text-sm font-bold">Our Philosophy</p>
            <blockquote className="text-4xl md:text-7xl font-serif leading-tight text-balance">
              "Design is not just what it looks like and feels like. <br />
              Design is how it <span className="italic text-[#BC5434]">works</span>."
            </blockquote>
            <p className="text-neutral-400 font-light text-xl">— Steve Jobs</p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Home;
