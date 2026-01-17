// src/smoothing.js

export function smoothPoint(prev, next, alpha = 0.25) {
    if (!prev) return { ...next };

    return {
        x: prev.x + (next.x - prev.x) * alpha,
        y: prev.y + (next.y - prev.y) * alpha
    };
}
