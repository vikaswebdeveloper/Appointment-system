import { Compass } from "lucide-react";
import { LinkButton } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <span className="bg-brand flex h-14 w-14 items-center justify-center rounded-lg">
        <Compass className="h-7 w-7" />
      </span>
      <h1 className="mt-6 text-7xl">404</h1>
      <p className="mt-3 font-display text-2xl">This page wandered off</p>
      <p className="mt-2 text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className="mt-8 flex gap-3">
        <LinkButton href="/">Go home</LinkButton>
        <LinkButton href="/places" variant="outline">
          Book a slot
        </LinkButton>
      </div>
    </div>
  );
}
