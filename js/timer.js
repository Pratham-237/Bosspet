
export class FocusTimer {

    constructor({
        durationSeconds = 25 * 60,
        blockSeconds = 5 * 60,
        onTick = () => {},
        onBlockComplete = () => {},
        onComplete = () => {}
    }) {
        this.initialDuration = durationSeconds;
        this.blockSeconds = blockSeconds;

        this.remainingSeconds = durationSeconds;
        this.elapsedSeconds = 0;

        this.isRunning = false;
        this.intervalId = null;

        this.onTick = onTick;
        this.onBlockComplete = onBlockComplete;
        this.onComplete = onComplete;
    }

    start() {
        if (this.isRunning || this.remainingSeconds <= 0) {
            return;
        }

        this.isRunning = true;

        this.intervalId = setInterval(() => {

            this.remainingSeconds--;
            this.elapsedSeconds++;

            // Every 5 focused minutes, trigger an attack.
            if (this.elapsedSeconds % this.blockSeconds === 0) {
                this.onBlockComplete(this.elapsedSeconds);
            }

            this.onTick(this.getState());

            // Session is over.
            if (this.remainingSeconds <= 0) {
                this.remainingSeconds = 0;
                this.pause();
                this.onComplete();
            }

        }, 1000);

        this.onTick(this.getState());
    }

    pause() {
        if (!this.isRunning) return;

        clearInterval(this.intervalId);

        this.intervalId = null;
        this.isRunning = false;

        this.onTick(this.getState());
    }

    reset() {
        clearInterval(this.intervalId);

        this.intervalId = null;
        this.isRunning = false;

        this.remainingSeconds = this.initialDuration;
        this.elapsedSeconds = 0;

        this.onTick(this.getState());
    }

    getState() {
        return {
            remainingSeconds: this.remainingSeconds,
            elapsedSeconds: this.elapsedSeconds,
            isRunning: this.isRunning
        };
    }
}
