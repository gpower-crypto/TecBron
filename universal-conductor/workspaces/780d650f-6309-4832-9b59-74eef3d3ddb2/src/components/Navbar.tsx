import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";

const Navbar = () => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#FBFBF9]/80 backdrop-blur-md border-b border-black/5">
      <div className="max-w-screen-2xl mx-auto px-6 h-20 flex items-center justify-between">
        <Link to="/" className="text-2xl font-serif tracking-tighter flex items-center gap-2 group">
          <div className="w-8 h-8 bg-[#1A1A1A] flex items-center justify-center text-white text-xs font-sans font-bold group-hover:bg-[#BC5434] transition-colors duration-500">
            A.
          </div>
          <span className="font-bold uppercase text-sm tracking-[0.2em]">Aesthetic</span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          <NavigationMenu>
            <NavigationMenuList className="gap-2">
              <NavigationMenuItem>
                <Link to="/" className={navigationMenuTriggerStyle() + " bg-transparent hover:bg-black/5"}>
                  Work
                </Link>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger className="bg-transparent hover:bg-black/5">Services</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px] bg-[#FBFBF9]">
                    <li className="row-span-3">
                      <NavigationMenuLink asChild>
                        <a
                          className="flex h-full w-full select-none flex-col justify-end rounded-md bg-gradient-to-b from-[#1A1A1A] to-[#333] p-6 no-underline outline-none focus:shadow-md"
                          href="/"
                        >
                          <div className="mb-2 mt-4 text-lg font-medium text-white">
                            Design Studio
                          </div>
                          <p className="text-sm leading-tight text-white/70">
                            Crafting digital experiences that resonate with the human spirit.
                          </p>
                        </a>
                      </NavigationMenuLink>
                    </li>
                    {['Strategy', 'Branding', 'Development', 'Content'].map((item) => (
                      <li key={item}>
                        <NavigationMenuLink asChild>
                          <a href="#" className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-black/5">
                            <div className="text-sm font-medium leading-none">{item}</div>
                            <p className="line-clamp-2 text-sm leading-snug text-neutral-500">
                              Bespoke solutions for modern brands.
                            </p>
                          </a>
                        </NavigationMenuLink>
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <Link to="/about" className={navigationMenuTriggerStyle() + " bg-transparent hover:bg-black/5"}>
                  Studio
                </Link>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>

          <Button className="bg-[#1A1A1A] text-white hover:bg-[#BC5434] rounded-none px-6 h-10 text-xs uppercase tracking-widest font-bold transition-all duration-500">
            Start a Project
          </Button>
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-6 h-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-[#FBFBF9] border-l border-black/5 w-full sm:w-[350px]">
              <div className="flex flex-col gap-8 mt-12">
                <Link to="/" className="text-4xl font-serif tracking-tighter hover:text-[#BC5434] transition-colors">Work</Link>
                <Link to="/services" className="text-4xl font-serif tracking-tighter hover:text-[#BC5434] transition-colors">Services</Link>
                <Link to="/about" className="text-4xl font-serif tracking-tighter hover:text-[#BC5434] transition-colors">Studio</Link>
                <Link to="/journal" className="text-4xl font-serif tracking-tighter hover:text-[#BC5434] transition-colors">Journal</Link>
                
                <div className="mt-12 space-y-4">
                  <p className="text-xs uppercase tracking-[0.2em] font-bold text-neutral-400">Get in touch</p>
                  <a href="mailto:hello@aesthetic.com" className="text-xl font-sans hover:underline underline-offset-4">hello@aesthetic.com</a>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
