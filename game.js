/**
 * CYBERMATH: NEON DEFENSE
 * Motor del juego principal (HTML5 Canvas + Web Audio API)
 */

// Constantes Globales
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const GRID_COLS = 16;
const GRID_ROWS = 12;
const CELL_SIZE = 50;

// Formateador de oro (Nomenclatura ingenieril)
function formatGold(val) {
    if (val >= 1000000) {
        return (val / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    }
    if (val >= 9999) {
        return (val / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    }
    return val;
}

// ==========================================
// SINTETIZADOR DE AUDIO PROCEDURAL (WEB AUDIO)
// ==========================================
class AudioSynthesizer {
    constructor() {
        this.ctx = null;
        this.masterVolume = 0.8;
        this.musicVolume = 0.4;
        this.sfxVolume = 0.6;
        this.isMuted = false;
        
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;
        
        this.isInitialized = false;
        this.musicTimer = null;
        this.bassSeq = [55, 55, 65.4, 65.4, 49, 49, 73.4, 73.4]; // La1, Do2, Si1, Re2 en Hz
        this.melodySeq = [110, 130.8, 98, 146.8, 164.8, 196, 220, 261.6];
    }
    
    init() {
        if (this.isInitialized) return;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
            
            // Crear Nodos de Ganancia
            this.masterGain = this.ctx.createGain();
            this.musicGain = this.ctx.createGain();
            this.sfxGain = this.ctx.createGain();
            
            // Conectar Nodos
            this.masterGain.connect(this.ctx.destination);
            this.musicGain.connect(this.masterGain);
            this.sfxGain.connect(this.masterGain);
            
            this.updateVolumes();
            this.startMusic();
            this.isInitialized = true;
            console.log("Web Audio API inicializada.");
        } catch (e) {
            console.error("Fallo al inicializar Web Audio API: ", e);
        }
    }
    
    updateVolumes() {
        if (!this.ctx) return;
        const mult = this.isMuted ? 0 : 1;
        this.masterGain.gain.setValueAtTime(this.masterVolume * mult, this.ctx.currentTime);
        this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
    
    startMusic() {
        if (!this.ctx) return;
        let lastTick = this.ctx.currentTime;
        let step = 0;
        let bar = 0;
        const bpm = 122; // Ritmo más animado
        const stepTime = 60 / bpm / 4; // Semicorcheas (16th notes)
        
        const scheduleNext = () => {
            const lookahead = 0.1;
            while (lastTick < this.ctx.currentTime + lookahead) {
                this.playSeqStep(step, bar, lastTick);
                lastTick += stepTime;
                step = (step + 1) % 16;
                if (step === 0) {
                    bar = (bar + 1) % 4;
                }
            }
            this.musicTimer = setTimeout(scheduleNext, 25);
        };
        scheduleNext();
    }
    
    stopMusic() {
        if (this.musicTimer) {
            clearTimeout(this.musicTimer);
            this.musicTimer = null;
        }
    }

    playSeqStep(step, bar, time) {
        if (this.isMuted || this.musicVolume === 0 || !this.ctx) return;
        
        // 1. Ritmo de Percusión Sintetizado (Drums)
        // Bombo (Kick) en negras (pasos 0, 4, 8, 12)
        if (step % 4 === 0) {
            this.playSeqKick(time);
        }
        // Caja (Snare) en pasos 4, 12
        if (step === 4 || step === 12) {
            this.playSeqSnare(time);
        }
        // Contratiempo (Hi-hat) en pasos 2, 6, 10, 14
        if (step % 4 === 2) {
            this.playSeqHiHat(time);
        }
        
        // 2. Línea de Bajo Galopante
        // Pasos galopantes clásicos: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15]
        const gallop = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15];
        if (gallop.includes(step)) {
            const chords = [55.0, 65.4, 49.0, 43.65]; // La1, Do2, Si1, Fa1
            const baseFreq = chords[bar];
            // Los pasos impares son la octava superior
            const freq = (step % 2 === 1) ? baseFreq * 2 : baseFreq;
            
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();
            
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, time);
            
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(240, time);
            filter.frequency.exponentialRampToValueAtTime(70, time + 0.1);
            
            gain.gain.setValueAtTime(0.08, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
            
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.musicGain);
            
            osc.start(time);
            osc.stop(time + 0.13);
        }
        
        // 3. Arpegiador de Melodía Principal
        // Toca en pasos sincopados: [0, 3, 6, 8, 11, 14]
        const melodySteps = [0, 3, 6, 8, 11, 14];
        if (melodySteps.includes(step)) {
            const melodies = [
                [220.0, 261.6, 329.6, 392.0], // Am (La, Do, Mi, Sol)
                [261.6, 329.6, 392.0, 523.3], // C (Do, Mi, Sol, Do)
                [196.0, 246.9, 293.7, 392.0], // G (Sol, Si, Re, Sol)
                [174.6, 220.0, 261.6, 349.2]  // F (Fa, La, Do, Fa)
            ];
            
            const chordNotes = melodies[bar];
            const noteIdx = melodySteps.indexOf(step) % chordNotes.length;
            const freq = chordNotes[noteIdx] * 2; // Una octava más arriba
            
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const delay = this.ctx.createDelay();
            const delayGain = this.ctx.createGain();
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, time);
            
            gain.gain.setValueAtTime(0.03, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
            
            // Simular delay/eco espacial en la melodía
            delay.delayTime.setValueAtTime(0.18, time);
            delayGain.gain.setValueAtTime(0.35, time);
            
            osc.connect(gain);
            gain.connect(this.musicGain);
            
            gain.connect(delay);
            delay.connect(delayGain);
            delayGain.connect(this.musicGain);
            
            osc.start(time);
            osc.stop(time + 0.25);
        }
    }
    
    playShootSound(type) {
        if (!this.ctx || this.isMuted || this.sfxVolume === 0) return;
        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        switch(type) {
            case 'addition': // Suma: Láser agudo y rápido
                osc.type = 'sine';
                osc.frequency.setValueAtTime(700, time);
                osc.frequency.exponentialRampToValueAtTime(1000, time + 0.08);
                gain.gain.setValueAtTime(0.12, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
                break;
            case 'subtraction': // Resta: Ralentización grave cayendo
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(450, time);
                osc.frequency.linearRampToValueAtTime(150, time + 0.18);
                gain.gain.setValueAtTime(0.14, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
                break;
            case 'multiplication': // Multiplicar: Explosión de baja frecuencia
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(130, time);
                osc.frequency.exponentialRampToValueAtTime(30, time + 0.35);
                gain.gain.setValueAtTime(0.18, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.38);
                
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(200, time);
                osc.connect(filter);
                filter.connect(this.sfxGain);
                osc.start(time);
                osc.stop(time + 0.4);
                return;
            case 'division': // Dividir: Sonido de rayo Railgun (Ruido metálico)
                this.playNoiseBlast(0.28, 4000, 300, 0.2);
                return;
            case 'power': // Potencia: Carga y estallido
                osc.type = 'sine';
                osc.frequency.setValueAtTime(200, time);
                osc.frequency.exponentialRampToValueAtTime(1300, time + 0.2);
                gain.gain.setValueAtTime(0.15, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.23);
                break;
            case 'root': // Raíz: Zumbido de energía
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(320, time);
                osc.frequency.linearRampToValueAtTime(300, time + 0.15);
                gain.gain.setValueAtTime(0.08, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
                
                const f = this.ctx.createBiquadFilter();
                f.type = 'bandpass';
                f.frequency.value = 310;
                osc.connect(f);
                f.connect(this.sfxGain);
                osc.start(time);
                osc.stop(time + 0.18);
                return;
            case 'equality': // Igualdad: Acorde resonante
                osc.type = 'sine';
                osc.frequency.setValueAtTime(659.3, time); // Mi5
                gain.gain.setValueAtTime(0.1, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
                
                const osc2 = this.ctx.createOscillator();
                osc2.type = 'sine';
                osc2.frequency.setValueAtTime(784, time); // Sol5
                osc2.connect(gain);
                osc2.start(time);
                osc2.stop(time + 0.22);
                break;
        }
        
        osc.connect(this.sfxGain);
        osc.start(time);
        osc.stop(time + 0.4);
    }
    
    playNoiseBlast(duration, startF, endF, vol) {
        if (!this.ctx) return;
        const time = this.ctx.currentTime;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(startF, time);
        filter.frequency.exponentialRampToValueAtTime(endF, time + duration);
        
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
        
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        
        noise.start(time);
        noise.stop(time + duration);
    }

    playSeqKick(time) {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.musicGain);
        
        osc.frequency.setValueAtTime(140, time);
        osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.08);
        
        gain.gain.setValueAtTime(0.24, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
        
        osc.start(time);
        osc.stop(time + 0.1);
    }
    
    playSeqSnare(time) {
        if (!this.ctx) return;
        // Ruido filtrado
        const bufferSize = this.ctx.sampleRate * 0.09;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1000;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.05, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
        
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        noise.start(time);
        noise.stop(time + 0.09);

        // Tono grave triangular
        const osc = this.ctx.createOscillator();
        const toneGain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, time);
        osc.frequency.linearRampToValueAtTime(100, time + 0.07);
        toneGain.gain.setValueAtTime(0.06, time);
        toneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
        
        osc.connect(toneGain);
        toneGain.connect(this.musicGain);
        osc.start(time);
        osc.stop(time + 0.08);
    }
    
    playSeqHiHat(time) {
        if (!this.ctx) return;
        const bufferSize = this.ctx.sampleRate * 0.04;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 8500;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.03, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);
        
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        noise.start(time);
        noise.stop(time + 0.04);
    }

    playBaseHitSound() {
        if (!this.ctx || this.isMuted || this.sfxVolume === 0) return;
        const time = this.ctx.currentTime;
        
        // Alarma descendente distorsionada
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(350, time);
        osc.frequency.linearRampToValueAtTime(80, time + 0.32);
        
        gain.gain.setValueAtTime(0.25, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, time);
        filter.frequency.linearRampToValueAtTime(120, time + 0.32);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        
        osc.start(time);
        osc.stop(time + 0.36);
        
        // Segundo tono cuadrado chirriante en paralelo
        const osc2 = this.ctx.createOscillator();
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(330, time);
        osc2.frequency.linearRampToValueAtTime(75, time + 0.32);
        osc2.connect(filter);
        osc2.start(time);
        osc2.stop(time + 0.36);
    }
    
    playGameOverSound() {
        if (!this.ctx || this.isMuted || this.sfxVolume === 0) return;
        this.stopMusic();
        
        const time = this.ctx.currentTime;
        const freqs = [329.6, 293.7, 261.6, 220.0, 164.8, 110.0, 82.4]; // Mi4, Re4, Do4, La3, Mi3, La2, Mi2
        
        freqs.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.value = freq;
            
            const noteTime = time + idx * 0.15;
            
            gain.gain.setValueAtTime(0, noteTime);
            gain.gain.linearRampToValueAtTime(0.12, noteTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.45);
            
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = freq * 1.5;
            
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);
            
            osc.start(noteTime);
            osc.stop(noteTime + 0.5);
        });
        
        // Explosión de ruido final (Rumble)
        setTimeout(() => {
            this.playNoiseBlast(1.8, 250, 20, 0.3);
        }, 1050);
    }
    
    playExplodeSound() {
        if (!this.ctx || this.isMuted || this.sfxVolume === 0) return;
        this.playNoiseBlast(0.25, 800, 40, 0.15);
    }
    
    playUpgradeSound() {
        if (!this.ctx || this.isMuted || this.sfxVolume === 0) return;
        const time = this.ctx.currentTime;
        const notes = [261.6, 329.6, 392, 523.3]; // Do, Mi, Sol, Do
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            
            gain.gain.setValueAtTime(0, time + idx * 0.06);
            gain.gain.linearRampToValueAtTime(0.06, time + idx * 0.06 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.06 + 0.18);
            
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(time + idx * 0.06);
            osc.stop(time + idx * 0.06 + 0.2);
        });
    }
    
    playLevelUpSound() {
        if (!this.ctx || this.isMuted || this.sfxVolume === 0) return;
        const time = this.ctx.currentTime;
        const notes = [440, 554.4, 659.3, 880, 1108.7]; // Arpegio La M
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            
            gain.gain.setValueAtTime(0, time + idx * 0.06);
            gain.gain.linearRampToValueAtTime(0.06, time + idx * 0.06 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.06 + 0.3);
            
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(time + idx * 0.06);
            osc.stop(time + idx * 0.06 + 0.35);
        });
    }
    
    playClickSound() {
        if (!this.ctx || this.isMuted || this.sfxVolume === 0) return;
        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 1000;
        gain.gain.setValueAtTime(0.05, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(time);
        osc.stop(time + 0.04);
    }
    
    playErrorSound() {
        if (!this.ctx || this.isMuted || this.sfxVolume === 0) return;
        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, time);
        osc.frequency.linearRampToValueAtTime(110, time + 0.12);
        gain.gain.setValueAtTime(0.12, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(time);
        osc.stop(time + 0.16);
    }
}

// Instancia global de Audio
const synth = new AudioSynthesizer();

// Habilitar audio con primer clic del usuario en la web
document.body.addEventListener('click', () => {
    synth.init();
}, { once: false });

// ==========================================
// DEFINICIÓN DE MAPAS Y RUTAS DE LA MATRIZ
// ==========================================
const MAPS = {
    map1: {
        name: "Suma Lineal",
        color: "rgba(255, 0, 127, 1)", // Rosa brillante
        pathColor: "rgba(255, 0, 127, 0.15)",
        // Lista de coordenadas de celdas
        getPath: () => {
            const cells = [];
            for (let x = 0; x <= 5; x++) cells.push({x, y: 3});
            for (let y = 4; y <= 8; y++) cells.push({x: 5, y});
            for (let x = 6; x <= 10; x++) cells.push({x, y: 8});
            for (let y = 7; y >= 3; y--) cells.push({x: 10, y});
            for (let x = 11; x <= 15; x++) cells.push({x, y: 3});
            return cells;
        }
    },
    map2: {
        name: "Espiral Logarítmica",
        color: "rgba(0, 240, 255, 1)", // Cyan brillante
        pathColor: "rgba(0, 240, 255, 0.15)",
        getPath: () => {
            const cells = [];
            for (let x = 0; x <= 14; x++) cells.push({x, y: 1});
            for (let y = 2; y <= 10; y++) cells.push({x: 14, y});
            for (let x = 13; x >= 1; x--) cells.push({x, y: 10});
            for (let y = 9; y >= 3; y--) cells.push({x: 1, y});
            for (let x = 2; x <= 12; x++) cells.push({x, y: 3});
            for (let y = 4; y <= 8; y++) cells.push({x: 12, y});
            for (let x = 11; x >= 3; x--) cells.push({x, y: 8});
            for (let y = 7; y >= 5; y--) cells.push({x: 3, y});
            for (let x = 4; x <= 10; x++) cells.push({x, y: 5});
            for (let y = 6; y <= 6; y++) cells.push({x: 10, y});
            for (let x = 9; x >= 5; x--) cells.push({x, y: 6});
            return cells;
        }
    },
    map3: {
        name: "Fractal Bifurcado",
        color: "rgba(57, 255, 20, 1)", // Verde brillante
        pathColor: "rgba(57, 255, 20, 0.15)",
        getPath: () => {
            const cells = [];
            for (let x = 0; x <= 4; x++) cells.push({x, y: 4});
            for (let y = 5; y <= 8; y++) cells.push({x: 4, y});
            for (let x = 5; x <= 11; x++) cells.push({x, y: 8}); // Cruza en (7,8)
            for (let y = 7; y >= 2; y--) cells.push({x: 11, y});
            for (let x = 10; x >= 7; x--) cells.push({x, y: 2});
            for (let y = 3; y <= 10; y++) cells.push({x: 7, y});  // Cruza en (7,2) a (7,10)
            for (let x = 8; x <= 15; x++) cells.push({x, y: 10});
            return cells;
        }
    },
    map4: {
        name: "Matriz Cuántica",
        color: "rgba(255, 107, 0, 1)", // Naranja brillante
        pathColor: "rgba(255, 107, 0, 0.15)",
        getPath: () => {
            const cells = [];
            for (let x = 0; x <= 12; x++) cells.push({x, y: 2});
            for (let y = 3; y <= 6; y++) cells.push({x: 12, y});
            for (let x = 11; x >= 3; x--) cells.push({x, y: 6});
            for (let y = 7; y <= 9; y++) cells.push({x: 3, y});
            for (let x = 4; x <= 15; x++) cells.push({x, y: 9});
            return cells;
        },
        getNoBuildZones: () => {
            const zones = [];
            for (let x = 6; x <= 9; x++) {
                for (let y = 4; y <= 5; y++) {
                    zones.push({x, y});
                }
            }
            return zones;
        }
    },
    map5: {
        name: "Anillo de Singularidad",
        color: "rgba(157, 78, 221, 1)", // Púrpura brillante
        pathColor: "rgba(157, 78, 221, 0.15)",
        getPath: () => {
            const cells = [];
            for (let y = 0; y <= 2; y++) cells.push({x: 8, y});
            for (let x = 7; x >= 2; x--) cells.push({x, y: 2});
            for (let y = 3; y <= 9; y++) cells.push({x: 2, y});
            for (let x = 3; x <= 13; x++) cells.push({x, y: 9});
            for (let y = 8; y >= 2; y--) cells.push({x: 13, y});
            for (let x = 12; x >= 9; x--) cells.push({x, y: 2});
            for (let y = 3; y <= 5; y++) cells.push({x: 9, y});
            for (let x = 8; x >= 6; x--) cells.push({x, y: 5});
            for (let y = 6; y <= 7; y++) cells.push({x: 6, y});
            for (let x = 7; x <= 15; x++) cells.push({x, y: 7});
            return cells;
        },
        getNoBuildZones: () => {
            const zones = [];
            for (let x = 4; x <= 5; x++) {
                for (let y = 4; y <= 4; y++) {
                    zones.push({x, y});
                }
            }
            for (let x = 10; x <= 11; x++) {
                for (let y = 4; y <= 4; y++) {
                    zones.push({x, y});
                }
            }
            return zones;
        }
    },
    map6: {
        name: "Caos Asintótico",
        color: "rgba(253, 238, 48, 1)", // Amarillo brillante
        pathColor: "rgba(253, 238, 48, 0.15)",
        getPath: () => {
            const cells = [];
            for (let y = 10; y >= 1; y--) cells.push({x: 0, y});
            for (let x = 1; x <= 4; x++) cells.push({x, y: 1});
            for (let y = 2; y <= 10; y++) cells.push({x: 4, y});
            for (let x = 5; x <= 8; x++) cells.push({x, y: 10});
            for (let y = 9; y >= 1; y--) cells.push({x: 8, y});
            for (let x = 9; x <= 12; x++) cells.push({x, y: 1});
            for (let y = 2; y <= 10; y++) cells.push({x: 12, y});
            for (let x = 13; x <= 15; x++) cells.push({x, y: 10});
            return cells;
        },
        getNoBuildZones: () => {
            const zones = [];
            for (let y = 3; y <= 8; y++) {
                zones.push({x: 2, y});
                zones.push({x: 6, y});
                zones.push({x: 10, y});
            }
            return zones;
        }
    }
};

// ==========================================
// CONFIGURACIÓN DE PLANTILLAS DE TORRETAS
// ==========================================
const TURRET_TYPES = {
    addition: {
        name: "Suma",
        operator: "+",
        baseCost: 100,
        range: 130,
        damage: 15,
        firerate: 3.5, // disparos por segundo
        color: "#ff007f", // neon pink
        levelReq: 1,
        desc: "Láser rápido de alta velocidad que inflige daño continuo (+).",
        shoot: (tower, target, game) => {
            game.projectiles.push(new Projectile(tower.x, tower.y, target, 7, tower.getDamage(game), 'laser', { color: tower.color }));
        }
    },
    subtraction: {
        name: "Resta",
        operator: "-",
        baseCost: 150,
        range: 120,
        damage: 20,
        firerate: 1.6,
        color: "#fdee30", // neon yellow
        levelReq: 2,
        desc: "Lanza proyectiles matemáticos que restan velocidad a los enemigos (-).",
        shoot: (tower, target, game) => {
            const baseSlow = 0.3 + (game.skills.slow_boost * 0.05); // Ralentiza base 30% (+5% por punto de skill)
            game.projectiles.push(new Projectile(tower.x, tower.y, target, 5, tower.getDamage(game), 'slow', {
                color: tower.color,
                slowFactor: Math.min(0.7, baseSlow),
                slowDuration: 180 // 3 segundos a 60 fps
            }));
        }
    },
    multiplication: {
        name: "Multiplicar",
        operator: "×",
        baseCost: 250,
        range: 110,
        damage: 60,
        firerate: 0.7,
        color: "#00f0ff", // neon cyan
        levelReq: 3,
        desc: "Emite ondas concéntricas que dañan a todos los enemigos cercanos (×).",
        shoot: (tower, target, game) => {
            // Onda de área instantánea
            let radius = tower.getRange(game);
            game.effects.push(new AreaPulse(tower.x, tower.y, radius, tower.color));
            
            // Dañar a todos en el rango
            game.enemies.forEach(enemy => {
                const dist = Math.hypot(enemy.x - tower.x, enemy.y - tower.y);
                if (dist <= radius) {
                    const finalDamage = tower.getDamage(game);
                    enemy.takeDamage(finalDamage, game);
                    game.spawnDamageText(enemy.x, enemy.y - 15, `×${finalDamage}`, tower.color);
                }
            });
        }
    },
    division: {
        name: "Dividir",
        operator: "÷",
        baseCost: 350,
        range: 200,
        damage: 18, // Daño base adicional al %
        firerate: 0.9,
        color: "#39ff14", // neon green
        levelReq: 4,
        desc: "Rayo electromagnético que corta en línea recta, dividiendo la vida en un 25% (÷).",
        shoot: (tower, target, game) => {
            // Fuego lineal perforante. Traza una línea desde la torreta y la prolonga en la dirección del objetivo.
            const angle = Math.atan2(target.y - tower.y, target.x - tower.x);
            const lineLength = tower.getRange(game);
            const endX = tower.x + Math.cos(angle) * lineLength;
            const endY = tower.y + Math.sin(angle) * lineLength;
            
            game.effects.push(new RailLine(tower.x, tower.y, endX, endY, tower.color));
            
            // Verificar colisiones con la línea
            game.enemies.forEach(enemy => {
                const distToLine = pointToLineDistance(enemy.x, enemy.y, tower.x, tower.y, endX, endY);
                if (distToLine <= enemy.radius + 5) {
                    // Reduce 25% de la salud actual + daño base
                    const hpReduction = Math.floor(enemy.hp * 0.25);
                    const finalDamage = tower.getDamage(game) + hpReduction;
                    enemy.takeDamage(finalDamage, game);
                    game.spawnDamageText(enemy.x, enemy.y - 15, `÷${finalDamage}`, tower.color);
                }
            });
        }
    },
    power: {
        name: "Potencia",
        operator: "^",
        baseCost: 500,
        range: 150,
        damage: 80,
        firerate: 0.5,
        color: "#9d4edd", // neon purple
        levelReq: 5,
        desc: "Dispara una esfera inestable que se fragmenta en pedazos al explotar (^).",
        shoot: (tower, target, game) => {
            game.projectiles.push(new Projectile(tower.x, tower.y, target, 4, tower.getDamage(game), 'explode', {
                color: tower.color,
                splashRadius: 70 + (game.skills.aoe_boost * 8),
                splitCount: 3 // Fragmenta en 3 subproyectiles al estallar
            }));
        }
    },
    root: {
        name: "Raíz",
        operator: "√",
        baseCost: 600,
        range: 140,
        damage: 10, // Daño constante por tick de canalización
        firerate: 5, // Ticks de disparo muy frecuentes
        color: "#ff6b00", // neon orange
        levelReq: 6,
        desc: "Enlace constante que ralentiza un 40% y encoge de tamaño al enemigo (√).",
        shoot: (tower, target, game) => {
            // Canalización continua: dibuja el enlace y daña/ralentiza
            game.effects.push(new EnergyTether(tower.x, tower.y, target.x, target.y, tower.color));
            
            const baseSlow = 0.4 + (game.skills.slow_boost * 0.08); // Ralentización base 40% (+8% por punto skill)
            target.applySlow(baseSlow, 20); // 20 frames de duración
            target.shrinkFactor = 0.65; // Se encoge a un 65% de su tamaño
            
            const finalDamage = Math.max(1, Math.floor(tower.getDamage(game) / 5));
            target.takeDamage(finalDamage, game);
            
            if (Math.random() < 0.15) {
                game.spawnDamageText(target.x, target.y - 12, `√`, tower.color);
            }
        }
    },
    equality: {
        name: "Igualdad",
        operator: "=",
        baseCost: 800,
        range: 160,
        damage: 40,
        firerate: 1.2,
        color: "#e2e8f0", // neon silver
        levelReq: 7,
        desc: "Enlaza a los enemigos. Cuando uno es dañado, todos los enlazados comparten el daño (=).",
        shoot: (tower, target, game) => {
            // Disparar proyectil vinculador
            game.projectiles.push(new Projectile(tower.x, tower.y, target, 6, tower.getDamage(game), 'chain', {
                color: tower.color,
                chainLimit: 4 // Enlaza hasta 4 enemigos cercanos
            }));
        }
    }
};

// Función auxiliar para calcular distancia de punto a segmento de recta (para cañón de división)
function pointToLineDistance(x, y, x1, y1, x2, y2) {
    const A = x - x1;
    const B = y - y1;
    const C = x2 - x1;
    const D = y2 - y1;

    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = -1;
    if (lenSq !== 0) param = dot / lenSq;

    let xx, yy;

    if (param < 0) {
        xx = x1;
        yy = y1;
    } else if (param > 1) {
        xx = x2;
        yy = y2;
    } else {
        xx = x1 + param * C;
        yy = y1 + param * D;
    }

    const dx = x - xx;
    const dy = y - yy;
    return Math.hypot(dx, dy);
}

// ==========================================
// CLASES DE ELEMENTOS DEL JUEGO
// ==========================================

// ---- CLASE ENEMIGO (Figuras Geométricas) ----
class Enemy {
    constructor(path, wave, type) {
        this.path = path;
        this.pathIndex = 0;
        
        // Coordenadas iniciales en el centro de la celda de inicio
        this.x = path[0].x * CELL_SIZE + CELL_SIZE / 2;
        this.y = path[0].y * CELL_SIZE + CELL_SIZE / 2;
        
        this.type = type; // triangle, circle, square, pentagon, boss
        
        // Atributos base según la figura matemática
        let hpBase = 20;
        let speedBase = 1.6;
        let radiusBase = 14;
        let colorBase = "#00f0ff";
        
        switch(type) {
            case 'triangle': // 3 lados: rápido, vida baja
                hpBase = 25;
                speedBase = 2.4;
                radiusBase = 12;
                colorBase = "#ff007f"; // rosa
                break;
            case 'circle': // 0 lados: estándar
                hpBase = 50;
                speedBase = 1.7;
                radiusBase = 14;
                colorBase = "#00f0ff"; // cyan
                break;
            case 'square': // 4 lados: equilibrado/tanque medio
                hpBase = 120;
                speedBase = 1.2;
                radiusBase = 16;
                colorBase = "#fdee30"; // amarillo
                break;
            case 'pentagon': // 5 lados: tanque pesado
                hpBase = 280;
                speedBase = 0.8;
                radiusBase = 18;
                colorBase = "#9d4edd"; // púrpura
                break;
            case 'boss': // Decágono gigante
                hpBase = 1200;
                speedBase = 0.5;
                radiusBase = 30;
                colorBase = "#39ff14"; // verde brillante
                break;
        }
        
        // Escalado con el número de oleada
        const hpMultiplier = Math.pow(1.23, wave - 1) * (1 + (wave - 1) * 0.15);
        this.maxHp = Math.floor(hpBase * hpMultiplier);
        this.hp = this.maxHp;
        
        // Limitar la velocidad máxima para evitar que sea injugable
        this.baseSpeed = Math.min(speedBase * (1 + wave * 0.015), 4.5);
        this.speed = this.baseSpeed;
        
        this.radius = radiusBase;
        this.color = colorBase;
        
        this.angle = 0;
        this.rotationSpeed = (Math.random() * 0.02 + 0.01) * (Math.random() < 0.5 ? 1 : -1);
        
        // Efectos aplicados
        this.slowFactor = 0;
        this.slowTimer = 0;
        this.flashFrames = 0;
        this.shrinkFactor = 1.0; // por el efecto de raíz cuadrada
        this.chainGroup = null; // grupo de igualdad
        
        this.targetX = this.x;
        this.targetY = this.y;
        this.getNextWaypoint();
    }
    
    getNextWaypoint() {
        if (this.pathIndex < this.path.length) {
            const cell = this.path[this.pathIndex];
            this.targetX = cell.x * CELL_SIZE + CELL_SIZE / 2;
            this.targetY = cell.y * CELL_SIZE + CELL_SIZE / 2;
            this.pathIndex++;
        } else {
            this.reachedEnd = true;
        }
    }
    
    applySlow(factor, duration) {
        if (factor > this.slowFactor) {
            this.slowFactor = factor;
        }
        this.slowTimer = Math.max(this.slowTimer, duration);
    }
    
    takeDamage(amount, game) {
        this.hp -= amount;
        this.flashFrames = 4; // Parpadear 4 frames en blanco
        
        // Si pertenece a un grupo de igualdad, transferir parte del daño a los demás
        if (this.chainGroup && this.chainGroup.length > 1) {
            const sharedDmg = Math.floor(amount * 0.3); // 30% se comparte
            const targets = this.chainGroup.filter(e => e !== this && e.hp > 0);
            
            // Desenlazar para evitar recursión infinita y aplicar daño
            const tempGroup = this.chainGroup;
            this.chainGroup = null;
            
            targets.forEach(t => {
                t.chainGroup = null;
                t.takeDamage(sharedDmg, game);
                // Dibujar rayo de enlace
                game.effects.push(new LightningChain(this.x, this.y, t.x, t.y, "#e2e8f0"));
                t.chainGroup = tempGroup;
            });
            this.chainGroup = tempGroup;
        }
        
        if (this.hp <= 0 && !this.dead) {
            this.dead = true;
            this.onDeath(game);
        }
    }
    
    onDeath(game) {
        synth.playExplodeSound();
        
        // Recompensa en Nano-Oro (aumenta con las habilidades)
        const baseReward = this.type === 'boss' ? 150 : (this.type === 'pentagon' ? 35 : (this.type === 'square' ? 20 : 12));
        const skillBonus = 1 + (game.skills.gold_boost * 0.15); // +15% por nivel de habilidad
        const reward = Math.floor(baseReward * skillBonus);
        
        game.gold += reward;
        game.spawnDamageText(this.x, this.y, `+${reward} N`, "#fdee30", 22);
        
        // Recompensa de Experiencia (XP)
        const xpGained = this.type === 'boss' ? 100 : (this.type === 'pentagon' ? 25 : 12);
        game.gainXP(xpGained);
        
        // Partículas al explotar (estilo neón)
        for (let i = 0; i < (this.type === 'boss' ? 40 : 15); i++) {
            game.particles.push(new Particle(this.x, this.y, this.color));
        }
        
        // Si el jefe decágono muere, se divide en 4 triángulos rápidos
        if (this.type === 'boss') {
            for (let i = 0; i < 4; i++) {
                // Colocar ligeramente detrás en el camino
                const subEnemy = new Enemy(this.path, game.wave, 'triangle');
                subEnemy.pathIndex = Math.max(0, this.pathIndex - 1 - i);
                subEnemy.x = this.x - Math.cos(subEnemy.angle) * (i * 20);
                subEnemy.y = this.y - Math.sin(subEnemy.angle) * (i * 20);
                subEnemy.getNextWaypoint();
                game.enemies.push(subEnemy);
            }
        }
        
        // Remover de la cadena de igualdad si aplica
        if (this.chainGroup) {
            const idx = this.chainGroup.indexOf(this);
            if (idx > -1) this.chainGroup.splice(idx, 1);
        }
    }
    
    update(dt) {
        // Actualizar efectos de ralentización
        if (this.slowTimer > 0) {
            this.slowTimer -= dt;
            this.speed = this.baseSpeed * (1 - this.slowFactor);
            if (this.slowTimer <= 0) {
                this.slowFactor = 0;
                this.speed = this.baseSpeed;
            }
        } else {
            this.speed = this.baseSpeed;
        }
        
        // Reducir frames de parpadeo por daño
        if (this.flashFrames > 0) {
            this.flashFrames -= dt;
        }
        
        // Recuperar tamaño si ya no está canalizado por raíz cuadrada
        if (this.shrinkFactor < 1.0) {
            this.shrinkFactor += 0.01 * dt;
        }
        
        // Moverse al waypoint
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.hypot(dx, dy);
        
        const moveDist = this.speed * dt;
        
        if (dist <= moveDist) {
            this.x = this.targetX;
            this.y = this.targetY;
            this.getNextWaypoint();
        } else {
            const angle = Math.atan2(dy, dx);
            this.x += Math.cos(angle) * moveDist;
            this.y += Math.sin(angle) * moveDist;
        }
        
        this.angle += this.rotationSpeed * dt;
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        // Efecto de encogimiento (por raíz cuadrada)
        ctx.scale(this.shrinkFactor, this.shrinkFactor);
        
        // Configurar brillo neón
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        
        // Parpadeo en blanco al recibir daño
        if (this.flashFrames > 0) {
            ctx.strokeStyle = "#ffffff";
            ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
            ctx.shadowColor = "#ffffff";
        } else {
            ctx.strokeStyle = this.color;
            ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
        }
        
        ctx.lineWidth = 3;
        
        ctx.beginPath();
        const r = this.radius;
        
        // Dibujar figura correspondiente
        if (this.type === 'triangle') {
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.86, r * 0.5);
            ctx.lineTo(-r * 0.86, r * 0.5);
            ctx.closePath();
        } 
        else if (this.type === 'circle') {
            ctx.arc(0, 0, r, 0, Math.PI * 2);
        } 
        else if (this.type === 'square') {
            ctx.rect(-r, -r, r * 2, r * 2);
        } 
        else if (this.type === 'pentagon') {
            for (let i = 0; i < 5; i++) {
                const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
                const px = r * Math.cos(angle);
                const py = r * Math.sin(angle);
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
        } 
        else if (this.type === 'boss') {
            // Decágono gigante con diseño complejo
            for (let i = 0; i < 10; i++) {
                const angle = (i * 2 * Math.PI) / 10;
                const px = r * Math.cos(angle);
                const py = r * Math.sin(angle);
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
        }
        
        ctx.fill();
        ctx.stroke();
        
        // Dibujos decorativos internos para que parezcan elementos cibernéticos
        if (this.type === 'boss') {
            // Anillo interno giratorio en sentido contrario
            ctx.rotate(-this.angle * 2);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(57, 255, 20, 0.5)";
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(-r * 0.4, 0); ctx.lineTo(r * 0.4, 0);
            ctx.moveTo(0, -r * 0.4); ctx.lineTo(0, r * 0.4);
            ctx.stroke();
        } else {
            // Detalle en figuras normales
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        ctx.restore();
        
        // Barra de Vida flotante para jefes
        if (this.type === 'boss' && this.hp > 0) {
            const barW = 50;
            const barH = 5;
            const bx = this.x - barW / 2;
            const by = this.y - this.radius - 12;
            
            ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
            ctx.fillRect(bx, by, barW, barH);
            
            const ratio = Math.max(0, this.hp / this.maxHp);
            const hue = ratio * 120; // 120 = verde, 0 = rojo
            const colorStr = `hsl(${hue}, 100%, 50%)`;
            
            ctx.fillStyle = colorStr;
            ctx.shadowBlur = 6;
            ctx.shadowColor = colorStr;
            ctx.fillRect(bx, by, barW * ratio, barH);
            ctx.shadowBlur = 0;
        }
    }
}

// ---- CLASE TORRETA ----
class Tower {
    constructor(col, row, type) {
        this.col = col;
        this.row = row;
        
        // Posición en pixeles (centro de la celda)
        this.x = col * CELL_SIZE + CELL_SIZE / 2;
        this.y = row * CELL_SIZE + CELL_SIZE / 2;
        
        this.type = type;
        const config = TURRET_TYPES[type];
        
        this.name = config.name;
        this.operator = config.operator;
        this.color = config.color;
        
        this.level = 1;
        this.angle = 0;
        this.cooldown = 0;
        
        // Animaciones
        this.recoil = 0; // Desplazamiento retroceso
        this.pulse = 0;
        this.glowState = 0;
        
        this.targetMode = 'first';
    }
    
    getDamage(game) {
        const config = TURRET_TYPES[this.type];
        // Multiplicador por nivel de torreta: +30% por nivel
        const lvlMult = 1 + (this.level - 1) * 0.35;
        // Multiplicador por Matriz de Habilidades: +12% por punto
        const skillMult = 1 + (game.skills.damage_boost * 0.12);
        return Math.floor(config.damage * lvlMult * skillMult);
    }
    
    getRange(game) {
        const config = TURRET_TYPES[this.type];
        const lvlMult = 1 + (this.level - 1) * 0.15;
        const skillMult = 1 + (game.skills.range_boost * 0.08);
        return Math.floor(config.range * lvlMult * skillMult);
    }
    
    getFireRate(game) {
        const config = TURRET_TYPES[this.type];
        const lvlMult = 1 + (this.level - 1) * 0.15;
        const skillMult = 1 + (game.skills.speed_boost * 0.10);
        return config.firerate * lvlMult * skillMult;
    }
    
    getUpgradeCost() {
        const config = TURRET_TYPES[this.type];
        return Math.floor(config.baseCost * Math.pow(1.5, this.level));
    }
    
    getSellValue() {
        const config = TURRET_TYPES[this.type];
        // Retorna un 60% del coste invertido
        let totalCost = config.baseCost;
        for (let i = 1; i < this.level; i++) {
            totalCost += Math.floor(config.baseCost * Math.pow(1.5, i));
        }
        return Math.floor(totalCost * 0.6);
    }
    
    update(dt, game) {
        // Enfriamiento del disparo
        if (this.cooldown > 0) {
            this.cooldown -= dt;
        }
        
        // Amortiguación de animaciones
        if (this.recoil > 0) this.recoil -= 0.15 * dt;
        if (this.pulse > 0) this.pulse -= 0.1 * dt;
        
        this.glowState += 0.05 * dt;
        
        // Buscar y apuntar al enemigo
        this.findTarget(game);
        
        if (this.target) {
            // Rotar hacia el objetivo
            const dy = this.target.y - this.y;
            const dx = this.target.x - this.x;
            this.angle = Math.atan2(dy, dx);
            
            // Disparar si el cooldown terminó
            if (this.cooldown <= 0) {
                const config = TURRET_TYPES[this.type];
                config.shoot(this, this.target, game);
                synth.playShootSound(this.type);
                
                // Reset cooldown
                const rate = this.getFireRate(game);
                this.cooldown = 60 / rate; // a 60 FPS
                
                // Iniciar animaciones
                this.recoil = 8;
                this.pulse = 5;
            }
        }
    }
    
    findTarget(game) {
        const range = this.getRange(game);
        let validTargets = game.enemies.filter(enemy => {
            const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
            return dist <= range;
        });
        
        if (validTargets.length === 0) {
            this.target = null;
            return;
        }
        
        // Modos de prioridad seleccionados
        const targetMode = this.targetMode || 'first';
        
        switch (targetMode) {
            case 'first':
                // Mayor pathIndex
                validTargets.sort((a, b) => b.pathIndex - a.pathIndex);
                break;
            case 'last':
                // Menor pathIndex
                validTargets.sort((a, b) => a.pathIndex - b.pathIndex);
                break;
            case 'strongest':
                // Mayor hp
                validTargets.sort((a, b) => b.hp - a.hp);
                break;
            case 'weakest':
                // Menor hp
                validTargets.sort((a, b) => a.hp - b.hp);
                break;
        }
        
        this.target = validTargets[0];
    }
    
    draw(ctx, isHoveredOrSelected) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Dibujar el círculo de Alcance si está seleccionada
        if (isHoveredOrSelected) {
            ctx.beginPath();
            ctx.arc(0, 0, this.getRange(game), 0, Math.PI * 2);
            ctx.fillStyle = "rgba(0, 240, 255, 0.05)";
            ctx.strokeStyle = "rgba(0, 240, 255, 0.25)";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fill();
        }
        
        // Brillo neón
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.lineWidth = 2;
        
        // Anillo de base
        ctx.beginPath();
        const baseR = 18 + this.pulse;
        ctx.arc(0, 0, baseR, 0, Math.PI * 2);
        ctx.strokeStyle = this.color;
        ctx.fillStyle = "rgba(10, 10, 20, 0.8)";
        ctx.fill();
        ctx.stroke();
        
        // Halo de nivel (indicador de estrellas en la base)
        for (let i = 0; i < this.level; i++) {
            const starAngle = (i * Math.PI * 2) / 5 - Math.PI / 2;
            ctx.fillStyle = "var(--neon-yellow)";
            ctx.beginPath();
            ctx.arc(Math.cos(starAngle) * (baseR - 4), Math.sin(starAngle) * (baseR - 4), 2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Rotar sólo el cañón / cabecera hacia el enemigo
        ctx.rotate(this.angle);
        
        // Cañón de la torreta (se dibuja con retroceso)
        ctx.beginPath();
        const rec = this.recoil;
        ctx.rect(5 - rec, -5, 15, 10);
        ctx.strokeStyle = this.color;
        ctx.fillStyle = "rgba(5, 5, 10, 0.9)";
        ctx.fill();
        ctx.stroke();
        
        // Cabecera (forma geométrica representativa)
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Operador matemático brillante en el centro
        ctx.rotate(-this.angle); // Deshacer rotación para que el símbolo no gire
        ctx.font = "bold 14px 'Orbitron'";
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowBlur = 4;
        ctx.shadowColor = "#ffffff";
        ctx.fillText(this.operator, 0, 0);
        
        ctx.restore();
    }
}

// ---- CLASE PROYECTIL ----
class Projectile {
    constructor(startX, startY, target, speed, damage, type, extra = {}) {
        this.x = startX;
        this.y = startY;
        this.target = target;
        this.speed = speed;
        this.damage = damage;
        this.type = type; // laser, slow, explode, chain
        
        this.color = extra.color || "#00f0ff";
        this.slowFactor = extra.slowFactor || 0;
        this.slowDuration = extra.slowDuration || 0;
        this.splashRadius = extra.splashRadius || 0;
        this.splitCount = extra.splitCount || 0;
        this.chainLimit = extra.chainLimit || 0;
        
        this.dead = false;
        
        // Para rastrear objetivos en movimiento en caso de que mueran antes de llegar
        this.lastTargetX = target.x;
        this.lastTargetY = target.y;
    }
    
    update(dt, game) {
        if (this.target && this.target.hp > 0) {
            this.lastTargetX = this.target.x;
            this.lastTargetY = this.target.y;
        }
        
        const dx = this.lastTargetX - this.x;
        const dy = this.lastTargetY - this.y;
        const dist = Math.hypot(dx, dy);
        
        const stepDist = this.speed * dt;
        
        if (dist <= stepDist) {
            this.x = this.lastTargetX;
            this.y = this.lastTargetY;
            this.hit(game);
        } else {
            const angle = Math.atan2(dy, dx);
            this.x += Math.cos(angle) * stepDist;
            this.y += Math.sin(angle) * stepDist;
        }
    }
    
    hit(game) {
        this.dead = true;
        
        // Si el objetivo ya no existe o está muerto, el daño en área o ralentización aún ocurre en ese punto.
        const isTargetAlive = this.target && this.target.hp > 0;
        
        if (this.type === 'laser') {
            if (isTargetAlive) {
                this.target.takeDamage(this.damage, game);
                game.spawnDamageText(this.target.x, this.target.y - 12, `+${this.damage}`, this.color);
            }
        } 
        else if (this.type === 'slow') {
            if (isTargetAlive) {
                this.target.takeDamage(this.damage, game);
                this.target.applySlow(this.slowFactor, this.slowDuration);
                game.spawnDamageText(this.target.x, this.target.y - 12, `-${Math.round(this.slowFactor * 100)}%`, this.color);
                
                // Efecto visual de congelación/ralentización
                game.effects.push(new SlowHalo(this.target.x, this.target.y, this.target.radius + 6, this.color));
            }
        } 
        else if (this.type === 'explode') {
            // Animación de onda expansiva
            game.effects.push(new AreaPulse(this.x, this.y, this.splashRadius, this.color));
            synth.playExplodeSound();
            
            // Dañar a todos en el radio
            game.enemies.forEach(enemy => {
                const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
                if (dist <= this.splashRadius) {
                    enemy.takeDamage(this.damage, game);
                    game.spawnDamageText(enemy.x, enemy.y - 12, `^`, this.color);
                }
            });
            
            // Fragmentar (Potencia ^)
            if (this.splitCount > 0) {
                let spawnedCount = 0;
                for (let i = 0; i < game.enemies.length; i++) {
                    const enemy = game.enemies[i];
                    if (enemy.hp > 0 && enemy !== this.target) {
                        const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
                        if (dist <= 150) { // rango de dispersión
                            // Disparar mini proyectil láser
                            game.projectiles.push(new Projectile(this.x, this.y, enemy, 7, Math.floor(this.damage * 0.4), 'laser', { color: this.color }));
                            spawnedCount++;
                            if (spawnedCount >= this.splitCount) break;
                        }
                    }
                }
            }
        }
        else if (this.type === 'chain') {
            if (isTargetAlive) {
                this.target.takeDamage(this.damage, game);
                game.spawnDamageText(this.target.x, this.target.y - 12, `=`, this.color);
                
                // Buscar enemigos adyacentes para formar la cadena de igualdad
                const chains = [this.target];
                game.enemies.forEach(enemy => {
                    if (enemy !== this.target && enemy.hp > 0 && chains.length < this.chainLimit) {
                        const dist = Math.hypot(enemy.x - this.target.x, enemy.y - this.target.y);
                        if (dist <= 120) {
                            chains.push(enemy);
                            game.effects.push(new LightningChain(this.target.x, this.target.y, enemy.x, enemy.y, this.color));
                        }
                    }
                });
                
                // Vincularlos
                chains.forEach(e => {
                    e.chainGroup = chains;
                });
            }
        }
        
        // Destellos de impacto
        for (let i = 0; i < 5; i++) {
            game.particles.push(new Particle(this.x, this.y, this.color, { speedMult: 2 }));
        }
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.shadowBlur = 6;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        
        ctx.beginPath();
        if (this.type === 'explode') {
            ctx.arc(0, 0, 5, 0, Math.PI * 2);
        } else {
            ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
    }
}

// ---- CLASE PARTÍCULA DE NEÓN ----
class Particle {
    constructor(x, y, color, extra = {}) {
        this.x = x;
        this.y = y;
        this.color = color;
        
        const speedMult = extra.speedMult || 1;
        const angle = Math.random() * Math.PI * 2;
        const speed = (Math.random() * 2 + 1) * speedMult;
        
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        
        this.alpha = 1.0;
        this.decay = Math.random() * 0.02 + 0.015;
        this.size = Math.random() * 2 + 1.5;
    }
    
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.alpha -= this.decay * dt;
    }
    
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.shadowBlur = 4;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        ctx.restore();
    }
}

// ---- CLASE TEXTO FLOTANTE ----
class FloatingText {
    constructor(x, y, text, color, fontSize = 16) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.fontSize = fontSize;
        this.alpha = 1.0;
        this.vy = -0.8; // velocidad flotación hacia arriba
        this.life = 60; // frames
    }
    
    update(dt) {
        this.y += this.vy * dt;
        this.life -= dt;
        this.alpha = Math.max(0, this.life / 60);
    }
    
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.font = `bold ${this.fontSize}px 'Orbitron'`;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 6;
        ctx.shadowColor = this.color;
        ctx.textAlign = "center";
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

// ---- EFECTOS VISUALES ANIMADOS ----
class AreaPulse {
    constructor(x, y, maxRadius, color) {
        this.x = x;
        this.y = y;
        this.maxRadius = maxRadius;
        this.radius = 10;
        this.color = color;
        this.alpha = 1.0;
        this.dead = false;
    }
    update(dt) {
        this.radius += 6 * dt;
        this.alpha = 1 - (this.radius / this.maxRadius);
        if (this.radius >= this.maxRadius) {
            this.dead = true;
        }
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.stroke();
        ctx.restore();
    }
}

class RailLine {
    constructor(x1, y1, x2, y2, color) {
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.color = color;
        this.alpha = 1.0;
        this.dead = false;
    }
    update(dt) {
        this.alpha -= 0.08 * dt;
        if (this.alpha <= 0) {
            this.dead = true;
        }
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 5;
        ctx.shadowBlur = 12;
        ctx.shadowColor = this.color;
        ctx.stroke();
        ctx.restore();
    }
}

class SlowHalo {
    constructor(x, y, radius, color) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = color;
        this.alpha = 1.0;
        this.dead = false;
    }
    update(dt) {
        this.alpha -= 0.05 * dt;
        if (this.alpha <= 0) {
            this.dead = true;
        }
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }
}

class EnergyTether {
    constructor(x1, y1, x2, y2, color) {
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.color = color;
        this.dead = false;
        this.life = 2; // Dura pocos frames por renderizado instantáneo
    }
    update(dt) {
        this.life -= dt;
        if (this.life <= 0) this.dead = true;
    }
    draw(ctx) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 8;
        ctx.shadowColor = this.color;
        ctx.stroke();
        ctx.restore();
    }
}

class LightningChain {
    constructor(x1, y1, x2, y2, color) {
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.color = color;
        this.alpha = 1.0;
        this.dead = false;
        
        // Generar puntos intermedios zig-zag
        this.points = [];
        const steps = 4;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        
        this.points.push({x: x1, y: y1});
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const px = x1 + dx * t;
            const py = y1 + dy * t;
            // Desplazar perpendicularmente de forma aleatoria
            const offset = (Math.random() * 12 - 6);
            const perpAngle = angle + Math.PI / 2;
            this.points.push({
                x: px + Math.cos(perpAngle) * offset,
                y: py + Math.sin(perpAngle) * offset
            });
        }
        this.points.push({x: x2, y: y2});
    }
    
    update(dt) {
        this.alpha -= 0.12 * dt;
        if (this.alpha <= 0) {
            this.dead = true;
        }
    }
    
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        for (let i = 1; i < this.points.length; i++) {
            ctx.lineTo(this.points[i].x, this.points[i].y);
        }
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.stroke();
        ctx.restore();
    }
}

// ==========================================
// CONTROLADOR PRINCIPAL DEL JUEGO
// ==========================================
class GameEngine {
    constructor() {
        this.canvas = document.getElementById("game-canvas");
        this.ctx = this.canvas.getContext("2d");
        
        // Elementos UI
        this.uiElements = {
            lives: document.querySelector("#stat-lives .stat-value"),
            gold: document.querySelector("#stat-gold .stat-value"),
            wave: document.getElementById("wave-counter"),
            playerLevel: document.getElementById("player-level"),
            xpProgress: document.getElementById("xp-progress"),
            xpText: document.getElementById("xp-text"),
            skillPoints: document.getElementById("skill-points-counter"),
            mapSelect: document.getElementById("map-select"),
            btnPause: document.getElementById("btn-pause"),
            btnSpeed1: document.getElementById("btn-speed-1"),
            btnSpeed2: document.getElementById("btn-speed-2"),
            btnSpeed4: document.getElementById("btn-speed-4"),
            btnStartWave: document.getElementById("btn-start-wave"),
            checkAutostart: document.getElementById("check-autostart"),
            infoEmpty: document.getElementById("info-empty"),
            infoDetails: document.getElementById("info-details"),
            infoName: document.getElementById("info-name"),
            infoLevel: document.getElementById("info-level"),
            infoStatDamage: document.getElementById("info-stat-damage"),
            infoStatFirerate: document.getElementById("info-stat-firerate"),
            infoStatRange: document.getElementById("info-stat-range"),
            infoStatSpecialRow: document.getElementById("info-stat-special-row"),
            infoStatSpecialLabel: document.getElementById("info-stat-special-label"),
            infoStatSpecialVal: document.getElementById("info-stat-special-val"),
            targetMode: document.getElementById("target-mode"),
            infoTargetSelect: document.querySelector(".info-target-select"),
            infoActions: document.querySelector(".info-actions"),
            btnUpgradeTurret: document.getElementById("btn-upgrade-turret"),
            btnSellTurret: document.getElementById("btn-sell-turret"),
            upgradeCostText: document.getElementById("upgrade-cost"),
            sellValueText: document.getElementById("sell-value"),
            overlayMessage: document.getElementById("game-overlay-message"),
            overlayTitle: document.querySelector(".overlay-title"),
            overlaySubtitle: document.querySelector(".overlay-subtitle"),
            btnOpenSkills: document.getElementById("btn-open-skills"),
            skillsModal: document.getElementById("skills-modal"),
            btnCloseSkills: document.getElementById("btn-close-skills"),
            btnCloseSkillsFooter: document.getElementById("btn-close-skills-footer"),
            modalSpCounter: document.getElementById("modal-sp-counter"),
            btnMute: document.getElementById("btn-mute"),
            volMusic: document.getElementById("volume-music"),
            volSfx: document.getElementById("volume-sfx"),
            gameoverModal: document.getElementById("gameover-modal"),
            gameoverWaves: document.getElementById("gameover-waves"),
            gameoverLevel: document.getElementById("gameover-level"),
            btnRestartGame: document.getElementById("btn-restart-game")
        };
        
        // Estado del Juego
        this.lives = 20;
        this.gold = 400;
        this.wave = 0;
        this.waveActive = false;
        this.playerLevel = 1;
        this.playerXP = 0;
        this.skillPoints = 0;
        
        this.gameSpeed = 1; // 0, 1, 2, 4
        this.screenFlashRed = 0;
        
        // Listas de entidades
        this.towers = [];
        this.enemies = [];
        this.projectiles = [];
        this.effects = [];
        this.particles = [];
        this.floatingTexts = [];
        
        // Matriz de habilidades desbloqueadas (niveles 0 a 5)
        this.skills = {
            damage_boost: 0,
            range_boost: 0,
            speed_boost: 0,
            aoe_boost: 0,
            gold_boost: 0,
            slow_boost: 0
        };
        
        // Configuración de Cuadrícula
        this.grid = [];
        this.currentMapKey = "map1";
        this.pathCells = [];
        
        // Gestión de selección
        this.selectedShopType = null; // para comprar
        this.selectedTower = null; // torreta construida
        this.hoveredCell = null;
        
        // Decoraciones escénicas
        this.gridLights = []; // Cruces brillantes intermitentes
        this.ambientParticles = []; // Partículas de fondo
        this.pathFlowOffset = 0;
        
        this.spawnQueue = [];
        this.spawnTimer = 0;
        
        this.initGrid();
        this.initAmbientEffects();
        this.setupEventListeners();
        this.updateUI();
        
        // Iniciar Bucle de juego
        this.lastTime = performance.now();
        this.gameLoop();
    }
    
    restartGame() {
        this.lives = 20;
        this.gold = 400;
        this.wave = 0;
        this.waveActive = false;
        this.playerLevel = 1;
        this.playerXP = 0;
        this.skillPoints = 0;
        this.gameSpeed = 1;
        
        this.towers = [];
        this.enemies = [];
        this.projectiles = [];
        this.effects = [];
        this.particles = [];
        this.floatingTexts = [];
        
        this.skills = {
            damage_boost: 0,
            range_boost: 0,
            speed_boost: 0,
            aoe_boost: 0,
            gold_boost: 0,
            slow_boost: 0
        };
        
        this.selectedShopType = null;
        this.selectedTower = null;
        this.hoveredCell = null;
        
        this.spawnQueue = [];
        this.spawnTimer = 0;
        
        this.initGrid();
        this.updateUI();
        this.updateSkillsModalUI();
        this.setSpeed(1);
    }
    
    // Inicializar rejilla y camino
    initGrid() {
        this.towers = [];
        this.enemies = [];
        this.projectiles = [];
        this.effects = [];
        this.selectedTower = null;
        this.selectedShopType = null;
        
        // Obtener datos del mapa activo
        const mapConfig = MAPS[this.currentMapKey];
        this.pathCells = mapConfig.getPath();
        
        // Zonas no construibles del mapa
        const noBuildZones = mapConfig.getNoBuildZones ? mapConfig.getNoBuildZones() : [];
        
        // Llenar cuadrícula
        this.grid = [];
        for (let c = 0; c < GRID_COLS; c++) {
            this.grid[c] = [];
            for (let r = 0; r < GRID_ROWS; r++) {
                // Verificar si es camino
                const isPath = this.pathCells.some(cell => cell.x === c && cell.y === r);
                
                if (isPath) {
                    this.grid[c][r] = { type: 'path' };
                } else {
                    // Verificar si es zona no construible
                    const isNoBuild = noBuildZones.some(cell => cell.x === c && cell.y === r);
                    
                    if (isNoBuild) {
                        this.grid[c][r] = { type: 'no_build' };
                    } else {
                        // Verificar si es adyacente al camino ("A su vera")
                        const isAdjacent = this.pathCells.some(cell => {
                            return Math.abs(cell.x - c) <= 1 && Math.abs(cell.y - r) <= 1;
                        });
                        
                        this.grid[c][r] = { 
                            type: isAdjacent ? 'build_adjacent' : 'empty' 
                        };
                    }
                }
            }
        }
    }
    
    initAmbientEffects() {
        this.gridLights = [];
        this.ambientParticles = [];
        
        // Luces aleatorias en intersecciones
        for (let i = 0; i < 25; i++) {
            this.gridLights.push({
                x: Math.floor(Math.random() * (GRID_COLS - 1)) + 1,
                y: Math.floor(Math.random() * (GRID_ROWS - 1)) + 1,
                alpha: Math.random(),
                speed: Math.random() * 0.03 + 0.01,
                decay: Math.random() < 0.5 ? 1 : -1
            });
        }
        
        // Polvo cibernético de fondo
        for (let i = 0; i < 30; i++) {
            this.ambientParticles.push({
                x: Math.random() * CANVAS_WIDTH,
                y: Math.random() * CANVAS_HEIGHT,
                speed: Math.random() * 0.3 + 0.1,
                alpha: Math.random() * 0.5 + 0.1,
                size: Math.random() * 1.5 + 0.8,
                char: Math.random() < 0.5 ? '0' : '1'
            });
        }
    }
    
    setupEventListeners() {
        // Selector de Mapa
        this.uiElements.mapSelect.addEventListener("change", (e) => {
            synth.playClickSound();
            this.currentMapKey = e.target.value;
            this.initGrid();
            this.showOverlayMessage(`MAPA INICIADO`, MAPS[this.currentMapKey].name);
            this.selectTowerInGrid(null);
            this.clearShopSelection();
        });
        
        // Temporizador / Velocidad
        this.uiElements.btnPause.addEventListener("click", () => {
            synth.playClickSound();
            this.setSpeed(0);
        });
        this.uiElements.btnSpeed1.addEventListener("click", () => {
            synth.playClickSound();
            this.setSpeed(1);
        });
        this.uiElements.btnSpeed2.addEventListener("click", () => {
            synth.playClickSound();
            this.setSpeed(2);
        });
        this.uiElements.btnSpeed4.addEventListener("click", () => {
            synth.playClickSound();
            this.setSpeed(4);
        });
        
        // Iniciar Oleada
        this.uiElements.btnStartWave.addEventListener("click", () => {
            synth.playClickSound();
            this.startNextWave();
        });
        
        // Controles de Audio
        this.uiElements.btnMute.addEventListener("click", () => {
            synth.isMuted = !synth.isMuted;
            synth.updateVolumes();
            this.updateAudioButtons();
            synth.playClickSound();
        });
        
        this.uiElements.volMusic.addEventListener("input", (e) => {
            synth.musicVolume = e.target.value / 100;
            synth.updateVolumes();
        });
        
        this.uiElements.volSfx.addEventListener("input", (e) => {
            synth.sfxVolume = e.target.value / 100;
            synth.updateVolumes();
        });
        
        // Tienda de Torretas (Click en botones de armamento)
        const shopItems = document.querySelectorAll(".shop-item");
        shopItems.forEach(button => {
            button.addEventListener("click", (e) => {
                if (button.classList.contains("locked")) {
                    synth.playErrorSound();
                    return;
                }
                synth.playClickSound();
                
                const turretType = button.getAttribute("data-turret");
                
                if (this.selectedShopType === turretType) {
                    this.clearShopSelection();
                } else {
                    this.selectedShopType = turretType;
                    shopItems.forEach(b => b.classList.remove("selected"));
                    button.classList.add("selected");
                    this.selectTowerInGrid(null); // deseleccionar torretas del mapa
                    this.showShopItemInfo(turretType);
                }
            });
        });
        
        // Botones de Acción de Torreta Seleccionada (Upgrade / Sell)
        this.uiElements.btnUpgradeTurret.addEventListener("click", () => {
            if (this.selectedTower) {
                const cost = this.selectedTower.getUpgradeCost();
                if (this.gold >= cost && this.selectedTower.level < 5) {
                    this.gold -= cost;
                    this.selectedTower.level++;
                    synth.playUpgradeSound();
                    this.showTowerInfo(this.selectedTower);
                    this.updateUI();
                } else {
                    synth.playErrorSound();
                }
            }
        });
        
        this.uiElements.btnSellTurret.addEventListener("click", () => {
            if (this.selectedTower) {
                const val = this.selectedTower.getSellValue();
                this.gold += val;
                
                // Remover de lista y vaciar celda
                this.towers = this.towers.filter(t => t !== this.selectedTower);
                this.grid[this.selectedTower.col][this.selectedTower.row].type = 'build_adjacent';
                this.grid[this.selectedTower.col][this.selectedTower.row].towerInstance = null;
                
                this.selectTowerInGrid(null);
                synth.playClickSound();
                this.updateUI();
            }
        });
        
        // Selector de Prioridad
        this.uiElements.targetMode.addEventListener("change", () => {
            if (this.selectedTower) {
                this.selectedTower.targetMode = this.uiElements.targetMode.value;
            }
            synth.playClickSound();
        });
        
        // Modal de Habilidades
        this.uiElements.btnOpenSkills.addEventListener("click", () => {
            synth.playClickSound();
            this.openSkillsModal();
        });
        
        const closeSkills = () => {
            synth.playClickSound();
            this.uiElements.skillsModal.classList.add("hidden");
        };
        this.uiElements.btnCloseSkills.addEventListener("click", closeSkills);
        this.uiElements.btnCloseSkillsFooter.addEventListener("click", closeSkills);
        
        // Reinicio del Juego
        this.uiElements.btnRestartGame.addEventListener("click", () => {
            synth.playClickSound();
            this.uiElements.gameoverModal.classList.add("hidden");
            this.restartGame();
        });
        
        // Upgrade de Skill Card
        const skillUpgradeButtons = document.querySelectorAll(".btn-upgrade-skill");
        skillUpgradeButtons.forEach(btn => {
            btn.addEventListener("click", () => {
                const skillName = btn.getAttribute("data-skill");
                const currentLevel = this.skills[skillName];
                
                if (this.skillPoints >= 1 && currentLevel < 5) {
                    this.skillPoints--;
                    this.skills[skillName]++;
                    synth.playUpgradeSound();
                    this.updateSkillsModalUI();
                    this.updateUI();
                    // Refrescar info de torreta si hay alguna seleccionada
                    if (this.selectedTower) this.showTowerInfo(this.selectedTower);
                } else {
                    synth.playErrorSound();
                }
            });
        });
        
        // --- Eventos de Canvas (Mouse) ---
        this.canvas.addEventListener("mousemove", (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            const col = Math.floor(mouseX / CELL_SIZE);
            const row = Math.floor(mouseY / CELL_SIZE);
            
            if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
                this.hoveredCell = { col, row };
            } else {
                this.hoveredCell = null;
            }
        });
        
        this.canvas.addEventListener("mouseleave", () => {
            this.hoveredCell = null;
        });
        
        this.canvas.addEventListener("click", (e) => {
            if (this.lives <= 0) return;
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            const col = Math.floor(mouseX / CELL_SIZE);
            const row = Math.floor(mouseY / CELL_SIZE);
            
            if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return;
            
            const cell = this.grid[col][row];
            
            // Si estamos comprando/colocando una torreta
            if (this.selectedShopType) {
                const config = TURRET_TYPES[this.selectedShopType];
                
                if (cell.type === 'build_adjacent' || cell.type === 'empty') {
                    if (this.gold >= config.baseCost) {
                        // Construir
                        this.gold -= config.baseCost;
                        const newTower = new Tower(col, row, this.selectedShopType);
                        this.towers.push(newTower);
                        
                        cell.type = 'tower';
                        cell.towerInstance = newTower;
                        
                        synth.playUpgradeSound();
                        
                        // Si el autoinicio de oleadas no está activado y es la primera torre, dar retroalimentación
                        this.updateUI();
                        
                        // Salir del modo de construcción seleccionando la nueva torre construida
                        this.selectTowerInGrid(newTower);
                    } else {
                        synth.playErrorSound();
                        this.spawnDamageText(mouseX, mouseY, "ORO INSUFICIENTE", "#ff007f", 14);
                    }
                } else {
                    synth.playErrorSound();
                    if (cell.type === 'path') {
                        this.spawnDamageText(mouseX, mouseY, "¡CAMINO ENEMIGO!", "#ff007f", 14);
                    } else if (cell.type === 'no_build') {
                        this.spawnDamageText(mouseX, mouseY, "¡ZONA DENEGADA!", "#ff007f", 14);
                    } else {
                        this.spawnDamageText(mouseX, mouseY, "¡NO DISPONIBLE!", "#ff007f", 14);
                    }
                }
            } 
            // Si estamos seleccionando una torreta existente
            else {
                if (cell.type === 'tower') {
                    this.selectTowerInGrid(cell.towerInstance);
                    synth.playClickSound();
                } else {
                    this.selectTowerInGrid(null);
                }
            }
        });
    }
    
    // --- Lógica del Estado ---
    setSpeed(speed) {
        if (this.lives <= 0) {
            this.gameSpeed = 0;
            this.uiElements.btnPause.classList.add("active");
            this.uiElements.btnSpeed1.classList.remove("active");
            this.uiElements.btnSpeed2.classList.remove("active");
            this.uiElements.btnSpeed4.classList.remove("active");
            return;
        }
        this.gameSpeed = speed;
        
        // Actualizar visualización activa de botones de velocidad
        this.uiElements.btnPause.classList.remove("active");
        this.uiElements.btnSpeed1.classList.remove("active");
        this.uiElements.btnSpeed2.classList.remove("active");
        this.uiElements.btnSpeed4.classList.remove("active");
        
        if (speed === 0) this.uiElements.btnPause.classList.add("active");
        else if (speed === 1) this.uiElements.btnSpeed1.classList.add("active");
        else if (speed === 2) this.uiElements.btnSpeed2.classList.add("active");
        else if (speed === 4) this.uiElements.btnSpeed4.classList.add("active");
    }
    
    updateAudioButtons() {
        if (synth.isMuted) {
            this.uiElements.btnMute.innerHTML = `
                <svg class="icon-speaker" viewBox="0 0 24 24" width="20" height="20">
                    <path fill="currentColor" d="M3.27,1.44L2,2.72L8.28,9H3V15H7L12,20V12.73L16.27,17C15.62,17.44 14.86,17.79 14,18.04V20.1C15.39,19.78 16.65,19.14 17.7,18.27L21.28,21.86L22.56,20.58L3.27,1.44M12,4L9.91,6.09L12,8.18V4M19,12C19,12.77 18.84,13.5 18.57,14.17L20.08,15.68C20.66,14.56 21,13.32 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12A2.5,2.5 0 0,0 14,9.5V11.41L16.4,13.8C16.46,13.22 16.5,12.63 16.5,12Z"/>
                </svg>`;
            this.uiElements.btnMute.style.color = "var(--text-gray)";
        } else {
            this.uiElements.btnMute.innerHTML = `
                <svg class="icon-speaker" viewBox="0 0 24 24" width="20" height="20">
                    <path fill="currentColor" d="M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.85 14,18.71V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.77 16.5,12M3,9V15H7L12,20V4L7,9H3Z"/>
                </svg>`;
            this.uiElements.btnMute.style.color = "var(--neon-pink)";
        }
    }
    
    gainXP(amount) {
        this.playerXP += amount;
        const xpNeeded = this.getXPNeeded();
        
        if (this.playerXP >= xpNeeded) {
            this.playerXP -= xpNeeded;
            this.playerLevel++;
            this.skillPoints++;
            synth.playLevelUpSound();
            this.showOverlayMessage(`¡NIVEL ALCANZADO!`, `NIVEL ${this.playerLevel} (+1 Punto Habilidad)`);
        }
        this.updateUI();
    }
    
    getXPNeeded() {
        return Math.floor(80 * Math.pow(1.35, this.playerLevel - 1));
    }
    
    clearShopSelection() {
        this.selectedShopType = null;
        document.querySelectorAll(".shop-item").forEach(b => b.classList.remove("selected"));
        this.uiElements.infoEmpty.classList.remove("hidden");
        this.uiElements.infoDetails.classList.add("hidden");
    }
    
    selectTowerInGrid(towerInstance) {
        this.selectedTower = towerInstance;
        
        if (towerInstance) {
            this.clearShopSelection(); // Desactivar tienda al seleccionar torre existente
            this.showTowerInfo(towerInstance);
        } else {
            this.uiElements.infoEmpty.classList.remove("hidden");
            this.uiElements.infoDetails.classList.add("hidden");
        }
    }
    
    showShopItemInfo(type) {
        const config = TURRET_TYPES[type];
        this.uiElements.infoEmpty.classList.add("hidden");
        this.uiElements.infoDetails.classList.remove("hidden");
        
        this.uiElements.infoName.innerText = `[TDA] ${config.name}`;
        this.uiElements.infoName.className = `neon-${type}-text`;
        this.uiElements.infoName.style.color = config.color;
        
        this.uiElements.infoLevel.innerText = `TIENDA`;
        this.uiElements.infoStatDamage.innerText = config.damage;
        this.uiElements.infoStatFirerate.innerText = `${config.firerate}/s`;
        this.uiElements.infoStatRange.innerText = `${config.range}px`;
        
        // Mostrar descripción y ocultar controles/acciones de juego
        this.uiElements.infoStatSpecialRow.classList.remove("hidden");
        this.uiElements.infoStatSpecialLabel.innerText = "Operación:";
        this.uiElements.infoStatSpecialVal.innerText = config.desc;
        
        this.uiElements.infoTargetSelect.classList.add("hidden");
        this.uiElements.infoActions.classList.add("hidden");
        
        // Deshabilitar botones de mejora/venta al mirar la tienda
        this.uiElements.btnUpgradeTurret.disabled = true;
        this.uiElements.btnSellTurret.disabled = true;
        this.uiElements.upgradeCostText.innerText = "---";
        this.uiElements.sellValueText.innerText = "---";
    }
    
    showTowerInfo(tower) {
        this.uiElements.infoEmpty.classList.add("hidden");
        this.uiElements.infoDetails.classList.remove("hidden");
        
        this.uiElements.infoName.innerText = tower.name;
        this.uiElements.infoName.style.color = tower.color;
        this.uiElements.infoLevel.innerText = `Nivel ${tower.level}`;
        
        this.uiElements.infoStatDamage.innerText = tower.getDamage(this);
        this.uiElements.infoStatFirerate.innerText = `${tower.getFireRate(this).toFixed(1)}/s`;
        this.uiElements.infoStatRange.innerText = `${tower.getRange(this)}px`;
        
        // Ocultar descripción de operación y mostrar controles/acciones
        this.uiElements.infoStatSpecialRow.classList.add("hidden");
        
        this.uiElements.infoTargetSelect.classList.remove("hidden");
        this.uiElements.targetMode.value = tower.targetMode || 'first';
        this.uiElements.infoActions.classList.remove("hidden");
        
        // Habilitar y actualizar botones de mejora/venta
        if (tower.level >= 5) {
            this.uiElements.btnUpgradeTurret.disabled = true;
            this.uiElements.upgradeCostText.innerText = "MAX";
        } else {
            this.uiElements.btnUpgradeTurret.disabled = (this.gold < tower.getUpgradeCost());
            this.uiElements.upgradeCostText.innerText = `${tower.getUpgradeCost()} N`;
        }
        
        this.uiElements.btnSellTurret.disabled = false;
        this.uiElements.sellValueText.innerText = `${tower.getSellValue()} N`;
    }
    
    // --- Lógica del Bucle de Oleadas ---
    startNextWave() {
        if (this.waveActive || this.lives <= 0) return;
        
        this.wave++;
        this.waveActive = true;
        this.uiElements.btnStartWave.disabled = true;
        this.updateUI();
        
        this.showOverlayMessage(`Ronda ${this.wave}`, this.wave % 5 === 0 ? "¡ALERTA DE JEFE FINAL!" : "ENTIDADES ENTRANDO");
        
        // Generar cola de enemigos para esta oleada
        this.spawnQueue = [];
        
        if (this.wave % 5 === 0) {
            // Oleada de Jefe
            this.spawnQueue.push('boss');
        } else {
            // Oleadas estándar con composición de figuras matemáticas
            const count = 5 + this.wave * 3;
            // Tipos de figuras desbloqueables por oleada progresiva
            let types = ['circle'];
            if (this.wave >= 2) types.push('triangle');
            if (this.wave >= 3) types.push('square');
            if (this.wave >= 6) types.push('pentagon');
            
            for (let i = 0; i < count; i++) {
                // Frecuencia ponderada para enemigos según ronda
                const t = types[Math.floor(Math.random() * types.length)];
                this.spawnQueue.push(t);
            }
        }
        
        this.spawnTimer = 0;
    }
    
    spawnEnemy(type) {
        const enemy = new Enemy(this.pathCells, this.wave, type);
        this.enemies.push(enemy);
    }
    
    openSkillsModal() {
        this.uiElements.skillsModal.classList.remove("hidden");
        this.updateSkillsModalUI();
    }
    
    updateSkillsModalUI() {
        this.uiElements.modalSpCounter.innerText = this.skillPoints;
        
        const skillCards = document.querySelectorAll(".skill-card");
        skillCards.forEach(card => {
            const skillName = card.getAttribute("data-skill");
            const level = this.skills[skillName];
            const lvlText = card.querySelector(".skill-level");
            const btn = card.querySelector(".btn-upgrade-skill");
            
            lvlText.innerText = `${level} / 5`;
            
            // Estilos del botón
            if (level >= 5) {
                card.classList.add("unlocked-max");
                btn.className = "btn-cyber btn-upgrade-skill maxed";
                btn.innerText = "MÁXIMO";
                btn.disabled = true;
            } else {
                card.classList.remove("unlocked-max");
                btn.disabled = (this.skillPoints < 1);
                
                if (this.skillPoints >= 1) {
                    btn.className = "btn-cyber btn-upgrade-skill affordable";
                    btn.innerText = "HACKEAR (1 SP)";
                } else {
                    btn.className = "btn-cyber btn-upgrade-skill";
                    btn.innerText = "HACKEAR (1 SP)";
                }
            }
        });
    }
    
    updateUI() {
        this.uiElements.lives.innerText = this.lives;
        this.uiElements.gold.innerText = `${formatGold(this.gold)} N`;
        this.uiElements.wave.innerText = this.wave;
        
        this.uiElements.playerLevel.innerText = this.playerLevel;
        this.uiElements.skillPoints.innerText = this.skillPoints;
        
        // Actualizar barra de XP
        const needed = this.getXPNeeded();
        const ratio = Math.max(0, this.playerXP / needed) * 100;
        this.uiElements.xpProgress.style.width = `${ratio}%`;
        this.uiElements.xpText.innerText = `${this.playerXP} / ${needed} XP`;
        
        // Bloquear/Desbloquear artículos tienda según nivel
        document.querySelectorAll(".shop-item").forEach(btn => {
            const type = btn.getAttribute("data-turret");
            const config = TURRET_TYPES[type];
            
            if (this.playerLevel >= config.levelReq) {
                btn.classList.remove("locked");
            } else {
                btn.classList.add("locked");
            }
        });
        
        // Refrescar paneles laterales de info
        if (this.selectedTower) {
            this.showTowerInfo(this.selectedTower);
        }
    }
    
    showOverlayMessage(title, subtitle) {
        this.uiElements.overlayTitle.innerText = title;
        this.uiElements.overlaySubtitle.innerText = subtitle;
        this.uiElements.overlayMessage.classList.remove("hidden");
        
        setTimeout(() => {
            this.uiElements.overlayMessage.classList.add("hidden");
        }, 2200);
    }
    
    spawnDamageText(x, y, text, color, fontSize = 16) {
        this.floatingTexts.push(new FloatingText(x, y, text, color, fontSize));
    }
    
    // --- LÓGICA DE DIBUJO ---
    drawGrid(ctx) {
        ctx.strokeStyle = "rgba(0, 240, 255, 0.03)";
        ctx.lineWidth = 1;
        
        // Líneas verticales y horizontales
        for (let c = 0; c <= GRID_COLS; c++) {
            ctx.beginPath();
            ctx.moveTo(c * CELL_SIZE, 0);
            ctx.lineTo(c * CELL_SIZE, CANVAS_HEIGHT);
            ctx.stroke();
        }
        for (let r = 0; r <= GRID_ROWS; r++) {
            ctx.beginPath();
            ctx.moveTo(0, r * CELL_SIZE);
            ctx.lineTo(CANVAS_WIDTH, r * CELL_SIZE);
            ctx.stroke();
        }

        // Dibujar zonas denegadas (no_build) con peligro visual diagonal
        ctx.save();
        for (let c = 0; c < GRID_COLS; c++) {
            for (let r = 0; r < GRID_ROWS; r++) {
                if (this.grid[c] && this.grid[c][r] && this.grid[c][r].type === 'no_build') {
                    const x = c * CELL_SIZE;
                    const y = r * CELL_SIZE;
                    
                    // Fondo rojo oscuro muy tenue
                    ctx.fillStyle = "rgba(255, 0, 85, 0.08)";
                    ctx.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
                    
                    // X diagonal de color rosa/rojo
                    ctx.strokeStyle = "rgba(255, 0, 85, 0.25)";
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(x + 5, y + 5);
                    ctx.lineTo(x + CELL_SIZE - 5, y + CELL_SIZE - 5);
                    ctx.moveTo(x + CELL_SIZE - 5, y + 5);
                    ctx.lineTo(x + 5, y + CELL_SIZE - 5);
                    ctx.stroke();
                }
            }
        }
        ctx.restore();
        
        // Cruces brillantes parpadeantes (Iluminación del escenario)
        this.gridLights.forEach(light => {
            light.alpha += light.speed * light.decay;
            if (light.alpha >= 0.8) {
                light.alpha = 0.8;
                light.decay = -1;
            } else if (light.alpha <= 0.05) {
                light.alpha = 0.05;
                light.decay = 1;
            }
            
            const px = light.x * CELL_SIZE;
            const py = light.y * CELL_SIZE;
            
            ctx.save();
            ctx.shadowBlur = 8 * light.alpha;
            ctx.shadowColor = "var(--neon-cyan)";
            ctx.fillStyle = `rgba(0, 240, 255, ${light.alpha * 0.4})`;
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }
    
    drawPath(ctx) {
        const map = MAPS[this.currentMapKey];
        
        // Dibujar el camino base oscuro diferenciado
        ctx.save();
        ctx.fillStyle = map.pathColor;
        this.pathCells.forEach(cell => {
            ctx.fillRect(cell.x * CELL_SIZE + 1, cell.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
        });
        
        // Río de energía de neón
        ctx.shadowBlur = 6;
        ctx.shadowColor = map.color;
        ctx.strokeStyle = map.color;
        ctx.lineWidth = 2.5;
        
        ctx.beginPath();
        // Unir centros de las celdas
        this.pathCells.forEach((cell, idx) => {
            const px = cell.x * CELL_SIZE + CELL_SIZE / 2;
            const py = cell.y * CELL_SIZE + CELL_SIZE / 2;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
        
        // Flujo de paquetes de energía (flechas/líneas que recorren el camino)
        this.pathFlowOffset += 0.08 * this.gameSpeed;
        if (this.pathFlowOffset >= 1) this.pathFlowOffset = 0;
        
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 8;
        ctx.shadowColor = "#ffffff";
        
        for (let i = 0; i < this.pathCells.length - 1; i += 2) {
            const c1 = this.pathCells[i];
            const c2 = this.pathCells[i+1];
            
            const x1 = c1.x * CELL_SIZE + CELL_SIZE / 2;
            const y1 = c1.y * CELL_SIZE + CELL_SIZE / 2;
            const x2 = c2.x * CELL_SIZE + CELL_SIZE / 2;
            const y2 = c2.y * CELL_SIZE + CELL_SIZE / 2;
            
            // Interpolar posición del paquete de luz
            const px = x1 + (x2 - x1) * this.pathFlowOffset;
            const py = y1 + (y2 - y1) * this.pathFlowOffset;
            
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    
    drawBackgroundDust(ctx) {
        ctx.save();
        this.ambientParticles.forEach(p => {
            // Movimiento hacia arriba
            p.y -= p.speed * this.gameSpeed;
            if (p.y < 0) {
                p.y = CANVAS_HEIGHT;
                p.x = Math.random() * CANVAS_WIDTH;
            }
            
            // Dibujar binarios flotantes tenues
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = "rgba(0, 240, 255, 0.4)";
            ctx.font = `${p.size * 10}px 'Orbitron'`;
            ctx.fillText(p.char, p.x, p.y);
        });
        ctx.restore();
    }
    
    drawGridHoverEffects(ctx) {
        if (!this.hoveredCell) return;
        const { col, row } = this.hoveredCell;
        const cell = this.grid[col][row];
        
        ctx.save();
        if (this.selectedShopType) {
            // Mostrar rango previsto e indicación de colocación válida/inválida
            const config = TURRET_TYPES[this.selectedShopType];
            
            // Dibujar círculo de alcance provisional
            const px = col * CELL_SIZE + CELL_SIZE / 2;
            const py = row * CELL_SIZE + CELL_SIZE / 2;
            
            ctx.beginPath();
            ctx.arc(px, py, config.range, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255, 255, 255, 0.02)";
            ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fill();
            
            // Cuadro del cursor
            if (cell.type === 'build_adjacent' || cell.type === 'empty') {
                ctx.fillStyle = "rgba(57, 255, 20, 0.2)"; // Verde = Válido
                ctx.strokeStyle = "var(--neon-green)";
            } else {
                ctx.fillStyle = "rgba(255, 0, 127, 0.2)"; // Rojo = Inválido
                ctx.strokeStyle = "var(--neon-pink)";
            }
            ctx.shadowBlur = 8;
            ctx.shadowColor = ctx.strokeStyle;
            ctx.lineWidth = 2;
            ctx.strokeRect(col * CELL_SIZE + 2, row * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
            ctx.fillRect(col * CELL_SIZE + 2, row * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
        } else {
            // Resaltar cuadro hover normal
            ctx.strokeStyle = "rgba(0, 240, 255, 0.3)";
            ctx.strokeRect(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
        ctx.restore();
    }
    
    // --- BUCLE PRINCIPAL DE JUEGO (Game Loop) ---
    gameLoop() {
        const now = performance.now();
        let dt = (now - this.lastTime) / 16.666; // Normalizado a ~1.0 a 60 fps
        this.lastTime = now;
        
        // Limitar paso dt máximo para evitar desfases gigantescos por caídas de FPS o cambio de pestaña
        if (dt > 4) dt = 4;
        
        // Multiplicar por la velocidad activa del juego
        const elapsed = dt * this.gameSpeed;
        
        this.update(elapsed);
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update(dt) {
        if (this.gameSpeed === 0) return; // Pausado
        
        // Actualizar flash de pantalla
        if (this.screenFlashRed > 0) {
            this.screenFlashRed -= dt;
        }
        
        // 1. Spawning de Enemigos
        if (this.waveActive && this.spawnQueue.length > 0) {
            this.spawnTimer += dt;
            if (this.spawnTimer >= 35) { // Spawn cada ~0.6 segundos
                const nextType = this.spawnQueue.shift();
                this.spawnEnemy(nextType);
                this.spawnTimer = 0;
            }
        }
        
        // 2. Actualizar Enemigos
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(dt);
            
            // Si llega al final del camino (casa del jugador)
            if (enemy.reachedEnd) {
                const loss = (enemy.type === 'boss' ? 5 : 1);
                this.lives -= loss;
                this.enemies.splice(i, 1);
                this.screenFlashRed = 15;
                
                // Texto flotante de advertencia
                this.spawnDamageText(enemy.x, enemy.y, `-${loss} VIDAS`, "#ff0055", 22);
                
                // Partículas rojas de explosión
                for (let p = 0; p < 15; p++) {
                    this.particles.push(new Particle(enemy.x, enemy.y, "#ff0055", { speedMult: 1.5 }));
                }
                
                if (this.lives <= 0) {
                    this.lives = 0;
                    this.setSpeed(0);
                    this.updateUI();
                    synth.playGameOverSound();
                    this.showOverlayMessage("JUEGO TERMINADO", "TU SISTEMA HA COLAPSADO");
                    
                    // Mostrar modal de fin de juego y forzar reinicio
                    this.uiElements.gameoverWaves.innerText = this.wave;
                    this.uiElements.gameoverLevel.innerText = this.playerLevel;
                    this.uiElements.gameoverModal.classList.remove("hidden");
                } else {
                    synth.playBaseHitSound();
                    this.updateUI();
                }
            } else if (enemy.dead) {
                // Remover muertos
                this.enemies.splice(i, 1);
            }
        }
        
        // 3. Actualizar Torretas
        this.towers.forEach(tower => tower.update(dt, this));
        
        // 4. Actualizar Proyectiles
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const proj = this.projectiles[i];
            proj.update(dt, this);
            if (proj.dead) {
                this.projectiles.splice(i, 1);
            }
        }
        
        // 5. Actualizar Efectos y Rayos Láser
        for (let i = this.effects.length - 1; i >= 0; i--) {
            const effect = this.effects[i];
            effect.update(dt);
            if (effect.dead) {
                this.effects.splice(i, 1);
            }
        }
        
        // 6. Actualizar Partículas
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.update(dt);
            if (p.alpha <= 0) {
                this.particles.splice(i, 1);
            }
        }
        
        // 7. Actualizar Textos Flotantes
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const txt = this.floatingTexts[i];
            txt.update(dt);
            if (txt.life <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }
        
        // 8. Monitorear Fin de la Oleada
        if (this.waveActive && this.enemies.length === 0 && this.spawnQueue.length === 0) {
            this.waveActive = false;
            this.uiElements.btnStartWave.disabled = false;
            
            // Recompensa final de la ronda
            const roundBonus = 50 + this.wave * 10;
            this.gold += roundBonus;
            this.spawnDamageText(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, `+${roundBonus} N DE REGALO`, "var(--neon-yellow)", 20);
            
            this.gainXP(25 + this.wave * 5); // XP por terminar oleada
            synth.playUpgradeSound();
            
            this.updateUI();
            
            // Auto-inicio
            if (this.uiElements.checkAutostart.checked && this.lives > 0) {
                setTimeout(() => {
                    if (!this.waveActive && this.lives > 0 && this.gameSpeed > 0) {
                        this.startNextWave();
                    }
                }, 1500);
            }
        }
    }
    
    render() {
        const ctx = this.ctx;
        
        // Limpiar lienzo
        ctx.fillStyle = "#020206";
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        
        // Dibujos del escenario
        this.drawBackgroundDust(ctx);
        this.drawGrid(ctx);
        this.drawPath(ctx);
        
        // Efecto hover sobre celdas
        this.drawGridHoverEffects(ctx);
        
        // Dibujar Efectos (haces láser, explosiones, rayos)
        this.effects.forEach(effect => effect.draw(ctx));
        
        // Dibujar Torretas
        this.towers.forEach(tower => {
            const isSel = (tower === this.selectedTower);
            const isHov = this.hoveredCell && (this.hoveredCell.col === tower.col && this.hoveredCell.row === tower.row);
            tower.draw(ctx, isSel || isHov);
        });
        
        // Dibujar Enemigos
        this.enemies.forEach(enemy => enemy.draw(ctx));
        
        // Dibujar Proyectiles
        this.projectiles.forEach(proj => proj.draw(ctx));
        
        // Dibujar Partículas
        this.particles.forEach(p => p.draw(ctx));
        
        // Dibujar Textos Flotantes
        this.floatingTexts.forEach(txt => txt.draw(ctx));
        
        // Dibujar flash rojo en pantalla si aplica
        if (this.screenFlashRed > 0) {
            ctx.save();
            ctx.fillStyle = `rgba(255, 0, 85, ${Math.min(0.3, this.screenFlashRed / 15) * 0.75})`;
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.restore();
        }
    }
}

// Inicializar motor del juego al cargar la página
let game;
window.addEventListener("DOMContentLoaded", () => {
    game = new GameEngine();
});
