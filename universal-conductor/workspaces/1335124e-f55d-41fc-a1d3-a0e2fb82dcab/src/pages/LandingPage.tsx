import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Star, Truck, ShieldCheck, RefreshCw, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Header from '@/components/layouts/Header';
import Footer from '@/components/layouts/Footer';

const CATEGORIES = [
  {
    name: "Women's Fashion",
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=800&auto=format&fit=crop",
    link: "/women",
    count: "120+ Items"
  },
  {
    name: "Men's Style",
    image: "https://images.unsplash.com/photo-1488161628813-04466f872be2?q=80&w=800&auto=format&fit=crop",
    link: "/men",
    count: "80+ Items"
  },
  {
    name: "Accessories",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop",
    link: "/accessories",
    count: "250+ Items"
  },
  {
    name: "Footwear",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=800&auto=format&fit=crop",
    link: "/shoes",
    count: "150+ Items"
  }
];

const PRODUCTS = [
  {
    id: 1,
    name: "Classic Leather Jacket",
    price: "$249.00",
    category: "Men's Fashion",
    image: "https://images.unsplash.com/photo-1520975954732-35dd203f989f?q=80&w=600&auto=format&fit=crop",
    rating: 4.8,
    badge: "New"
  },
  {
    id: 2,
    name: "Minimalist Silk Dress",
    price: "$189.00",
    category: "Women's Fashion",
    image: "https://images.unsplash.com/photo-1539109132374-34fa4a933291?q=80&w=600&auto=format&fit=crop",
    rating: 4.9,
    badge: "Trending"
  },
  {
    id: 3,
    name: "Urban Canvas Backpack",
    price: "$85.00",
    category: "Accessories",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=600&auto=format&fit=crop",
    rating: 4.7
  },
  {
    id: 4,
    name: "Premium Knit Sweater",
    price: "$120.00",
    category: "Men's Fashion",
    image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=600&auto=format&fit=crop",
    rating: 4.6,
    badge: "Sale"
  },
  {
    id: 5,
    name: "Gold Minimalist Watch",
    price: "$320.00",
    category: "Accessories",
    image: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?q=80&w=600&auto=format&fit=crop",
    rating: 5.0
  },
  {
    id: 6,
    name: "Suede Ankle Boots",
    price: "$145.00",
    category: "Footwear",
    image: "https://images.unsplash.com/photo-1520639889313-7272a74b1c73?q=80&w=600&auto=format&fit=crop",
    rating: 4.5
  }
];

const LandingPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative h-[600px] md:h-[700px] flex items-center overflow-hidden">
          <div className="absolute inset-0 z-0">
            <img 
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=2000&auto=format&fit=crop" 
              alt="Hero Background" 
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/40" />
          </div>
          
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="max-w-2xl text-white space-y-6 animate-in fade-in slide-in-from-left-8 duration-700">
              <Badge variant="outline" className="text-white border-white/40 bg-white/10 backdrop-blur-sm px-4 py-1 text-sm font-medium">
                Summer Collection 2024
              </Badge>
              <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-tight">
                Redefine Your <br />
                <span className="text-primary-foreground italic">Signature Style</span>
              </h1>
              <p className="text-lg md:text-xl text-white/80 max-w-lg leading-relaxed">
                Discover the latest trends in luxury fashion. High-quality materials, sustainable practices, and timeless designs for the modern individual.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button size="lg" className="rounded-full px-8 text-lg font-semibold group">
                  Shop Collection
                  <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Button>
                <Button size="lg" variant="outline" className="rounded-full px-8 text-lg font-semibold bg-white/10 text-white border-white/20 hover:bg-white/20 hover:text-white backdrop-blur-sm">
                  View Lookbook
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-12 bg-muted/30">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { icon: Truck, title: "Free Shipping", desc: "On all orders over $150" },
                { icon: ShieldCheck, title: "Secure Payment", desc: "100% secure payment methods" },
                { icon: RefreshCw, title: "Easy Returns", desc: "30-day money back guarantee" },
                { icon: Zap, title: "Fast Delivery", desc: "2-3 business days standard" },
              ].map((feature, idx) => (
                <div key={idx} className="flex items-center gap-4 p-4 rounded-xl hover:bg-background transition-colors duration-300">
                  <div className="bg-primary/10 p-3 rounded-full">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">{feature.title}</h4>
                    <p className="text-xs text-muted-foreground">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section className="py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-4">
              <div className="space-y-2">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Shop by Category</h2>
                <p className="text-muted-foreground">Explore our wide range of curated collections.</p>
              </div>
              <Link to="/categories" className="text-primary font-semibold flex items-center gap-1 hover:underline underline-offset-4">
                View all categories <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {CATEGORIES.map((cat, idx) => (
                <Link key={idx} to={cat.link} className="group relative overflow-hidden rounded-2xl aspect-[4/5] block">
                  <img 
                    src={cat.image} 
                    alt={cat.name} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 p-6 w-full">
                    <p className="text-white/70 text-sm mb-1">{cat.count}</p>
                    <h3 className="text-xl font-bold text-white">{cat.name}</h3>
                    <div className="mt-4 h-1 w-0 bg-primary transition-all duration-300 group-hover:w-full" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Products */}
        <section className="py-20 bg-muted/20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
              <Badge className="px-4 py-1">Trending Now</Badge>
              <h2 className="text-3xl md:text-5xl font-bold tracking-tight">Our Best Sellers</h2>
              <p className="text-muted-foreground text-lg">
                Handpicked favorites from our latest collections. Quality craftsmanship meets contemporary design.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {PRODUCTS.map((product) => (
                <Card key={product.id} className="group border-none shadow-none bg-transparent">
                  <CardHeader className="p-0 relative overflow-hidden rounded-2xl">
                    <img 
                      src={product.image} 
                      alt={product.name} 
                      className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {product.badge && (
                      <Badge className="absolute top-4 left-4 font-semibold uppercase tracking-wider text-[10px]" variant={product.badge === 'Sale' ? 'destructive' : 'default'}>
                        {product.badge}
                      </Badge>
                    )}
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-4 group-hover:translate-y-0">
                      <Button size="icon" variant="secondary" className="rounded-full shadow-lg">
                        <ShoppingBag className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="secondary" className="rounded-full shadow-lg">
                        <Star className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6 px-0">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">{product.category}</p>
                        <CardTitle className="text-lg font-bold group-hover:text-primary transition-colors cursor-pointer">{product.name}</CardTitle>
                      </div>
                      <p className="font-bold text-lg text-primary">{product.price}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-3 w-3 ${i < Math.floor(product.rating) ? 'fill-primary text-primary' : 'text-muted'}`} />
                      ))}
                      <span className="text-xs text-muted-foreground ml-1">({product.rating})</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            <div className="mt-16 text-center">
              <Button variant="outline" size="lg" className="rounded-full px-12 border-2 hover:bg-primary hover:text-primary-foreground transition-all duration-300">
                Explore All Products
              </Button>
            </div>
          </div>
        </section>

        {/* Promotion Banner */}
        <section className="py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative rounded-3xl overflow-hidden bg-primary p-8 md:p-16">
              <div className="absolute right-0 top-0 w-1/2 h-full hidden lg:block">
                <img 
                  src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop" 
                  alt="Promo" 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-primary/20" />
              </div>
              
              <div className="relative z-10 max-w-xl text-primary-foreground space-y-6">
                <h2 className="text-4xl md:text-6xl font-bold leading-tight">Join the Inner Circle & Save 20%</h2>
                <p className="text-lg opacity-90">
                  Subscribe to our newsletter and get exclusive access to new arrivals, private sales, and fashion inspiration.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <input 
                    type="email" 
                    placeholder="Enter your email" 
                    className="flex h-12 w-full rounded-full border-none bg-white/20 px-6 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <Button size="lg" variant="secondary" className="rounded-full px-8 font-bold whitespace-nowrap">
                    Get My Discount
                  </Button>
                </div>
                <p className="text-xs opacity-70">
                  By signing up, you agree to our Terms of Service and Privacy Policy.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-20 bg-muted/10 overflow-hidden">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
             <div className="text-center mb-16">
                <h2 className="text-3xl font-bold mb-4">What Our Customers Say</h2>
                <div className="flex justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-5 w-5 fill-primary text-primary" />)}
                </div>
                <p className="mt-4 text-muted-foreground">4.9/5 average rating based on 10,000+ reviews</p>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  {
                    name: "Sarah Johnson",
                    role: "Fashion Blogger",
                    content: "The quality of the silk dress I ordered exceeded my expectations. It's now my go-to for special occasions!",
                    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop"
                  },
                  {
                    name: "David Chen",
                    role: "Verified Buyer",
                    content: "Fast shipping and amazing customer service. The leather jacket fits perfectly and the leather is incredibly soft.",
                    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop"
                  },
                  {
                    name: "Emma Williams",
                    role: "Designer",
                    content: "I love the minimalist aesthetic. The accessories are well-crafted and the packaging was beautiful.",
                    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=200&auto=format&fit=crop"
                  }
                ].map((testimonial, idx) => (
                  <Card key={idx} className="bg-background border-none shadow-sm p-8 space-y-4">
                    <div className="flex items-center gap-4">
                      <img src={testimonial.avatar} alt={testimonial.name} className="h-12 w-12 rounded-full object-cover" />
                      <div>
                        <h4 className="font-bold text-sm">{testimonial.name}</h4>
                        <p className="text-xs text-muted-foreground">{testimonial.role}</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground italic text-sm leading-relaxed">"{testimonial.content}"</p>
                  </Card>
                ))}
             </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default LandingPage;
