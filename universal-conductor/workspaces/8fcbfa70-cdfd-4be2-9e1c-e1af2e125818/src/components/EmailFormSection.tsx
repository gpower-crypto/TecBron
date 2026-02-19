import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function EmailFormSection() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    // Simulate API call
    setTimeout(() => {
      setStatus('success');
      setEmail('');
    }, 1500);
  };

  return (
    <section className="relative py-32 px-6 bg-[#f97316] overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] border-[40px] border-white rounded-full"></div>
        <div className="absolute bottom-[-20%] right-[-5%] w-[60%] h-[60%] border-[20px] border-[#1a1a1a] rotate-12"></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-5xl md:text-7xl font-serif font-black italic uppercase text-white leading-none mb-6">
              Stay in the <br />
              <span className="text-[#1a1a1a]">Frequencies.</span>
            </h2>
            <p className="text-xl text-white/90 font-medium max-w-md leading-relaxed">
              Join our dispatch for irregular updates on digital craftsmanship, studio secrets, and upcoming artifacts.
            </p>
          </div>

          <div className="bg-[#fdfcf0] p-8 md:p-12 border-4 border-[#1a1a1a] shadow-[16px_16px_0px_0px_rgba(26,26,26,1)]">
            {status === 'success' ? (
              <div className="text-center py-8 animate-in fade-in zoom-in duration-500">
                <div className="text-6xl mb-4">✦</div>
                <h3 className="text-3xl font-bold uppercase mb-2">You're in.</h3>
                <p className="text-muted-foreground">Welcome to the inner circle of Aether & Echo.</p>
                <Button 
                  onClick={() => setStatus('idle')}
                  variant="link" 
                  className="mt-6 text-[#f97316] font-bold uppercase tracking-widest"
                >
                  Sign up another
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs font-black uppercase tracking-[0.2em] text-[#1a1a1a]">
                    Electronic Mail Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-16 rounded-none border-2 border-[#1a1a1a] bg-transparent text-xl focus-visible:ring-0 focus-visible:border-[#f97316] transition-colors placeholder:text-[#1a1a1a]/30"
                  />
                </div>
                <Button 
                  type="submit" 
                  disabled={status === 'loading'}
                  className="w-full h-16 bg-[#1a1a1a] text-white rounded-none text-lg font-bold uppercase tracking-[0.2em] hover:bg-[#f97316] transition-all group"
                >
                  {status === 'loading' ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Transmitting...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Subscribe <span className="group-hover:translate-x-2 transition-transform">→</span>
                    </span>
                  )}
                </Button>
                <p className="text-[10px] font-mono uppercase tracking-widest text-center opacity-50">
                  No spam. Just signals. Unsubscribe anytime.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
