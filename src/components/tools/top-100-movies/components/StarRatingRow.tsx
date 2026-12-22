import React from 'react';

interface StarRatingRowProps {
  rating: number;
  onRate: (newRating: number) => void;
  strokeColor: string;
  fillColor: string;
  size?: number;
  compact?: boolean;
  readOnly?: boolean;
}

export const StarRatingRow: React.FC<StarRatingRowProps> = ({
  rating,
  onRate,
  strokeColor,
  fillColor,
  size = 11,
  compact = false,
  readOnly = false,
}) => {
  return (
    <div
      className={`inline-flex items-center justify-center ${compact ? 'gap-[1.5px]' : 'gap-1'}`}
      role={readOnly ? undefined : 'group'}
      aria-label="5-star movie rating"
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const filled = starIndex <= rating;
        return (
          <button
            key={starIndex}
            type="button"
            disabled={readOnly}
            onClick={(e) => {
              e.stopPropagation();
              if (readOnly) return;
              onRate(rating === starIndex ? 0 : starIndex);
            }}
            title={readOnly ? undefined : `Rate ${starIndex} of 5 stars`}
            className={`inline-flex items-center justify-center shrink-0 p-0 border-0 bg-transparent transition-transform duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C99A2E] rounded-xs ${
              readOnly ? 'cursor-default' : 'cursor-pointer hover:scale-125'
            }`}
            style={{ width: `${size}px`, height: `${size}px`, lineHeight: 0 }}
          >
            <svg
              width={size}
              height={size}
              viewBox="0 0 24 24"
              fill={filled ? fillColor : 'none'}
              stroke={filled ? fillColor : strokeColor}
              strokeWidth={1.8}
              strokeLinejoin="round"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </button>
        );
      })}
    </div>
  );
};
