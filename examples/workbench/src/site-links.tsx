import { ExternalLinkIcon } from "lucide-react";
import * as React from "react";

const siteLinks = [
  { label: "Source code", href: "https://github.com/moritzbrantner/graph-editor" },
  {
    label: "Documentation",
    href: "https://github.com/moritzbrantner/graph-editor#readme",
  },
  { label: "Workflow Editor", href: "https://moritzbrantner.github.io/workflow-editor/" },
  { label: "Timeline Editor", href: "https://moritzbrantner.github.io/timeline-editor/" },
];

/** The links that leave this site: a row on wide screens, a "Links" menu on phones. */
export function SiteLinks() {
  return (
    <>
      <ul className="hidden flex-wrap items-center gap-x-4 text-xs sm:flex">
        {siteLinks.map((link) => (
          <li key={link.href}>
            <SiteLink {...link} className="underline underline-offset-2" />
          </li>
        ))}
      </ul>
      <details className="group relative sm:hidden">
        <summary className="inline-flex h-10 cursor-pointer list-none items-center rounded-md border bg-background px-3 text-sm font-medium group-open:bg-muted [&::-webkit-details-marker]:hidden">
          Links
        </summary>
        <ul className="absolute top-full right-0 z-50 mt-1 grid w-48 rounded-md border bg-popover p-1 text-sm shadow-lg">
          {siteLinks.map((link) => (
            <li key={link.href}>
              <SiteLink {...link} className="flex h-11 justify-between rounded px-3" />
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

function SiteLink({ label, href, className }: { label: string; href: string; className: string }) {
  return (
    <a href={href} className={`inline-flex items-center gap-1 hover:text-primary ${className}`}>
      {label}
      <ExternalLinkIcon className="size-3 shrink-0" aria-hidden="true" />
      <span className="sr-only">(other site)</span>
    </a>
  );
}
