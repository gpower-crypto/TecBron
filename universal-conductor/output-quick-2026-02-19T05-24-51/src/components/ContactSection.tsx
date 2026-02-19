import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactSection() {
  return (
    <section className="py-24 px-6 bg-zinc-50 dark:bg-zinc-900/50 border-t border-zinc-200 dark:border-zinc-800">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-start">
          <div className="space-y-6">
            <h2 className="text-4xl font-light tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-5xl">
              Let's craft something <span className="italic font-serif">extraordinary</span> together.
            </h2>
            <p className="text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-md">
              Whether you have a specific project in mind or just want to explore possibilities, I'm always open to new conversations.
            </p>
            <div className="pt-8 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-zinc-400 font-semibold mb-1">Email</p>
                <a href="mailto:hello@studio.com" className="text-xl hover:text-zinc-500 transition-colors">hello@studio.com</a>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-zinc-400 font-semibold mb-1">Location</p>
                <p className="text-xl">San Francisco, CA</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-950 p-8 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-800">
            <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first-name">First name</Label>
                  <Input id="first-name" placeholder="Jane" className="bg-zinc-50/50 dark:bg-zinc-900/50" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last-name">Last name</Label>
                  <Input id="last-name" placeholder="Doe" className="bg-zinc-50/50 dark:bg-zinc-900/50" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="jane@example.com" className="bg-zinc-50/50 dark:bg-zinc-900/50" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea 
                  id="message" 
                  placeholder="Tell me about your project..." 
                  className="min-h-[150px] bg-zinc-50/50 dark:bg-zinc-900/50"
                />
              </div>
              <Button type="submit" className="w-full h-12 text-base font-medium transition-all hover:scale-[1.01]">
                Send Message
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
