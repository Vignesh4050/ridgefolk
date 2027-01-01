"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
import { X, ArrowRight } from "lucide-react";
import type { Actor } from "@/lib/guard";
export type Variant = {
  id: number;
  price: number;
  stock: number;
  label: string;
  active: boolean;
};
export type Product = {
  category_id: number;
  trending: number;
  id: number;
  name: string;
  category: string;
  brand: string;
  description: string;
  featured: boolean;
  images: number[];
  variants: Variant[];
  reviews: { body: string; name: string; rating: number }[];
};
export type Bag = { cart: { id: number; qty: number }[]; wish: number[] };
export type Shop = {
  user: Actor | null;
  items: Product[];
  bag: Bag;
  change: (id: number, qty: number, added?: boolean) => Promise<void>;
  save: (id: number) => Promise<void>;
  notice: (s: string) => void;
  search: Record<string, string>;
};
export const Context = createContext<Shop>(null!);
export const useShop = () => useContext(Context);
export async function api(path: string, data?: unknown) {
  const res = await fetch(
    "/api/" + path,
    data === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
  );
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Could not complete that request.");
  return result;
}
export function useData(path: string) {
  const [data, set] = useState<any>(null),
    [error, fail] = useState(""),
    [version, bump] = useState(0);
  useEffect(() => {
    let live = true;
    fail("");
    set(null);
    api(path)
      .then((v) => {
        if (live) set(v);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [path, version]);
  const reload = () => bump((v) => v + 1);
  return {
    data,
    reload,
    pending: error ? (
      <p role="alert">
        {error}{" "}
        <button className="textlink" onClick={reload}>
          Retry
        </button>
      </p>
    ) : (
      <div role="status" className="placeholder p-8">
        Loading…
      </div>
    ),
  };
}
const variants = cva("btn", {
  variants: {
    tone: { primary: "primary", dark: "dark", outline: "outlineBtn" },
  },
  defaultVariants: { tone: "dark" },
});
export function Button({
  asChild = false,
  tone,
  className,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const C = asChild ? Slot : "button";
  return <C className={twMerge(variants({ tone }), className)} {...props} />;
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const el = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = el.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={el}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === el.current) close();
      }}
    >
      <div className="stack">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Empty({ title }: { title: string }) {
  return (
    <div className="empty stack">
      <h2>{title}</h2>
      <Button asChild>
        <a href="/shop">
          Explore gear <ArrowRight />
        </a>
      </Button>
    </div>
  );
}
export function Field({
  label,
  ...props
}: ComponentProps<"input"> & { label: string }) {
  return (
    <label>
      {label}
      <input required {...props} />
    </label>
  );
}
export function Form({
  action,
  children,
  className = "",
}: {
  action: (d: Record<string, string>) => Promise<void>;
  children: ReactNode;
  className?: string;
}) {
  const [busy, set] = useState(false),
    [error, fail] = useState("");
  return (
    <form
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<
          string,
          string
        >;
        set(true);
        fail("");
        try {
          await action(d);
        } catch (e: any) {
          fail(e.message);
        } finally {
          set(false);
        }
      }}
    >
      <fieldset disabled={busy} className="stack">
        {children}
      </fieldset>
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
    </form>
  );
}
export const src = (id: number) => "/gear/" + id + ".webp";
export function Logo() {
  return (
    <a className="logo" href="/" aria-label="Ridgefolk home">
      <svg viewBox="0 0 52 40" aria-hidden="true">
        <path
          fill="currentColor"
          d="M0 36 20 2l7 12-5 8-2-4L10 36zm16 0L33 7l19 29H41l-8-13-8 13z"
        />
      </svg>
      Ridgefolk
    </a>
  );
}
