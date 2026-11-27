import { ArrowRight } from "lucide-react";
import { Reveal, Scribble } from "@/components/motion";
import { LinkButton } from "@/components/ui/button";

export function ClosingBand() {
  return (
    <section className="mx-auto mt-24 max-w-6xl px-4">
      <Reveal>
        <div className="flex flex-col items-start justify-between gap-8 rounded-lg bg-band px-8 py-14 text-white sm:flex-row sm:items-center sm:px-12">
          <h2 className="max-w-md text-4xl leading-tight sm:text-5xl">
            Ready when you are. <Scribble>Find your slot.</Scribble>
          </h2>
          <LinkButton href="/places" variant="accent" size="lg">
            See availability
            <ArrowRight className="h-5 w-5" />
          </LinkButton>
        </div>
      </Reveal>
    </section>
  );
}
