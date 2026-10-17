// The 3-2-1 countdown. Calls onTick(3), onTick(2), onTick(1), then onDone. Returns cancel().

export function startCountdown(seconds, onTick, onDone) {
  let left = seconds;
  let timer = null;
  const step = () => {
    left -= 1;
    if (left <= 0) {
      onDone();
      return;
    }
    onTick(left);
    timer = setTimeout(step, 1000);
  };
  onTick(left);
  timer = setTimeout(step, 1000);
  return () => clearTimeout(timer);
}
