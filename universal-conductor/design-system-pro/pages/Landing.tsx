
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Figma,
  Sparkles,
  Code2,
  Check,
  ChevronRight,
  Zap,
  Layers,
  Layout,
  Globe,
  ShieldCheck,
  Cpu,
  Github,
  Twitter,
  Linkedin
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import HeroInput from '../components/shared/HeroInput';
import Logo from '../components/shared/Logo';
import { supabase } from '../lib/supabase';

const Landing: React.FC = () => {
  const navigate = useNavigate();
  const [initialValue, setInitialValue] = useState('');

  const handleUpgrade = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate('/login');
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/payment/checkout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error('No checkout URL returned');
      }
    } catch (err) {
      console.error('Checkout error:', err);
    }
  };

  // Scroll reveal logic
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('opacity-100', 'translate-y-0');
          entry.target.classList.remove('opacity-0', 'translate-y-10');
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleGenerate = (prompt: string) => {
    const projectId = Math.random().toString(36).substring(7);
    navigate(`/project/${projectId}`);
  };

  const examples = [
    "E-commerce product page from Figma",
    "Dashboard with authentication",
    "Landing page with animations",
    "Design system from Figma components"
  ];

  return (
    <div className="bg-background relative min-h-screen">
      {/* Animated Mesh Gradient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[120px] rounded-full animate-mesh opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[100px] rounded-full animate-mesh-reverse opacity-40" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[120px] rounded-full animate-mesh opacity-30" />
      </div>
      
      {/* Hero Section (Prompt View) */}
      <section className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 relative z-10 pb-20">
        <div className="w-full max-w-3xl text-center mb-12">
          <h1 className="text-4xl md:text-7xl font-black tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-b from-foreground-primary to-foreground-primary/40">
            Build Frontend with AI
          </h1>
        </div>

        {/* Hero Input Card */}
        <div className="w-full max-w-2xl">
          <HeroInput
            onGenerate={handleGenerate}
            initialValue={initialValue}
          />
        </div>

        {/* Example Pills */}
        <div className="mt-8 flex flex-wrap justify-center gap-2 max-w-2xl">
          {examples.map((ex, i) => (
            <button 
              key={i} 
              onClick={() => setInitialValue(ex)}
              className="px-4 py-1.5 border border-border rounded-full text-xs font-medium text-foreground-tertiary hover:border-primary/50 hover:text-foreground-primary hover:bg-background-elevated transition-all"
            >
              {ex}
            </button>
          ))}
        </div>
      </section>

      {/* Understated How it Works */}
      <section id="how-it-works" className="container mx-auto px-4 py-24 scroll-mt-20 border-t border-border/50 relative z-10">
        <div className="grid md:grid-cols-3 gap-12 max-w-4xl mx-auto">
          <div className="reveal opacity-0 translate-y-10 transition-all duration-700">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-2 bg-primary/10 rounded-lg text-primary"><Figma className="w-5 h-5" /></div>
              <h3 className="font-bold">1. Connect Figma</h3>
            </div>
            <p className="text-sm text-foreground-secondary leading-relaxed font-medium">Paste your file URL to let our agents extract styles, tokens, and layouts.</p>
          </div>
          <div className="reveal opacity-0 translate-y-10 transition-all duration-700 delay-100">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-2 bg-primary/10 rounded-lg text-primary"><Sparkles className="w-5 h-5" /></div>
              <h3 className="font-bold">2. AI Plans Your Build</h3>
            </div>
            <p className="text-sm text-foreground-secondary leading-relaxed font-medium">Multi-agent architecture analyzes your design and creates an atomic build plan automatically.</p>
          </div>
          <div className="reveal opacity-0 translate-y-10 transition-all duration-700 delay-200">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-2 bg-primary/10 rounded-lg text-primary"><Code2 className="w-5 h-5" /></div>
              <h3 className="font-bold">3. Get Production Code</h3>
            </div>
            <p className="text-sm text-foreground-secondary leading-relaxed font-medium">Download clean React + TypeScript components following atomic patterns.</p>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="bg-background-card/30 border-y border-border py-32 relative z-10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-20 reveal opacity-0 translate-y-10 transition-all duration-700">
            <h2 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">Engineered for Quality</h2>
            <p className="text-foreground-secondary max-w-xl mx-auto font-medium">A technical approach to design-to-code translation.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Cpu,
                title: "Multi-Agent Architecture",
                desc: "Three specialized agents: Architect plans, Conductor orchestrates, Executor builds."
              },
              {
                icon: Layers,
                title: "Atomic Design Patterns",
                desc: "Code follows atoms → molecules → organisms structure for maximum maintainability."
              },
              {
                icon: Zap,
                title: "Design Token Extraction",
                desc: "Colors, spacing, and typography pulled directly from your styles and variables."
              },
              {
                icon: Layout,
                title: "Live Preview",
                desc: "See your generated code running in real-time as it's being written."
              },
              {
                icon: Globe,
                title: "Download & Own",
                desc: "Export as clean TSX files. No vendor lock-in, just production-grade code."
              },
              {
                icon: ShieldCheck,
                title: "Intelligent Build Planning",
                desc: "AI analyzes your design structure and generates optimized component architecture."
              }
            ].map((feature, idx) => (
              <div key={idx} className="p-8 rounded-2xl bg-background-card border border-border/50 hover:border-primary/30 transition-all group reveal opacity-0 translate-y-10 duration-700" style={{ transitionDelay: `${idx * 50}ms` }}>
                <feature.icon className="w-8 h-8 text-primary mb-6 group-hover:scale-110 transition-transform" />
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-foreground-secondary leading-relaxed text-sm font-medium">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="container mx-auto px-4 py-32 relative z-10">
        <div className="text-center mb-16 reveal opacity-0 translate-y-10 transition-all duration-700">
          <h2 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">Simple Pricing</h2>
          <p className="text-foreground-secondary max-w-xl mx-auto font-medium">Choose the plan that fits your production needs.</p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <Card className="p-8 reveal opacity-0 translate-y-10 transition-all duration-700 flex flex-col backdrop-blur-md bg-background-card/80">
            <div className="mb-8">
              <h3 className="text-xl font-bold mb-2">Free</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black">$0</span>
                <span className="text-foreground-tertiary">/month</span>
              </div>
              <p className="text-sm text-foreground-secondary mt-4 font-medium">Try it out with 2-3 free generations.</p>
            </div>
            <ul className="space-y-4 mb-10 flex-1">
              {["2-3 free generations", "Pay-as-you-go pricing", "Quick or Figma imports", "Community support", "Public exports"].map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm font-medium text-foreground-secondary">
                  <Check className="w-4 h-4 text-success" /> {f}
                </li>
              ))}
            </ul>
            <Button variant="outline" className="w-full py-6 font-bold" onClick={() => navigate('/signup')}>Start for Free</Button>
          </Card>

          <Card className="p-8 reveal opacity-0 translate-y-10 transition-all duration-700 delay-100 flex flex-col relative border-primary shadow-xl shadow-primary/5 backdrop-blur-md bg-background-card/80">
            <div className="absolute top-4 right-4"><Badge variant="info">MOST POPULAR</Badge></div>
            <div className="mb-8">
              <h3 className="text-xl font-bold mb-2">Builder</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black">$12</span>
                <span className="text-foreground-tertiary">/month</span>
              </div>
              <p className="text-sm text-foreground-secondary mt-4 font-medium">Prepaid monthly credits for consistent building.</p>
            </div>
            <ul className="space-y-4 mb-10 flex-1">
              {["$12.00 monthly credits", "Usage-based deduction", "~15-30 generations/month", "Priority support", "Private exports", "GitHub integration"].map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm font-medium">
                  <Check className="w-4 h-4 text-primary" /> {f}
                </li>
              ))}
            </ul>
            <Button className="w-full py-6 font-bold" onClick={handleUpgrade}>Upgrade to Builder</Button>
          </Card>
        </div>
      </section>

      {/* Full Footer */}
      <footer className="bg-background-card border-t border-border py-16 relative z-10">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div className="space-y-4">
              <Logo />
              <p className="text-sm text-foreground-secondary leading-relaxed font-medium">
                The next generation of design-to-code automation. Built for modern engineers.
              </p>
              <div className="flex gap-4">
                <Twitter className="w-5 h-5 text-foreground-tertiary hover:text-primary cursor-pointer transition-colors" />
                <Github className="w-5 h-5 text-foreground-tertiary hover:text-primary cursor-pointer transition-colors" />
                <Linkedin className="w-5 h-5 text-foreground-tertiary hover:text-primary cursor-pointer transition-colors" />
              </div>
            </div>
            <div>
              <h3 className="font-bold text-foreground-primary mb-6">Product</h3>
              <ul className="space-y-3 text-sm text-foreground-secondary font-medium">
                <li><a href="#how-it-works" className="hover:text-primary">How it Works</a></li>
                <li><a href="#features" className="hover:text-primary">Features</a></li>
                <li><a href="#pricing" className="hover:text-primary">Pricing</a></li>
                <li><a href="#" className="hover:text-primary">Documentation</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-foreground-primary mb-6">Legal</h3>
              <ul className="space-y-3 text-sm text-foreground-secondary font-medium">
                <li><Link to="/privacy" className="hover:text-primary">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-primary">Terms of Service</Link></li>
                <li><a href="#" className="hover:text-primary">Cookie Policy</a></li>
              </ul>
            </div>
            <div className="bg-background-elevated p-6 rounded-2xl border border-border/50">
              <h3 className="font-bold text-foreground-primary mb-3">Newsletter</h3>
              <p className="text-xs text-foreground-secondary mb-4 leading-relaxed font-medium">Get product updates and technical articles about AI-driven development.</p>
              <div className="flex gap-2">
                <input type="email" placeholder="Email" className="flex-1 bg-background border border-border px-3 py-1.5 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-primary" />
                <Button size="sm" className="px-3 font-bold">Join</Button>
              </div>
            </div>
          </div>
          <div className="pt-8 border-t border-border text-center text-xs font-medium text-foreground-tertiary">
            © {new Date().getFullYear()} CodeForge AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
