import NavMenuLinks from "./NavMenuLinks";
import FeaturedShopCard from "./FeaturedShopCard";

const NavMenuContent = () => {
  return (
    <div className="flex flex-row items-stretch justify-stretch gap-6 px-[140px] pt-[54px] pb-[90px] w-full bg-white border-t border-[#DDDBDC]">
      <NavMenuLinks
        title="HIGHLIGHTS"
        links={[
          "Shop All New Arrivals",
          "The Gift Guide",
          "New Bottoms",
          "New Tops",
          "T-Shirt Bundles",
          "Under $100",
        ]}
      />
      <NavMenuLinks
        title="FEATURED SHOPS"
        links={[
          "The Holiday Outfit Edit",
          "Giftable Sweaters",
          "Uniform & Capsule",
          "The Performance Chino Shop",
          "Top Rated Men’s Clothing",
        ]}
      />
      <FeaturedShopCard
        title="The Holiday\nOutfit Edit"
        image="https://firebasestorage.googleapis.com/v0/b/dev-sandbox-23.appspot.com/o/mpUju8jQNgo3YvulsV63mR%2Fef24cf8636a869955542b4877828066fbfe370b8?alt=media&token=ef24cf8636a869955542b4877828066fbfe370b8"
      />
      <FeaturedShopCard
        title="Giftable \nSweaters"
        image="https://firebasestorage.googleapis.com/v0/b/dev-sandbox-23.appspot.com/o/mpUju8jQNgo3YvulsV63mR%2F2deee9f42a3050b0020bf6d5ecfcade4ffeddafa?alt=media&token=2deee9f42a3050b0020bf6d5ecfcade4ffeddafa"
      />
    </div>
  );
};

export default NavMenuContent;
