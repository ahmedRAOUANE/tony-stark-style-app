// src/gestures.js

export function getPinchState(landmarks) {
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];

    const wrist = landmarks[0];
    const middleBase = landmarks[9];

    // Distance between thumb & index
    const pinchDist = distance(thumbTip, indexTip);

    // Reference distance (hand size)
    const handSize = distance(wrist, middleBase);

    const normalized = pinchDist / handSize;

    return {
        isPinching: normalized < 0.35,
        strength: 1 - Math.min(normalized / 0.35, 1),
        pinchPoint: {
            x: (thumbTip.x + indexTip.x) / 2,
            y: (thumbTip.y + indexTip.y) / 2
        }
    };
}

function distance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
}
