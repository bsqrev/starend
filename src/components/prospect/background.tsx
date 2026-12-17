import type { CSSProperties } from "react";
import { SNOW } from "./snow-data";

/** The page's backdrop: the mint glow, the top arcs (public/prospect/bg.svg), and the drifting snow. */
export default function Background() {
  return (
    <div className="bgp" aria-hidden="true">
      <div className="glow">
        <div className="gl" style={{ left: "12%" }} />
        <div className="gl" style={{ left: "88%" }} />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- a decorative SVG at a fixed size */}
      <img className="gimg" alt="" src="/prospect/bg.svg" />
      <div className="snow">
        {SNOW.map((p, i) => (
          <i
            key={i}
            className={p.side === "l" ? "l" : "r"}
            style={
              {
                "--f": p.f,
                "--s": `${p.s}px`,
                "--o": p.o,
                "--d": p.d,
                "--dl": p.dl,
                "--x": p.x,
                "--t": p.t,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
