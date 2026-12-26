'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import ChristmasTree from '@/components/ChristmasTree';

interface SnowflakeSpec {
  id: number;
  left: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
  sway: number;
}

const SNOWFLAKES: SnowflakeSpec[] = [
  { id: 1, left: '3%', size: 10, opacity: 0.72, duration: '13s', delay: '-2s', sway: 18 },
  { id: 2, left: '7%', size: 6, opacity: 0.48, duration: '17s', delay: '-9s', sway: -14 },
  { id: 3, left: '11%', size: 13, opacity: 0.65, duration: '15s', delay: '-5s', sway: 22 },
  { id: 4, left: '15%', size: 7, opacity: 0.5, duration: '20s', delay: '-11s', sway: -16 },
  { id: 5, left: '19%', size: 11, opacity: 0.7, duration: '14s', delay: '-1s', sway: 15 },
  { id: 6, left: '23%', size: 5, opacity: 0.42, duration: '19s', delay: '-14s', sway: -12 },
  { id: 7, left: '28%', size: 12, opacity: 0.68, duration: '16s', delay: '-6s', sway: 20 },
  { id: 8, left: '32%', size: 8, opacity: 0.55, duration: '12s', delay: '-8s', sway: -18 },
  { id: 9, left: '37%', size: 14, opacity: 0.62, duration: '18s', delay: '-3s', sway: 24 },
  { id: 10, left: '41%', size: 6, opacity: 0.45, duration: '21s', delay: '-15s', sway: -10 },
  { id: 11, left: '46%', size: 10, opacity: 0.74, duration: '14s', delay: '-7s', sway: 16 },
  { id: 12, left: '50%', size: 7, opacity: 0.52, duration: '16s', delay: '-12s', sway: -20 },
  { id: 13, left: '55%', size: 12, opacity: 0.66, duration: '13s', delay: '-4s', sway: 19 },
  { id: 14, left: '59%', size: 6, opacity: 0.44, duration: '22s', delay: '-16s', sway: -14 },
  { id: 15, left: '64%', size: 11, opacity: 0.7, duration: '15s', delay: '-10s', sway: 17 },
  { id: 16, left: '68%', size: 8, opacity: 0.58, duration: '18s', delay: '-2s', sway: -15 },
  { id: 17, left: '73%', size: 13, opacity: 0.64, duration: '14s', delay: '-13s', sway: 21 },
  { id: 18, left: '77%', size: 5, opacity: 0.42, duration: '19s', delay: '-6s', sway: -11 },
  { id: 19, left: '82%', size: 10, opacity: 0.72, duration: '16s', delay: '-9s', sway: 16 },
  { id: 20, left: '86%', size: 7, opacity: 0.5, duration: '13s', delay: '-1s', sway: -18 },
  { id: 21, left: '91%', size: 12, opacity: 0.68, duration: '17s', delay: '-11s', sway: 22 },
  { id: 22, left: '95%', size: 8, opacity: 0.54, duration: '15s', delay: '-4s', sway: -14 },
  { id: 23, left: '25%', size: 9, opacity: 0.56, duration: '20s', delay: '-17s', sway: 12 },
  { id: 24, left: '52%', size: 9, opacity: 0.6, duration: '18s', delay: '-8s', sway: -16 },
  { id: 25, left: '79%', size: 9, opacity: 0.58, duration: '19s', delay: '-14s', sway: 14 },
  { id: 26, left: '9%', size: 8, opacity: 0.5, duration: '21s', delay: '-18s', sway: 15 },
];

const STORAGE_KEY = 'gm_christmas_motion_paused';

export default function ChristmasTheme() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  const disableSnow =
    pathname?.startsWith('/get-a-free-quote') || pathname?.startsWith('/contact-us');
  const [motionPaused, setMotionPaused] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isAdmin) {
      root.classList.remove('christmas-theme', 'christmas-motion-paused');
      return;
    }

    root.classList.add('christmas-theme');

    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) === '1';
      setMotionPaused(saved);
      root.classList.toggle('christmas-motion-paused', saved);
    } catch {
      // Ignore storage access errors in restricted browsers
    }

    return () => {
      root.classList.remove('christmas-theme', 'christmas-motion-paused');
    };
  }, [isAdmin]);

  const toggleMotion = () => {
    const next = !motionPaused;
    setMotionPaused(next);
    document.documentElement.classList.toggle('christmas-motion-paused', next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  };

  if (isAdmin) return null;

  return (
    <>
      <div className="xmas-ribbon" role="region" aria-label="Holiday season greeting">
        <div className="site-header__container xmas-ribbon__inner">
          <p className="xmas-ribbon__text">
            <span className="xmas-ribbon__badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" />
              </svg>
              Holiday Season
            </span>
            <span>
              Wishing Calgary a warm &amp; joyful Christmas — Open 24/7 for reliable winter &amp; holiday moves.
            </span>
          </p>
          <div className="xmas-ribbon__actions">
            <Link href="/get-a-free-quote/" className="xmas-ribbon__cta">
              Book Holiday Move <span aria-hidden="true">→</span>
            </Link>
            <button
              type="button"
              className="xmas-motion-toggle"
              onClick={toggleMotion}
              aria-label={motionPaused ? 'Play snowfall and holiday lights' : 'Pause snowfall and holiday lights'}
            >
              {motionPaused ? 'Play Snow' : 'Pause Snow'}
            </button>
          </div>
        </div>
      </div>

      {!disableSnow && (
        <>
          <div className="xmas-snow" aria-hidden="true">
            {SNOWFLAKES.map((flake) => (
              <span
                key={flake.id}
                className="xmas-snowflake"
                style={
                  {
                    left: flake.left,
                    width: `${flake.size}px`,
                    height: `${flake.size}px`,
                    opacity: flake.opacity,
                    '--xmas-fall-duration': flake.duration,
                    '--xmas-fall-delay': flake.delay,
                    '--xmas-sway': `${flake.sway}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          <ChristmasTree className="xmas-tree--corner" />
        </>
      )}
    </>
  );
}
