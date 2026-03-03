
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your email address');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      // Simulate network call
      await new Promise(resolve => setTimeout(resolve, 1500));
      setIsSuccess(true);
    } catch (err) {
      setError('Something went wrong. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 py-20 relative overflow-hidden bg-background">
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[120px] rounded-full animate-mesh opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[100px] rounded-full animate-mesh-reverse opacity-40" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[120px] rounded-full animate-mesh opacity-30" />
      </div>

      <Card className="w-full max-w-md p-8 shadow-2xl border-border/50 bg-background-card/80 backdrop-blur-xl relative z-10">
        {!isSuccess ? (
          <div className="animate-in fade-in duration-300">
            <div className="mx-auto w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
              <Mail className="w-6 h-6 text-primary" />
            </div>
            <div className="text-center mb-8">
              <h1 className="text-3xl font-black tracking-tight">Reset password</h1>
              <p className="text-foreground-secondary mt-2">
                Enter your email and we'll send you a reset link
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <Input 
                label="Email Address"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error}
                required
              />
              <Button type="submit" className="w-full h-11 text-base font-bold" isLoading={isLoading}>
                Send Reset Link
              </Button>
            </form>
          </div>
        ) : (
          <div className="text-center py-4 animate-in zoom-in-95 duration-300">
            <div className="mx-auto w-16 h-16 bg-success/10 rounded-2xl flex items-center justify-center mb-6">
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
            <h1 className="text-3xl font-black tracking-tight mb-2">Check your email</h1>
            <p className="text-foreground-secondary mb-8">
              We've sent reset instructions to <span className="font-bold text-foreground-primary">{email}</span>. Please check your inbox.
            </p>
            <Button variant="outline" className="w-full" onClick={() => setIsSuccess(false)}>
              Didn't receive it? Try again
            </Button>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-border text-center">
          <Link to="/login" className="inline-flex items-center text-sm font-bold text-foreground-tertiary hover:text-foreground-primary transition-colors group">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to sign in
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default ForgotPassword;
