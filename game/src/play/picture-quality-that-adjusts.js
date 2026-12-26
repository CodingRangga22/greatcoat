// Keeps the game smooth on whatever it is running on: when frames come slowly it draws fewer pixels, then
// smaller shadows. It steps back up only when there is plenty to spare.
const LEVELS = [
  { pixels: 1.5, shadow: 2048 }, { pixels: 1.2, shadow: 2048 }, { pixels: 1, shadow: 2048 }, { pixels: 0.85, shadow: 1024 }, { pixels: 0.7, shadow: 1024 },
];
const WATCHED = 90;

export class PictureQuality {
  constructor(apply) {
    this.apply = apply;
    this.level = 0;
    this.sum = 0;
    this.count = 0;
    this.patience = 0;
    this.use(devicePixelRatio > 1.2 ? 0 : 2);
  }

  use(level) {
    this.level = Math.max(0, Math.min(LEVELS.length - 1, level));
    const { pixels, shadow } = LEVELS[this.level];
    this.pixels = Math.min(pixels, Math.max(devicePixelRatio, pixels < 1 ? 0 : 1));
    this.apply(this.pixels, shadow);
  }

  /** `ms` is how long the last frame took to come round. */
  watch(ms) {
    if (ms > 250) return; // The tab was away, not slow.
    this.sum += ms;
    this.count += 1;
    if (this.count < WATCHED) return;
    const usual = this.sum / this.count;
    this.sum = 0;
    this.count = 0;
    this.usual = usual;
    if (usual > 21 && this.level < LEVELS.length - 1) {
      this.use(this.level + 1);
      this.patience = 14;
    } else if (usual < 12 && this.level > 0 && devicePixelRatio >= LEVELS[this.level - 1].pixels && (this.patience -= 1) <= 0) this.use(this.level - 1);
  }
}
