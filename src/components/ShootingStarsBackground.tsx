
import { useEffect, useRef } from 'react';

interface Star {
    x: number;
    y: number;
    length: number;
    opacity: number;
    speed: number;
    color: string;
}

interface StaticStar {
    x: number;
    y: number;
    size: number;
    opacity: number;
}

export default function ShootingStarsBackground() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let width = window.innerWidth;
        let height = window.innerHeight;

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
            initStaticStars();
        };

        // Colors: Purple, shades of Blue (Cyan, Blue, Deep Blue)
        const colors = [
            '#a855f7', // Purple-500
            '#d8b4fe', // Purple-300
            '#3b82f6', // Blue-500
            '#60a5fa', // Blue-400
            '#06b6d4', // Cyan-500
            '#22d3ee', // Cyan-400
        ];

        let shootingStars: Star[] = [];
        let staticStars: StaticStar[] = [];

        const initStaticStars = () => {
            staticStars = [];
            const count = Math.floor((width * height) / 10000); // Density
            for (let i = 0; i < count; i++) {
                staticStars.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    size: Math.random() * 1.5,
                    opacity: Math.random() * 0.5 + 0.1,
                });
            }
        };

        const createShootingStar = () => {
            // Start from top-left area mostly, moving right-down
            const startX = Math.random() * width;
            const startY = Math.random() * 0; // Top

            // Occasionally start from left side
            // const sideStart = Math.random() > 0.5;

            shootingStars.push({
                x: Math.random() < 0.5 ? Math.random() * width : 0,
                y: Math.random() < 0.5 ? 0 : Math.random() * height * 0.7,
                length: Math.random() * 80 + 20,
                opacity: 0,
                speed: Math.random() * 10 + 5,
                color: colors[Math.floor(Math.random() * colors.length)],
            });
        };

        const update = () => {
            // Clear canvas with slight fade for trails? No, for sharp lines clear is better.
            // But we want a dark background.
            ctx.fillStyle = '#050510'; // Deep dark background
            ctx.fillRect(0, 0, width, height);

            // Draw Static Stars
            staticStars.forEach((star) => {
                ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                ctx.fill();

                // Twinkle
                if (Math.random() > 0.99) {
                    star.opacity = Math.random() * 0.5 + 0.1;
                }
            });

            // Update and Draw Shooting Stars
            // Spawn new ones periodically
            if (Math.random() < 0.05) { // Adjust frequency
                createShootingStar();
            }

            for (let i = shootingStars.length - 1; i >= 0; i--) {
                const star = shootingStars[i];

                // Move
                star.x += star.speed;
                star.y += star.speed * 0.7; // Angle

                // Fade in/out logic
                // It should fade in quickly, stay bright, then fade out?
                // Or just move.

                // We'll mimic a trail by drawing a gradient line
                const endX = star.x - star.length;
                const endY = star.y - star.length * 0.7;

                const gradient = ctx.createLinearGradient(star.x, star.y, endX, endY);
                gradient.addColorStop(0, star.color); // Head
                gradient.addColorStop(1, 'transparent'); // Tail

                ctx.strokeStyle = gradient;
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(star.x, star.y);
                ctx.lineTo(endX, endY);
                ctx.stroke();

                // Remove if out of bounds
                if (star.x > width + star.length || star.y > height + star.length) {
                    shootingStars.splice(i, 1);
                }
            }

            animationFrameId = requestAnimationFrame(update);
        };

        // Initial setup
        resize();
        window.addEventListener('resize', resize);
        update();

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-[-1]"
        />
    );
}
