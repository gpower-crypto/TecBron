import { SignUpForm } from '@/components/SignUpForm';

export default function SignUpPage() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#fafafa] relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-slate-200/50 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-slate-200/50 rounded-full blur-[120px]" />
      
      <div className="container relative flex flex-col items-center justify-center px-4 md:px-0">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[450px]">
          <div className="flex flex-col space-y-2 text-center mb-4">
            <div className="mx-auto h-12 w-12 rounded-xl bg-slate-900 flex items-center justify-center mb-2 shadow-lg">
              <span className="text-white font-serif text-2xl font-bold italic">A</span>
            </div>
            <h1 className="text-sm font-sans uppercase tracking-[0.3em] font-semibold text-slate-400">
              Join the Collective
            </h1>
          </div>
          
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-1000 ease-out fill-mode-forward">
            <SignUpForm />
          </div>
        </div>
      </div>

      <footer className="absolute bottom-8 text-center w-full text-slate-400 text-[10px] uppercase tracking-widest font-medium">
        &copy; 2024 Aris Global. All rights reserved.
      </footer>
    </div>
  );
}
