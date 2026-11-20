import type { Metadata } from "next";
import { App } from "@/components/App";

export const metadata: Metadata = { title: "TokenCraft" };

/** The builder. Its screens are hash routes: #/new, #/s/<id>, #/view/<code>, #/share/<id>. */
export default function AppPage() {
  return <App />;
}
