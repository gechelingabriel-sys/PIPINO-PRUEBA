
import confetti from 'canvas-confetti';

let currentStage = 0;
let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let audioActive = true;
let dials: Record<number, number[]> = { 1: [0, 0, 0] };

// Initial Setup
document.addEventListener('DOMContentLoaded', () => {
    const startBtn = document.getElementById('main-start-btn');
    if (startBtn) {
        startBtn.onclick = () => {
            initAudio();
            (window as any).openTerminalGates();
        };
    }

    const audioToggle = document.getElementById('audio-toggle-btn');
    if (audioToggle) {
        audioToggle.onclick = (window as any).toggleAudio;
    }

    // Recover state
    const saved = localStorage.getItem('pipino_vip_agency_stage');
    if (saved) {
        const stageNum = parseInt(saved);
        if (stageNum > 0) {
            const parallax = document.getElementById('parallax-container');
            if (parallax) parallax.style.opacity = '0';
            (window as any).goToStage(stageNum);
        }
    }
});

function initAudio() {
    if (audioCtx) return;
    try {
        const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
        audioCtx = new AudioContextClass();
        masterGain = audioCtx!.createGain();
        masterGain.connect(audioCtx!.destination);
    } catch (e) {
        console.warn("Audio Context failed", e);
    }
}

// Global functions attached to window
(window as any).openTerminalGates = () => {
    const overlay = document.getElementById('gate-overlay');
    if (overlay) {
        overlay.classList.add('gates-open');
        playAirportAmbience(); // Play requested ambience
        
        setTimeout(() => {
            overlay.classList.add('hidden');
            (window as any).goToStage(1);
        }, 2800);
    }
    const parallax = document.getElementById('parallax-container');
    if (parallax) parallax.style.opacity = '0';
};

(window as any).goToStage = (n: number) => {
    const stages = document.querySelectorAll('section');
    stages.forEach(s => {
        s.classList.add('hidden-stage');
        s.classList.remove('active-stage');
    });
    
    const target = document.getElementById(`stage-${n}`);
    if (target) {
        target.classList.remove('hidden-stage');
        target.classList.add('active-stage');
        currentStage = n;
        localStorage.setItem('pipino_vip_agency_stage', n.toString());
        
        const header = document.getElementById('global-header');
        const label = document.getElementById('nav-step-label');
        if (header) header.classList.toggle('hidden', n < 1);
        if (label) label.innerText = `TERMINAL SECTOR ${n}`;
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (n === 5) initCamera();
        if (n === 11) {
            setTimeout(() => {
                const card = document.getElementById('final-arrival-card');
                if (card) card.style.opacity = '1';
            }, 1000);
        }
    }
};

function playAirportAmbience() {
    if (!audioCtx || !masterGain || !audioActive) return;

    // Synthesize a generic "Terminal Hum" (5 seconds)
    const duration = 5;
    const sampleRate = audioCtx.sampleRate;
    const bufferSize = sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    // White Noise for air conditioner / distant jet engine feel
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;

    // Filter for that muffled "room tone" sound
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, audioCtx.currentTime);

    // Fade Out Gain logic
    const gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + 0.6); // Fade in start
    gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime + 4.0); // Stay until near the end
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration); // Fade out last 1s

    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(masterGain);

    source.start();
}

(window as any).runVectorAnimation = () => {
    const path = document.getElementById('flight-vector-line') as any;
    if (!path) return;
    path.style.transition = 'stroke-dasharray 7s ease-in-out';
    path.style.strokeDasharray = '1000, 1000';
    setTimeout(() => (window as any).goToStage(3), 7500);
};

(window as any).handleWeightUpdate = (val: string) => {
    const n = parseFloat(val);
    const display = document.getElementById('scale-led-display');
    const stamp = document.getElementById('approved-stamp-visual');
    const btn = document.getElementById('btn-weight-next');
    
    if (display) display.innerText = n.toFixed(2);
    
    if (n === 23.00) {
        if (stamp) stamp.style.opacity = '1';
        if (btn) btn.classList.remove('locked');
        playBeep();
    } else {
        if (stamp) stamp.style.opacity = '0';
        if (btn) btn.classList.add('locked');
    }
};

(window as any).autoAdjustWeight = () => {
    const input = document.getElementById('scale-input') as HTMLInputElement;
    if (!input) return;
    let curr = parseFloat(input.value);
    const target = 23.00;
    const steps = 60;
    const step = (target - curr) / steps;
    let count = 0;
    const timer = setInterval(() => {
        curr += step;
        input.value = curr.toString();
        (window as any).handleWeightUpdate(curr.toString());
        count++;
        if (count >= steps) {
            input.value = "23.00";
            (window as any).handleWeightUpdate("23.00");
            clearInterval(timer);
        }
    }, 40);
};

async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        const video = document.getElementById('bio-camera') as HTMLVideoElement;
        if (video) video.srcObject = stream;
    } catch (e) {
        console.warn("Camera blocked or unavailable");
    }
}

(window as any).initiateFlightCinematic = () => {
    const btn = document.getElementById('btn-flight-start');
    if (btn) btn.classList.add('hidden');
    
    const plane = document.getElementById('main-airplane-visual');
    if (plane) {
        plane.style.animation = 'cinematic-takeoff 10s forwards ease-in-out';
        setTimeout(() => {
            plane.style.animation = 'cruise-anim 6s infinite ease-in-out';
        }, 10000);
    }

    const clouds = document.getElementById('flight-cloud-field');
    if (clouds) {
        for (let i = 0; i < 20; i++) {
            const c = document.createElement('div');
            c.className = 'cloud';
            c.style.width = Math.random() * 150 + 80 + 'px';
            c.style.height = '12px';
            c.style.top = Math.random() * 100 + '%';
            c.style.animation = `cloud-drift ${Math.random() * 4 + 3}s linear infinite`;
            c.style.animationDelay = Math.random() * 5 + 's';
            clouds.appendChild(c);
        }
    }

    let t = 45;
    const timer = setInterval(() => {
        t--;
        const visual = document.getElementById('countdown-visual');
        if (visual) visual.innerText = `00:${t.toString().padStart(2, '0')}`;
        if (t <= 0) {
            clearInterval(timer);
            (window as any).goToStage(11);
        }
    }, 1000);
};

(window as any).rotateSafeDial = (cid: number, idx: number) => {
    if (!dials[cid]) dials[cid] = [0, 0, 0];
    dials[cid][idx - 1] = (dials[cid][idx - 1] + 1) % 10;
    const el = document.getElementById(`dial-${cid}-${idx}`);
    if (el) el.innerText = dials[cid][idx - 1].toString();
    playBeep();
};

(window as any).checkBagUnlock = (id: number) => {
    const code = dials[id].join('');
    // Birthday hint: 23 July (237)
    if (code === "237") {
        const vis = document.getElementById(`bag-${id}-vis`);
        if (vis) vis.classList.add('unlocked');
        (window as any).confetti({ particleCount: 200, spread: 100 });
        
        const title = document.getElementById('reward-title');
        const desc = document.getElementById('reward-desc');
        const img = document.getElementById('reward-img') as HTMLImageElement;
        const overlay = document.getElementById('reward-overlay');
        const card = document.getElementById('reward-card');

        if (title) title.innerText = "ACCESO VIP CONCEDIDO";
        if (desc) desc.innerText = "¡Felicidades Coty! Has desbloqueado un desayuno especial infinito preparado por Gabriel en Alicante.";
        if (img) img.src = "https://res.cloudinary.com/dswpi1pb9/image/upload/v1768255391/_subject__2k_202601121254_kilrfv.jpg";
        
        if (overlay) overlay.classList.remove('hidden');
        setTimeout(() => {
            if (card) card.classList.add('scale-100');
        }, 50);
    } else {
        playErrorTone();
    }
};

(window as any).closeReward = () => {
    const card = document.getElementById('reward-card');
    const overlay = document.getElementById('reward-overlay');
    if (card) card.classList.remove('scale-100');
    setTimeout(() => {
        if (overlay) overlay.classList.add('hidden');
    }, 600);
};

(window as any).toggleAudio = () => {
    audioActive = !audioActive;
    if (masterGain) masterGain.gain.value = audioActive ? 1 : 0;
    const on = document.getElementById('svg-audio-on');
    const off = document.getElementById('svg-audio-off');
    if (on) on.classList.toggle('hidden', !audioActive);
    if (off) off.classList.toggle('hidden', audioActive);
};

function playBeep() {
    if (!audioCtx || !masterGain || !audioActive) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.connect(g);
    g.connect(masterGain);
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
}

function playErrorTone() {
    if (!audioCtx || !masterGain || !audioActive) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.connect(g);
    g.connect(masterGain);
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, audioCtx.currentTime);
    g.gain.setValueAtTime(0.04, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
}
