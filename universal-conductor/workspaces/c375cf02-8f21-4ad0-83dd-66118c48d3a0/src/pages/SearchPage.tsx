import React from 'react';
import { Search, Filter, SlidersHorizontal, Star, ChevronDown, LayoutGrid, List } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const SearchPage = () => {
  const products = [
    {
      id: 1,
      name: "Premium Wireless Headphones",
      price: 299.99,
      rating: 4.8,
      reviews: 124,
      category: "Electronics",
      image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80",
      tag: "Best Seller"
    },
    {
      id: 2,
      name: "Minimalist Leather Watch",
      price: 150.00,
      rating: 4.5,
      reviews: 89,
      category: "Accessories",
      image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80",
      tag: "New Arrival"
    },
    {
      id: 3,
      name: "Ergonomic Office Chair",
      price: 450.00,
      rating: 4.9,
      reviews: 210,
      category: "Furniture",
      image: "https://images.unsplash.com/photo-1505843490701-5be5d2b13282?w=800&q=80",
    },
    {
      id: 4,
      name: "Smart Fitness Tracker",
      price: 79.99,
      rating: 4.2,
      reviews: 56,
      category: "Electronics",
      image: "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=800&q=80",
    },
    {
      id: 5,
      name: "Portable Bluetooth Speaker",
      price: 120.00,
      rating: 4.7,
      reviews: 145,
      category: "Electronics",
      image: "https://images.unsplash.com/photo-1608156639585-b3a032ef9689?w=800&q=80",
      tag: "Sale"
    },
    {
      id: 6,
      name: "Organic Cotton T-Shirt",
      price: 35.00,
      rating: 4.6,
      reviews: 78,
      category: "Apparel",
      image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&q=80",
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header / Navigation */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="container flex h-16 items-center gap-4 px-4 md:px-8">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-primary cursor-pointer">
            <div className="bg-primary text-white p-1 rounded-lg">
              <Search className="h-5 w-5" />
            </div>
            <span>StoreSearch</span>
          </div>
          
          <div className="flex-1 max-w-2xl mx-auto relative hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search products, brands, and more..." 
              className="pl-10 h-10 w-full bg-slate-100 border-none focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>

          <div className="flex items-center gap-4 ml-auto">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex">Sign In</Button>
            <Button size="sm">Get Started</Button>
          </div>
        </div>
      </header>

      <main className="container px-4 py-8 md:px-8">
        <div className="flex flex-col md:flex-row gap-8">
          
          {/* Sidebar Filters */}
          <aside className="w-full md:w-64 shrink-0 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Filter className="h-4 w-4" /> Filters
              </h2>
              <Button variant="link" size="sm" className="text-primary h-auto p-0">Clear all</Button>
            </div>

            <Separator />

            <Accordion type="multiple" defaultValue={["categories", "price", "rating"]} className="w-full">
              <AccordionItem value="categories" className="border-none">
                <AccordionTrigger className="py-2 hover:no-underline font-medium text-sm">Categories</AccordionTrigger>
                <AccordionContent className="pt-2 space-y-2">
                  {["Electronics", "Apparel", "Home & Garden", "Accessories", "Furniture"].map((category) => (
                    <div key={category} className="flex items-center space-x-2">
                      <Checkbox id={category} />
                      <label htmlFor={category} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
                        {category}
                      </label>
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>

              <Separator className="my-2" />

              <AccordionItem value="price" className="border-none">
                <AccordionTrigger className="py-2 hover:no-underline font-medium text-sm">Price Range</AccordionTrigger>
                <AccordionContent className="pt-2 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                      <Input type="number" placeholder="Min" className="pl-6 h-8 text-xs" />
                    </div>
                    <span className="text-muted-foreground">-</span>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                      <Input type="number" placeholder="Max" className="pl-6 h-8 text-xs" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    {["Under $50", "$50 - $100", "$100 - $500", "Over $500"].map((range) => (
                      <div key={range} className="flex items-center space-x-2">
                        <Checkbox id={range} />
                        <label htmlFor={range} className="text-sm font-medium leading-none cursor-pointer">
                          {range}
                        </label>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>

              <Separator className="my-2" />

              <AccordionItem value="rating" className="border-none">
                <AccordionTrigger className="py-2 hover:no-underline font-medium text-sm">Customer Rating</AccordionTrigger>
                <AccordionContent className="pt-2 space-y-2">
                  {[4, 3, 2, 1].map((rating) => (
                    <div key={rating} className="flex items-center space-x-2">
                      <Checkbox id={`rating-${rating}`} />
                      <label htmlFor={`rating-${rating}`} className="flex items-center gap-1 text-sm font-medium leading-none cursor-pointer">
                        {rating} <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" /> & Up
                      </label>
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 space-y-6">
            {/* Top Bar: Results Count & Sorting */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Search Results</h1>
                <p className="text-sm text-muted-foreground mt-1">Showing 1-12 of 156 results for "Wireless"</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center border rounded-md p-1 bg-white">
                  <Button variant="ghost" size="icon" className="h-8 w-8 bg-slate-100">
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <List className="h-4 w-4" />
                  </Button>
                </div>
                
                <Select defaultValue="featured">
                  <SelectTrigger className="w-[180px] h-10 bg-white">
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="featured">Featured</SelectItem>
                    <SelectItem value="newest">Newest Arrivals</SelectItem>
                    <SelectItem value="price-low">Price: Low to High</SelectItem>
                    <SelectItem value="price-high">Price: High to Low</SelectItem>
                    <SelectItem value="rating">Avg. Customer Review</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Grid of Results */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <Card key={product.id} className="group overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow bg-white">
                  <div className="relative aspect-square overflow-hidden bg-slate-100">
                    <img 
                      src={product.image} 
                      alt={product.name}
                      className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                    />
                    {product.tag && (
                      <Badge className="absolute top-3 left-3 bg-white/90 text-black hover:bg-white/90 border-none font-medium">
                        {product.tag}
                      </Badge>
                    )}
                    <Button 
                      variant="secondary" 
                      size="icon" 
                      className="absolute top-3 right-3 h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 backdrop-blur-sm"
                    >
                      <Star className="h-4 w-4" />
                    </Button>
                  </div>
                  <CardContent className="p-4">
                    <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">
                      {product.category}
                    </div>
                    <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-primary transition-colors">
                      {product.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex items-center">
                        <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                        <span className="text-sm font-bold ml-1">{product.rating}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">({product.reviews} reviews)</span>
                    </div>
                  </CardContent>
                  <CardFooter className="p-4 pt-0 flex items-center justify-between">
                    <span className="text-xl font-bold">${product.price.toFixed(2)}</span>
                    <Button size="sm" className="rounded-full px-4">Add to Cart</Button>
                  </CardFooter>
                </Card>
              ))}
            </div>

            {/* Pagination / Load More */}
            <div className="flex flex-col items-center justify-center py-10 gap-4">
              <p className="text-sm text-muted-foreground">You've viewed 6 of 156 products</p>
              <div className="w-64 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-primary w-[3.8%]" />
              </div>
              <Button variant="outline" size="lg" className="mt-2 min-w-[200px]">
                Load More Results
              </Button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white py-12">
        <div className="container px-4 md:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
            <div className="col-span-2 lg:col-span-2">
              <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-primary mb-4">
                <div className="bg-primary text-white p-1 rounded-lg">
                  <Search className="h-5 w-5" />
                </div>
                <span>StoreSearch</span>
              </div>
              <p className="text-muted-foreground max-w-xs mb-6">
                The ultimate destination for discovery. Find exactly what you're looking for with our powerful search tools.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Shop</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary">Categories</a></li>
                <li><a href="#" className="hover:text-primary">New Arrivals</a></li>
                <li><a href="#" className="hover:text-primary">Best Sellers</a></li>
                <li><a href="#" className="hover:text-primary">Sale</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary">About Us</a></li>
                <li><a href="#" className="hover:text-primary">Careers</a></li>
                <li><a href="#" className="hover:text-primary">Press</a></li>
                <li><a href="#" className="hover:text-primary">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary">Help Center</a></li>
                <li><a href="#" className="hover:text-primary">Shipping</a></li>
                <li><a href="#" className="hover:text-primary">Returns</a></li>
                <li><a href="#" className="hover:text-primary">FAQ</a></li>
              </ul>
            </div>
          </div>
          <Separator className="my-8" />
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
            <p>© 2024 StoreSearch Inc. All rights reserved.</p>
            <div className="flex gap-6">
              <a href="#" className="hover:text-primary">Privacy Policy</a>
              <a href="#" className="hover:text-primary">Terms of Service</a>
              <a href="#" className="hover:text-primary">Cookie Policy</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default SearchPage;
