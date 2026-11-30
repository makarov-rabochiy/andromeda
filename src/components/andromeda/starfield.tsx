'use client'

import { useMemo } from 'react'

/** Детерминированный PRNG — одинаков на сервере и клиенте (нет hydration mismatch) */
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Star {
  x: number
  y: number
  size: number
  delay: number
  duration: number
  opacity: number
}

function genStars(seed: number, count: number): Star[] {
  const rnd = mulberry32(seed)
  return Array.from({ length: count }, () => ({
    x: Math.round(rnd() * 1000) / 10,
    y: Math.round(rnd() * 1000) / 10,
    size: rnd() > 0.85 ? 2.2 : rnd() > 0.5 ? 1.6 : 1.1,
    delay: Math.round(rnd() * 60) / 10,
    duration: 2.5 + Math.round(rnd() * 50) / 10,
    opacity: 0.25 + rnd() * 0.45,
  }))
}

export function Starfield() {
  const stars = useMemo(() => [...genStars(42, 110), ...genStars(777, 70)], [])
  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Глубокий космос */}
      <div className="absolute inset-0 bg-background" />

      {/* Туманности: только розово-фиолетовые, еле заметные */}
      <div
        className="absolute -top-40 -left-40 w-[560px] h-[560px] rounded-full blur-[150px] opacity-[0.13]"
        style={{ background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)', animation: 'drift 26s ease-in-out infinite' }}
      />
      <div
        className="absolute top-1/3 -right-52 w-[520px] h-[520px] rounded-full blur-[160px] opacity-[0.09]"
        style={{ background: 'radial-gradient(circle, #a855f7 0%, transparent 70%)', animation: 'drift 32s ease-in-out infinite reverse' }}
      />

      {/* Звёзды */}
      {stars.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            opacity: s.opacity,
            animation: `twinkle ${s.duration}s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}

      {/* Падающая звезда */}
      <span
        className="absolute w-[110px] h-px origin-right rotate-[148deg]"
        style={{
          right: '18%',
          top: '12%',
          background: 'linear-gradient(to left, rgba(255,255,255,0.9), transparent)',
          animation: 'shooting-star 14s linear 4s infinite',
        }}
      />

      {/* Техническая сетка кабины — едва заметная */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.014) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.014) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      {/* Тонкая виньетка */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 50% 0%, transparent 55%, rgba(0,0,0,0.45) 100%)' }}
      />
    </div>
  )
}
