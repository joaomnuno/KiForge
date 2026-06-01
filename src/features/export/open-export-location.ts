import { isTauriRuntime } from "../../lib/runtime";

/**
 * Reveal an exported bundle's location in the OS file manager.
 *
 * Uses `tauri-plugin-opener`'s `revealItemInDir` (granted via the
 * `opener:default` capability — no arbitrary open-path permission, no path
 * scope). No-op on the web runtime, where there is no real filesystem path.
 */
export async function revealExportLocation(path: string): Promise<void> {
  if (!isTauriRuntime() || !path) {
    return;
  }
  const { revealItemInDir } = await import("@tauri-apps/plugin-opener");
  await revealItemInDir(path);
}
