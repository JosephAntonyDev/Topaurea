import { useEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { TopItem } from "../../../domain/models/TopItem";

export function useSheetSwipe(
  ref: RefObject<HTMLDialogElement | null>,
  item: TopItem | null,
  previous: TopItem | null,
  next: TopItem | null,
  select: (item: TopItem) => void,
  dismiss: () => void,
) {
  const [preview, setPreview] = useState<{from: TopItem; to: TopItem} | null>(null);

  useEffect(() => {
    const sheet = ref.current;
    if (!sheet || !item) return;
    let start: Touch | undefined;
    let axis: "x" | "y" | undefined;
    let time = 0, scroll = 0, width = 0, offset = 0, direction = 0;
    let settling = false;
    let disposed = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const reset = () => {
      sheet.removeAttribute("data-drag");
      sheet.style.removeProperty("--drag");
      sheet.style.removeProperty("--preview-top");
      sheet.style.removeProperty("--side");
      start = axis = undefined;
      offset = direction = 0;
      settling = false;
    };

    const finish = async (cancel: boolean, now: number) => {
      if (!start || settling) return;
      start = undefined;
      if (!axis) return;
      settling = true;
      const vertical = axis === "y";
      const distance = Math.abs(offset);
      const fast = distance / Math.max(1, now - time) > .5;
      const threshold = vertical ? (fast ? 60 : 115) : (fast ? 30 : width * .24);
      const commit = !cancel && distance >= threshold;
      const target = !commit ? 0 : vertical ? sheet.offsetHeight : -direction * width;
      const elements = vertical ? [sheet] : Array.from(sheet.querySelectorAll(".detail-layout"));
      if (!reduced.matches) {
        const animations = elements.map((el, i) => {
          const shift = (n: number) => vertical ? "0px " + n + "px" : (n + i * direction * width) + "px 0px";
          return el.animate(
            [{translate: shift(offset)}, {translate: shift(target)}],
            {duration: commit ? 230 : 180, easing: "cubic-bezier(.18,.8,.2,1)", fill: "forwards"},
          );
        });
        await Promise.allSettled(animations.map(a => a.finished));
        animations.forEach(a => a.cancel());
      }
      if (disposed) return;
      const destination = direction > 0 ? next : previous;
      reset();
      flushSync(() => {
        setPreview(null);
        if (!commit) return;
        if (vertical) {
          sheet.close();
          dismiss();
        } else if (destination) {
          sheet.scrollTop = 0;
          select(destination);
        }
      });
    };

    const begin = (e: TouchEvent) => {
      if (settling || sheet.classList.contains("closing") || e.target === sheet) return;
      if (e.touches.length !== 1) {
        void finish(true, e.timeStamp);
        return;
      }
      start = e.touches[0];
      time = e.timeStamp;
      scroll = sheet.scrollTop;
      width = sheet.clientWidth;
    };
    const drag = (e: TouchEvent) => {
      if (!start || settling || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - start.clientX;
      const dy = e.touches[0].clientY - start.clientY;
      if (!axis) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        // Leave upward and already-scrolled vertical gestures to the browser.
        if (next && Math.abs(dx) > Math.abs(dy) * 1.3) axis = "x";
        else if (scroll <= 0 && dy > Math.abs(dx) * 1.3 && e.cancelable) axis = "y";
        else { start = undefined; return; }
        sheet.dataset.drag = axis;
        sheet.style.setProperty("--preview-top", scroll + "px");
      }
      if (e.cancelable) e.preventDefault();
      if (axis === "x") {
        offset = Math.max(-width, Math.min(width, dx));
        const side = dx < 0 ? 1 : -1;
        if (side !== direction) {
          direction = side;
          sheet.style.setProperty("--side", side * 100 + "%");
          const to = side > 0 ? next : previous;
          if (to) flushSync(() => setPreview({from: item, to}));
        }
      } else offset = Math.max(0, dy);
      sheet.style.setProperty("--drag", offset + "px");
    };
    const end = (e: TouchEvent) => {
      if (axis && e.cancelable) e.preventDefault();
      void finish(e.type === "touchcancel", e.timeStamp);
    };
    sheet.addEventListener("touchstart", begin, {passive: true});
    sheet.addEventListener("touchmove", drag, {passive: false});
    sheet.addEventListener("touchend", end, {passive: false});
    sheet.addEventListener("touchcancel", end);
    return () => {
      disposed = true;
      reset();
      sheet.removeEventListener("touchstart", begin);
      sheet.removeEventListener("touchmove", drag);
      sheet.removeEventListener("touchend", end);
      sheet.removeEventListener("touchcancel", end);
    };
  }, [ref, item, previous, next, select, dismiss]);

  return preview?.from === item ? preview.to : null;
}
