// What happens when the window is closed: finish each step, but always let the app quit,
// even if a step fails (for example, the settings can't be saved because the disk is full).

export async function closeSafely(steps, done) {
  try {
    for (const step of steps) {
      try {
        await step();
      } catch (err) {
        console.error('While closing:', err);
      }
    }
  } finally {
    done();
  }
}
