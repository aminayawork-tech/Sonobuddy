'use client';

import { Home, Ruler, ClipboardList, Calculator, Microscope } from 'lucide-react';

/* Two-phone mockup of the SonoBuddy reference app (moved from the old homepage). */
const NAV_OVERLAY = [
  { label: 'Home',      Icon: Home },
  { label: 'Measures',  Icon: Ruler },
  { label: 'Protocols', Icon: ClipboardList },
  { label: 'Calc',      Icon: Calculator },
  { label: 'Pathology', Icon: Microscope },
];

function Phone({
  src, alt, className = '', activeNav = 0,
}: {
  src: string; alt: string; className?: string; activeNav?: number;
}) {
  return (
    <div className={`rounded-[38px] bg-black shadow-2xl overflow-hidden border-[3px] border-gray-800 relative ${className}`}>
      {/* Crop wrapper: negative margin hides the old nav bar at the bottom of the screenshot.
          % margins in CSS are relative to parent WIDTH — at any phone width W, the iPhone nav
          bar is ~21% of W, so -22% reliably clips it. overflow:hidden on this div does the cut. */}
      <div style={{ overflow: 'hidden', lineHeight: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="w-full block" style={{ marginBottom: '-22%' }} />
      </div>
      {/* Replacement black nav bar */}
      <div className="bg-black flex items-center justify-around px-1 pt-2 pb-1 -mt-px">
        {NAV_OVERLAY.map(({ label, Icon }, i) => (
          <div key={label} className="flex flex-col items-center gap-[2px]">
            <Icon
              size={14}
              strokeWidth={i === activeNav ? 2.5 : 1.8}
              className={i === activeNav ? 'text-sky-400' : 'text-white/70'}
            />
            <span className={`text-[7px] leading-none ${i === activeNav ? 'text-sky-400 font-semibold' : 'text-white/70'}`}>
              {label}
            </span>
          </div>
        ))}
      </div>
      {/* iOS home indicator */}
      <div className="bg-black flex items-center justify-center pb-2 pt-1">
        <div className="w-20 h-[3px] bg-white/30 rounded-full" />
      </div>
    </div>
  );
}

export function PhoneMockup() {
  return (
    <div className="relative w-[315px] sm:w-[370px] lg:w-[420px] h-[475px] sm:h-[535px] lg:h-[600px]">
      {/* Glow */}
      <div className="absolute inset-0 bg-sky-400/10 rounded-full blur-3xl scale-110" />
      {/* Back phone — largely behind front, sticks out right for depth */}
      <div className="absolute right-0 top-[30px] w-[185px] sm:w-[210px] lg:w-[235px]">
        <Phone src="/screenshots/IMG_9590.PNG" alt="SonoBuddy protocols screen" activeNav={2} />
      </div>
      {/* Front phone — z-10, larger */}
      <div className="absolute left-0 top-0 w-[210px] sm:w-[235px] lg:w-[265px] z-10">
        <Phone src="/screenshots/IMG_9588.PNG" alt="SonoBuddy home screen" activeNav={0} />
      </div>
    </div>
  );
}
