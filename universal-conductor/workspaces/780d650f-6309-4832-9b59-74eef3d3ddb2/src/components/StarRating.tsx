interface StarRatingProps {
  rating: number;
  count?: number;
}

const StarRating = ({ rating, count }: StarRatingProps) => {
  return (
    <div className="flex flex-row items-center gap-1">
      <div className="flex flex-row">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            className={`w-3 h-3 ${
              star <= rating ? "fill-[#262626]" : "fill-[#DDDBDC]"
            }`}
            viewBox="0 0 24 24"
          >
            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
          </svg>
        ))}
      </div>
      {count !== undefined && (
        <span className="font-['Maison_Neue'] font-normal text-[10px] text-[#737373]">
          ({count})
        </span>
      )}
    </div>
  );
};

export default StarRating;
