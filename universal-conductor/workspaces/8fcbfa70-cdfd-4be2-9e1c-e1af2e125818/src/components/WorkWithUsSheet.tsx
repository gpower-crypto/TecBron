import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { CheckCircle2, ArrowRight } from 'lucide-react';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  company: z.string().optional(),
  projectType: z.string().min(1, { message: 'Please specify the project type.' }),
  message: z.string().min(10, { message: 'Message must be at least 10 characters.' }),
});

type FormValues = z.infer<typeof formSchema>;

export function WorkWithUsSheet() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
  });

  const onSubmit = async (data: FormValues) => {
    // Simulate API call
    console.log('Form data:', data);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsSubmitted(true);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setTimeout(() => {
        setIsSubmitted(false);
        reset();
      }, 300);
    }
  };

  return (
    <Sheet onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <Button 
          variant="outline" 
          className="group relative overflow-hidden rounded-full border-zinc-800 px-8 py-6 text-lg font-medium transition-all hover:bg-zinc-900 hover:text-white"
        >
          <span className="relative z-10 flex items-center gap-2">
            Work with us
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-xl border-l-0 bg-white p-0">
        <div className="flex h-full flex-col">
          <SheetHeader className="p-8 pb-4 text-left">
            <SheetTitle className="font-serif text-4xl font-light tracking-tight text-zinc-900 sm:text-5xl">
              Let's build <br /> something great.
            </SheetTitle>
            <SheetDescription className="mt-4 text-lg text-zinc-500">
              Tell us about your project and we'll get back to you within 24 hours.
            </SheetDescription>
          </SheetHeader>

          <Separator className="mx-8 w-auto bg-zinc-100" />

          <div className="flex-1 overflow-y-auto px-8 py-8">
            {isSubmitted ? (
              <div className="flex h-full flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-500">
                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-zinc-50">
                  <CheckCircle2 className="h-10 w-10 text-zinc-900" />
                </div>
                <h3 className="text-2xl font-medium text-zinc-900">Message Sent</h3>
                <p className="mt-2 text-zinc-500">
                  Thank you for reaching out. Our team will review your inquiry and contact you shortly.
                </p>
                <Button 
                  variant="link" 
                  onClick={() => setIsSubmitted(false)}
                  className="mt-8 text-zinc-900 underline underline-offset-4"
                >
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                <div className="space-y-6">
                  <div className="grid gap-2">
                    <Label htmlFor="name" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Full Name</Label>
                    <Input
                      id="name"
                      placeholder="Jane Doe"
                      className="border-0 border-b border-zinc-200 rounded-none px-0 py-2 focus-visible:ring-0 focus-visible:border-zinc-900 transition-colors placeholder:text-zinc-300"
                      {...register('name')}
                    />
                    {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="email" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="jane@example.com"
                      className="border-0 border-b border-zinc-200 rounded-none px-0 py-2 focus-visible:ring-0 focus-visible:border-zinc-900 transition-colors placeholder:text-zinc-300"
                      {...register('email')}
                    />
                    {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="company" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Company (Optional)</Label>
                    <Input
                      id="company"
                      placeholder="Acme Corp"
                      className="border-0 border-b border-zinc-200 rounded-none px-0 py-2 focus-visible:ring-0 focus-visible:border-zinc-900 transition-colors placeholder:text-zinc-300"
                      {...register('company')}
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="projectType" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Project Type</Label>
                    <Input
                      id="projectType"
                      placeholder="e.g. Branding, Web Design, Development"
                      className="border-0 border-b border-zinc-200 rounded-none px-0 py-2 focus-visible:ring-0 focus-visible:border-zinc-900 transition-colors placeholder:text-zinc-300"
                      {...register('projectType')}
                    />
                    {errors.projectType && <p className="text-xs text-red-500">{errors.projectType.message}</p>}
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="message" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Tell us more</Label>
                    <Textarea
                      id="message"
                      placeholder="Briefly describe your project goals..."
                      className="min-h-[120px] border-0 border-b border-zinc-200 rounded-none px-0 py-2 focus-visible:ring-0 focus-visible:border-zinc-900 transition-colors placeholder:text-zinc-300 resize-none"
                      {...register('message')}
                    />
                    {errors.message && <p className="text-xs text-red-500">{errors.message.message}</p>}
                  </div>
                </div>

                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="w-full rounded-none h-14 bg-zinc-900 text-white hover:bg-zinc-800 transition-all font-medium text-lg"
                >
                  {isSubmitting ? 'Sending...' : 'Send Inquiry'}
                </Button>
              </form>
            )}
          </div>
          
          <div className="p-8 bg-zinc-50 border-t border-zinc-100">
            <p className="text-xs text-zinc-400 leading-relaxed uppercase tracking-widest">
              By submitting this form, you agree to our privacy policy and terms of service.
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
