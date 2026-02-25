import React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Rocket, Shield, Zap, ChevronRight } from "lucide-react";

const Home: React.FC = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navigation */}
      <nav className="border-b">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-primary-foreground p-1.5 rounded-lg">
              <Rocket size={20} />
            </div>
            <span className="font-bold text-xl tracking-tight">QuickBuild</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium">
            <a href="#" className="hover:text-primary transition-colors">Features</a>
            <a href="#" className="hover:text-primary transition-colors">Pricing</a>
            <a href="#" className="hover:text-primary transition-colors">About</a>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm">Log in</Button>
            <Button size="sm">Get Started</Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main>
        <section className="py-20 md:py-32 container mx-auto px-4 text-center">
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-sm font-medium">
            Now in Beta
          </Badge>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 max-w-3xl mx-auto">
            Build your next big idea <span className="text-primary">faster than ever</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            A production-ready foundation for your React applications. Scalable, type-safe, and designed for speed.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" className="px-8 gap-2">
              Start Building <ChevronRight size={18} />
            </Button>
            <Button size="lg" variant="outline" className="px-8">
              View Documentation
            </Button>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-muted/50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold mb-4">Everything you need</h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Stop wasting time on boilerplate and focus on what matters most: your product.
              </p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
                    <Zap size={20} />
                  </div>
                  <CardTitle>Lightning Fast</CardTitle>
                  <CardDescription>
                    Built on top of Vite for the fastest development experience possible.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
                    <Shield size={20} />
                  </div>
                  <CardTitle>Type Safe</CardTitle>
                  <CardDescription>
                    First-class TypeScript support ensures your code is robust and maintainable.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
                    <Rocket size={20} />
                  </div>
                  <CardTitle>Modern Stack</CardTitle>
                  <CardDescription>
                    React, Tailwind CSS, and shadcn/ui components ready to go.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-12">
        <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Rocket size={18} className="text-primary" />
            <span className="font-bold">QuickBuild</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2024 QuickBuild Inc. All rights reserved.
          </p>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
