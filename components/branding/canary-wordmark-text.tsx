import type React from "react";

/* "canary" as vector outlines, traced from NeueHaasDisplayMedium.ttf (the wordmark
   cut) with the corrected letter spacing from the brand lockup (same outlines
   as mobile-ios docs/images/lockup.svg) (also drawn by the footer's oversized wordmark). Using
   outlines instead of live text means the lockup can't shift while the webfont
   loads, and the element's box is the ink itself rather than a line box with
   unpredictable half-leading.

   viewBox is the x-height band only (baseline at y=0). The 'y' descender renders
   outside it via overflow:visible, so it doesn't count toward layout height. */
/** The wordmark outlines (baseline at y=0, x 19..2873, x-height 527, descender to 168). */
export const WORDMARK_PATH =
  "M282.0 15.0Q 163.0 15.0 91.0 -62.0Q 19.0 -139.0 19.0 -256.0Q 19.0 -373.0 89.5 -450.0Q 160.0 -527.0 275.0 -527.0Q 372.0 -527.0 433.0 -476.0Q 494.0 -425.0 508.0 -339.0H 375.0Q 368.0 -374.0 343.0 -396.0Q 318.0 -418.0 281.0 -418.0Q 221.0 -418.0 189.0 -375.0Q 157.0 -332.0 157.0 -256.0Q 157.0 -181.0 188.0 -137.5Q 219.0 -94.0 279.0 -94.0Q 368.0 -94.0 382.0 -181.0H 513.0Q 506.0 -96.0 444.0 -40.5Q 382.0 15.0 282.0 15.0Z M878.0 0.0Q 868.0 -13.0 862.0 -57.1H 860.0Q 838.0 -24.0 804.0 -6.0Q 770.0 12.0 709.0 12.0Q 628.0 12.0 579.0 -29.1Q 530.0 -70.1 530.0 -145.3Q 530.0 -223.4 584.0 -260.0Q 638.0 -296.6 736.0 -310.6Q 808.0 -320.6 834.0 -331.1Q 860.0 -341.6 860.0 -368.7Q 860.0 -396.8 838.0 -413.3Q 816.0 -429.8 774.0 -429.8Q 681.0 -429.8 675.0 -357.7H 554.0Q 557.0 -430.8 613.0 -478.9Q 669.0 -527.0 775.0 -527.0Q 991.0 -527.0 991.0 -337.6V -76.1Q 991.0 -18.0 1009.0 -5.0V 0.0Z M742.0 -83.2Q 798.0 -83.2 830.5 -112.2Q 863.0 -141.3 863.0 -181.3V -258.5Q 841.0 -245.5 768.0 -228.4Q 710.0 -215.4 686.0 -198.9Q 662.0 -182.3 662.0 -148.3Q 662.0 -83.2 742.0 -83.2Z M1190.0 -513.0V -443.0H 1193.0Q 1246.0 -527.0 1345.0 -527.0Q 1424.0 -527.0 1473.0 -473.5Q 1522.0 -420.0 1522.0 -335.0V 0.0H 1386.0V -315.0Q 1386.0 -357.0 1362.5 -383.0Q 1339.0 -409.0 1297.0 -409.0Q 1252.0 -409.0 1222.5 -376.0Q 1193.0 -343.0 1193.0 -291.0V 0.0H 1057.0V -513.0Z M1890.0 0.0Q 1880.0 -13.0 1874.0 -57.1H 1872.0Q 1850.0 -24.0 1816.0 -6.0Q 1782.0 12.0 1721.0 12.0Q 1640.0 12.0 1591.0 -29.1Q 1542.0 -70.1 1542.0 -145.3Q 1542.0 -223.4 1596.0 -260.0Q 1650.0 -296.6 1748.0 -310.6Q 1820.0 -320.6 1846.0 -331.1Q 1872.0 -341.6 1872.0 -368.7Q 1872.0 -396.8 1850.0 -413.3Q 1828.0 -429.8 1786.0 -429.8Q 1693.0 -429.8 1687.0 -357.7H 1566.0Q 1569.0 -430.8 1625.0 -478.9Q 1681.0 -527.0 1787.0 -527.0Q 2003.0 -527.0 2003.0 -337.6V -76.1Q 2003.0 -18.0 2021.0 -5.0V 0.0Z M1754.0 -83.2Q 1810.0 -83.2 1842.5 -112.2Q 1875.0 -141.3 1875.0 -181.3V -258.5Q 1853.0 -245.5 1780.0 -228.4Q 1722.0 -215.4 1698.0 -198.9Q 1674.0 -182.3 1674.0 -148.3Q 1674.0 -83.2 1754.0 -83.2Z M2201.0 -520.9V -437.6H 2204.0Q 2228.0 -483.3 2257.0 -505.2Q 2286.0 -527.0 2330.0 -527.0Q 2351.0 -527.0 2362.0 -522.9V -402.1H 2359.0Q 2290.0 -409.2 2248.0 -371.6Q 2206.0 -334.1 2206.0 -253.9V 0.0H 2070.0V -520.9Z M2433.0 168.0V 61.0H 2481.0Q 2557.0 61.0 2557.0 -9.2Q 2557.0 -44.2 2518.0 -152.0L 2380.0 -527.0H 2523.0L 2599.0 -289.7L 2632.0 -174.6H 2634.0Q 2648.0 -241.4 2664.0 -289.7L 2736.0 -527.0H 2873.0L 2694.0 13.0Q 2664.0 101.0 2626.5 134.5Q 2589.0 168.0 2513.0 168.0Z";

export function CanaryWordmarkText({ style, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden
      viewBox="19 -527 2854 527"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
      // Merged, not spread-over: a caller passing `style` must not drop
      // overflow:visible, or the 'y' descender gets clipped off the word.
      style={{ overflow: "visible", ...style }}
    >
      <path d={WORDMARK_PATH} />
    </svg>
  );
}
