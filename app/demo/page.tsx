import type { Metadata } from "next";
import { DemoPlayer } from "@/components/demo/demo-player";

export const metadata: Metadata = {
  title: "Investor walkthrough · Keystone Launch Lab",
  description: "A guided run through Keystone Launch Lab with a fictional example venture.",
};

/** Public, scripted walkthrough for investor videos. No sign in, no AI calls, no database. */
export default function DemoPage() {
  return <DemoPlayer />;
}
