import { useEffect, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/build/pdf.mjs";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerUrl;

export default function PdfViewer({ url }) {
  const containerRef = useRef(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const container = containerRef.current;
    const loadingTask = getDocument({ url: new URL(url, window.location.href).href });
    let renderTask;
    let cancelled = false;

    async function renderPages() {
      try {
        const pdf = await loadingTask.promise;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (let index = 1; index <= pdf.numPages && !cancelled; index++) {
          const page = await pdf.getPage(index);
          if (cancelled) return;
          const { width } = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: container.clientWidth / width });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(viewport.width * dpr);
          canvas.height = Math.round(viewport.height * dpr);
          canvas.style.width = `${viewport.width}px`;
          canvas.className = "block h-auto max-w-full rounded-lg shadow-card";
          renderTask = page.render({ canvas, viewport, transform: [dpr, 0, 0, dpr, 0, 0] });
          await renderTask.promise;
          if (cancelled) return;
          container.appendChild(canvas);
          setStatus("ready");
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    }

    renderPages();
    return () => {
      cancelled = true;
      renderTask?.cancel();
      void loadingTask.destroy().catch(() => {
        // The worker may already have stopped.
      });
      container.replaceChildren();
    };
  }, [url]);

  return (
    <>
      {status === "loading" && <p role="status" className="py-16 text-center text-sm text-muted-foreground">Loading resume…</p>}
      {status === "error" && <p role="status" className="py-8 text-center text-sm text-muted-foreground">Could not load resume.</p>}
      <div ref={containerRef} className="grid w-full gap-4" />
    </>
  );
}
