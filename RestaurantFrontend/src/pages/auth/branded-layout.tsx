import { useTheme } from "@/providers/theme-provider";

// Left side image: large screen ma matra
const BrandedLayout = () => {
  const { theme } = useTheme();
  const imgSrc =
    theme === "dark"
      ? "/ZippyBrandedDarkMode.png"
      : "/ZippyBrandedLightMode.png";

  return (
    <div className="hidden lg:block h-[90%] w-[35%] rounded-4xl overflow-hidden">
      <img
        src={imgSrc}
        className="w-full h-full object-cover"
        alt="Branded Layout"
        onError={(e) => {
          // Light image nabhaye dark nai fallback
          if ((e.target as HTMLImageElement).src.includes("Light")) {
            (e.target as HTMLImageElement).src = "/ZippyBrandedDarkMode.png";
          }
        }}
      />
    </div>
  );
};

// Top banner: mobile ma
export const BrandedBanner = () => {
  const { theme } = useTheme();
  const bannerSrc =
    theme === "dark" ? "/ZippyBannerDarkMode.png" : "/ZippyBannerLightMode.png";

  return (
    <div className="lg:hidden w- max-w-md overflow-hidden rounded-2xl">
      <img
        src={bannerSrc}
        className="w-full h-auto object-cover"
        alt="Zippy Banner"
        onError={(e) => {
          if ((e.target as HTMLImageElement).src.includes("Light")) {
            (e.target as HTMLImageElement).src = "/ZippyBannerDarkMode.png";
          }
        }}
      />
    </div>
  );
};

export default BrandedLayout;
