export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "/deepHPI").replace(/\/$/, "");

export function withBasePath(path) {
  if (!path.startsWith("/")) return path;
  if (path === "/" && BASE_PATH) return BASE_PATH;
  return `${BASE_PATH}${path}`;
}
