import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

const WELCOME_HERO_SRC = '/src/assets/images/welcome_anatomy_hero_1798122746199.jpg';

/**
 * Full-screen minimalist Welcome Page shown at the start of a new session.
 * Intentionally excludes search bars, emergency banners, notifications,
 * hospital finder, feature cards, bottom nav, settings, menus, and login forms.
 */
export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onGetStarted }) => {
  const [leaving, setLeaving] = useState(false);

  const handleEnter = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => {
      onGetStarted();
    }, 260);
  };

  return (
    <div
      className={`fixed inset-0 z-50 min-h-screen w-full overflow-hidden bg-[#071521] text-white transition-opacity duration-300 ${
        leaving ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Full-bleed photorealistic anatomy learning environment background */}
      <img
        src={WELCOME_HERO_SRC}
        alt="Modern medical anatomy learning environment"
        className="absolute inset-0 w-full h-full object-cover object-[72%_center] sm:object-[68%_center]"
      />

      {/* Cinematic dark navy and teal gradients ensuring high contrast legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#06121D]/94 via-[#071C2B]/78 to-[#071521]/28"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#06121D]/92 via-transparent to-[#04101A]/55"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(0,139,137,0.28),transparent_58%)]"
      />

      {/* Minimalist Foreground Composition */}
      <main className="relative z-10 min-h-screen w-full max-w-6xl mx-auto px-6 sm:px-12 py-10 sm:py-14 flex flex-col justify-between">
        {/* Original AnatoScan AI Logo & Wordmark */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#008B89]/20 border border-[#4CD6D2]/35 backdrop-blur-sm flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 36 36"
              className="w-7 h-7"
              aria-hidden="true"
            >
              <path
                d="M3 19 H10 L13.5 9 L18 28 L22.5 13 L25.5 19 H33"
                fill="none"
                stroke="#4CD6D2"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-white font-display">
            AnatoScan AI
          </span>
        </div>

        {/* Quotation + Single Primary Action */}
        <div className="max-w-xl space-y-8 sm:space-y-10 pb-6 sm:pb-10">
          <blockquote className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.16] text-white font-display drop-shadow-sm">
            “Understanding your body is the first step toward better health.”
          </blockquote>

          <button
            type="button"
            onClick={handleEnter}
            className="group min-h-[56px] px-10 py-4 rounded-2xl bg-[#008B89] hover:bg-[#00A3A0] active:scale-[0.99] text-white text-base sm:text-lg font-extrabold tracking-wide shadow-[0_14px_40px_rgba(0,139,137,0.42)] transition-all duration-200 inline-flex items-center justify-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4CD6D2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071521]"
          >
            <span>Get Now</span>
            <ArrowRight className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </main>
    </div>
  );
};
