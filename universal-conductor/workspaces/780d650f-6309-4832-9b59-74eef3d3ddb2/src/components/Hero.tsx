import { Button } from "@/components/ui/button";
import { ArrowDownRight } from "lucide-react";

const Hero = () => {
  return (
    <section className="relative pt-40 pb-20 md:pt-60 md:pb-40 overflow-hidden">
      <div className="max-w-screen-2xl mx-auto px-6">
        <div className="relative z-10">
          <div className="flex flex-col gap-8 max-w-5xl">
            <div className="overflow-hidden">
              <span className="inline-block text-xs md:text-sm uppercase tracking-[0.3em] font-bold text-[#BC5434] animate-in fade-in slide-in-from-bottom-4 duration-700">
                Independent Design & Strategy Studio
              </span>
            </div>
            
            <h1 className="text-6xl md:text-[9rem] font-serif leading-[0.85] tracking-tighter animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100">
              CRAFTING <br />
              <span className="italic text-[#BC5434]">LEGACIES</span> <br />
              IN DIGITAL.
            </h1>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-12 mt-12 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300">
              <p className="text-xl md:text-2xl text-neutral-500 max-w-xl font-light leading-relaxed">
                We partner with ambitious brands to create timeless digital experiences that define categories and inspire action.
              </p>
              
              <div className="flex flex-col gap-4">
                <Button variant="outline" className="group border-black/10 hover:border-[#BC5434] hover:bg-transparent rounded-none h-16 px-8 flex items-center gap-4 transition-all duration-500">
                  <span className="uppercase text-xs tracking-widest font-bold">Explore Our Work</span>
                  <div className="w-8 h-8 rounded-full bg-[#1A1A1A] group-hover:bg-[#BC5434] flex items-center justify-center text-white transition-colors duration-500">
                    <ArrowDownRight className="w-4 h-4" />
                  </div>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-1/2 right-0 -translate-y-1/2 w-1/3 h-2/3 bg-neutral-100/50 -z-10 blur-3xl rounded-full opacity-50" />
        <div className="absolute top-20 left-1/4 w-64 h-64 border border-black/5 rounded-full -z-10 animate-pulse" />
      </div>
    </section>
  );
};

export default Hero;
