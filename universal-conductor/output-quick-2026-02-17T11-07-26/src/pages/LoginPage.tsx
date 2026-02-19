import { LoginForm } from '@/components/LoginForm';

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#050505] relative overflow-hidden font-sans">
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
        
        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      </div>

      <div className="relative z-10 w-full max-w-6xl px-4 grid lg:grid-cols-2 gap-12 items-center">
        {/* Left Side: Brand/Visual */}
        <div className="hidden lg:flex flex-col space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center px-3 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/5 text-cyan-400 text-xs font-mono tracking-widest">
              SYSTEM STATUS: OPERATIONAL
            </div>
            <h2 className="text-6xl font-bold tracking-tight text-white leading-tight">
              The Next Era of <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                Digital Intelligence.
              </span>
            </h2>
            <p className="text-xl text-muted-foreground max-w-md leading-relaxed">
              Access your distributed neural network and manage your assets with military-grade encryption and real-time synchronization.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 pt-8">
            <div className="p-4 rounded-2xl border border-white/5 bg-white/5 backdrop-blur-sm">
              <div className="text-2xl font-bold text-white tracking-tighter">99.9%</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Uptime SLA</div>
            </div>
            <div className="p-4 rounded-2xl border border-white/5 bg-white/5 backdrop-blur-sm">
              <div className="text-2xl font-bold text-white tracking-tighter">256-bit</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Encryption</div>
            </div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="flex justify-center lg:justify-end">
          <LoginForm />
        </div>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-8 left-8 hidden md:block">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <div className="h-4 w-4 bg-white rounded-sm rotate-45" />
          </div>
          <span className="text-white font-bold tracking-tighter text-xl">NEURALINK</span>
        </div>
      </div>
      
      <div className="absolute bottom-8 right-8 text-xs font-mono text-muted-foreground/40 hidden md:block">
        v2.4.0-STABLE // ENCRYPTED_TUNNEL_ESTABLISHED
      </div>
    </div>
  );
}
