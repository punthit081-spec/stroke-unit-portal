/** Public files loaded by Three.js/canvas need the same prefix as Next routes. */
export function assetPath(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${path}`;
}
