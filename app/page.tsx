import Image from "next/image";
import { Doors } from "@/components/Doors";
import { Logo } from "@/components/Logo";

export default function Home() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col justify-between gap-16 overflow-hidden px-6 py-8 sm:px-12 sm:py-12">
      <Image
        src="/brand/mark-white.svg"
        alt=""
        width={900}
        height={900}
        priority
        unoptimized
        className="absolute -right-72 -bottom-72 -z-10 size-[44rem] max-w-none drop-shadow-[0_0_28px_rgb(11_20_24/0.13)] sm:-right-40 sm:-bottom-52 sm:size-[58rem]"
      />
      <Logo height={32} />
      <div className="flex max-w-2xl flex-col gap-12">
        <h1 className="text-5xl font-medium tracking-tight text-balance sm:text-7xl">Every repair, all the way to the invoice.</h1>
        <Doors />
      </div>
    </main>
  );
}
