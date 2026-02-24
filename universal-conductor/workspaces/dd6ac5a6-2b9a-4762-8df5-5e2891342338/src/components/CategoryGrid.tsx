import React from 'react';
import CategoryCard from './CategoryCard';

/**
 * CategoryGrid component based on Figma ID 11:3395.
 * Displays a section title and a horizontal grid of categories.
 */
const CategoryGrid: React.FC = () => {
  const categories = [
    {
      label: 'SHIRTS',
      imageSrc: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1976&auto=format&fit=crop',
    },
    {
      label: 'DENIM',
      imageSrc: 'https://images.unsplash.com/photo-1542272604-787c3835535d?q=80&w=1926&auto=format&fit=crop',
    },
    {
      label: 'TEES',
      imageSrc: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=1974&auto=format&fit=crop',
    },
    {
      label: 'PANTS',
      imageSrc: 'https://images.unsplash.com/photo-1624371414361-e6e8ea062522?q=80&w=1974&auto=format&fit=crop',
    },
    {
      label: 'SWEATERS',
      imageSrc: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=2070&auto=format&fit=crop',
    },
    {
      label: 'OUTERWEAR',
      imageSrc: 'https://images.unsplash.com/photo-1539533377285-a92141974615?q=80&w=1974&auto=format&fit=crop',
    },
  ];

  return (
    <section
      className="flex flex-col items-center w-full bg-white mx-auto max-w-[1400px]"
      style={{
        // layout_1SDHN6
        padding: '90px 42px',
        gap: '25px',
      }}
    >
      {/* Shop by Category (11:3396) */}
      <h2
        style={{
          // Display/100
          fontFamily: '"Maison Neue", sans-serif',
          fontWeight: 400,
          fontSize: '24px',
          lineHeight: '1.385em',
          textAlign: 'center',
          color: '#262626', // fills 500
        }}
      >
        Shop by Category
      </h2>

      {/* Frame 1 (11:3397) - Category Grid */}
      <div
        className="flex flex-row w-full overflow-x-auto lg:overflow-x-visible pb-4 lg:pb-0"
        style={{
          // layout_FGY0IX
          gap: '8px',
          justifyContent: 'stretch',
          alignItems: 'stretch',
        }}
      >
        {categories.map((category, index) => (
          <CategoryCard
            key={index}
            label={category.label}
            imageSrc={category.imageSrc}
          />
        ))}
      </div>
    </section>
  );
};

export default CategoryGrid;
