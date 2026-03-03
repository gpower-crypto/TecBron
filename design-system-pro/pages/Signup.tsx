
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Eye, EyeOff, Sparkles, Chrome } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const Signup: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  const { signup, signInWithOAuth, isAuthenticated, loading } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Create Account — tecbron";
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

  const passwordStrength = useMemo(() => {
    if (!password) return { label: '', color: 'bg-border', width: '0%', text: '' };
    let score = 0;
    if (password.length > 6) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 1) return { label: 'Weak', color: 'bg-error', width: '33%', text: 'text-error' };
    if (score <= 3) return { label: 'Medium', color: 'bg-warning', width: '66%', text: 'text-warning' };
    return { label: 'Strong', color: 'bg-success', width: '100%', text: 'text-success' };
  }, [password]);

  const validate = () => {
    const newErrors: { name?: string; email?: string; password?: string } = {};
    if (!name.trim()) newErrors.name = 'Full name is required';
    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Email is invalid';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Min 6 characters required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      await signup(email, password, name);
      addToast('success', 'Account Created', 'Welcome to tecbron AI. Let\'s build something great.');
      navigate('/onboarding');
    } catch (error: any) {
      addToast('error', 'Signup Failed', error?.message || 'An error occurred during account creation.');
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

      <Card className="w-full max-w-md p-8 shadow-2xl border-border/50 bg-background-card/80 backdrop-blur-2xl relative z-10 animate-in fade-in zoom-in-95 duration-500">
        <div className="text-center mb-10">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-primary/20">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">Create Account</h1>
          <p className="text-foreground-secondary mt-2 font-medium">Start your 14-day free Pro trial</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input 
            label="Full Name"
            placeholder="Jane Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            autoComplete="name"
            className="h-11"
          />
          <Input 
            label="Work Email"
            type="email"
            placeholder="jane@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            autoComplete="email"
            className="h-11"
          />
          <div className="space-y-3">
            <div className="relative">
              <Input 
                label="Create Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                autoComplete="new-password"
                className="h-11"
              />
              <button
                type="button"
                className="absolute right-3 top-[38px] text-foreground-tertiary hover:text-foreground-secondary transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            
            {password && (
              <div className="space-y-2 animate-in fade-in duration-300">
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                  <span className="text-foreground-tertiary">Security Level</span>
                  <span className={passwordStrength.text}>{passwordStrength.label}</span>
                </div>
                <div className="h-1.5 w-full bg-border rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-700 ${passwordStrength.color}`} 
                    style={{ width: passwordStrength.width }}
                  />
                </div>
              </div>
            )}
          </div>

          <Button type="submit" className="w-full h-12 text-base font-black uppercase tracking-widest shadow-xl shadow-primary/20" isLoading={isLoading}>
            Create Account
          </Button>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border/50"></div></div>
            <div className="relative flex justify-center text-[10px] font-black uppercase tracking-[0.2em]"><span className="bg-[#141415] px-4 text-foreground-tertiary">Third Party</span></div>
          </div>

          <Button variant="outline" type="button" className="w-full h-11 group font-bold" onClick={() => signInWithOAuth('google')}>
            <Chrome className="w-4 h-4 mr-2 group-hover:text-primary transition-colors" />
            Continue with Google
          </Button>

          <p className="text-[11px] text-center text-foreground-tertiary px-4 leading-relaxed font-medium">
            By joining, you agree to our <Link to="/terms" className="underline hover:text-foreground-secondary">Terms</Link> and <Link to="/privacy" className="underline hover:text-foreground-secondary">Privacy Policy</Link>.
          </p>
        </form>

        <div className="mt-10 pt-6 border-t border-border/50 text-center">
          <p className="text-sm text-foreground-secondary font-medium">
            Already a member?{' '}
            <Link to="/login" className="text-primary font-black hover:underline underline-offset-4">
              Sign In
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
};

export default Signup;
