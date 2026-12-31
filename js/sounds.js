
let audioContext = null;

const SOUND_STORAGE_KEY = "bosspet-sound-enabled";

// Load saved sound preference.
function getSavedSoundPreference() {
    try {
        const saved = localStorage.getItem(SOUND_STORAGE_KEY);
        return saved === null ? true : saved === "true";
    } catch (error) {
        return true;
    }
}

let soundEnabled = getSavedSoundPreference();

// Initialize browser audio.
export function initializeAudio() {
    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            console.warn("Web Audio API is not supported.");
            return;
        }

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume().catch(error => {
                console.warn("Audio resume failed:", error);
            });
        }
    } catch (error) {
        console.warn("Audio could not be initialized:", error);
    }
}

// Check sound preference.
export function isSoundEnabled() {
    return soundEnabled;
}

// Save sound preference.
function saveSoundPreference() {
    try {
        localStorage.setItem(
            SOUND_STORAGE_KEY,
            String(soundEnabled)
        );
    } catch (error) {
        console.warn("Could not save sound preference:", error);
    }
}

// Toggle sound ON/OFF.
export function toggleSound() {
    soundEnabled = !soundEnabled;

    saveSoundPreference();

    return soundEnabled;
}

// Play an individual tone.
function playTone(
    frequency,
    duration,
    type = "sine",
    volume = 0.08
) {
    if (!soundEnabled) return;

    if (!audioContext || audioContext.state !== "running") {
        return;
    }

    try {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = type;

        oscillator.frequency.setValueAtTime(
            frequency,
            audioContext.currentTime
        );

        gain.gain.setValueAtTime(
            volume,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);

    } catch (error) {
        console.warn("Sound effect failed:", error);
    }
}

// Boss attack sound.
export function playAttackSound() {
    playTone(180, 0.12, "square", 0.06);

    setTimeout(() => {
        playTone(110, 0.15, "sawtooth", 0.04);
    }, 80);
}

// Boss victory sound.
export function playVictorySound() {
    playTone(523, 0.18, "sine");

    setTimeout(() => {
        playTone(659, 0.18, "sine");
    }, 150);

    setTimeout(() => {
        playTone(784, 0.3, "sine");
    }, 300);
}

// Pet level-up sound.
export function playLevelUpSound() {
    playTone(440, 0.15, "triangle");

    setTimeout(() => {
        playTone(554, 0.15, "triangle");
    }, 120);

    setTimeout(() => {
        playTone(659, 0.15, "triangle");
    }, 240);

    setTimeout(() => {
        playTone(880, 0.35, "triangle");
    }, 360);
}

// Play all sounds for testing.
export async function playSoundTest() {
    if (!soundEnabled) {
        return false;
    }

    initializeAudio();

    if (!audioContext) {
        throw new Error("Audio is not supported in this browser.");
    }

    if (audioContext.state === "suspended") {
        await audioContext.resume();
    }

    if (audioContext.state !== "running") {
        throw new Error("Browser audio could not start.");
    }

    playAttackSound();

    setTimeout(() => {
        playVictorySound();
    }, 600);

    setTimeout(() => {
        playLevelUpSound();
    }, 1500);

    return true;
}
