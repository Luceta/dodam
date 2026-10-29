import type { Metadata } from "next";
import Link from "next/link";

import { careAreas } from "@/lib/dummy/care-areas";

export const metadata: Metadata = { title: "진료 안내" };

export default function Page() {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[1760px] flex-1 px-4 py-5 md:px-6 xl:pl-11 xl:pr-28"
    >
      <h1 className="font-heading text-display-2 font-bold text-foreground md:text-display-1">
        정신건강의학과는 어떤 때 방문할까요?
      </h1>

      <nav aria-label="진료 영역 바로가기" className="mt-6">
        <ul className="flex flex-wrap gap-3">
          {careAreas.map((area) => (
            <li key={area.id}>
              <Link
                href={`#${area.id}`}
                className="inline-flex min-h-13 items-center rounded-full border border-border bg-card px-5 text-body-lg text-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
              >
                {area.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-6">
        {careAreas.map((area) => (
          <section
            key={area.id}
            id={area.id}
            aria-labelledby={`${area.id}-heading`}
            className="scroll-mt-24 rounded-lg border border-border bg-card p-5 text-card-foreground md:p-7"
          >
            <h2
              id={`${area.id}-heading`}
              className="font-heading text-heading font-bold text-foreground"
            >
              {area.title}
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-6 text-body-lg text-foreground">
              {area.symptoms.map((symptom) => (
                <li key={symptom}>{symptom}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
