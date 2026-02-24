import { Link } from 'react-router-dom';

interface CategoryCardProps {
  label: string;
  imageSrc: string;
  href?: string;
}

/**
 * CategoryCard component (ID: deduced:category-card)
 * A card representing a category with an image and an underlined label.
 * Matches layout_F8Z9H6 and text style Text/300 - underline.
 */
const CategoryCard = ({ label, imageSrc, href = "#" }: CategoryCardProps) => {
  return (
    <Link 
      to={href}
      className="flex flex-col items-center gap-[12px] w-full group cursor-pointer"
    >
      {/* Image Container (layout_PBUWWO) */}
      <div className="w-full h-[263px] relative overflow-hidden bg-[#F5F4F4]">
        <img 
          src={imageSrc} 
          alt={label} 
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      </div>
      
      {/* Label (Text/300 - underline) */}
      <div className="w-full text-center">
        <span className="text-[#262626] font-['Maison_Neue',sans-serif] text-[14px] font-normal leading-[1.428em] tracking-[0.1em] underline uppercase">
          {label}
        </span>
      </div>
    </Link>
  );
};

export default CategoryCard;
