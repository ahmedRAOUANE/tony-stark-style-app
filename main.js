import { setupCamera } from "./src/camera.js";
import { initHandTracking, detectHands } from "./src/handTracking.js";
import { HAND_CONNECTIONS } from "./src/handConnections.js";
import { getPinchState } from "./src/gestures.js";
import { smoothPoint } from "./src/smoothing.js";

const video = document.querySelector(".input_video");
const canvas = document.querySelector(".output_canvas");
const ctx = canvas.getContext("2d");

const panels = document.querySelectorAll(".ui-panel-1, .ui-panel-2, .ui-panel-3");

const panelState = new Map(); // {panel => {x, y}}

let grabbedPanel = null;
let grabStart = null;
let panelStart = null;

const handState = new Map(); // handId => { panel, grabStart, panelStart }

let smoothedPinch = null;

// initialize position for each panel
panels.forEach(panel => {
    panelState.set(panel, { x: 0, y: 0 });
});


async function init() {
    await setupCamera(video);
    await initHandTracking();
    video.play();
    requestAnimationFrame(loop);
}

function loop(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const results = detectHands(video, time);

    if (results?.landmarks) {
        let activeHand = null;
        let activePinch = null;
        let activePoint = null;

        for (const hand of results.landmarks) {
            const pinch = getPinchState(hand);

            if (pinch.isPinching) {
                activeHand = hand;
                activePinch = pinch;

                const rawPoint = normalizedToScreen(pinch.pinchPoint);
                smoothedPinch = smoothPoint(smoothedPinch, rawPoint, 0.25);
                activePoint = smoothedPinch;

                break; // 🔥 use the FIRST pinching hand only
            }
        }

        // Draw all hands (visual only)
        for (const hand of results.landmarks) {
            drawConnections(hand);
            drawLandmarks(hand);
        }

        // Control UI with only ONE hand
        if (activePinch && activePoint) {
            drawPinchFeedback(activePinch);
            handlePanels(activePinch, activePoint);
        } else {
            // No hand pinching → release
            handlePanels({ isPinching: false });
        }
    }


    requestAnimationFrame(loop);
}

function drawLandmarks(landmarks) {
    ctx.fillStyle = "cyan";

    for (const point of landmarks) {
        const x = point.x * canvas.width;
        const y = point.y * canvas.height;

        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawConnections(landmarks) {
    ctx.shadowColor = "cyan";
    ctx.shadowBlur = 10;

    ctx.strokeStyle = "rgba(255, 0, 0, 0.8)";
    ctx.lineWidth = 2;

    for (const [start, end] of HAND_CONNECTIONS) {
        const a = landmarks[start];
        const b = landmarks[end];

        ctx.beginPath();
        ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
        ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
        ctx.stroke();
    }
}

function drawPinchFeedback(pinch) {
    if (!pinch.isPinching) return;

    const x = pinch.pinchPoint.x * canvas.width;
    const y = pinch.pinchPoint.y * canvas.height;

    ctx.beginPath();
    ctx.arc(x, y, 12 + pinch.strength * 10, 0, Math.PI * 2);
    ctx.strokeStyle = "lime";
    ctx.lineWidth = 3;
    ctx.stroke();
}

function handlePanels(pinch, point) {
    if (!pinch.isPinching) {
        grabbedPanel = null;
        grabStart = null;
        panelStart = null;
        return;
    }

    // Already grabbing
    if (grabbedPanel) {
        const dx = point.x - grabStart.x;
        const dy = point.y - grabStart.y;

        const newX = panelStart.x + dx;
        const newY = panelStart.y + dy;

        grabbedPanel.style.transform = `translate(${newX}px, ${newY}px)`;
        panelState.set(grabbedPanel, { x: newX, y: newY });
        return;
    }

    // Try grabbing a panel
    for (const panel of panels) {
        const rect = panel.getBoundingClientRect();

        const inside =
            point.x > rect.left &&
            point.x < rect.right &&
            point.y > rect.top &&
            point.y < rect.bottom;

        if (inside) {
            grabbedPanel = panel;
            grabStart = { ...point };
            panelStart = { ...panelState.get(panel) };

            panel.style.borderColor = "lime";
            break;
        } else {
            panel.style.borderColor = "cyan";
        }
    }
}

function normalizedToScreen(point) {
    return {
        x: (1 - point.x) * canvas.width,
        y: point.y * canvas.height
    };
}


init();
