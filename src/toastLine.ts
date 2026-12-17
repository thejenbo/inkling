import { toast, type ToastOptions, type ToastQueue } from 'themis-ds';

/**
 * `button`: a toast the player acts on (+1:00) or that answers their own tap ("You’re marked done"). It goes ahead
 * of information toasts, and replaces one that's showing. `info`: "a few seconds" news, shown in order.
 */
export type ToastPriority = 'button' | 'info';

interface Item {
  id: string;
  priority: ToastPriority;
  options: ToastOptions;
}

/**
 * The round's toasts, one at a time (spec: What players see). Themis's queue shows the newest toast on top; this
 * decides which one that is:
 * - toasts with a button outrank information toasts, so a departure toast never covers the +1:00 button;
 * - information toasts wait their turn, oldest first;
 * - everything waits while `hold` is on (during the tour).
 */
export class ToastLine {
  private pending: Item[] = [];
  private showing: { item: Item; key: string } | null = null;
  private held = false;

  constructor(private readonly queue: ToastQueue = toast) {}

  /** Shows a toast now or when its turn comes. A toast with the same id replaces it. */
  push(id: string, priority: ToastPriority, options: ToastOptions) {
    this.remove(id);
    const item = { id, priority, options };
    if (priority === 'button') {
      // Ahead of the information toasts, behind other button toasts.
      const at = this.pending.findIndex((p) => p.priority === 'info');
      this.pending.splice(at === -1 ? this.pending.length : at, 0, item);
      // An information toast on screen gives way; it's news that has had its moment.
      if (this.showing?.item.priority === 'info') this.closeShowing();
    } else {
      this.pending.push(item);
    }
    this.next();
  }

  /** Takes a toast away, whether it's showing or still waiting. */
  remove(id: string) {
    this.pending = this.pending.filter((p) => p.id !== id);
    if (this.showing?.item.id === id) {
      this.closeShowing();
      this.next();
    }
  }

  has(id: string): boolean {
    return this.showing?.item.id === id || this.pending.some((p) => p.id === id);
  }

  /** While on, toasts wait (they show in order once it's off). */
  hold(on: boolean) {
    this.held = on;
    if (on && this.showing) {
      // Put it back at the front, to show again after the tour.
      const { item } = this.showing;
      this.closeShowing();
      this.pending.unshift(item);
    }
    this.next();
  }

  /** Closes everything, for when the screen goes away. */
  clear() {
    this.pending = [];
    this.closeShowing();
  }

  private closeShowing() {
    const s = this.showing;
    this.showing = null;
    if (s) this.queue.close(s.key);
  }

  private next() {
    if (this.held || this.showing || this.pending.length === 0) return;
    const item = this.pending.shift()!;
    const key = this.queue.show({
      // Figma's round toasts have no status icon.
      icon: false,
      ...item.options,
      onClose: () => {
        item.options.onClose?.();
        // Closed by its timer, its × or its action: the next one's turn. (Closed by us: already moved on.)
        if (this.showing?.key === key) {
          this.showing = null;
          this.next();
        }
      },
    });
    this.showing = { item, key };
  }
}
