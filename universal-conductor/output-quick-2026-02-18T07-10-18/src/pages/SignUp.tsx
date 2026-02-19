import { SignUpForm } from '@/components/SignUpForm';

export default function SignUp() {
  return (
    <div className="min-h-screen bg-[#fafafa] flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-slate-100/50 blur-[120px]" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] rounded-full bg-slate-100/50 blur-[120px]" />
      </div>

      <div className="w-full max-w-[450px] z-10">
        <div className="mb-12 flex flex-col items-center text-center space-y-4">
          <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center shadow-lg shadow-slate-200 mb-2">
            <span className="text-white font-bold text-xl">S</span>
          </div>
          <h1 className="text-sm font-bold tracking-[0.3em] uppercase text-slate-400">Sphere Studio</h1>
        </div>
        
        <SignUpForm />
        
        <footer className="mt-12 text-center">
          <p className="text-xs text-slate-400 font-medium tracking-tight">
            © 2024 Sphere Studio Inc. All rights reserved.
          </p>
        </footer>
      </div>
    </div>
  );
}
