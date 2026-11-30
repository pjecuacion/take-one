// The eye contact tip under the Camera dropdown (R76). Take One doesn't change your eyes itself:
// NVIDIA Broadcast does, and its camera shows up in the Camera list on PCs that have it.

const isBroadcast = (camera) => /nvidia broadcast/i.test(camera?.label ?? '');

/** The tip to show for this camera list and choice, or '' when NVIDIA Broadcast isn't there. */
export function eyeContactTip(cameras, cameraId) {
  const broadcast = cameras.find(isBroadcast);
  if (!broadcast) return '';
  if (broadcast.id === cameraId) {
    return 'Eye contact: switch on Eye Contact in NVIDIA Broadcast and your eyes look at the lens while you read.';
  }
  return `Reading a script? Switch on Eye Contact in NVIDIA Broadcast, then pick “${broadcast.label}” here so your eyes look at the lens.`;
}
