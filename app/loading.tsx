import { Snowflake } from "@/components/ui/Snowflake";

/** The product's only loader. A page that arrives within 300 ms shows nothing at all. */
export default function Loading() {
  return (
    <div role="status" className="grid min-h-dvh animate-fade place-items-center [animation-delay:300ms]">
      <Snowflake size={72} turn lit />
      <span className="sr-only">Loading</span>
    </div>
  );
}
