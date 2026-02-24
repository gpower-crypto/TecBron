import ProductCard from "./ProductCard";

const ProductGrid = () => {
  const products = [
    {
      id: "1",
      title: "The Relaxed Chino",
      price: "$98",
      imageSrc: "https://images.unsplash.com/photo-1473963441146-8342b414e29d?auto=format&fit=crop&q=80&w=400&h=600",
      badge: "Best Seller",
      colors: ["#262626", "#737373", "#DDDBDC"],
      rating: 4.5,
      reviewCount: 128,
    },
    {
      id: "2",
      title: "The Premium Weight Tee",
      price: "$45",
      originalPrice: "$55",
      imageSrc: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=400&h=600",
      badge: "Sale",
      colors: ["#FFFFFF", "#262626", "#D0021B"],
      rating: 4.8,
      reviewCount: 256,
    },
    {
      id: "3",
      title: "The Alpaca Crew",
      price: "$110",
      imageSrc: "https://images.unsplash.com/photo-1614676471928-2ed0ad1061a4?auto=format&fit=crop&q=80&w=400&h=600",
      badge: "New",
      colors: ["#737373", "#F5F4F4"],
      rating: 4.2,
      reviewCount: 64,
    },
    {
      id: "4",
      title: "The Performance Chino",
      price: "$98",
      imageSrc: "https://images.unsplash.com/photo-1624371414361-e6e0ed2bf507?auto=format&fit=crop&q=80&w=400&h=600",
      colors: ["#262626", "#DDDBDC"],
      rating: 4.7,
      reviewCount: 512,
    },
  ];

  return (
    <section className="w-full max-w-[1400px] mx-auto py-20 px-[72px]">
      <div className="flex flex-row justify-between items-end mb-10">
        <h2 className="font-['Maison_Neue'] font-normal text-3xl text-[#262626]">
          Featured Essentials
        </h2>
        <a href="#" className="font-['Maison_Neue'] font-normal text-sm text-[#262626] underline uppercase tracking-[0.1em]">
          Shop All
        </a>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {products.map((product) => (
          <ProductCard key={product.id} {...product} />
        ))}
      </div>
    </section>
  );
};

export default ProductGrid;
