import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";

export type ConfettiHandle = { fire: () => void };

type Piece = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vr: number;
    size: number;
    color: string;
    heart: boolean;
    life: number;
};

const COLORS = ["#ec4899", "#f43f5e", "#fb7185", "#f9a8d4", "#a855f7", "#fbbf24", "#34d399", "#ffffff"];

const drawHeart = (ctx: CanvasRenderingContext2D, s: number) => {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(-s, -s * 0.4, -s * 0.5, -s, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.5, -s, s, -s * 0.4, 0, s * 0.3);
    ctx.fill();
};

/** Coriandoli e cuoricini su canvas, sopra a tutto e senza bloccare i tocchi. */
const Confetti = forwardRef<ConfettiHandle>((_props, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const pieces = useRef<Piece[]>([]);
    const frame = useRef<number>();

    const loop = useCallback(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        ctx.clearRect(0, 0, w, h);
        pieces.current = pieces.current.filter((p) => p.y < h + 40 && p.life > 0);
        for (const p of pieces.current) {
            p.vy += 0.22;
            p.vx *= 0.99;
            p.x += p.vx;
            p.y += p.vy;
            p.rot += p.vr;
            p.life -= 1;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.globalAlpha = Math.min(1, p.life / 40);
            ctx.fillStyle = p.color;
            if (p.heart) drawHeart(ctx, p.size);
            else ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
            ctx.restore();
        }
        frame.current = pieces.current.length ? requestAnimationFrame(loop) : undefined;
        if (!pieces.current.length) ctx.clearRect(0, 0, w, h);
    }, []);

    useImperativeHandle(ref, () => ({
        fire: () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
            const count = Math.min(160, Math.round(w / 3));
            for (let i = 0; i < count; i++) {
                const fromLeft = i % 2 === 0;
                pieces.current.push({
                    x: fromLeft ? -10 : w + 10,
                    y: h * (0.55 + Math.random() * 0.2),
                    vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 7),
                    vy: -(9 + Math.random() * 8),
                    rot: Math.random() * Math.PI,
                    vr: (Math.random() - 0.5) * 0.3,
                    size: 7 + Math.random() * 7,
                    color: COLORS[Math.floor(Math.random() * COLORS.length)],
                    heart: Math.random() < 0.35,
                    life: 160 + Math.random() * 60,
                });
            }
            if (!frame.current) frame.current = requestAnimationFrame(loop);
        },
    }), [loop]);

    useEffect(() => () => {
        if (frame.current) cancelAnimationFrame(frame.current);
    }, []);

    return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[70] h-full w-full" aria-hidden="true" />;
});
Confetti.displayName = "Confetti";

export default Confetti;
