import { isTauriRuntime } from "../../lib/runtime";

/**
 * Reveal an exported bundle's location in the OS file manager.
 *
 * Uses `tauri-plugin-opener`'s `revealItemInDir` (granted by the narrow
 * `opener:allow-reveal-item-in-dir` capability). No-op on the web runtime,
 * where there is no real filesystem path.
 */
export function exportedFilePath(directoryPath: string, fileName: string) {
  const separator =
    directoryPath.includes("\\") && !directoryPath.includes("/") ? "\\" : "/";

  if (directoryPath.endsWith("/") || directoryPath.endsWith("\\")) {
    return `${directoryPath}${fileName}`;
  }

  return `${directoryPath}${separator}${fileName}`;
}

export async function revealExportLocation(
  directoryPath: string,
  fileName: string
): Promise<void> {
  if (!isTauriRuntime() || !directoryPath || !fileName) {
    return;
  }
  const path = exportedFilePath(directoryPath, fileName);
  const { revealItemInDir } = await import("@tauri-apps/plugin-opener");
  await revealItemInDir(path);
}
