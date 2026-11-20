import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: "TokenCraft: design systems from atoms",
  description:
    "Pick colours, type, spacing and radius, watch a real website and dashboard change as you go, then send the system to Claude, Figma or your code.",
};

export default function Home() {
  return <Landing />;
}
