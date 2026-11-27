import React, { useEffect, useRef, useState } from 'react';

const scenes = [
  {
    eyebrow: '01 · A NEW DAY',
    title: 'A plan begins.',
    copy: 'A neighborhood shop opens to the morning. Every goal starts somewhere.',
    narration: 'Before the day begins, there is a plan. A shop to open. A family to support. A future worth building, one thoughtful step at a time.',
  },
  {
    eyebrow: '02 · SAVING WITH PURPOSE',
    title: 'Save with purpose.',
    copy: 'A clear view of savings helps members stay close to their everyday goals.',
    narration: 'With Micro-SACCO, members can keep an eye on their savings and manage everyday account needs with a little more clarity.',
  },
  {
    eyebrow: '03 · CAREFUL REVIEW',
    title: 'Reviewed with care.',
    copy: 'An application moves through a thoughtful review, one clear step at a time.',
    narration: 'When a bigger goal needs support, members can submit a loan application for the SACCO to review. Clear steps. Careful decisions. People at the center.',
  },
  {
    eyebrow: '04 · GROW TOGETHER',
    title: 'Grow together.',
    copy: 'Progress is built with patience, good planning, and a community that looks out for one another.',
    narration: 'Because progress is built together: with patience, good planning, and a community that looks out for one another. Micro-SACCO. Grow together.',
  },
];

function formatClock(seconds) {
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function CinematicPromo() {
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showNarration, setShowNarration] = useState(false);
  const elapsedRef = useRef(0);
  const sceneIndex = Math.min(scenes.length - 1, Math.floor(elapsed / 15));
  const scene = scenes[sceneIndex];
  const complete = elapsed >= 60;

  useEffect(() => {
    if (!playing) return undefined;

    const startedAt = performance.now() - elapsedRef.current * 1000;
    const timer = window.setInterval(() => {
      const nextElapsed = Math.min(60, (performance.now() - startedAt) / 1000);
      elapsedRef.current = nextElapsed;
      setElapsed(nextElapsed);
      if (nextElapsed >= 60) setPlaying(false);
    }, 120);

    return () => window.clearInterval(timer);
  }, [playing]);

  function togglePlayback() {
    if (complete) {
      elapsedRef.current = 0;
      setElapsed(0);
      setPlaying(true);
      return;
    }
    setPlaying((current) => !current);
  }

  function restart() {
    elapsedRef.current = 0;
    setElapsed(0);
    setPlaying(false);
  }

  return (
    <section className="cinematic-promo" id="cinematic" aria-labelledby="cinematic-title">
      <div className="cinematic-heading">
        <div>
          <div className="landing-kicker"><span /> THE MICRO-SACCO STORY</div>
          <h2 id="cinematic-title">Progress is built together.</h2>
          <p>A one-minute motion preview, from a first plan to a stronger community.</p>
        </div>
        <span className="cinematic-runtime">60 SEC · 3D MOTION</span>
      </div>

      <div className={`cinematic-stage scene-${sceneIndex}`} data-playing={playing}>
        <div className="cinematic-world" aria-hidden="true">
          <div className="cinematic-sun" />
          <div className="cinematic-grid" />
          <div className="cinematic-hill cinematic-hill-back" />
          <div className="cinematic-hill cinematic-hill-front" />
          <div className="cinematic-shop"><i /><i /><i /><b /></div>
          <div className="cinematic-person"><i /></div>
          <div className="cinematic-cube cube-one" />
          <div className="cinematic-cube cube-two" />
          <div className="cinematic-cube cube-three" />
          <div className="cinematic-phone"><span /><i /><i /><b /></div>
          <div className="cinematic-document"><span>APPLICATION</span><i /><i /><i /><b>UNDER REVIEW</b></div>
          <div className="cinematic-orbit orbit-one" />
          <div className="cinematic-orbit orbit-two" />
          <div className="cinematic-orb" />
        </div>

        <div className="cinematic-copy" key={sceneIndex}>
          <span>{scene.eyebrow}</span>
          <h3>{scene.title}</h3>
          <p>{scene.copy}</p>
        </div>

        <span className="cinematic-brand-mark" aria-hidden="true">S</span>
        <span className="cinematic-stage-note">FICTIONAL STORY · DEVELOPMENT PROJECT</span>
      </div>

      <div className="cinematic-controls">
        <div className="cinematic-control-row">
          <button type="button" className="cinematic-play" onClick={togglePlayback} aria-label={playing ? 'Pause cinematic preview' : complete ? 'Replay cinematic preview' : 'Play cinematic preview'}>
            <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
            {playing ? 'Pause preview' : complete ? 'Replay preview' : elapsed > 0 ? 'Resume preview' : 'Play preview'}
          </button>
          <button type="button" className="cinematic-text-toggle" onClick={() => setShowNarration((current) => !current)} aria-expanded={showNarration}>
            {showNarration ? 'Hide narration' : 'Read narration'}
          </button>
          <span className="cinematic-time" aria-label={`Elapsed time ${formatClock(elapsed)} of 1 minute`}>
            {formatClock(elapsed)} <span>/ 01:00</span>
          </span>
          <button type="button" className="cinematic-restart" onClick={restart} disabled={elapsed === 0 && !playing}>Restart</button>
        </div>
        <div className="cinematic-progress" role="progressbar" aria-label="Cinematic preview progress" aria-valuemin="0" aria-valuemax="60" aria-valuenow={Math.floor(elapsed)}>
          <span style={{ width: `${(elapsed / 60) * 100}%` }} />
        </div>
        <div className="cinematic-scene-list" aria-label="Preview scenes">
          {scenes.map((item, index) => (
            <span className={index === sceneIndex ? 'active' : ''} key={item.eyebrow}>{item.eyebrow}</span>
          ))}
        </div>
      </div>

      {showNarration && (
        <div className="cinematic-transcript" aria-live="polite">
          <b>{scene.eyebrow}</b>
          <p>“{scene.narration}”</p>
          <small>Text transcript for the preview. Narration audio is not included.</small>
        </div>
      )}
    </section>
  );
}

export default CinematicPromo;
