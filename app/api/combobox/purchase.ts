import { ComboboxItem } from "@/type/combobox";
import { getPurchaseList } from "../purchase";

export async function getPurchaseCombobox(payload?: {
  q?: string | null;
  page?: number;
  limit?: number;
  customer_profile_id?: string;
}): Promise<{ data: ComboboxItem[] }> {
  const res = await getPurchaseList(payload);
  const data = res.data;
  const filteredData = data?.data.filter(
    (item) =>
      !item.package_name?.toLowerCase().includes("membership") &&
      ["1", "2"].includes(item.purchase_status_id),
  );

  return {
    data: (filteredData ?? []).map((item) => ({
      label: `${item.package_name} - ${item.product_name}\nActive Date: ${getActivePeriod(item)}`,
      value: String(item.id),
      data: item,
    })),
  };
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "2027-01-08 07:00:00" -> "8 Jan 2027"; null when there's no expiry yet
// (waiting packages get one on activation).
export function formatExpiryDate(expiredAt?: string | null) {
  const [y, m, d] = (expiredAt?.split(/[ T]/)[0] ?? "").split("-").map(Number);
  if (!y || !m || !d) return null;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// Packages for the member's package popup: an expired unlimited package
// (quota 0) is neither usable nor renewable, so it's left out.
export function visiblePackages<
  T extends { purchase_status_id: string; package_session_quota: number },
>(items: T[]) {
  return items.filter(
    (p) => !(p.purchase_status_id === "4" && p.package_session_quota === 0),
  );
}

// Add-on CTA only for packages that are done: completed (3) or expired (4).
// Unlimited packages (quota 0) can't take an add-on.
export function shouldOfferRenewal(item: {
  purchase_status_id: string;
  package_session_quota: number;
}) {
  if (item.package_session_quota === 0) return false;
  return item.purchase_status_id === "3" || item.purchase_status_id === "4";
}

export function getActivePeriod(item: {
  activated_at?: string | null;
  expired_at?: string | null;
}) {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  // not activated yet -> show today as the start date
  const activated = item.activated_at?.split(/[ T]/)[0] || today;
  const expired = item.expired_at?.split(/[ T]/)[0];
  // no expiry yet -> show only the start date instead of a dangling "-"
  return expired ? `${activated} - ${expired}` : activated;
}
