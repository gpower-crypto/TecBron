import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Badge } from "@/components/ui/badge";
import { ArrowUpRight } from "lucide-react";

const works = [
  {
    title: "L'Artiste",
    category: "Branding / E-commerce",
    year: "2023",
    image: "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&q=80&w=1200",
    color: "#E2D9D0"
  },
  {
    title: "Chronos",
    category: "Digital Platform",
    year: "2024",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=1200",
    color: "#D0D5E2"
  },
  {
    title: "Oasis",
    category: "Identity / Mobile",
    year: "2023",
    image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=1200",
    color: "#D0E2D4"
  },
  {
    title: "Vanguard",
    category: "Web Experience",
    year: "2024",
    image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=1200",
    color: "#E2D0D0"
  }
];

const FeaturedWorks = () => {
  return (
    <section className="py-32 bg-white">
      <div className="max-w-screen-2xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-20 gap-8">
          <div className="space-y-4">
            <Badge variant="outline" className="rounded-none border-black/10 uppercase tracking-[0.2em] font-bold text-[10px] px-3">
              Portfolio
            </Badge>
            <h2 className="text-5xl md:text-7xl font-serif tracking-tight">SELECTED WORK</h2>
          </div>
          <p className="text-neutral-500 max-w-sm font-light">
            A curated collection of projects where strategy meets craft to create meaningful impact.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-24">
          {works.map((work, index) => (
            <div key={index} className="group cursor-pointer">
              <div className="overflow-hidden relative mb-8">
                <AspectRatio ratio={4 / 5} className="overflow-hidden">
                  <div 
                    className="absolute inset-0 z-0 transition-transform duration-1000 group-hover:scale-105"
                    style={{ backgroundColor: work.color }}
                  />
                  <img
                    src={work.image}
                    alt={work.title}
                    className="object-cover w-full h-full mix-blend-multiply opacity-80 grayscale group-hover:grayscale-0 transition-all duration-1000"
                  />
                </AspectRatio>
                
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center">
                  <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center -rotate-45 group-hover:rotate-0 transition-transform duration-700">
                    <ArrowUpRight className="w-8 h-8 text-[#1A1A1A]" />
                  </div>
                </div>
              </div>
              
              <div className="flex justify-between items-start border-b border-black/5 pb-6">
                <div className="space-y-2">
                  <h3 className="text-3xl font-serif tracking-tight">{work.title}</h3>
                  <p className="text-sm uppercase tracking-widest text-neutral-400 font-bold">{work.category}</p>
                </div>
                <span className="text-sm font-serif italic text-neutral-400">{work.year}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-32 flex justify-center">
          <button className="group relative py-4 px-12 overflow-hidden">
            <span className="relative z-10 uppercase text-xs tracking-[0.3em] font-bold transition-colors duration-500 group-hover:text-white">
              View All Projects
            </span>
            <div className="absolute inset-0 bg-black translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
            <div className="absolute inset-0 border border-black" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default FeaturedWorks;
