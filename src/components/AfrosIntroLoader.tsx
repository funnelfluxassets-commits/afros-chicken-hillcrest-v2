import React, { useEffect, useState } from 'react';

const STRIPES = [
  { color: '#CD1015', delay: '0ms' },
  { color: '#EC6739', delay: '80ms' },
  { color: '#F39200', delay: '160ms' },
  { color: '#FFFF00', delay: '240ms' },
  { color: '#98C21D', delay: '320ms' },
];

export const AfrosIntroLoader: React.FC = () => {
  const [phase, setPhase] = useState<'playing' | 'lifting' | 'done'>('playing');

  useEffect(() => {
    const liftTimer = window.setTimeout(() => setPhase('lifting'), 1550);
    const doneTimer = window.setTimeout(() => setPhase('done'), 2100);
    return () => {
      window.clearTimeout(liftTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      className={`fixed inset-0 z-[100] overflow-hidden bg-black pointer-events-auto ${
        phase === 'lifting' ? 'afros-curtain-lift' : ''
      }`}
      aria-hidden="true"
    >
      {/* 5 Multi-Coloured Vertical Stripes Dropping Left-to-Right */}
      <div className="absolute inset-0 grid grid-cols-5">
        {STRIPES.map((stripe) => (
          <div
            key={stripe.color}
            className="h-full w-full afros-stripe-drop"
            style={{
              backgroundColor: stripe.color,
              animationDelay: stripe.delay,
            }}
          />
        ))}
      </div>

      {/* Centered Black AFRO'S™ Dropping Two Letters at a Time: "AF" -> "RO" -> "'S" */}
      <div className="relative z-10 h-full w-full flex items-center justify-center px-4 select-none">
        <div className="font-black-grotesque text-black uppercase tracking-[-0.03em] leading-none flex items-start text-[72px] sm:text-[130px] md:text-[175px] lg:text-[215px]">
          <span
            className="inline-block afros-letter-drop"
            style={{ animationDelay: '520ms' }}
          >
            AF
          </span>
          <span
            className="inline-block afros-letter-drop"
            style={{ animationDelay: '740ms' }}
          >
            RO
          </span>
          <span
            className="inline-block afros-letter-drop"
            style={{ animationDelay: '960ms' }}
          >
            &apos;S
          </span>
          <span
            className="inline-block afros-letter-drop text-[18px] sm:text-[28px] md:text-[36px] font-bold mt-2 sm:mt-4 ml-1"
            style={{ animationDelay: '1080ms' }}
          >
            TM
          </span>
        </div>
      </div>
    </div>
  );
};
