import React from 'react';
import { 
  Search, 
  User, 
  ShoppingCart, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight, 
  ChevronUp, 
  Plus, 
  Minus, 
  Check, 
  ArrowLeft, 
  ArrowRight,
  Star,
  Facebook,
  Twitter,
  Linkedin,
  Download,
  List,
  CheckCircle,
  X,
  Trash2,
  StarHalf
} from 'lucide-react';

export type IconName = 
  | 'MagnifyingGlass' 
  | 'User' 
  | 'ShoppingCartSimple' 
  | 'CaretDown' 
  | 'CaretLeft' 
  | 'CaretRight' 
  | 'CaretUp' 
  | 'Plus' 
  | 'Minus' 
  | 'Check' 
  | 'ArrowLeft' 
  | 'ArrowRight' 
  | 'Star' 
  | 'StarHalf'
  | 'facebook' 
  | 'twitter' 
  | 'linkedin' 
  | 'download' 
  | 'download (1)' 
  | 'download (2)' 
  | 'List' 
  | 'CheckCircle' 
  | 'X' 
  | 'TrashSimple' 
  | 'Trash';

interface IconItemProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

const iconMap: Record<IconName, React.ElementType> = {
  MagnifyingGlass: Search,
  User: User,
  ShoppingCartSimple: ShoppingCart,
  CaretDown: ChevronDown,
  CaretLeft: ChevronLeft,
  CaretRight: ChevronRight,
  CaretUp: ChevronUp,
  Plus: Plus,
  Minus: Minus,
  Check: Check,
  ArrowLeft: ArrowLeft,
  ArrowRight: ArrowRight,
  Star: Star,
  StarHalf: StarHalf,
  facebook: Facebook,
  twitter: Twitter,
  linkedin: Linkedin,
  download: Download,
  'download (1)': Download,
  'download (2)': Download,
  List: List,
  CheckCircle: CheckCircle,
  X: X,
  TrashSimple: Trash2,
  Trash: Trash2,
};

/**
 * IconItem component based on Figma Icons set.
 * Maps Figma icon names to Lucide react icons with consistent styling.
 */
const IconItem: React.FC<IconItemProps> = ({
  name,
  size = 24,
  color = '#262626', // Default to "500" style
  strokeWidth = 2,
  className = '',
}) => {
  const IconComponent = iconMap[name];

  if (!IconComponent) {
    return null;
  }

  return (
    <IconComponent
      size={size}
      color={color}
      strokeWidth={strokeWidth}
      className={className}
    />
  );
};

export default IconItem;
