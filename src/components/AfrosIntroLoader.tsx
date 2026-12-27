import React, { useEffect, useState, useRef, useCallback } from 'react';

const STRIPES = [
  { color: '#CD1015', delay: '0ms' },
  { color: '#EC6739', delay: '80ms' },
  { color: '#F39200', delay: '160ms' },
  { color: '#FFFF00', delay: '240ms' },
  { color: '#98C21D', delay: '320ms' },
];

export const AFROS_REPLAY_INTRO_EVENT = 'afros-replay-intro';

export function triggerAfrosIntroReplay() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AFROS_REPLAY_INTRO_EVENT));
  }
}

export const AfrosIntroLoader: React.FC = () => {
  const [phase, setPhase] = useState<'playing' | 'exiting' | 'done'>('playing');
  const [runId, setRunId] = useState(0);
  const timersRef = useRef<number[]>([]);

  const startSequence = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setRunId((n) => n + 1);
    setPhase('playing');
    const exitTimer = window.setTimeout(() => setPhase('exiting'), 1550);
    const doneTimer = window.setTimeout(() => setPhase('done'), 2150);
    timersRef.current = [exitTimer, doneTimer];
  }, []);

  useEffect(() => {
    startSequence();
    const onReplay = () => startSequence();
    window.addEventListener(AFROS_REPLAY_INTRO_EVENT, onReplay);
    return () => {
      window.removeEventListener(AFROS_REPLAY_INTRO_EVENT, onReplay);
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, [startSequence]);

  if (phase === 'done') return null;

  return (
    <div
      key={runId}
      className={`fixed inset-0 z-[100] overflow-hidden bg-black pointer-events-auto ${
        phase === 'exiting' ? 'afros-curtain-exit' : ''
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

      {/* Centered Oversized Black AFRO'S™ Dropping Two Letters at a Time: "AF" -> "RO" -> "'S" */}
      <div className="relative z-10 h-full w-full flex items-center justify-center px-4 select-none">
        <div className="font-black-grotesque text-black uppercase tracking-[-0.03em] leading-none flex items-start text-[96px] sm:text-[175px] md:text-[230px] lg:text-[285px]">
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
            className="inline-block afros-letter-drop text-[22px] sm:text-[34px] md:text-[42px] font-bold mt-3 sm:mt-5 ml-1"
            style={{ animationDelay: '1080ms' }}
          >
            TM
          </span>
        </div>
      </div>
    </div>
  );
};
