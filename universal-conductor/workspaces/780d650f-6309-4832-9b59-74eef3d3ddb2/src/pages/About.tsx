import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { AspectRatio } from "@/components/ui/aspect-ratio";

const About = () => {
  return (
    <div className="min-h-screen bg-[#FBFBF9] text-[#1A1A1A] font-sans selection:bg-[#BC5434] selection:text-white">
      <Navbar />
      
      <main className="pt-40">
        <section className="max-w-screen-2xl mx-auto px-6 pb-32">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-end mb-32">
            <div className="lg:col-span-8 space-y-8">
              <Badge variant="outline" className="rounded-none border-black/10 uppercase tracking-[0.2em] font-bold text-[10px] px-3">
                The Studio
              </Badge>
              <h1 className="text-6xl md:text-9xl font-serif leading-[0.85] tracking-tighter">
                WE ARE <br />
                <span className="italic">AESTHETIC.</span>
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-xl md:text-2xl text-neutral-500 font-light leading-relaxed">
                A boutique design studio based in Zurich, working globally with people who value quality and character.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <AspectRatio ratio={16 / 9} className="bg-neutral-200 overflow-hidden group">
              <img 
                src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1600" 
                alt="Studio Space" 
                className="object-cover w-full h-full grayscale group-hover:grayscale-0 transition-all duration-1000"
              />
            </AspectRatio>
            <div className="flex flex-col justify-center space-y-8 p-8 md:p-16 bg-white border border-black/5">
              <h2 className="text-3xl font-serif italic">Our Mission</h2>
              <p className="text-neutral-600 font-light leading-relaxed text-lg">
                We believe that great design is a competitive advantage. It's the silent ambassador of your brand, the bridge between your product and your audience. Our mission is to build that bridge with precision and beauty.
              </p>
              <div className="pt-4">
                <div className="text-xs uppercase tracking-widest font-bold mb-2">Founded</div>
                <div className="text-4xl font-serif">2018</div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-32 bg-white border-y border-black/5">
          <div className="max-w-screen-2xl mx-auto px-6">
            <div className="flex flex-col md:flex-row justify-between mb-20 gap-8">
              <h2 className="text-5xl font-serif tracking-tight">OUR VALUES</h2>
              <p className="text-neutral-500 max-w-sm font-light">
                The principles that guide our process and define our output.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
              {[
                {
                  title: "Simplicity",
                  desc: "We strip away the noise to reveal the essence. Clarity over complexity, always."
                },
                {
                  title: "Craftsmanship",
                  desc: "We obsess over the details that others miss. Every pixel, every word, every interaction matters."
                },
                {
                  title: "Innovation",
                  desc: "We respect tradition but challenge the status quo. We're always looking for a better way."
                }
              ].map((value, i) => (
                <div key={i} className="space-y-6">
                  <span className="text-6xl font-serif text-[#BC5434]/20">0{i + 1}</span>
                  <h3 className="text-2xl font-bold uppercase tracking-widest">{value.title}</h3>
                  <p className="text-neutral-500 font-light leading-relaxed">
                    {value.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;
