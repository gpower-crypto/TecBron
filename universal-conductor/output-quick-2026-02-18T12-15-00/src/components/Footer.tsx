import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="w-full py-12 bg-black text-zinc-500 border-t border-zinc-900">
      <div className="container px-4 md:px-6 mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex flex-col gap-2">
            <span className="text-zinc-50 font-black text-xl tracking-tighter uppercase italic">Studio.</span>
            <p className="text-xs font-mono uppercase tracking-widest">© 2024 All rights reserved.</p>
          </div>
          <nav className="flex gap-6 text-xs font-mono uppercase tracking-widest">
            <Link to="#" className="hover:text-blue-500 transition-colors">Twitter</Link>
            <Link to="#" className="hover:text-blue-500 transition-colors">GitHub</Link>
            <Link to="#" className="hover:text-blue-500 transition-colors">LinkedIn</Link>
            <Link to="#" className="hover:text-blue-500 transition-colors">Privacy</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
