"use client";

import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import { pack } from "@/pack.config";
import { colourOf, isValidCase, isValidChoice, type PackDesign, type Strip, type StripChoice } from "@/lib/pack";
import { setLiveFavicon } from "@/lib/favicon";
import { encodePack, PACK_COOKIE, type SavedPack } from "@/lib/pack-cookie";

/**
 * The single source of truth for the pack a customer is building.
 * The builder, the site theme, the floating patches, the hero patch and the
 * cart payload all read from this one state.
 */
type State = { strips: Strip[]; activeId: string; caseId: string };

type Action =
  | { type: "load"; state: State }
  | { type: "select"; id: string }
  | { type: "case"; id: string }
  | { type: "update"; patch: Partial<StripChoice> }
  | { type: "add" }
  | { type: "remove"; id: string };

const STORAGE_KEY = "pupi_pack_v2"; // v2: packs now start clear
/** A fresh pack: the minimum number of strips, in the default design. */
function makeInitial(): State {
  const defaults = pack.defaults as StripChoice;
  return {
    strips: Array.from({ length: pack.minStrips }, (_, i) => ({ id: `s${i + 1}`, ...defaults })),
    activeId: "s1",
    caseId: pack.defaults.case,
  };
}

const newId = () => `s${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "load":
      return action.state;
    case "select":
      return state.strips.some((s) => s.id === action.id) ? { ...state, activeId: action.id } : state;
    case "case":
      return isValidCase(action.id) ? { ...state, caseId: action.id } : state;
    case "update":
      return {
        ...state,
        strips: state.strips.map((s) => (s.id === state.activeId ? { ...s, ...action.patch } : s)),
      };
    case "add": {
      if (state.strips.length >= pack.maxStrips) return state;
      // A new strip starts as a copy of the one being edited.
      const source = state.strips.find((s) => s.id === state.activeId) ?? state.strips[0];
      const strip = { ...source, id: newId() };
      return { ...state, strips: [...state.strips, strip], activeId: strip.id };
    }
    case "remove": {
      if (state.strips.length <= pack.minStrips) return state;
      const strips = state.strips.filter((s) => s.id !== action.id);
      const activeId = state.activeId === action.id ? strips[Math.max(0, strips.length - 1)].id : state.activeId;
      return { ...state, strips, activeId };
    }
  }
}

function restore(): State | null {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    const strips: Strip[] = Array.isArray(raw?.strips)
      ? raw.strips.filter((s: unknown) => isValidChoice(s) && typeof (s as Strip).id === "string")
      : [];
    if (strips.length < pack.minStrips || strips.length > pack.maxStrips) return null;
    const activeId = strips.some((s) => s.id === raw.activeId) ? raw.activeId : strips[0].id;
    return { strips, activeId, caseId: isValidCase(raw.caseId) ? raw.caseId : pack.defaults.case };
  } catch {
    return null;
  }
}

type PackContext = {
  strips: Strip[];
  /** id of the case colour picked for the whole pack */
  caseId: string;
  /** what goes to the cart: every strip's design and the case */
  design: PackDesign;
  active: Strip;
  activeIndex: number;
  canAdd: boolean;
  canRemove: boolean;
  select: (id: string) => void;
  setCase: (id: string) => void;
  update: (patch: Partial<StripChoice>) => void;
  add: () => void;
  remove: (id: string) => void;
};

const Ctx = createContext<PackContext | null>(null);

export function usePack() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePack must be used inside <PackProvider>.");
  return ctx;
}

/**
 * `initial` is the pack saved in the shopper's cookie, read by the server, so
 * the first paint already shows their own patches.
 */
export function PackProvider({ initial, children }: { initial?: SavedPack | null; children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial ?? null, (i) => i ?? makeInitial());
  const loaded = useRef(false);

  // The pack survives reloads and trips to the cart or checkout.
  useEffect(() => {
    // Packs saved before the cookie existed are only in this browser's storage: bring them back once.
    if (!initial) {
      const saved = restore();
      if (saved) dispatch({ type: "load", state: saved });
    }
    loaded.current = true;
  }, [initial]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      document.cookie = `${PACK_COOKIE}=${encodeURIComponent(encodePack(state))}; path=/; max-age=31536000; samesite=lax`;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* private mode or full storage: the pack just won't persist */
    }
  }, [state]);

  const activeIndex = Math.max(0, state.strips.findIndex((s) => s.id === state.activeId));
  const active = state.strips[activeIndex];

  // Theme the whole site from the colour of the strip being edited.
  const theme = colourOf(active).ui;
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--pack-blush", theme.blush);
    root.setProperty("--pack-bubblegum", theme.bubblegum);
    root.setProperty("--pack-rose", theme.rose);
  }, [theme]);

  // The tab icon shows the strip being designed: its shape, in its colour.
  const iconShape = active.shape;
  const iconFill = colourOf(active).theme.bubblegum;
  useEffect(() => {
    setLiveFavicon(iconShape, iconFill);
  }, [iconShape, iconFill]);

  const value = useMemo<PackContext>(
    () => ({
      strips: state.strips,
      caseId: state.caseId,
      design: { strips: state.strips.map(({ size, shape, colour }) => ({ size, shape, colour })), case: state.caseId },
      active,
      activeIndex,
      canAdd: state.strips.length < pack.maxStrips,
      canRemove: state.strips.length > pack.minStrips,
      select: (id) => dispatch({ type: "select", id }),
      setCase: (id) => dispatch({ type: "case", id }),
      update: (patch) => dispatch({ type: "update", patch }),
      add: () => dispatch({ type: "add" }),
      remove: (id) => dispatch({ type: "remove", id }),
    }),
    [state.strips, state.caseId, active, activeIndex],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
