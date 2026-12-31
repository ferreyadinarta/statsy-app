import type { Metadata } from "next";
import PayClient from "./PayClient";

export const metadata: Metadata = {
  title: "Checkout | Statsy",
  robots: { index: false, follow: false },
};

export default function PayPage() {
  return <PayClient />;
}
