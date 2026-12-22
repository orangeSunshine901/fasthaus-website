"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { BadgePercent, Gift, Truck, Leaf, Shield } from "lucide-react";
import { GIFT_WITH_ORDER_ENABLED } from "@/lib/promotions";
import { currentWhiteFridayOffer, initialWhiteFridayOffer, subscribeToWhiteFridayOffer } from "@/lib/white-friday";
import AnnouncementRibbon from "@/components/animata/container/announcement-ribbon";
import styles from "./AnnouncementBar.module.css";

const items = [
  { icon: Truck, label: "Free shipping" },
  { icon: Leaf, label: "Eco-friendly materials" },
  { icon: Shield, label: "1-year warranty" },
];

// Fixed variation keeps the server and client markup identical while staggering the fall.
const snowflakes = Array.from({ length: 28 }, (_, index) => ({
  left: `${((index * 17) % 28 + 0.5) / 28 * 100}%`,
  "--snow-size": `${1.5 + (index * 7 % 5) * 0.35}px`,
  "--snow-duration": `${6 + (index * 3 % 7) * 0.7}s`,
  "--snow-delay": `${-(index * 1.73 % 10.2)}s`,
  "--snow-drift": `${(index * 7 % 21) - 10}px`,
  "--snow-opacity": 0.4 + (index * 3 % 5) * 0.05,
}) as CSSProperties);

function AnnouncementSnow() {
  return (
    <div className={styles.snow} aria-hidden="true">
      {snowflakes.map((style, index) => (
        <span key={index} className={styles.snowflake} style={style} />
      ))}
    </div>
  );
}

export default function AnnouncementBar({
  revealOnFirstScroll = false,
}: {
  revealOnFirstScroll?: boolean;
}) {
  const offer = useSyncExternalStore(subscribeToWhiteFridayOffer, currentWhiteFridayOffer, initialWhiteFridayOffer);
  const announcements = offer
    ? [{ icon: BadgePercent, label: `White Friday · ${offer.percent}% off sitewide · Use code ${offer.code}` }, ...items]
    : GIFT_WITH_ORDER_ENABLED
      ? [{ icon: Gift, label: "A gift with every lamp order" }, ...items]
      : items;
  const [lead, ...details] = announcements;
  const LeadIcon = lead.icon;

  return (
    <>
      <AnnouncementRibbon
        className="isolate md:hidden"
        data-home-announcement-reveal-item={revealOnFirstScroll ? "" : undefined}
        message={
          <div className="flex items-center gap-8 px-4 text-[var(--color-text-primary)]">
            {announcements.map(({ icon: Icon, label }) => (
              <span key={label} className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium">
                <Icon size={14} aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        }
      >
        <AnnouncementSnow />
      </AnnouncementRibbon>
      <div
        data-home-announcement-reveal-item={revealOnFirstScroll ? "" : undefined}
        className="relative isolate hidden h-11 w-full items-center overflow-hidden bg-[#ff7a1a] px-4 text-[var(--color-text-primary)] md:flex"
      >
        <AnnouncementSnow />
        <div className="relative z-10 mx-auto flex w-full max-w-[1280px] items-center justify-center gap-8 lg:gap-12">
          <span className="flex shrink-0 items-center gap-1.5 text-xs font-normal">
            <LeadIcon size={14} aria-hidden="true" />
            {lead.label}
          </span>
          <div className="hidden items-center gap-5 border-l border-current/20 pl-8 md:flex lg:gap-8 lg:pl-12">
            {details.map(({ icon: Icon, label }) => (
              <span key={label} className="flex items-center gap-1.5 whitespace-nowrap text-xs font-normal">
                <Icon size={14} aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
