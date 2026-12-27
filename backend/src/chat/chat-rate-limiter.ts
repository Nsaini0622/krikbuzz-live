import { ApiError } from "../utils/api-error";

export class ChatRateLimiter {
  private attempts = new Map<string, number[]>();

  constructor(
    private readonly limit = 5,
    private readonly windowMs = 10_000,
    private readonly now = Date.now
  ) {}

  consume(userId: string): void {
    const currentTime = this.now();

    const recent = (
      this.attempts.get(userId) ?? []
    ).filter(
      (timestamp) =>
        currentTime - timestamp < this.windowMs
    );

    if (recent.length >= this.limit) {
      throw new ApiError(
        429,
        "Too many messages. Please wait before sending again."
      );
    }

    recent.push(currentTime);

    this.attempts.set(userId, recent);
  }

  cleanup(): void {
    const currentTime = this.now();

    for (const [userId, timestamps] of this.attempts) {
      const recent = timestamps.filter(
        (timestamp) =>
          currentTime - timestamp < this.windowMs
      );

      if (recent.length === 0) {
        this.attempts.delete(userId);
      } else {
        this.attempts.set(userId, recent);
      }
    }
  }

  reset(): void {
    this.attempts.clear();
  }
}

export const chatRateLimiter = new ChatRateLimiter();

const cleanupTimer = setInterval(() => {
  chatRateLimiter.cleanup();
}, 60_000);

cleanupTimer.unref();