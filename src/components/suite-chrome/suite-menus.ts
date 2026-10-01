"use client";

/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * Where the shell's menus open. Internal to the shell (suite-chrome, suite-site,
 * app-launcher): each bar says where its menus hang, and every menu in it lines up.
 */

import { createContext, useContext, type RefObject } from "react";
import { cn } from "../evacor-ui/cn";
import type { MenuContentProps } from "../evacor-ui/menu";

/**
 * Where the menus of a bar open from: the tray (or the slot a button sits in), not the
 * button itself, so every menu of the tray lines up with its end. A menu outside a bar
 * (SuiteProfileMenu on its own) opens from its button.
 */
export type MenuPlace = {
  anchor: RefObject<HTMLElement | null>;
  align: "start" | "end";
  /** Gap under the anchor's border box. */
  sideOffset: number;
  /** Along the aligned edge; positive moves inwards. */
  alignOffset: number;
  /** Width and limits the bar gives its menus. */
  className?: string;
};

export const MenuPlaceContext = createContext<MenuPlace | null>(null);

/** The shell's menus never flip or slide: they open where the handbook draws them. */
const STAY: MenuContentProps["collisionAvoidance"] = { side: "none", align: "none" };

/** The MenuContent props for a shell menu opened by `trigger`, with the popup's own classes. */
export function useMenuPlace(trigger: RefObject<HTMLElement | null>, className: string) {
  const place = useContext(MenuPlaceContext);
  return {
    anchor: place?.anchor ?? trigger,
    align: place?.align ?? "end",
    sideOffset: place?.sideOffset ?? 8,
    alignOffset: place?.alignOffset ?? 0,
    // Inside the bar it hangs from, as the recipe drew it: it moves with the bar, and lands on
    // the same (sometimes half) pixels. On its own, at the end of <body>, under its button.
    container: place?.anchor,
    positionMethod: place ? "absolute" : "fixed",
    collisionAvoidance: STAY,
    matchTriggerWidth: false,
    className: cn(className, place?.className),
  } satisfies Partial<MenuContentProps>;
}
