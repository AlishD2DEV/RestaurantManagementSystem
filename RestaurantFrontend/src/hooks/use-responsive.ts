import { useMediaQuery } from "react-responsive";

export const BREAKPOINTS = {
  tablet: 768, // >= 768px
  laptop: 1024, // >= 1024px
  desktop: 1280, // >= 1280px
} as const;

export interface ResponsiveState {
  isPhone: boolean; // < 768px
  isTablet: boolean; // 768px - 1023px
  isLaptop: boolean; // 1024px - 1279px
  isDesktop: boolean; // >= 1280px
}

export function useResponsive(): ResponsiveState {
  const isTabletUp = useMediaQuery({
    query: `(min-width: ${BREAKPOINTS.tablet}px)`,
  });
  const isLaptopUp = useMediaQuery({
    query: `(min-width: ${BREAKPOINTS.laptop}px)`,
  });
  const isDesktopUp = useMediaQuery({
    query: `(min-width: ${BREAKPOINTS.desktop}px)`,
  });

  return {
    isPhone: !isTabletUp,
    isTablet: isTabletUp && !isLaptopUp,
    isLaptop: isLaptopUp && !isDesktopUp,
    isDesktop: isDesktopUp,
  };
}

export default useResponsive;
