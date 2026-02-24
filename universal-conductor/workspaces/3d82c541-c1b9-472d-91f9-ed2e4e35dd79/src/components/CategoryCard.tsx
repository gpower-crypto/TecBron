import { Link } from 'react-router-dom';

interface CategoryCardProps {
  image: string;
  label: string;
  href?: string;
}

const CategoryCard = ({ image, label, href = "#" }: CategoryCardProps) => {
  return (
    <Link 
      to={href} 
      className="flex flex-col items-center gap-[12px] flex-1 min-w-0 group"
    >
      <div className="w-full h-[263px] overflow-hidden bg-[#F5F4F4]">
        <img 
          src={image} 
          alt={label} 
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <span className="text-[14px] leading-[1.4285714285714286em] font-normal tracking-[0.1em] text-[#262626] text-center underline uppercase">
        {label}
      </span>
    </Link>
  );
};

export default CategoryCard;
