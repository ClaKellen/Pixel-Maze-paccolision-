
export class AudioManager {

    constructor() {
        this.audioContext = null;
    }

    initialize() {
        if (!this.audioContext) {
            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) return;

            this.audioContext = new AudioContextClass();
        }

        if (this.audioContext.state === "suspended") {
            this.audioContext.resume();
        }
    }

    playCollect(points) {
        if (!this.audioContext) return;

        const sounds = {
            50: [523.25, 659.25],
            100: [659.25, 783.99, 987.77],
            200: [783.99, 987.77, 1174.66]
        };

        const frequencies = sounds[points] || [659.25, 783.99];

        frequencies.forEach((frequency, index) => {
            const oscillator = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();

            const startTime =
                this.audioContext.currentTime + index * 0.09;

            oscillator.type = "square";
            oscillator.frequency.setValueAtTime(
                frequency,
                startTime
            );

            gain.gain.setValueAtTime(0.0001, startTime);
            gain.gain.exponentialRampToValueAtTime(
                0.12,
                startTime + 0.02
            );

            gain.gain.exponentialRampToValueAtTime(
                0.0001,
                startTime + 0.16
            );

            oscillator.connect(gain);
            gain.connect(this.audioContext.destination);

            oscillator.start(startTime);
            oscillator.stop(startTime + 0.17);
        });
    }
}
