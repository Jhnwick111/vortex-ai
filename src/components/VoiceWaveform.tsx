import React, { useEffect, useRef } from 'react';
import type { OrbState } from './VortexOrb';

interface VoiceWaveformProps {
  state: OrbState;
  analyser?: AnalyserNode | null;
  height?: number;
}

export const VoiceWaveform: React.FC<VoiceWaveformProps> = ({
  state,
  analyser,
  height = 56,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;
    const freqData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth || 300;
      const h = height;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const barCount = 40;
      const gap = w / barCount;
      const barWidth = Math.max(2, gap * 0.48);
      const centerY = h / 2;

      if (analyser && freqData && state === 'listening') {
        analyser.getByteFrequencyData(freqData);
      }

      phase += state === 'speaking' ? 0.14 : state === 'thinking' ? 0.09 : 0.03;

      for (let i = 0; i < barCount; i++) {
        const edgeFade = Math.sin((i / (barCount - 1)) * Math.PI);
        let norm = 0.08;

        if (state === 'listening' && freqData && freqData.length > 0) {
          const bin = Math.min(freqData.length - 1, Math.floor((i / barCount) * (freqData.length * 0.6)));
          norm = Math.max(0.08, (freqData[bin] / 255) * 0.95);
        } else if (state === 'speaking') {
          norm = 0.2 + Math.abs(Math.sin(phase + i * 0.42)) * 0.65 * edgeFade;
        } else if (state === 'thinking') {
          norm = 0.14 + Math.abs(Math.sin(phase * 1.4 - i * 0.28)) * 0.4 * edgeFade;
        } else {
          norm = 0.06 + Math.abs(Math.sin(phase + i * 0.25)) * 0.08 * edgeFade;
        }

        const barH = Math.max(3, norm * (h - 8));
        const x = i * gap + (gap - barWidth) / 2;
        const y = centerY - barH / 2;

        const grad = ctx.createLinearGradient(0, y, 0, y + barH);
        if (state === 'offline') {
          grad.addColorStop(0, 'rgba(140, 134, 120, 0.3)');
          grad.addColorStop(1, 'rgba(140, 134, 120, 0.15)');
        } else {
          const alpha = state === 'idle' ? 0.35 : 0.9;
          grad.addColorStop(0, `rgba(245, 225, 164, ${alpha})`);
          grad.addColorStop(0.5, `rgba(212, 175, 55, ${alpha})`);
          grad.addColorStop(1, `rgba(166, 124, 30, ${alpha * 0.5})`);
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, barWidth / 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [state, analyser, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className="w-full block"
      aria-label="Audio waveform visualizer"
    />
  );
};
