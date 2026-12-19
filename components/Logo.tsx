import Image from "next/image";

const FILES = { ink: "/brand/logo.svg", white: "/brand/logo-white.svg" };

/** The only way to show the logo in the app. Use the white tone on dark backgrounds. */
export function Logo({ tone = "ink", height = 32 }: { tone?: keyof typeof FILES; height?: number }) {
  return <Image src={FILES[tone]} alt="coldflow.ai" width={Math.round(height * 5.25)} height={height} loading="eager" unoptimized />;
}
