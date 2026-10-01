/** An audit point as shown: the minus sign (U+2212), not a hyphen, so it lines up with the plus and reads as "minus". */
export function formatPoints(points: number): string {
  return points > 0 ? `+${points}` : points < 0 ? `−${Math.abs(points)}` : "0";
}
