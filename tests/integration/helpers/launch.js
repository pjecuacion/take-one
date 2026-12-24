// Starts the real app for end-to-end tests, with a fake camera and mic and throwaway folders.
import { _electron as electron } from '@playwright/test';
import electronPath from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { TEST_KEYS } from './test-keys.js';

export const ROOT = path.resolve(import.meta.dirname, '../../..');

export function makeTempDir(prefix) {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

export function testEnv({ dataDir, outputDir }) {
  return {
    ...process.env,
    TAKEONE_DATA_DIR: dataDir,
    TAKEONE_OUTPUT_DIR: outputDir,
    TAKEONE_FAKE_MEDIA: '1',
    TAKEONE_TEST: '1',
    TAKEONE_FAKE_ENHANCER: '1', // the stand-in for the AI voice model (R72)
  };
}

export async function launchApp({ dataDir, outputDir, seedSettings, executablePath } = {}) {
  dataDir ??= await makeTempDir('takeone-data-');
  outputDir ??= await makeTempDir('takeone-out-');
  const file = path.join(dataDir, 'settings.json');
  const isNew = !(await fs.stat(file).catch(() => null));
  if (seedSettings || isNew) await fs.writeFile(file, JSON.stringify({ keys: TEST_KEYS, ...seedSettings }));
  const app = await electron.launch({
    args: executablePath ? [] : [ROOT],
    executablePath,
    cwd: ROOT,
    env: testEnv({ dataDir, outputDir }),
  });
  const page = await app.firstWindow();
  await page.waitForFunction(() => window.__takeOneReady === true, null, { timeout: 30_000 });
  return { app, page, dataDir, outputDir };
}

/** Start Take One as just the teleprompter (the "Take One Teleprompter" shortcut, R52). */
export async function launchPrompterOnly({ dataDir, outputDir, executablePath } = {}) {
  dataDir ??= await makeTempDir('takeone-data-');
  outputDir ??= await makeTempDir('takeone-out-');
  const app = await electron.launch({
    args: executablePath ? ['--teleprompter'] : [ROOT, '--teleprompter'],
    executablePath,
    cwd: ROOT,
    env: testEnv({ dataDir, outputDir }),
  });
  const prompter = await app.firstWindow();
  await prompter.waitForFunction(() => window.__prompterReady === true, null, { timeout: 30_000 });
  return { app, prompter, dataDir, outputDir };
}

/** Close the app the normal way (through the close handshake) and wait for it to exit. */
export async function closeApp(app) {
  const proc = app.process();
  const exited = proc.exitCode !== null ? Promise.resolve() : new Promise((r) => proc.once('exit', r));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().forEach((w) => w.close()))
    .catch(() => {});
  await exited;
}

/** Start a raw Electron process (no Playwright) and resolve with its exit code. */
export function runRawCopy({ dataDir, outputDir }, timeoutMs = 10_000, extraArgs = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(electronPath, [ROOT, ...extraArgs], { env: testEnv({ dataDir, outputDir }) });
    const timer = setTimeout(() => { child.kill(); reject(new Error('second copy did not exit')); }, timeoutMs);
    child.once('exit', (code) => { clearTimeout(timer); resolve(code); });
  });
}

/**
 * Start Take One as just the Enhance window (the "Take One Enhance" shortcut and Send to, R59),
 * with these files. env: extra environment variables (e.g. TAKEONE_TEST_CLEANUP_FILES).
 */
export async function launchCleanUp({ files = [], dataDir, outputDir, executablePath, env = {} } = {}) {
  dataDir ??= await makeTempDir('takeone-data-');
  outputDir ??= await makeTempDir('takeone-out-');
  const app = await electron.launch({
    args: [...(executablePath ? [] : [ROOT]), '--clean-up', ...files],
    executablePath,
    cwd: ROOT,
    env: { ...testEnv({ dataDir, outputDir }), ...env },
  });
  const win = await app.firstWindow();
  await win.waitForFunction(() => window.__cleanUpReady === true, null, { timeout: 30_000 });
  return { app, win, dataDir, outputDir };
}
