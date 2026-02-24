import React from 'react';
import ProductCard from './ProductCard';
import { cn } from "@/lib/utils";

interface ColorOption {
  id: string;
  hex: string;
  name: string;
}

interface Product {
  id: string;
  image: string;
  title: string;
  price: number;
  salePrice?: number;
  colorName: string;
  colors: ColorOption[];
  tags?: string[];
  saleLabel?: string;
}

interface ProductGridProps {
  products: Product[];
  className?: string;
}

/**
 * ProductGrid component (ID: 4:182)
 * Renders a responsive grid of ProductCards.
 */
const ProductGrid: React.FC<ProductGridProps> = ({ products, className }) => {
  return (
    <div 
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-12 w-full max-w-[1400px] mx-auto px-4 md:px-8",
        className
      )}
    >
      {products.map((product) => (
        <ProductCard
          key={product.id}
          {...product}
        />
      ))}
    </div>
  );
};

export default ProductGrid;
