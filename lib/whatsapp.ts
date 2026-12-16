import { getVariableDetail } from "@/app/api/variable";
import { Linking } from "react-native";

// wa.me needs the international form without "+" (0811… -> 62811…).
function toWaNumber(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

// Opens a chat with the gym's admin number (variable "Whatsapp").
export async function openAdminWhatsApp() {
  try {
    const res = await getVariableDetail({ variable: "Whatsapp" });
    const number = res.data?.value_string;
    if (!res.success || !number) {
      console.log("WhatsApp number not found");
      return;
    }
    await Linking.openURL(`https://wa.me/${toWaNumber(number)}`);
  } catch (err) {
    console.log("WhatsApp open error:", err);
  }
}
