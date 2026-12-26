import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Drag = {
  id: string;
  pointer: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  active: boolean;
  target: number | null;
  signature: string;
  grip: HTMLButtonElement;
};
type Ordering = {
  drag: Drag | null;
  start: (event: React.PointerEvent<HTMLButtonElement>, id: string) => void;
};
const OrderingContext = createContext<Ordering | null>(null);
const RowContext = createContext("");

export function ReorderList({
  ids,
  move,
  children,
  label,
}: {
  ids: string[];
  move: (from: number, to: number) => void;
  children: ReactNode;
  label: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const current = useRef<Drag | null>(null);
  const latest = useRef({ ids, move });
  latest.current = { ids, move };
  const [drag, setDrag] = useState<Drag | null>(null);
  const [notice, announce] = useState("");
  useEffect(() => {
    const root = list.current!;
    let frame = 0;
    function rows() {
      return Array.from(
        root.querySelectorAll<HTMLElement>("[data-reorder-row]"),
      ).filter((row) => row.closest("[data-reorder-list]") === root);
    }
    function target(d: Drag) {
      const box = root.getBoundingClientRect();
      const pane = root.closest("dialog, .entry-pane");
      const clip = pane?.getBoundingClientRect();
      if (
        d.x < box.left ||
        d.x > box.right ||
        d.y < Math.max(0, box.top, clip?.top ?? 0) ||
        d.y > Math.min(innerHeight, box.bottom, clip?.bottom ?? innerHeight)
      )
        return null;
      const elements = rows();
      let slot = elements.length;
      for (let i = 0; i < elements.length; i++) {
        const rect = elements[i].getBoundingClientRect();
        if (d.y < rect.top + rect.height / 2) {
          slot = i;
          break;
        }
      }
      const from = latest.current.ids.indexOf(d.id);
      return slot > from ? slot - 1 : slot;
    }
    function update() {
      const d = current.current;
      if (!d?.active) return;
      const next = target(d);
      if (next !== d.target) {
        d.target = next;
        setDrag({ ...d });
      }
    }
    function tick() {
      const d = current.current;
      if (!d?.active) {
        frame = 0;
        return;
      }
      let pane: HTMLElement | null = root.parentElement;
      while (
        pane &&
        !(
          pane.scrollHeight > pane.clientHeight &&
          /auto|scroll/.test(getComputedStyle(pane).overflowY)
        )
      )
        pane = pane.parentElement;
      const box = pane?.getBoundingClientRect() ?? {
        top: 0,
        bottom: innerHeight,
      };
      const bounds = root.getBoundingClientRect();
      if (d.x >= bounds.left && d.x <= bounds.right) {
        const top = Math.max(0, box.top),
          bottom = Math.min(innerHeight, box.bottom);
        const amount = d.y < top + 40 ? -12 : d.y > bottom - 40 ? 12 : 0;
        if (amount) {
          if (pane) pane.scrollTop += amount;
          else window.scrollBy(0, amount);
        }
      }
      update();
      frame = requestAnimationFrame(tick);
    }
    function moving(event: PointerEvent) {
      const d = current.current;
      if (!d || event.pointerId !== d.pointer) return;
      d.x = event.clientX;
      d.y = event.clientY;
      if (!d.active && Math.hypot(d.x - d.startX, d.y - d.startY) >= 6) {
        d.active = true;
        setDrag({ ...d });
        frame = requestAnimationFrame(tick);
      }
      if (d.active) {
        event.preventDefault();
        update();
      }
    }
    function finish(cancel: boolean) {
      const d = current.current;
      if (!d) return;
      current.current = null;
      cancelAnimationFrame(frame);
      frame = 0;
      setDrag(null);
      const { ids, move } = latest.current;
      const from = ids.indexOf(d.id);
      const to = target(d);
      if (
        !cancel &&
        d.active &&
        to !== null &&
        to !== from &&
        from >= 0 &&
        JSON.stringify(ids) === d.signature
      ) {
        move(from, to);
        announce("Moved to position " + (to + 1) + " of " + ids.length + ".");
      }
      requestAnimationFrame(() => {
        const row = rows().find((row) => row.dataset.reorderRow === d.id);
        row
          ?.querySelector<HTMLButtonElement>(".drag-grip")
          ?.focus({ preventScroll: true });
      });
    }
    const up = (e: PointerEvent) => {
      if (current.current?.pointer === e.pointerId) {
        current.current.x = e.clientX;
        current.current.y = e.clientY;
        finish(false);
      }
    };
    const cancel = () => finish(true);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && current.current) {
        e.preventDefault();
        e.stopImmediatePropagation();
        finish(true);
      }
    };
    root.addEventListener("pointermove", moving, { passive: false });
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", cancel);
    root.addEventListener("lostpointercapture", cancel);
    document.addEventListener("keydown", key, true);
    window.addEventListener("blur", cancel);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", moving);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", cancel);
      root.removeEventListener("lostpointercapture", cancel);
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", cancel);
    };
  }, []);
  function start(event: React.PointerEvent<HTMLButtonElement>, id: string) {
    if (!event.isPrimary || event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    current.current = {
      id,
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      target: null,
      signature: JSON.stringify(ids),
      grip: event.currentTarget,
    };
  }
  return (
    <OrderingContext.Provider value={{ drag, start }}>
      <div
        ref={list}
        data-reorder-list
        aria-label={label}
        className="reorder-list"
      >
        {children}
        <span className="sr-only" role="status">
          {notice}
        </span>
      </div>
    </OrderingContext.Provider>
  );
}

export function ReorderRow({
  id,
  index,
  children,
  className = "",
}: {
  id: string;
  index: number;
  children: ReactNode;
  className?: string;
}) {
  const ordering = useContext(OrderingContext);
  const d = ordering?.drag;
  const source = d?.active && d.id === id;
  const edge = d?.active && d.target === index && d.id !== id;
  // The target is a final index, so moving down inserts after the target row.
  const fromRow = d?.grip.closest("[data-reorder-row]");
  const from = fromRow
    ? Array.from(fromRow.parentElement!.children).indexOf(fromRow)
    : -1;
  return (
    <RowContext.Provider value={id}>
      <div
        data-reorder-row={id}
        className={
          className +
          " reorder-row" +
          (source ? " dragging" : "") +
          (edge ? (index > from ? " insert-after" : " insert-before") : "")
        }
      >
        {children}
      </div>
    </RowContext.Provider>
  );
}

export function Grip({ name }: { name: string }) {
  const ordering = useContext(OrderingContext);
  const id = useContext(RowContext);
  return (
    <button
      type="button"
      className="drag-grip"
      aria-label={"Drag " + name}
      title="Drag to reorder. You can also use the up and down buttons."
      onPointerDown={(event) => ordering?.start(event, id)}
    >
      <span aria-hidden="true">⠿</span>
    </button>
  );
}
