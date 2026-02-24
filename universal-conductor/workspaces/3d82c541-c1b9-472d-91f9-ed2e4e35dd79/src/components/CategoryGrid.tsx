import CategoryCard from './CategoryCard';

const categories = [
  {
    label: 'SHIRTS',
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&q=80&w=400',
    href: '/category/shirts'
  },
  {
    label: 'DENIM',
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&q=80&w=400',
    href: '/category/denim'
  },
  {
    label: 'TEES',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=400',
    href: '/category/tees'
  },
  {
    label: 'PANTS',
    image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&q=80&w=400',
    href: '/category/pants'
  },
  {
    label: 'SWEATERS',
    image: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&q=80&w=400',
    href: '/category/sweaters'
  },
  {
    label: 'OUTERWEAR',
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&q=80&w=400',
    href: '/category/outerwear'
  }
];

const CategoryGrid = () => {
  return (
    <section className="flex flex-col items-center gap-[25px] py-[90px] px-[42px] w-full max-w-[1400px] mx-auto">
      <h2 className="text-[24px] leading-[1.385em] font-normal text-[#262626] text-center">
        Shop by Category
      </h2>
      <div className="flex flex-row flex-wrap lg:flex-nowrap justify-stretch items-stretch self-stretch gap-[8px] w-full">
        {categories.map((category) => (
          <CategoryCard
            key={category.label}
            label={category.label}
            image={category.image}
            href={category.href}
          />
        ))}
      </div>
    </section>
  );
};

export default CategoryGrid;
