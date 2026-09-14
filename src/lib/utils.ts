import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  // Bangladesh time, matching the other Brandsquare apps.
  timeZone: "Asia/Dhaka",
});

export function formatDateTime(date: Date | null | undefined): string {
  return date ? dateTime.format(date) : "-";
}
