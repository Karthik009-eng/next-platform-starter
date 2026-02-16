'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

const DEFAULT_SETTINGS = {
    count: 700,
    speed: 0.45,
    depth: 1700,
    size: 2.2,
    connectDistance: 95,
};

function createParticles(count, depth) {
    return Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * depth,
        y: (Math.random() - 0.5) * depth,
        z: Math.random() * depth,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
    }));
}

export default function ParticlesPage() {
    const canvasRef = useRef(null);
    const pointerRef = useRef({ x: 0, y: 0 });
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);

    const particleSeed = useMemo(() => createParticles(settings.count, settings.depth), [settings.count, settings.depth]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }

        let animationFrame;
        const particles = particleSeed.map((particle) => ({ ...particle }));

        const resize = () => {
            canvas.width = canvas.clientWidth;
            canvas.height = canvas.clientHeight;
        };

        const updatePointer = (event) => {
            const bounds = canvas.getBoundingClientRect();
            pointerRef.current = {
                x: event.clientX - bounds.left - canvas.width / 2,
                y: event.clientY - bounds.top - canvas.height / 2,
            };
        };

        resize();
        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', updatePointer);

        const animate = () => {
            const { width, height } = canvas;
            const centerX = width / 2;
            const centerY = height / 2;

            ctx.fillStyle = 'rgba(6, 10, 28, 0.35)';
            ctx.fillRect(0, 0, width, height);

            const projected = [];

            for (let i = 0; i < particles.length; i += 1) {
                const particle = particles[i];
                particle.z -= settings.speed * 6;
                particle.x += particle.vx * settings.speed;
                particle.y += particle.vy * settings.speed;

                if (particle.z < 1) {
                    particle.z = settings.depth;
                }

                const px = particle.x + pointerRef.current.x * 0.08;
                const py = particle.y + pointerRef.current.y * 0.08;
                const scale = 320 / (particle.z + 80);
                const sx = px * scale + centerX;
                const sy = py * scale + centerY;

                if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) {
                    continue;
                }

                const alpha = Math.min(1, (1 - particle.z / settings.depth) * 1.35 + 0.1);
                const radius = Math.max(0.2, settings.size * scale * 9);

                projected.push({ x: sx, y: sy, alpha });

                ctx.beginPath();
                ctx.fillStyle = `rgba(156, 201, 255, ${alpha})`;
                ctx.arc(sx, sy, radius, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.lineWidth = 1;
            for (let i = 0; i < projected.length; i += 1) {
                const a = projected[i];
                for (let j = i + 1; j < projected.length; j += 1) {
                    const b = projected[j];
                    const dx = a.x - b.x;
                    const dy = a.y - b.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance > settings.connectDistance) {
                        continue;
                    }

                    const opacity = (1 - distance / settings.connectDistance) * 0.2 * ((a.alpha + b.alpha) / 2);
                    ctx.strokeStyle = `rgba(127, 178, 255, ${opacity})`;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }

            animationFrame = window.requestAnimationFrame(animate);
        };

        animationFrame = window.requestAnimationFrame(animate);

        return () => {
            window.cancelAnimationFrame(animationFrame);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', updatePointer);
        };
    }, [particleSeed, settings.connectDistance, settings.depth, settings.size, settings.speed]);

    const updateSetting = (key) => (event) => {
        setSettings((previous) => ({
            ...previous,
            [key]: Number(event.target.value),
        }));
    };

    return (
        <div className="space-y-6">
            <header className="space-y-2">
                <h1>Upgraded 3D Particle Field</h1>
                <p className="text-lg text-slate-300">
                    A smoother depth effect, glow trails, motion parallax, and configurable controls.
                </p>
            </header>

            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl shadow-blue-950/40">
                <canvas ref={canvasRef} className="h-[65vh] min-h-[420px] w-full" />
            </section>

            <section className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 md:grid-cols-2">
                <Control label="Particle count" value={settings.count} min={200} max={1400} step={50} onChange={updateSetting('count')} />
                <Control label="Speed" value={settings.speed} min={0.1} max={1.2} step={0.05} onChange={updateSetting('speed')} />
                <Control label="Depth" value={settings.depth} min={900} max={3000} step={100} onChange={updateSetting('depth')} />
                <Control label="Particle size" value={settings.size} min={1} max={4} step={0.1} onChange={updateSetting('size')} />
                <Control
                    label="Connection distance"
                    value={settings.connectDistance}
                    min={40}
                    max={180}
                    step={5}
                    onChange={updateSetting('connectDistance')}
                />
            </section>
        </div>
    );
}

function Control({ label, value, min, max, step, onChange }) {
    return (
        <label className="flex flex-col gap-2 text-sm">
            <span className="flex items-center justify-between text-slate-200">
                {label}
                <strong className="text-blue-300">{value}</strong>
            </span>
            <input
                type="range"
                value={value}
                min={min}
                max={max}
                step={step}
                onChange={onChange}
                className="accent-blue-400"
            />
        </label>
    );
}
