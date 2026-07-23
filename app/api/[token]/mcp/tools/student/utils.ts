export function round(value: number, digits = 1) {
  const unit = 10 ** digits;
  return Math.round(value * unit) / unit;
}
