import { useResponsive } from "@/hooks/use-responsive";
import TabletBilling from "./layouts/tablet-billing";
import PhoneBilling from "./layouts/phone-billing";

export default function BillingPage() {
  const { isPhone } = useResponsive();

  if (isPhone) return <PhoneBilling />;
  return <TabletBilling />;
}
