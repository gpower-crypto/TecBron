interface CategoryCardProps {
  imageSrc: string;
  label: string;
}

const CategoryCard = ({ imageSrc, label }: CategoryCardProps) => {
  return (
    <div className="flex flex-col items-center gap-[12px] flex-1 min-w-0">
      <div className="w-full h-[263px] overflow-hidden">
        <img
          src={imageSrc}
          alt={label}
          className="w-full h-full object-cover"
        />
      </div>
      <span className="text-[#262626] text-[14px] font-normal leading-[1.428em] tracking-[0.1em] text-center uppercase underline font-['Maison_Neue']">
        {label}
      </span>
    </div>
  );
};

const categories = [
  {
    id: "11:3398",
    label: "SHIRTS",
    imageSrc: "https://figma-alpha.s3.us-west-2.amazonaws.com/images/03678155738b7e5344c2e8ba1729f3c6e45f8123",
  },
  {
    id: "11:3401",
    label: "DENIM",
    imageSrc: "https://figma-alpha.s3.us-west-2.amazonaws.com/images/b852e792af76ab4f7016a6cfe1821731fbee64d0",
  },
  {
    id: "11:3404",
    label: "TEES",
    imageSrc: "https://figma-alpha.s3.us-west-2.amazonaws.com/images/37b8a04856cd39f9c7bfa244a8cb00746abb448f",
  },
  {
    id: "11:3407",
    label: "PANTS",
    imageSrc: "https://figma-alpha.s3.us-west-2.amazonaws.com/images/a892793fc9ea835f063c0d2d9a3252808d44548d",
  },
  {
    id: "11:3410",
    label: "SWEATERS",
    imageSrc: "https://figma-alpha.s3.us-west-2.amazonaws.com/images/36e9affa654ea6c5a65027ce55006ea78b04597b",
  },
  {
    id: "11:3413",
    label: "OUTERWEAR",
    imageSrc: "https://figma-alpha.s3.us-west-2.amazonaws.com/images/9492a0ecf50e4e3affa9e913e942076586267f92",
  },
];

export default function CategoryGrid() {
  return (
    <section className="flex flex-col items-center gap-[25px] py-[90px] px-[42px] w-full max-w-[1400px] mx-auto">
      <h2 className="text-[#262626] text-[24px] font-normal leading-[1.385em] font-['Maison_Neue']">
        Shop by Category
      </h2>
      <div className="flex flex-row self-stretch gap-[8px] w-full">
        {categories.map((category) => (
          <CategoryCard
            key={category.id}
            imageSrc={category.imageSrc}
            label={category.label}
          />
        ))}
      </div>
    </section>
  );
}
