import { ChefHat, UtensilsCrossed } from "lucide-react";

// Left side panel: large screens only.
const BrandedLayout = () => (
  <div className="relative hidden h-[90%] w-[35%] flex-col justify-between overflow-hidden rounded-4xl bg-primary p-8 text-primary-foreground lg:flex">
    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em]">
      <UtensilsCrossed className="size-5" />
      Restaurant
    </div>

    <div className="space-y-6">
      <div className="flex size-28 items-center justify-center rounded-full bg-primary-foreground/10">
        <ChefHat className="size-16" strokeWidth={1.25} />
      </div>
      <div className="space-y-3">
        <h2 className="text-3xl font-semibold leading-tight">
          Every table. Every plate. One counter.
        </h2>
        <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/75">
          Take orders, track stock, run offers and close bills — all from one
          place.
        </p>
      </div>
    </div>

    <div className="flex gap-5 text-[11px] uppercase tracking-[0.2em] text-primary-foreground/60">
      <span>Floor</span>
      <span>Kitchen</span>
      <span>Billing</span>
    </div>
  </div>
);

// Top banner: mobile and tablet.
export const BrandedBanner = () => (
  <div className="flex w-full max-w-md items-center gap-3 rounded-2xl bg-primary px-4 py-3 text-primary-foreground lg:hidden">
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-foreground/10">
      <ChefHat className="size-6" />
    </span>
    <div>
      <p className="text-sm font-semibold">Restaurant</p>
      <p className="text-[11px] text-primary-foreground/75">
        Floor, kitchen and billing
      </p>
    </div>
  </div>
);

export default BrandedLayout;
