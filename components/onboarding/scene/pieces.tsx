import type { ReactNode } from "react";
import React, { memo } from "react";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import type { ScenePalette } from "./palette";

/**
 * The drawings. Each one is still: the scene moves whole pieces around, so a
 * phone paints them once and only has to slide pictures after that.
 * Sizes are in scene units; `s` is how many points a unit takes.
 */
type PieceProps = { p: ScenePalette; s: number };

function Piece({ w, h, s, children }: { w: number; h: number; s: number; children: ReactNode }) {
  return (
    <Svg width={w * s} height={h * s} viewBox={`0 0 ${w} ${h}`}>
      {children}
    </Svg>
  );
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export const FAR = { w: 640, h: 130 };
/** Rooftops, a steeple, a mast and palms, all one tone. Repeats every 640. */
export const Skyline = memo(function Skyline({ p, s }: PieceProps) {
  return (
    <Piece {...FAR} s={s}>
      <G fill={p.far}>
        <Path d="M0 130V92h34l14-16 16 16h30V74h46v18h18l26-22 28 22h22V60h50v32h26l16-14 18 14h20V80h12V44l9-24 9 24v36h34v12h30l22-18 24 18h26V66h42v26h32l14-14 16 14h22v38Z" />
        <Path d="M560 130V22h3v108ZM553 34h17v3h-17ZM555 46h13v3h-13Z" />
        <Palm x={112} y={74} />
        <Palm x={300} y={78} />
        <Palm x={606} y={92} />
      </G>
    </Piece>
  );
});

function Palm({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M-2 0c1-14 1-26-1-38h4c2 12 2 24 1 38Z" />
      <Path d="M-1-38c-10-8-20-6-26 2 9-3 17-3 26-2ZM0-38c10-8 20-6 26 2-9-3-17-3-26-2ZM-1-39c-4-12-13-16-22-13 9 2 16 6 22 13ZM0-39c4-12 13-16 22-13-9 2-16 6-22 13Z" />
    </G>
  );
}

export const NEAR = { w: 720, h: 190 };
/** The rest of the market: a kiosk, umbrellas, a tree, a wall. Repeats every 720. */
export const Street = memo(function Street({ p, s }: PieceProps) {
  return (
    <Piece {...NEAR} s={s}>
      <Rect x={0} y={134} width={720} height={56} fill={p.wall} />
      <Rect x={0} y={130} width={720} height={7} fill={p.kerb} />
      {/* tree */}
      <Path d="M78 190c4-30 3-52-2-74h14c-4 24-3 46 2 74Z" fill={p.trunk} />
      <Path d="M84 18c26 0 40 16 42 34 18 8 24 26 14 42-10 17-34 22-56 20-26 3-50-2-60-20-8-16 0-34 16-42 4-20 20-34 44-34Z" fill={p.leafDark} />
      <Path d="M92 22c20 3 30 15 32 30 14 6 20 20 13 34-10 14-28 16-42 12-18 2-28-8-28-20-8-22 2-50 25-56Z" fill={p.leaf} />
      {/* kiosk */}
      <Rect x={176} y={84} width={104} height={106} fill={p.kiosk} />
      <Canopy x={228} y={56} w={124} h={42} a={p.kioskDark} b={p.cream} />
      <Rect x={188} y={102} width={80} height={38} fill={p.inside} />
      <Rect x={182} y={138} width={92} height={7} fill={p.kioskDark} />
      <Circle cx={228} cy={118} r={8} fill={p.skinB} />
      <Path d="M214 138c1-9 6-13 14-13s13 4 14 13Z" fill={p.plum} />
      {/* umbrellas */}
      <Umbrella p={p} x={344} y={84} a={p.orange} b={p.cream} />
      <Umbrella p={p} x={428} y={96} a={p.indigo} b={p.gold} />
      <Rect x={312} y={158} width={64} height={32} fill={p.shelf} />
      <Rect x={398} y={162} width={62} height={28} fill={p.shelf} />
      {range(5).map((i) => (
        <Circle key={i} cx={320 + i * 12} cy={154} r={6} fill={i % 2 ? p.orange : p.gold} />
      ))}
      {range(4).map((i) => (
        <Ellipse key={i} cx={408 + i * 14} cy={158} rx={7} ry={6} fill={i % 2 ? p.leaf : p.leafDark} />
      ))}
      {/* shop with a door */}
      <Rect x={512} y={70} width={134} height={120} fill={p.house} />
      <Path d="M500 72l16-18h126l16 18Z" fill={p.roof} />
      <Rect x={528} y={98} width={46} height={92} fill={p.indigo} />
      <Rect x={550} y={98} width={2} height={92} fill={p.houseShade} />
      <Rect x={590} y={100} width={40} height={34} fill={p.inside} />
      <Path d="M590 108h40M590 116h40M590 124h40" stroke={p.metal} strokeWidth={3} />
      <Path d="M684 190c2-20 2-36-1-52h8c-2 16-1 32 2 52Z" fill={p.trunk} />
      <Ellipse cx={688} cy={118} rx={26} ry={30} fill={p.leafDark} />
      <Ellipse cx={693} cy={113} rx={18} ry={22} fill={p.leaf} />
    </Piece>
  );
});

function Umbrella({ p, x, y, a, b }: { p: ScenePalette; x: number; y: number; a: string; b: string }) {
  return (
    <G>
      <Rect x={x - 2} y={y} width={4} height={104} fill={p.trunk} />
      <Canopy x={x} y={y - 26} w={96} h={48} a={a} b={b} />
    </G>
  );
}

export const SHOP = { w: 312, h: 300 };
/** Where the counter's opening sits inside the shop. */
export const OPENING = { x: 40, y: 104, w: 232, h: 112 };

export const ShopBack = memo(function ShopBack({ p, s }: PieceProps) {
  return (
    <Piece {...SHOP} s={s}>
      <Rect x={22} y={88} width={268} height={212} fill={p.shop} />
      <Rect x={OPENING.x} y={OPENING.y} width={OPENING.w} height={OPENING.h} fill={p.inside} />
      {/* shelves */}
      <Rect x={48} y={160} width={64} height={4} fill={p.shelf} />
      <Rect x={172} y={160} width={94} height={4} fill={p.shelf} />
      {/* folded cloth */}
      {[p.orange, p.gold, p.indigo, p.green].map((c, i) => (
        <Rect key={i} x={52} y={153 - i * 7} width={34 - (i % 2) * 3} height={6} rx={2} fill={c} />
      ))}
      {/* bottles */}
      {[p.gold, p.plum, p.green].map((c, i) => (
        <Path key={i} d={`M${92 + i * 8} 160v-14q0-4 2-5v-5h2v5q2 1 2 5v14Z`} fill={c} />
      ))}
      {/* enamel bowls */}
      <Path d="M176 160q-4-14-6-14h34q-2 0-6 14Z" fill={p.cream} />
      <Path d="M170 146h34v2.5h-34Z" fill={p.indigo} />
      <Path d="M179 146q-3-11-5-11h26q-2 0-5 11Z" fill={p.gold} />
      <Path d="M174 135h26v2h-26Z" fill={p.orange} />
      {/* calabashes and tins */}
      <Path d="M214 160c-9-2-11-14-3-18 3-2 2-7 4-11 3 4 2 9 5 11 8 4 6 16-3 18Z" fill={p.strawDark} />
      {[p.orange, p.green, p.gold].map((c, i) => (
        <Rect key={i} x={230 + i * 12} y={142 + (i % 2) * 3} width={10} height={18 - (i % 2) * 3} rx={1} fill={c} />
      ))}
    </Piece>
  );
});

/**
 * The canopy from the ODOS mark, on every stall in the street. Drawn 678 wide
 * and 264 tall, with its top middle at 0,0.
 */
function Canopy({ x, y, w, h, a, b }: { x: number; y: number; w: number; h: number; a: string; b: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${w / 678} ${h / 264})`}>
      <Path d="M-193 196A193 196 0 0 1 193 196Z" fill={b} />
      <Path
        d="M-189 198A189 198 0 0 1 0 0A63 198 0 0 0-63 198A63 66 0 0 1-189 198ZM63 198A63 198 0 0 0 0 0A189 198 0 0 1 189 198A63 66 0 0 1 63 198Z"
        fill={b}
      />
      <Path
        d="M-339 198A339 198 0 0 1 0 0A189 198 0 0 0-189 198A75 66 0 0 1-339 198ZM189 198A189 198 0 0 0 0 0A339 198 0 0 1 339 198A75 66 0 0 1 189 198Z"
        fill={a}
      />
      {/* On its own and in curves: two arcs meeting at the point leave a crack down the middle on large screens. */}
      <Path d="M-63 198C-63 89-35 0 0 0C35 0 63 89 63 198C63 234 35 264 0 264C-35 264-63 234-63 198Z" fill={a} />
    </G>
  );
}

export const ShopFront = memo(function ShopFront({ p, s }: PieceProps) {
  return (
    <Piece {...SHOP} s={s}>
      {/* counter, with room for the shop's painted name */}
      <Rect x={26} y={214} width={260} height={11} rx={2} fill={p.trim} />
      <Rect x={22} y={225} width={268} height={75} fill={p.shop} />
      <Rect x={22} y={225} width={268} height={5} fill={p.shopDark} />
      <Rect x={22} y={276} width={268} height={24} fill={p.shopDark} />
      {range(14).map((i) => (
        <Path
          key={i}
          d={`M${32 + i * 19.08} 279L${41 + i * 19.08} 288L${32 + i * 19.08} 297L${23 + i * 19.08} 288Z`}
          fill={i % 2 ? p.gold : p.trim}
        />
      ))}
      <Rect x={22} y={104} width={18} height={112} fill={p.shop} />
      <Rect x={272} y={104} width={18} height={112} fill={p.shop} />
      <Canopy x={156} y={6} w={308} h={112} a={p.awning} b={p.awningAlt} />
    </Piece>
  );
});

export const Shutter = memo(function Shutter({ p, s }: PieceProps) {
  return (
    <Piece w={OPENING.w} h={OPENING.h} s={s}>
      <Rect width={OPENING.w} height={OPENING.h} fill={p.shutter} />
      {range(13).map((i) => (
        <Rect key={i} y={6 + i * 8} width={OPENING.w} height={2} fill={p.shutterLine} />
      ))}
      <Rect y={OPENING.h - 6} width={OPENING.w} height={6} fill={p.shutterLine} />
      <Rect x={OPENING.w / 2 - 12} y={OPENING.h - 16} width={24} height={5} rx={2.5} fill={p.inside} />
    </Piece>
  );
});

export const SELLER = { w: 92, h: 112 };
/** Behind the counter, one hand on it. */
export const Seller = memo(function Seller({ p, s }: PieceProps) {
  return (
    <Piece {...SELLER} s={s}>
      <Path d="M10 112c0-30 8-44 26-48h18c18 4 28 18 28 48Z" fill={p.gold} />
      {/* print on the kaba */}
      {[
        [24, 84],
        [40, 78],
        [56, 84],
        [32, 98],
        [48, 94],
        [64, 98],
      ].map(([x, y], i) => (
        <G key={i}>
          <Circle cx={x} cy={y} r={5.5} fill={p.plum} />
          <Circle cx={x} cy={y} r={2.2} fill={p.cream} />
        </G>
      ))}
      <Path d="M10 112c0-18 3-30 9-38l8 5c-4 9-5 20-5 33Z" fill={p.orange} />
      <Path d="M82 112c0-18-3-30-10-38l-8 5c4 9 6 20 6 33Z" fill={p.orange} />
      <Path d="M36 64c2 8 16 8 18 0V52H36Z" fill={p.skinA} />
      <Ellipse cx={45} cy={43} rx={15.5} ry={17.5} fill={p.skinA} />
      {/* headwrap */}
      <Path d="M28 38c-4-18 6-28 20-27 13 1 18 12 14 26-10-7-24-7-34 1Z" fill={p.orange} />
      <Path d="M44 13c-4-12 6-17 11-10 8-6 17 2 9 11-6 6-14 5-20-1Z" fill={p.orange} />
      <Path d="M30 29c10-7 22-7 32 0M33 21c8-5 18-5 26 0" stroke={p.gold} strokeWidth={2.4} fill="none" />
      <Path d="M50 9c3 1 6 1 9-1" stroke={p.gold} strokeWidth={2} fill="none" />
      {/* face */}
      <Circle cx={43} cy={43} r={1.7} fill={p.hair} />
      <Circle cx={54} cy={43} r={1.7} fill={p.hair} />
      <Path d="M43 51q6 5.500 11 0Z" fill={p.cream} />
      <Circle cx={30} cy={51} r={2.6} fill={p.gold} />
    </Piece>
  );
});

export const SHOPPER = { w: 84, h: 172 };
/** Looks to the left, towards the counter. */
export const Shopper = memo(function Shopper({ p, s }: PieceProps) {
  return (
    <Piece {...SHOPPER} s={s}>
      {/* legs and sandals */}
      <Path d="M34 100h32l-2 64H52l-2-44-4 44H34Z" fill={p.indigo} />
      <Path d="M28 172q0-6 7-8h11v8ZM47 172q0-6 6-8h12v8Z" fill={p.strawDark} />
      {/* far arm, holding a phone */}
      <Path d="M36 66C28 76 22 82 12 84l1 8c14 0 24-6 31-15Z" fill={p.skinB} />
      <Rect x={5} y={71} width={11} height={20} rx={2.5} fill={p.hair} transform="rotate(-14 10 81)" />
      {/* shirt */}
      <Path d="M32 56c6-4 24-4 32 0 6 4 8 16 6 52H31c1-18-3-40 1-52Z" fill={p.cream} />
      <Path d="M46 53h8v55h-8Z" fill={p.green} />
      <Path d="M48 58h4M48 66h4M48 74h4M48 82h4M48 90h4M48 98h4" stroke={p.gold} strokeWidth={3} />
      {/* near arm */}
      <Path d="M60 58c9 3 11 18 8 44l-9-1c1-14 0-24-5-32Z" fill={p.cream} />
      <Path d="M59 100h9l-1 12c-1 4-7 4-8 0Z" fill={p.skinB} />
      {/* head */}
      <Path d="M43 56c2 5 11 5 13 0V44H43Z" fill={p.skinB} />
      <Ellipse cx={46} cy={34} rx={14.5} ry={16.5} fill={p.skinB} />
      <Path d="M33 28c-1-15 9-22 20-20 13 2 17 15 11 29-2 4-5 5-7 4 1-6-1-11-5-13-7 2-13 2-19 0Z" fill={p.hair} />
      <Circle cx={37} cy={35} r={1.6} fill={p.hair} />
      <Circle cx={46} cy={35} r={1.6} fill={p.hair} />
      <Path d="M36 42.500q5 4.500 9 0Z" fill={p.cream} />
      <Circle cx={57.500} cy={37} r={3} fill={p.skinB} />
    </Piece>
  );
});

export const BASKET = { w: 76, h: 82 };
/** A Bolgatanga basket: straw, dyed bands, leather handle. */
export const Basket = memo(function Basket({ p, s }: PieceProps) {
  return (
    <Piece {...BASKET} s={s}>
      <Path d="M14 42C12-6 64-6 62 42" stroke={p.trunk} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d="M14 42C12-6 64-6 62 42" stroke={p.strawDark} strokeWidth={2} strokeDasharray="4 4" fill="none" />
      <Path d="M6 38h64c0 22-6 34-13 42q-19 4-38 0C12 72 6 60 6 38Z" fill={p.straw} />
      <Path d="M6.500 46h63q-.6 6-1.800 11H8.300Q7 52 6.500 46Z" fill={p.plum} />
      <Path d="M10 63h56q-2 5-4.300 9H14.300Q12 68 10 63Z" fill={p.green} />
      <Path d="M8 56l5-9 5 9 5-9 5 9 5-9 5 9 5-9 5 9 5-9 5 9 5-9 5 9" stroke={p.gold} strokeWidth={2.600} fill="none" strokeLinejoin="round" />
      <Path d="M12 71l4-7 4 7 4-7 4 7 4-7 4 7 4-7 4 7 4-7 4 7 4-7 4 7" stroke={p.cream} strokeWidth={2} fill="none" strokeLinejoin="round" />
      <Rect x={3} y={35} width={70} height={7} rx={3.500} fill={p.strawDark} />
      <Path d="M8 38.500h60" stroke={p.straw} strokeWidth={2} strokeDasharray="5 3" />
    </Piece>
  );
});

export const BIKE = { w: 196, h: 178 };
export const WHEEL = 56;
/** Wheel centres and the crate, inside the bike. */
export const AXLES = { rear: { x: 42, y: 150 }, front: { x: 156, y: 150 } };
export const CRATE = { x: 4, y: 78, w: 62, h: 40 };

export const Wheel = memo(function Wheel({ p, s }: PieceProps) {
  return (
    <Piece w={WHEEL} h={WHEEL} s={s}>
      <Circle cx={28} cy={28} r={24} stroke={p.tyre} strokeWidth={8} fill="none" />
      <Circle cx={28} cy={28} r={18.500} stroke={p.metal} strokeWidth={2.500} fill="none" />
      <Path d="M28 10v36M10 28h36M15.300 15.300l25.400 25.400M40.700 15.300 15.300 40.700" stroke={p.metal} strokeWidth={1.600} />
      <Circle cx={28} cy={28} r={5.500} fill={p.metal} />
      <Circle cx={28} cy={13} r={2.200} fill={p.gold} />
    </Piece>
  );
});

export const BikeBody = memo(function BikeBody({ p, s }: PieceProps) {
  return (
    <Piece {...BIKE} s={s}>
      {/* crate, back wall */}
      <Rect x={CRATE.x + 2} y={CRATE.y - 2} width={CRATE.w - 4} height={14} fill={p.shopDark} />
      {/* swing arm, forks, exhaust */}
      <Path d="M42 150 84 140" stroke={p.metal} strokeWidth={6} strokeLinecap="round" />
      <Path d="M156 150 138 92" stroke={p.metal} strokeWidth={6} strokeLinecap="round" />
      <Path d="M100 148H58l-24-2v-6l26 1h40Z" fill={p.metal} />
      {/* engine and frame */}
      <Path d="M78 118h42l-6 34H86Z" fill={p.tyre} />
      <Path d="M84 126h30M84 133h29M85 140h27" stroke={p.metal} strokeWidth={2.400} />
      <Path d="M22 122q2-10 14-10h52l-6 16H40Z" fill={p.tyre} />
      <Path d="M84 112c4-14 20-20 40-18l14 8-8 20H90Z" fill={p.orange} />
      <Path d="M96 106c6-5 14-6 24-5" stroke={p.cream} strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* mudguards */}
      <Path d="M130 132c8-16 34-18 50 0l-5 3c-13-11-28-10-39 0Z" fill={p.orange} />
      <Path d="M14 136c4-15 26-22 44-10l-3 5c-14-7-28-4-36 6Z" fill={p.orange} />
      {/* lamp and bars */}
      <Path d="M138 88h12q8 0 8 9t-8 9h-10Z" fill={p.tyre} />
      <Path d="M152 89q7 1 7 8t-7 8Z" fill={p.glow} />
      <Path d="M140 92 132 74 122 72" stroke={p.tyre} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* rider: leg */}
      <Path d="M72 104c10-8 26-8 40 0 5 3 6 8 3 13l-13 28H91l9-26-26-1Z" fill={p.indigo} />
      <Path d="M89 143h13c8 1 13 4 13 9H89Z" fill={p.tyre} />
      {/* torso */}
      <Path d="M68 108c-2-24 4-44 18-52 8-4 18-2 21 6 4 12-3 30-7 46Z" fill={p.orange} />
      <Path d="M71 84q16 4 34-1l-2 8q-16 5-32 1Z" fill={p.cream} />
      {/* arm */}
      <Path d="M92 58c8-1 12 4 14 11l5 12 14-7 4 8-18 10c-4 2-8 1-10-3L89 70c-3-6-1-11 3-12Z" fill={p.orange} stroke={p.roof} strokeWidth={1} />
      <Circle cx={127} cy={77} r={5.500} fill={p.skinA} />
      {/* head and helmet */}
      <Path d="M91 56c4 5 12 5 14 0l1-10H92Z" fill={p.skinA} />
      <Path d="M84 40c-2-18 10-28 24-27 14 1 21 11 20 24l-2 9c-3 6-10 7-18 6-14 0-23-3-24-12Z" fill={p.cream} />
      <Path d="M107 28h21q2 8-2 17l-13-2q-7-5-6-15Z" fill={p.hair} />
      <Path d="M85 34c4-10 12-16 24-17" stroke={p.orange} strokeWidth={5} fill="none" strokeLinecap="round" />
    </Piece>
  );
});

export const CrateFront = memo(function CrateFront({ p, s }: PieceProps) {
  return (
    <Piece w={CRATE.w} h={CRATE.h} s={s}>
      <Path d="M0 4q0-4 4-4h54q4 0 4 4l-3 33q0 3-4 3H7q-4 0-4-3Z" fill={p.shop} />
      <Rect width={62} height={7} rx={3.500} fill={p.shopDark} />
    </Piece>
  );
});

export const HOUSE = { w: 330, h: 300 };
export const DOORWAY = { x: 122, y: 108, w: 84, h: 176 };

export const House = memo(function House({ p, s }: PieceProps) {
  return (
    <Piece {...HOUSE} s={s}>
      <Rect x={18} y={74} width={300} height={226} fill={p.house} />
      <Rect x={18} y={270} width={300} height={30} fill={p.houseShade} />
      {/* roof */}
      <Path d="M0 78 44 22h250l36 56Z" fill={p.roof} />
      <Path d="M52 24 22 76M88 24 70 76M126 24l-10 52M164 24v52M202 24l10 52M240 24l18 52M276 24l28 52" stroke={p.kerb} strokeOpacity={0.35} strokeWidth={2} />
      <Rect x={0} y={76} width={330} height={7} fill={p.trim} />
      {/* louvre window */}
      <Rect x={228} y={118} width={72} height={74} fill={p.trim} />
      <Rect x={234} y={124} width={60} height={62} fill={p.glass} />
      {range(7).map((i) => (
        <Rect key={i} x={234} y={130 + i * 8.500} width={60} height={2.400} fill={p.trim} />
      ))}
      <Rect x={262} y={124} width={4} height={62} fill={p.trim} />
      {/* pierced blocks */}
      {range(6).map((i) => (
        <G key={i} transform={`translate(${36 + (i % 2) * 32} ${120 + Math.floor(i / 2) * 32})`}>
          <Rect width={30} height={30} fill={p.houseShade} />
          <Path d="M15 3 27 15 15 27 3 15Z" fill={p.roof} />
          <Path d="M15 9 21 15 15 21 9 15Z" fill={p.houseShade} />
        </G>
      ))}
      {/* the open doorway */}
      <Rect x={DOORWAY.x - 7} y={DOORWAY.y - 7} width={DOORWAY.w + 14} height={DOORWAY.h + 7} fill={p.trim} />
      <Rect x={DOORWAY.x} y={DOORWAY.y} width={DOORWAY.w} height={DOORWAY.h} fill={p.glow} />
      <Rect x={DOORWAY.x} y={DOORWAY.y + DOORWAY.h - 22} width={DOORWAY.w} height={22} fill={p.strawDark} />
      {/* step */}
      <Rect x={98} y={284} width={132} height={16} fill={p.trim} />
      <Rect x={98} y={284} width={132} height={4} fill={p.kerb} />
      {/* pot */}
      <Path d="M262 270c-14-12-20-28-16-42 10 6 14 16 16 28 0-18 4-32 14-40 6 14 2 30-6 42 6-10 14-16 24-16-2 14-12 24-24 28Z" fill={p.leafDark} />
      <Path d="M248 266h36l-5 34h-26Z" fill={p.awning} />
      <Rect x={245} y={263} width={42} height={8} rx={2} fill={p.roof} />
    </Piece>
  );
});

export const Door = memo(function Door({ p, s }: PieceProps) {
  const { w, h } = DOORWAY;
  return (
    <Piece w={w} h={h} s={s}>
      <Rect width={w} height={h} fill={p.door} />
      <Rect x={10} y={12} width={w - 20} height={62} fill={p.doorDark} />
      <Rect x={10} y={86} width={w - 20} height={76} fill={p.doorDark} />
      <Path d={`M${w / 2} 18 ${w - 18} 43 ${w / 2} 68 18 43Z`} fill={p.gold} />
      <Path d={`M${w / 2} 30 ${w - 30} 43 ${w / 2} 56 30 43Z`} fill={p.door} />
      <Circle cx={w - 9} cy={92} r={3.500} fill={p.gold} />
    </Piece>
  );
});
