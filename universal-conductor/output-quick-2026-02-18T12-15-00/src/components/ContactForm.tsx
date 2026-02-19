import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ContactForm() {
  return (
    <section className="w-full py-24 bg-zinc-950 text-zinc-50 border-t border-zinc-800">
      <div className="container px-4 md:px-6 mx-auto">
        <div className="grid gap-12 lg:grid-cols-2 items-start">
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl uppercase italic">
                Let&apos;s Build <br /> Something <span className="text-blue-500">Epic</span>.
              </h2>
              <p className="max-w-[600px] text-zinc-400 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed font-mono">
                Have a project in mind? Drop us a line and let&apos;s make it happen. Our team is ready to scale your vision.
              </p>
            </div>
            <div className="flex flex-col gap-2 font-mono text-sm uppercase tracking-widest text-zinc-500">
              <p>Direct: hello@studio.io</p>
              <p>Social: @studio_xyz</p>
            </div>
          </div>
          <Card className="bg-zinc-900 border-zinc-800 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-zinc-50 font-bold uppercase tracking-tight">Send a Message</CardTitle>
              <CardDescription className="text-zinc-400">
                Fill out the form below and we&apos;ll get back to you within 24 hours.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="first-name" className="text-zinc-400 uppercase text-[10px] tracking-widest">First Name</Label>
                    <Input id="first-name" placeholder="John" className="bg-zinc-950 border-zinc-800 text-zinc-50 focus-visible:ring-blue-500" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="last-name" className="text-zinc-400 uppercase text-[10px] tracking-widest">Last Name</Label>
                    <Input id="last-name" placeholder="Doe" className="bg-zinc-950 border-zinc-800 text-zinc-50 focus-visible:ring-blue-500" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-zinc-400 uppercase text-[10px] tracking-widest">Email</Label>
                  <Input id="email" placeholder="john@example.com" type="email" className="bg-zinc-950 border-zinc-800 text-zinc-50 focus-visible:ring-blue-500" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message" className="text-zinc-400 uppercase text-[10px] tracking-widest">Message</Label>
                  <Textarea id="message" placeholder="Tell us about your project..." className="min-h-[120px] bg-zinc-950 border-zinc-800 text-zinc-50 focus-visible:ring-blue-500" />
                </div>
                <Button className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-widest transition-all duration-300 transform hover:scale-[1.02]">
                  Send Message
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
