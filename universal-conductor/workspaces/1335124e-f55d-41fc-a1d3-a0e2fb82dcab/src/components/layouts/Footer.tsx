import { Link } from 'react-router-dom';
import { Facebook, Twitter, Instagram, Github, Mail, Phone, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

const Footer = () => {
  return (
    <footer className="bg-muted/30 border-t pt-16 pb-8">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand & Newsletter */}
          <div className="space-y-6">
            <Link to="/" className="text-2xl font-bold tracking-tight text-primary">LuxeCommerce</Link>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Curating luxury and comfort for your everyday life. Shop the latest trends and timeless classics.
            </p>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="hover:text-primary">
                <Facebook className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="hover:text-primary">
                <Twitter className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="hover:text-primary">
                <Instagram className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="hover:text-primary">
                <Github className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-6">
            <h4 className="font-semibold text-lg">Shop</h4>
            <ul className="space-y-3">
              <li><Link to="/shop" className="text-sm text-muted-foreground hover:text-primary transition-colors">All Products</Link></li>
              <li><Link to="/men" className="text-sm text-muted-foreground hover:text-primary transition-colors">Men's Fashion</Link></li>
              <li><Link to="/women" className="text-sm text-muted-foreground hover:text-primary transition-colors">Women's Fashion</Link></li>
              <li><Link to="/accessories" className="text-sm text-muted-foreground hover:text-primary transition-colors">Accessories</Link></li>
              <li><Link to="/new" className="text-sm text-muted-foreground hover:text-primary transition-colors">New Arrivals</Link></li>
            </ul>
          </div>

          {/* Customer Support */}
          <div className="space-y-6">
            <h4 className="font-semibold text-lg">Support</h4>
            <ul className="space-y-3">
              <li><Link to="/faq" className="text-sm text-muted-foreground hover:text-primary transition-colors">FAQ</Link></li>
              <li><Link to="/shipping" className="text-sm text-muted-foreground hover:text-primary transition-colors">Shipping & Returns</Link></li>
              <li><Link to="/size-guide" className="text-sm text-muted-foreground hover:text-primary transition-colors">Size Guide</Link></li>
              <li><Link to="/track-order" className="text-sm text-muted-foreground hover:text-primary transition-colors">Track Your Order</Link></li>
              <li><Link to="/contact" className="text-sm text-muted-foreground hover:text-primary transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="space-y-6">
            <h4 className="font-semibold text-lg">Stay Updated</h4>
            <p className="text-sm text-muted-foreground">Subscribe to get special offers, free giveaways, and once-in-a-lifetime deals.</p>
            <div className="flex flex-col gap-2">
              <Input placeholder="Email Address" className="bg-background" />
              <Button className="w-full">Subscribe Now</Button>
            </div>
          </div>
        </div>

        <Separator className="mb-8" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© 2024 LuxeCommerce. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/privacy" className="hover:text-primary transition-colors underline-offset-4 hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-primary transition-colors underline-offset-4 hover:underline">Terms of Service</Link>
            <Link to="/cookies" className="hover:text-primary transition-colors underline-offset-4 hover:underline">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
