import CategoryCard from './CategoryCard';

const CategoryGrid = () => {
  const categories = [
    {
      id: '11:3398',
      label: 'SHIRTS',
      imageSrc: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&q=80&w=400&h=600',
    },
    {
      id: '11:3401',
      label: 'DENIM',
      imageSrc: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&q=80&w=400&h=600',
    },
    {
      id: '11:3404',
      label: 'TEES',
      imageSrc: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=400&h=600',
    },
    {
      id: '11:3407',
      label: 'PANTS',
      imageSrc: 'https://images.unsplash.com/photo-1624371414361-e6e0ed2bf507?auto=format&fit=crop&q=80&w=400&h=600',
    },
    {
      id: '11:3410',
      label: 'SWEATERS',
      imageSrc: 'https://images.unsplash.com/photo-1614676471928-2ed0ad1061a4?auto=format&fit=crop&q=80&w=400&h=600',
    },
    {
      id: '11:3413',
      label: 'OUTERWEAR',
      imageSrc: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&q=80&w=400&h=600',
    },
  ];

  return (
    <section className="flex flex-col items-center gap-[25px] py-[90px] px-[42px] w-full max-w-[1400px] mx-auto">
      <h2 className="w-full text-center font-['Maison_Neue'] font-normal text-[24px] leading-[1.385em] text-[#262626]">
        Shop by Category
      </h2>
      <div className="flex flex-row justify-stretch items-stretch self-stretch gap-[8px] w-full">
        {categories.map((category) => (
          <div key={category.id} className="flex-1">
            <CategoryCard
              label={category.label}
              imageSrc={category.imageSrc}
            />
          </div>
        ))}
      </div>
    </section>
  );
};

export default CategoryGrid;
