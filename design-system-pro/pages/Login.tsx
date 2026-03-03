
import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Eye, EyeOff, Chrome, Sparkles } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const { login, signInWithOAuth, isAuthenticated, loading } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    document.title = "Sign In — tecbron";
    if (isAuthenticated) {
      navigate('/home');
    }
  }, [isAuthenticated, navigate]);

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const validate = () => {
    const newErrors: { email?: string; password?: string } = {};
    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Email is invalid';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      await login(email, password);
      addToast('success', 'Welcome back!', 'Successfully signed in to your tecbron account.');
      const from = (location.state as any)?.from?.pathname || '/home';
      navigate(from, { replace: true });
    } catch (error: any) {
      addToast('error', 'Login Failed', error?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 relative overflow-hidden bg-background">
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[120px] rounded-full animate-mesh opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[100px] rounded-full animate-mesh-reverse opacity-40" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[120px] rounded-full animate-mesh opacity-30" />
      </div>
      
      <Card className="w-full max-w-md p-8 relative z-10 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)] border-border/50 bg-background-card/80 backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-500">
        <div className="text-center mb-10">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-primary/20">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">Welcome Back</h1>
          <p className="text-foreground-secondary mt-2 font-medium">Continue your AI software journey</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input 
            label="Work Email"
            type="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            autoComplete="email"
            className="h-11"
          />
          <div className="relative">
            <Input 
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              autoComplete="current-password"
              className="h-11"
            />
            <button
              type="button"
              className="absolute right-3 top-[38px] text-foreground-tertiary hover:text-foreground-secondary transition-colors"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            <div className="flex justify-end mt-2">
              <Link to="/forgot-password" title="Forgot Password" className="text-xs font-bold text-foreground-tertiary hover:text-primary transition-colors uppercase tracking-widest">
                Forgot password?
              </Link>
            </div>
          </div>
          
          <Button type="submit" className="w-full h-12 text-base font-black uppercase tracking-widest shadow-xl shadow-primary/20" isLoading={isLoading}>
            Sign In
          </Button>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border/50"></div></div>
            <div className="relative flex justify-center text-[10px] font-black uppercase tracking-[0.2em]"><span className="bg-[#141415] px-4 text-foreground-tertiary">Third Party</span></div>
          </div>

          <Button variant="outline" type="button" className="w-full h-11 group font-bold" onClick={() => signInWithOAuth('google')}>
            <Chrome className="w-4 h-4 mr-2 group-hover:text-primary transition-colors" />
            Continue with Google
          </Button>
        </form>

        <div className="mt-10 pt-6 border-t border-border/50 text-center">
          <p className="text-sm text-foreground-secondary font-medium">
            New to tecbron?{' '}
            <Link to="/signup" className="text-primary font-black hover:underline underline-offset-4">
              Create Account
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
};

export default Login;
