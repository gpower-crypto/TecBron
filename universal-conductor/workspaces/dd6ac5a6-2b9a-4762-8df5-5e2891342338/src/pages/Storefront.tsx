import HeroSection from "@/components/HeroSection";
import CategoryGrid from "@/components/CategoryGrid";
import ProductGrid from "@/components/ProductGrid";
import Footer from "@/components/Footer";
import Header from "@/components/Header";

const MOCK_PRODUCTS = [
  {
    id: "1",
    title: "The Waffle Long-Sleeve Crew",
    price: 42,
    originalPrice: 60,
    colorName: "Bone",
    image: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=400&auto=format&fit=crop",
    saleLabel: "30% off",
    tags: ["New Arrival", "Bestseller"],
    colors: [
      { name: "Bone", hex: "#E6DED8" },
      { name: "Black", hex: "#000000" },
      { name: "Navy", hex: "#1D2A44" },
    ],
  },
  {
    id: "2",
    title: "The Performance Chino",
    price: 98,
    colorName: "Dark Khaki",
    image: "https://images.unsplash.com/photo-1473966968600-fa804b869636?q=80&w=400&auto=format&fit=crop",
    tags: ["Uniform"],
    colors: [
      { name: "Dark Khaki", hex: "#8B8680" },
      { name: "Black", hex: "#000000" },
    ],
  },
  {
    id: "3",
    title: "The Premium-Weight Tee",
    price: 45,
    colorName: "White",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=400&auto=format&fit=crop",
    tags: ["Sustainable"],
    colors: [
      { name: "White", hex: "#FFFFFF" },
      { name: "Grey", hex: "#808080" },
    ],
  },
  {
    id: "4",
    title: "The Grade-A Cashmere Crew",
    price: 120,
    originalPrice: 150,
    colorName: "Heather Grey",
    image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=400&auto=format&fit=crop",
    saleLabel: "20% off",
    tags: ["Luxury"],
    colors: [
      { name: "Heather Grey", hex: "#A9A9A9" },
      { name: "Camel", hex: "#C19A6B" },
    ],
  },
];

const Storefront = () => {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />
      <main className="flex-grow">
        <HeroSection />
        <CategoryGrid />
        <ProductGrid title="Our Best-Sellers" products={MOCK_PRODUCTS} />
      </main>
      <Footer />
    </div>
  );
};

export default Storefront;
