export type Status = { loading: boolean; error: Error | null };
export function failure(reason: unknown): Error {
  return reason instanceof Error ? reason : new Error(String(reason));
}

// A view error must never turn a committed write into a failed SQL promise.
export function notify(update: () => void) {
  try {
    update();
  } catch (error) {
    console.error("[web-sqlite-js] Subscriber failed", error);
  }
}

export class Store<S extends Status> {
  private listeners = new Set<() => void>();
  constructor(protected state: S) {}

  snapshot = () => this.state;
  protected publish(state: S) {
    this.state = state;
    for (const update of this.listeners) notify(update);
  }
  protected start() {}
  protected stop() {}
  protected get observed() {
    return this.listeners.size > 0;
  }

  subscribe = (update: () => void) => {
    this.listeners.add(update);
    if (this.listeners.size === 1 && typeof window !== "undefined")
      this.start();
    return () => {
      this.listeners.delete(update);
      if (!this.observed) this.stop();
    };
  };
}
