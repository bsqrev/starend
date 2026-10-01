"use client";

/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The app switcher: the waffle in the header's tray and the menu it opens (the
 * handbook's "App switcher"): an EVACOR APPS label and a 3-column grid of every
 * app, each the Evacor mark in a 30px tile and the app's name, in the same order
 * in every app. The current app's tile leads to its own home; Evacor to the
 * console's home; every other app through the console's /launch, which checks
 * access in the active workspace and hands the session over.
 */

import { useRef } from "react";
import { SUITE_APPS, suiteHref, type SuiteChromeLinks, suiteAppFullName } from "./suite-apps";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import { useMenuPlace } from "./suite-menus";
import { trayButtonClasses } from "./suite-styles";
import { Menu, MenuContent, MenuTrigger } from "../evacor-ui/menu";
import { labelClasses } from "../evacor-ui/popup";

function Mark() {
  return (
    <svg
      className="block h-[18px] w-[8.56px] shrink-0 text-(--logo)"
      viewBox="0 0 116 243.82"
      fill="currentColor"
      aria-hidden
      focusable="false"
    >
      <path d="M116,2.32v54.03c0,.82-.43,1.57-1.13,1.99L28.72,109.87c-.69.42-1.56.44-2.27.06L1.24,96.62c-.76-.4-1.24-1.19-1.24-2.05v-52.44c0-1.75,1.86-2.86,3.4-2.05l21.49,11.35c.72.38,1.58.36,2.27-.06L112.49.33c1.54-.92,3.51.19,3.51,1.99Z" />
      <path d="M116,69.13v54.03c0,.82-.43,1.57-1.13,1.99l-86.15,51.53c-.69.42-1.56.44-2.27.06l-25.21-13.31c-.76-.4-1.24-1.19-1.24-2.05v-52.43c0-1.75,1.86-2.86,3.4-2.05l21.49,11.35c.72.38,1.58.36,2.27-.06l85.33-51.04c1.54-.92,3.51.19,3.51,1.99Z" />
      <path d="M116,135.95v54.03c0,.82-.43,1.57-1.13,1.99l-86.15,51.53c-.69.42-1.56.44-2.27.06l-25.21-13.31c-.76-.4-1.24-1.19-1.24-2.05v-52.44c0-1.75,1.86-2.86,3.4-2.05l21.49,11.35c.72.38,1.58.36,2.27-.06l85.33-51.03c1.54-.92,3.51.19,3.51,1.99Z" />
    </svg>
  );
}

export function AppLauncher({ links, subtitle }: { links: SuiteChromeLinks; subtitle?: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const place = useMenuPlace(button, "w-[300px] p-2");
  return (
    <Menu modal={false}>
      <MenuTrigger ref={button} className={trayButtonClasses} title="Switch app" aria-label="Switch app">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          {[3.5, 8, 12.5].map((cy) =>
            [3.5, 8, 12.5].map((cx) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.3" />),
          )}
        </svg>
      </MenuTrigger>
      <MenuContent {...place} aria-label="Evacor apps">
        <div className={labelClasses}>Evacor apps</div>
        <div className="grid grid-cols-3 gap-1">
          {SUITE_APPS.map((app) => (
            <BaseMenu.LinkItem
              key={app.slug}
              href={suiteHref.appTile(links, app.slug)}
              closeOnClick
              className={[
                "flex cursor-pointer flex-col items-center gap-1.5 rounded-(--r) border-0 bg-transparent px-1 py-3 text-t1 outline-none",
                "[transition:background_var(--dur-1)_var(--ease),scale_var(--dur-2)_var(--spring)]",
                "hover:bg-fill1 hover:text-t-hover data-highlighted:bg-fill1 data-highlighted:text-t-hover aria-[current=true]:bg-fill1",
                "active:scale-[.97] active:duration-(--dur-1) active:ease-(--ease)",
              ].join(" ")}
              title={suiteAppFullName(app)}
              aria-current={app.slug === links.app ? "true" : undefined}
            >
              <span className="flex size-[30px] items-center justify-center rounded-(--r) border border-solid border-bd-chip bg-fill1">
                <Mark />
              </span>
              <span className="text-center text-[12px] font-medium tracking-[-.01em]">{app.name}</span>
            </BaseMenu.LinkItem>
          ))}
        </div>
        {subtitle ? (
          <div className="mt-1.5 truncate border-t border-solid border-bd-rule px-1.5 pt-2 pb-0.5 text-[12px] text-t-faint">
            {subtitle}
          </div>
        ) : null}
      </MenuContent>
    </Menu>
  );
}
