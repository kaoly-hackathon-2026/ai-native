import { Tag } from "@/components/ui/Tag";

export type Doer = "AI" | "Code" | "A person";

/** Who does a thing, said in words, as /proof says it: the model in ink, our code and a person on white. */
export function By({ by }: { by: Doer }) {
  if (by === "AI")
    return (
      <Tag icon="spark" className="bg-ink! text-on-ink!">
        AI
      </Tag>
    );
  return (
    <Tag
      icon={by === "Code" ? "keyboard" : "user"}
      className="bg-page! shadow-card"
    >
      {by}
    </Tag>
  );
}
