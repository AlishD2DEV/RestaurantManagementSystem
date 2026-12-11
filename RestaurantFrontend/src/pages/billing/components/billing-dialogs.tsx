import {
  EditQuantityDialog,
} from "./edit-quantity-dialog";

import type { T_BillingContext } from "../hooks/use-billing";
import { BillReceiptDialog } from "@/components/dialog/bill-receipt-dialog";

/**
 * The confirmation dialogs the billing screen owns. Each layout forwards
 * `billing` here so the receipt appears regardless of device, and the edit-
 * quantity dialog opens whenever a row's edit handle is tapped.
 */
const BillingDialogs = ({ billing }: { billing: T_BillingContext }) => {
  return (
    <>
      {/* ── Edit quantity ────────────────────────────────────────────────── */}
      {billing.openCartUpdateDialog &&
        billing.editingItem && (
          <EditQuantityDialog
            open={billing.openCartUpdateDialog}
            onOpenChange={billing.setOpenCartUpdateDialog}
            editingItem={billing.editingItem}
            visibleCart={billing.setVisibleBillingItems}
            actualCart={billing.setBillingItems}
          />
        )}

      {/* ── Bill receipt ─────────────────────────────────────────────────── */}
      {billing.billReceiptOpen && (
        <BillReceiptDialog
          open={billing.billReceiptOpen}
          onOpenChange={billing.setBillReceiptOpen}
          bill={billing.createdBill}
        />
      )}
    </>
  );
};

export default BillingDialogs;
