import type { Metadata } from "next";
import { LoadScreen } from "@/components/logistics/LoadScreen";
import { TODAY } from "@/lib/clock";
import { vanLoads } from "./load";

export const metadata: Metadata = { title: "Load the vans · coldflow.ai" };

/** For the logistics and purchasing manager, the evening before: what goes in which van, and why. */
export default function LogisticsPage() {
  return <LoadScreen date={TODAY} vans={vanLoads(TODAY)} />;
}
