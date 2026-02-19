import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

export function SignUpForm() {
  const [isLoading, setIsLoading] = useState(false);

  async function onSubmit(event: React.SyntheticEvent) {
    event.preventDefault();
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
    }, 2000);
  }

  return (
    <div className="grid gap-6">
      <Card className="border-none shadow-2xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-3xl font-serif tracking-tight">Create an account</CardTitle>
          <CardDescription className="text-muted-foreground font-sans">
            Enter your details below to create your account
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <form onSubmit={onSubmit}>
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="first-name" className="text-xs uppercase tracking-widest font-semibold text-slate-500">First Name</Label>
                  <Input
                    id="first-name"
                    placeholder="Jane"
                    type="text"
                    autoCapitalize="words"
                    autoComplete="given-name"
                    autoCorrect="off"
                    disabled={isLoading}
                    className="border-slate-200 focus:ring-slate-400 transition-all duration-300"
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="last-name" className="text-xs uppercase tracking-widest font-semibold text-slate-500">Last Name</Label>
                  <Input
                    id="last-name"
                    placeholder="Doe"
                    type="text"
                    autoCapitalize="words"
                    autoComplete="family-name"
                    autoCorrect="off"
                    disabled={isLoading}
                    className="border-slate-200 focus:ring-slate-400 transition-all duration-300"
                    required
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email" className="text-xs uppercase tracking-widest font-semibold text-slate-500">Email Address</Label>
                <Input
                  id="email"
                  placeholder="jane.doe@example.com"
                  type="email"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect="off"
                  disabled={isLoading}
                  className="border-slate-200 focus:ring-slate-400 transition-all duration-300"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password" className="text-xs uppercase tracking-widest font-semibold text-slate-500">Password</Label>
                <Input
                  id="password"
                  placeholder="••••••••"
                  type="password"
                  autoCapitalize="none"
                  autoComplete="new-password"
                  disabled={isLoading}
                  className="border-slate-200 focus:ring-slate-400 transition-all duration-300"
                  required
                />
              </div>
              <div className="flex items-center space-x-2 mt-2">
                <Checkbox id="terms" required />
                <label
                  htmlFor="terms"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-slate-600"
                >
                  I agree to the{" "}
                  <Link to="/terms" className="underline underline-offset-4 hover:text-slate-900 transition-colors">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link to="/privacy" className="underline underline-offset-4 hover:text-slate-900 transition-colors">
                    Privacy Policy
                  </Link>
                </label>
              </div>
              <Button disabled={isLoading} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-sans tracking-wide mt-4 py-6 text-base transition-all duration-300 active:scale-95">
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Creating account...</span>
                  </div>
                ) : (
                  "Sign Up"
                )}
              </Button>
            </div>
          </form>
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-400 font-medium">Or continue with</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Button variant="outline" className="border-slate-200 hover:bg-slate-50 transition-colors py-6">
              <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="github" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path fill="currentColor" d="M12.48 10.92v3.28h7.84c-.24 1.84-.92 3.32-2.04 4.44-1.2 1.2-3.08 2.48-5.8 2.48-4.68 0-8.52-3.8-8.52-8.52s3.84-8.52 8.52-8.52c2.52 0 4.4 1 5.8 2.32l2.32-2.32C18.6 1.92 15.84.48 12.48.48 5.72.48.24 5.96.24 12.72s5.48 12.24 12.24 12.24c3.64 0 6.4-1.2 8.6-3.48 2.28-2.28 2.96-5.52 2.96-8.16 0-.52-.04-1.04-.12-1.52H12.48z" />
              </svg>
              Google
            </Button>
            <Button variant="outline" className="border-slate-200 hover:bg-slate-50 transition-colors py-6">
              <svg className="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
              </svg>
              Facebook
            </Button>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-center gap-1 text-sm text-slate-600 font-sans">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-slate-900 hover:underline underline-offset-4">
            Sign In
          </Link>
        </CardFooter>
      </Card>
      <p className="px-8 text-center text-xs text-slate-400 leading-relaxed font-sans">
        By clicking continue, you agree to our{" "}
        <Link to="/terms" className="underline underline-offset-4 hover:text-slate-900">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link to="/privacy" className="underline underline-offset-4 hover:text-slate-900">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
