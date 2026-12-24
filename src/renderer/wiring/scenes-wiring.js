// Scenes (R99-R102): saves, changes and switches them. A switch waits until the scene's filter and
// camera background are ready, so neither ever shows up late.
import { applySetup, cleanSceneName, freeSceneKey, isChanged, keysInUse, MAX_SCENES, setupOf } from '../../shared/settings-scenes.js';
import { showMessage } from '../ui/messages.js';
import { mountScenesPanel } from '../ui/scenes-panel.js';

const newId = () => crypto.randomUUID();

const warnRoomShows = (name) => showMessage({
  title: `Your real room shows in "${name}"`, tone: 'warn', key: 'scene-room',
  detail: "Its camera background can't run on this PC right now. Close and open Take One to try again.",
});

function editScenes(state) {
  const setScenes = (fn) => state.update((s) => ({ ...s, scenes: fn(s.scenes, s) }));
  const change = (id, fn) => setScenes((scenes, s) => scenes.map((scene) => (scene.id === id ? { ...scene, ...fn(scene, s) } : scene)));

  function putBack(scene, index) {
    state.update((s) => {
      if (s.scenes.length >= MAX_SCENES) return s;
      const key = keysInUse(s).some((k) => k.key === scene.key) ? null : scene.key;
      return { ...s, scenes: s.scenes.toSpliced(index, 0, { ...scene, key }) };
    });
  }

  return {
    /** Saves how things are now as a new scene and answers its id. */
    save() {
      const id = newId();
      state.update((s) => {
        const scene = { id, name: `Scene ${s.scenes.length + 1}`, key: freeSceneKey(s), setup: setupOf(s) };
        return { ...s, scenes: [...s.scenes, scene], activeScene: id };
      });
      return id;
    },
    update: (id) => change(id, (_scene, s) => ({ setup: setupOf(s) })),
    rename: (id, name) => change(id, (scene) => ({ name: cleanSceneName(name) || scene.name })),
    setKey: (id, key) => change(id, () => ({ key })),
    move: (id, by) => setScenes((scenes) => {
      const from = scenes.findIndex((scene) => scene.id === id);
      return scenes.toSpliced(from, 1).toSpliced(from + by, 0, scenes[from]);
    }),
    remove(id) {
      const { scenes } = state.get();
      const index = scenes.findIndex((scene) => scene.id === id);
      state.update((s) => ({ ...s, scenes: s.scenes.filter((scene) => scene.id !== id), activeScene: null }));
      showMessage({
        title: `"${scenes[index].name}" is deleted`, tone: 'info', key: 'scene-deleted', timeoutMs: 15_000,
        actions: [{ label: 'Undo', onClick: () => putBack(scenes[index], index) }],
      });
    },
  };
}

/** look: see look-wiring.js; cameraLooks: see camera-look-wiring.js; images: the picture cache. */
export function wireScenes({ state, keys, look, cameraLooks, images }) {
  let latest = 0;
  let switches = 0;

  async function choose(id) {
    const mine = ++latest;
    const find = () => state.get().scenes.find((scene) => scene.id === id);
    const scene = find();
    if (!scene || (state.get().activeScene === id && !isChanged(state.get(), scene))) return;
    const { background, cameraLook } = applySetup(state.get(), scene.setup);
    await Promise.all([look.prepare(background), cameraLooks.loadFilter(cameraLook.filter).catch(() => null)]);
    if (mine === latest && find()) { // not if another scene was chosen meanwhile, or this one deleted
      switches += 1;
      state.update((s) => ({ ...applySetup(s, find().setup), activeScene: id }));
      if (background.mode !== 'none' && look.segmenter.failed()) warnRoomShows(scene.name);
    }
    look.release();
  }

  /** Load and start what the scenes need beforehand, so it can't pause a take. */
  let warmed = null;
  function warmUp({ scenes }) {
    if (scenes === warmed) return;
    warmed = scenes;
    for (const { setup } of scenes) {
      cameraLooks.loadFilter(setup.cameraLook.filter).catch(() => null);
      cameraLooks.warmUp(setup.cameraLook);
      for (const picture of [setup.background.picture, setup.layout.picture, setup.bubble.aroundPicture]) images.get(picture);
      if (setup.background.mode !== 'none') look.warmUp();
    }
  }

  mountScenesPanel({ state, keys, actions: { ...editScenes(state), choose } });
  keys.handle('scene', choose);
  state.subscribe(warmUp);
  warmUp(state.get());
  return {
    /** Goes up at every scene switch, so the drawing knows to fade. */
    switches: () => switches,
  };
}
