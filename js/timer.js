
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

        this.startTime = null;
        this.elapsedAtStart = 0;
        this.lastBlock = 0;
    }

    start() {
        if (this.isRunning || this.remainingSeconds <= 0) {
            return;
        }

        this.isRunning = true;
        this.elapsedAtStart = this.elapsedSeconds;
        this.startTime = Date.now();

        this.intervalId = setInterval(() => {
            this.update();
        }, 250);

        this.onTick(this.getState());
    }

    update() {
        if (!this.isRunning) {
            return;
        }

        const elapsedSinceStart = Math.floor(
            (Date.now() - this.startTime) / 1000
        );

        const totalElapsed = Math.min(
            this.initialDuration,
            this.elapsedAtStart + elapsedSinceStart
        );

        this.elapsedSeconds = totalElapsed;

        this.remainingSeconds = Math.max(
            0,
            this.initialDuration - totalElapsed
        );

        const completedBlocks = Math.floor(
            totalElapsed / this.blockSeconds
        );

        while (this.lastBlock < completedBlocks) {
            this.lastBlock++;

            this.onBlockComplete(
                this.lastBlock * this.blockSeconds
            );
        }

        this.onTick(this.getState());

        if (this.remainingSeconds <= 0) {
            this.remainingSeconds = 0;

            clearInterval(this.intervalId);
            this.intervalId = null;

            this.isRunning = false;
            this.startTime = null;

            this.onComplete();
        }
    }

    pause() {
        if (!this.isRunning) {
            return;
        }

        // Sync elapsed time before pausing.
        this.update();

        // update() may have completed the session.
        if (!this.isRunning) {
            return;
        }

        clearInterval(this.intervalId);
        this.intervalId = null;

        this.isRunning = false;
        this.startTime = null;

        this.onTick(this.getState());
    }

    reset() {
        clearInterval(this.intervalId);

        this.intervalId = null;
        this.isRunning = false;

        this.remainingSeconds = this.initialDuration;
        this.elapsedSeconds = 0;

        this.startTime = null;
        this.elapsedAtStart = 0;
        this.lastBlock = 0;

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


export class BreakTimer {
    constructor({
        durationSeconds = 5 * 60,
        onTick = () => {},
        onComplete = () => {}
    }) {
        this.initialDuration = durationSeconds;
        this.remainingSeconds = durationSeconds;

        this.isRunning = false;
        this.intervalId = null;

        this.onTick = onTick;
        this.onComplete = onComplete;

        this.startTime = null;
        this.remainingAtStart = durationSeconds;
    }

    start() {
        if (this.isRunning || this.remainingSeconds <= 0) {
            return;
        }

        this.isRunning = true;
        this.remainingAtStart = this.remainingSeconds;
        this.startTime = Date.now();

        this.intervalId = setInterval(() => {
            this.update();
        }, 250);

        this.onTick(this.getState());
    }

    update() {
        if (!this.isRunning) {
            return;
        }

        const elapsed = Math.floor(
            (Date.now() - this.startTime) / 1000
        );

        this.remainingSeconds = Math.max(
            0,
            this.remainingAtStart - elapsed
        );

        this.onTick(this.getState());

        if (this.remainingSeconds <= 0) {
            this.remainingSeconds = 0;

            clearInterval(this.intervalId);
            this.intervalId = null;

            this.isRunning = false;
            this.startTime = null;

            this.onComplete();
        }
    }

    pause() {
        if (!this.isRunning) {
            return;
        }

        // Update remaining time before pausing.
        this.update();

        if (!this.isRunning) {
            return;
        }

        clearInterval(this.intervalId);
        this.intervalId = null;

        this.isRunning = false;
        this.startTime = null;

        this.remainingAtStart = this.remainingSeconds;

        this.onTick(this.getState());
    }

    reset() {
        clearInterval(this.intervalId);

        this.intervalId = null;
        this.isRunning = false;

        this.remainingSeconds = this.initialDuration;
        this.remainingAtStart = this.initialDuration;

        this.startTime = null;

        this.onTick(this.getState());
    }

    skip() {
        this.pause();

        this.remainingSeconds = 0;
        this.remainingAtStart = 0;

        this.onTick(this.getState());
    }

    getState() {
        return {
            remainingSeconds: this.remainingSeconds,
            isRunning: this.isRunning
        };
    }
}
