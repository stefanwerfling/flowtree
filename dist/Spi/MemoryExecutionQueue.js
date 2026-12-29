export class MemoryExecutionQueue {
    _jobs = [];
    _consumers = [];
    _seq = 0;
    _timer = null;
    _idle = [];
    _onError;
    constructor(onError = () => undefined) {
        this._onError = onError;
    }
    size() {
        return this._jobs.length;
    }
    async enqueue(job, options = {}) {
        this._jobs.push({ job: job, due: Date.now() + (options.delayMs ?? 0), priority: options.priority ?? 0, seq: ++this._seq });
        this._kick();
    }
    async consume(handler, options = {}) {
        const entry = { handler: handler, concurrency: options.concurrency ?? 1, active: 0, stopped: false };
        this._consumers.push(entry);
        this._kick();
        return {
            stop: async () => {
                entry.stopped = true;
                this._consumers = this._consumers.filter((c) => c !== entry);
            }
        };
    }
    async idle() {
        if (this._isIdle()) {
            return;
        }
        await new Promise((resolve) => {
            this._idle.push(resolve);
        });
    }
    _kick() {
        const now = Date.now();
        for (const consumer of this._consumers) {
            while (!consumer.stopped && consumer.active < consumer.concurrency) {
                const next = this._take(now);
                if (next === null) {
                    break;
                }
                consumer.active++;
                consumer.handler(next.job)
                    .catch((e) => this._onError(e, next.job))
                    .finally(() => {
                    consumer.active--;
                    this._kick();
                });
            }
        }
        this._schedule(now);
        if (this._isIdle()) {
            const waiting = this._idle;
            this._idle = [];
            for (const resolve of waiting) {
                resolve();
            }
        }
    }
    _take(now) {
        let best = -1;
        this._jobs.forEach((q, i) => {
            if (q.due > now) {
                return;
            }
            const b = this._jobs[best];
            if (b === undefined || q.priority > b.priority || (q.priority === b.priority && q.seq < b.seq)) {
                best = i;
            }
        });
        return best < 0 ? null : this._jobs.splice(best, 1)[0];
    }
    _schedule(now) {
        if (this._timer !== null) {
            clearTimeout(this._timer);
            this._timer = null;
        }
        if (this._jobs.length === 0 || this._consumers.length === 0) {
            return;
        }
        const due = Math.min(...this._jobs.map((q) => q.due));
        if (due > now) {
            this._timer = setTimeout(() => {
                this._timer = null;
                this._kick();
            }, due - now);
            this._timer.unref?.();
        }
    }
    _isIdle() {
        const now = Date.now();
        return this._consumers.every((c) => c.active === 0) &&
            (this._consumers.length === 0 || this._jobs.every((q) => q.due > now));
    }
}
//# sourceMappingURL=MemoryExecutionQueue.js.map