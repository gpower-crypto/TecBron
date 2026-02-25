import React from 'react';

const Section02: React.FC = () => {
  const categories = [
    {
      imageRef: '5579fbd3736524dbd7cdfe296b0265abed73bf0b',
      text: 'Women’s Sweaters',
    },
    {
      imageRef: '185b8c704a06a61d2838b5b1e6fbd98a95b0beaa',
      text: 'Women’s Bottom',
    },
    {
      imageRef: '6c5758471ec72a172d4c1654161cc875e069f5a5',
      text: 'Women’s Boots',
    },
    {
      imageRef: '42ebd5f74fd43734b8a8f482cc8276b312f5ed3d',
      text: 'Men’s Best Sellers',
    },
  ];

  return (
    <div className="flex flex-col items-stretch gap-4 p-8" style={{ padding: '32px 156px' }}>
      <h2 className="text-xl font-bold" style={{ color: '#4C4C4B', fontSize: '14px', lineHeight: '1.2em', letterSpacing: '10%' }}>
        Popular Categories
      </h2>
      <div className="flex flex-row items-stretch justify-stretch gap-5" style={{ gap: '20px' }}>
        {categories.map((category, index) => (
          <div
            key={index}
            className="flex flex-col items-stretch gap-2.5"
            style={{ flex: 1, gap: '10px' }}
          >
            <img
              src={`/images/${category.imageRef}.png`} // Assuming images are in public/images/
              alt={category.text}
              className="w-full h-[340px] object-cover"
              style={{ height: '340px' }}
            />
            <p
              className="text-base font-normal underline"
              style={{
                color: '#4C4C4B',
                fontSize: '16px',
                lineHeight: '1.5em',
                letterSpacing: '4%',
              }}
            >
              {category.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Section02;
