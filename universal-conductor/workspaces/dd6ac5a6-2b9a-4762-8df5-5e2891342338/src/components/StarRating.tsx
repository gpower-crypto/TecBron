import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  max?: number;
  className?: string;
}

/**
 * StarRating component based on Figma IDs 4:369, 4:370, 4:371.
 */
const StarRating: React.FC<StarRatingProps> = ({
  rating,
  max = 5,
  className = '',
}) => {
  return (
    <div className={`flex flex-row gap-0.5 ${className}`}>
      {[...Array(max)].map((_, i) => {
        const starIndex = i + 1;
        const isFull = starIndex <= Math.floor(rating);
        const isHalf = !isFull && starIndex === Math.ceil(rating) && rating % 1 !== 0;

        return (
          <div key={i} className="w-4 h-4 flex items-center justify-center">
            {isFull ? (
              <Star size={16} fill="#262626" color="#262626" />
            ) : isHalf ? (
              <div className="relative w-4 h-4">
                <Star size={16} color="#262626" className="absolute inset-0" />
                <div className="absolute inset-0 overflow-hidden w-1/2">
                  <Star size={16} fill="#262626" color="#262626" />
                </div>
              </div>
            ) : (
              <Star size={16} color="#262626" />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default StarRating;
