type Job = () => Promise<void>;

export class BackgroundQueue {
  private jobs: Job[] = [];
  private running = 0;

  constructor(
    private readonly concurrency = 2,
    private readonly maxPending = 100
  ) {}

  enqueue(job: Job): boolean {
    if (this.jobs.length >= this.maxPending) {
      return false;
    }

    this.jobs.push(job);
    this.drain();

    return true;
  }

  private drain(): void {
    while (
      this.running < this.concurrency &&
      this.jobs.length > 0
    ) {
      const job = this.jobs.shift();

      if (!job) {
        return;
      }

      this.running++;

      void Promise.resolve()
        .then(job)
        .catch((error: unknown) => {
          console.error(
            "[AI Queue]",
            error instanceof Error
              ? error.message
              : "Job failed"
          );
        })
        .finally(() => {
          this.running--;
          this.drain();
        });
    }
  }

  get pending(): number {
    return this.jobs.length;
  }

  get active(): number {
    return this.running;
  }
}

export const aiQueue = new BackgroundQueue(2, 100);