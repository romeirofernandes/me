import { lazy, Suspense, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Download01Icon from "@hugeicons/core-free-icons/Download01Icon";
import File02Icon from "@hugeicons/core-free-icons/File02Icon";
import { profile } from "@/content/profile";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { IconBox } from "@/components/ui/IconBox";

function ResumeLoadError() {
  return (
    <p role="status" className="py-16 text-center text-sm text-muted-foreground">
      The preview couldn’t load. You can download the resume or open it in a new tab.
    </p>
  );
}

const PdfViewer = lazy(() =>
  import("@/components/ui/PdfViewer").catch(() => ({ default: ResumeLoadError })),
);
const FILE_NAME = profile.resume.split("/").pop();

/**
 * The resume, as a sheet that matches the rest of the site: glossy header,
 * pages laid on a faint striped tray, a page-shaped placeholder while loading.
 * Radii are concentric: 20px panel, 8px padding, 12px tray, 6px pages.
 */
export function ResumeDialog({ open, onClose }) {
  const [pages, setPages] = useState(null);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      label="Resume"
      className="flex max-h-[calc(100dvh-1.5rem)] max-w-3xl flex-col overflow-hidden rounded-[20px] bg-background p-2 sm:max-h-[calc(100dvh-4rem)]"
    >
      <header className="flex items-center gap-3 px-2 pt-1 pb-3">
        <IconBox>
          <HugeiconsIcon icon={File02Icon} size={16} strokeWidth={2} />
        </IconBox>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] leading-tight font-semibold tracking-tight">Resume</h2>
          <p className="truncate font-mono text-[11px] text-faint-foreground">
            {FILE_NAME}
            {pages && ` · ${pages} ${pages === 1 ? "page" : "pages"}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button as="a" href={profile.resume} aria-label="Download resume" download size="sm" className="rounded-[10px]">
            <HugeiconsIcon icon={Download01Icon} size={14} />
            <span className="hidden sm:inline">Download</span>
          </Button>
          <Button
            as="a"
            href={profile.resume}
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
            size="icon-sm"
            aria-label="Open in a new tab"
            className="rounded-[10px]"
          >
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} />
          </Button>
          <Button variant="secondary" size="icon-sm" onClick={onClose} aria-label="Close" sound={null} className="rounded-[10px]">
            <HugeiconsIcon icon={Cancel01Icon} size={15} />
          </Button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl bg-surface/60 ring-1 ring-line">
        <div aria-hidden="true" className="diagonal-stripes pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative p-3 sm:p-6">
          <Suspense fallback={<div className="pdf-skeleton aspect-[1/1.414] w-full rounded-md bg-surface shadow-card" />}>
            <PdfViewer url={profile.resume} onLoad={setPages} />
          </Suspense>
        </div>
      </div>
    </Dialog>
  );
}
