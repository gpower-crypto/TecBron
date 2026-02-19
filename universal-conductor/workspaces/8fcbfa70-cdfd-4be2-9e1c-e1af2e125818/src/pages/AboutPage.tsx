import { Link } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import EmailFormSection from "@/components/EmailFormSection";
import { WorkWithUsSheet } from '@/components/WorkWithUsSheet'; // Import WorkWithUsSheet

const team = [
  {
    name: "Elias Thorne",
    role: "The Architect",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&h=200&auto=format&fit=crop",
    bio: "Obsessed with the intersection of brutalist architecture and digital interfaces."
  },
  {
    name: "Serafina Vance",
    role: "The Alchemist",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&h=200&auto=format&fit=crop",
    bio: "Translating complex data into emotive visual experiences through color and motion."
  },
  {
    name: "Julian Kael",
    role: "The Chronicler",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&h=200&auto=format&fit=crop",
    bio: "Ensuring every pixel tells a story that resonates across generations."
  }
];

const timeline = [
  { year: "2018", event: "The Spark", desc: "Founded in a basement filled with vintage synthesizers and CRT monitors." },
  { year: "2020", event: "The Shift", desc: "Pivoted to focus on high-fidelity digital artifacts." },
  { year: "2023", event: "The Horizon", desc: "Expanding our reach into the decentralized web." }
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#fdfcf0] text-[#1a1a1a] selection:bg-[#f97316] selection:text-white overflow-x-hidden font-sans">
      {/* Noise Overlay */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-50 bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>

      {/* Navigation */}
      <nav className="sticky top-0 z-40 bg-[#fdfcf0]/80 backdrop-blur-md border-b border-[#1a1a1a]/10 px-6 py-4 flex justify-between items-center">
        <Link to="/" className="text-2xl font-black tracking-tighter uppercase italic">
          Aether<span className="text-[#f97316]">&</span>Echo
        </Link>
        <div className="flex gap-8 items-center">
          <Link to="/" className="text-sm font-bold uppercase tracking-widest hover:text-[#f97316] transition-colors">Home</Link>
          {/* Replace Button with WorkWithUsSheet */}
          <WorkWithUsSheet />
        </div>
      </nav>

      <main>
        {/* Hero Section */}
        <section className="relative px-6 pt-24 pb-32 md:pt-40 md:pb-48 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-8">
              <Badge className="bg-[#f97316] hover:bg-[#f97316] text-white rounded-none px-4 py-1 mb-6 uppercase tracking-[0.2em] font-bold">
                About Us
              </Badge>
              <h1 className="text-6xl md:text-9xl font-serif font-black leading-[0.85] tracking-tighter uppercase italic">
                Crafting <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1a1a1a] via-[#f97316] to-[#1a1a1a]">Digital</span> <br />
                Artifacts.
              </h1>
            </div>
            <div className="md:col-span-4 flex flex-col justify-end">
              <p className="text-xl md:text-2xl font-medium leading-tight border-l-4 border-[#1a1a1a] pl-6 py-2">
                We are a creative studio operating at the edge of nostalgia and the future.
              </p>
            </div>
          </div>
        </section>

        {/* Image Split Section */}
        <section className="bg-[#064e3b] py-24 text-[#fdfcf0] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-[#f97316] opacity-10 skew-x-12 translate-x-20"></div>
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div className="relative group">
              <div className="absolute -inset-4 border-2 border-[#f97316] translate-x-2 translate-y-2 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform"></div>
              <img 
                src="https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1200&auto=format&fit=crop" 
                alt="Our Studio" 
                className="relative grayscale hover:grayscale-0 transition-all duration-700 object-cover aspect-[4/5]"
              />
            </div>
            <div>
              <h2 className="text-4xl md:text-6xl font-serif italic font-bold mb-8 leading-none">
                The philosophy of <span className="text-[#f97316]">Intentional</span> Design.
              </h2>
              <div className="space-y-6 text-lg opacity-90 leading-relaxed">
                <p>
                  In a world of disposable interfaces and fleeting trends, we build for longevity. Our process is rooted in the "Slow Digital" movement—where every interaction is considered, and every pixel serves a purpose.
                </p>
                <p>
                  We don't just build websites; we curate digital environments that feel alive, textured, and human. Our tools are modern, but our soul is analog.
                </p>
                <div className="pt-4">
                  <Button className="bg-[#f97316] text-white rounded-none px-8 py-6 text-lg font-bold uppercase tracking-widest hover:bg-[#fdfcf0] hover:text-[#1a1a1a] transition-all">
                    Read Our Manifesto
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Timeline Section */}
        <section className="py-32 px-6 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-baseline mb-20">
            <h2 className="text-5xl font-black uppercase tracking-tighter italic">Our Evolution</h2>
            <p className="text-sm font-mono uppercase tracking-[0.3em] opacity-50 mt-4 md:mt-0">Est. 2018 — ∞</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {timeline.map((item, index) => (
              <div key={index} className="group border-t-2 border-[#1a1a1a] pt-8 hover:border-[#f97316] transition-colors">
                <span className="text-6xl font-serif font-black text-[#f97316]/20 group-hover:text-[#f97316] transition-colors">
                  {item.year}
                </span>
                <h3 className="text-2xl font-bold uppercase mt-4 mb-2">{item.event}</h3>
                <p className="text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Team Section */}
        <section className="bg-[#1a1a1a] text-[#fdfcf0] py-32 px-6 overflow-hidden">
          <div className="max-w-7xl mx-auto">
            <div className="mb-24 text-center">
              <h2 className="text-6xl md:text-8xl font-serif italic font-black uppercase leading-none">
                The <span className="text-[#f97316]">Visionaries</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
              {team.map((member, index) => (
                <div key={index} className="flex flex-col items-center text-center group">
                  <div className="relative mb-8">
                    <div className="absolute inset-0 bg-[#f97316] rounded-full scale-0 group-hover:scale-105 transition-transform duration-500"></div>
                    <Avatar className="w-48 h-48 border-4 border-[#fdfcf0] relative z-10 transition-transform duration-500 group-hover:-translate-y-2">
                      <AvatarImage src={member.image} alt={member.name} className="object-cover w-full h-full" />
                      <AvatarFallback className="bg-[#f97316] text-white text-4xl font-bold uppercase">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <h3 className="text-3xl font-bold uppercase mb-2 group-hover:text-[#f97316] transition-colors">{member.name}</h3>
                  <p className="text-lg text-muted-foreground font-medium mb-4">{member.role}</p>
                  <p className="text-sm italic opacity-70 max-w-xs leading-relaxed">{member.bio}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Email Form Section */}
        <EmailFormSection />
      </main>

      {/* Footer */}
      <footer className="bg-[#1a1a1a] text-[#fdfcf0] py-16 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center text-center md:text-left">
          <Link to="/" className="text-3xl font-black tracking-tighter uppercase italic mb-8 md:mb-0">
            Aether<span className="text-[#f97316]">&</span>Echo
          </Link>
          <div className="flex flex-col md:flex-row gap-6 md:gap-12 text-sm font-bold uppercase tracking-widest">
            <a href="#" className="hover:text-[#f97316] transition-colors">Services</a>
            <Link to="/about" className="hover:text-[#f97316] transition-colors">About</Link>
            <a href="#" className="hover:text-[#f97316] transition-colors">Contact</a>
          </div>
        </div>
        <Separator className="my-12 bg-[#fdfcf0]/20" />
        <div className="text-center text-xs opacity-50 uppercase tracking-widest">
          &copy; {new Date().getFullYear()} Aether & Echo. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
