import { Link } from 'react-router-dom';
import { WorkWithUsSheet } from '@/components/WorkWithUsSheet';

export default function Home() {
  return (
    <div className="relative min-h-screen bg-white text-zinc-900 font-sans selection:bg-zinc-900 selection:text-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-6 bg-white/80 backdrop-blur-md">
        <div className="text-xl font-bold tracking-tighter uppercase">Studio.</div>
        <div className="hidden md:flex gap-8 text-sm font-medium uppercase tracking-widest text-zinc-500">
          <a href="#" className="hover:text-zinc-900 transition-colors">Work</a>
          <Link to="/about" className="hover:text-zinc-900 transition-colors">About</Link> {/* Add link to about page */}
          <a href="#" className="hover:text-zinc-900 transition-colors">Services</a>
        </div>
        <WorkWithUsSheet />
      </nav>

      {/* Hero Section */}
      <main className="flex flex-col items-center justify-center min-h-screen px-4 pt-20">
        <div className="max-w-5xl w-full text-center space-y-12">
          <div className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-zinc-400 animate-in fade-in slide-in-from-bottom-4 duration-1000">
              Creative Digital Agency
            </h2>
            <h1 className="text-6xl md:text-8xl lg:text-9xl font-serif font-light tracking-tighter leading-[0.9] animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
              We design <br /> 
              <span className="italic">extraordinary</span> <br />
              experiences.
            </h1>
          </div>
          
          <p className="max-w-2xl mx-auto text-xl md:text-2xl text-zinc-500 font-light leading-relaxed animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-500">
            A boutique design studio crafting high-end digital solutions for brands that dare to lead.
          </p>

          <div className="pt-8 animate-in fade-in slide-in-from-bottom-16 duration-1000 delay-700">
            <WorkWithUsSheet />
          </div>
        </div>
      </main>

      {/* Decorative background elements */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 w-[800px] h-[800px] bg-zinc-50 rounded-full blur-[120px] opacity-50" />
      <div className="fixed top-0 right-0 w-px h-full bg-zinc-100 -z-10 mr-[10%]" />
      <div className="fixed top-0 left-0 w-px h-full bg-zinc-100 -z-10 ml-[10%]" />
    </div>
  );
}
