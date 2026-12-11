// Product images are stored as a relative path (/uploads/products/<id>.webp).
// In the packaged app the backend serves both the UI and /uploads on the same
// origin, so the path works as is. Under `vite dev` the API lives on another
// origin, so the path has to be prefixed with it.
const apiBase: string =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:8000/api");

const assetOrigin = /^https?:\/\//.test(apiBase) ? new URL(apiBase).origin : "";

export const resolveImageUrl = (path?: string | null): string | null => {
  if (!path) return null;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return `${assetOrigin}${path.startsWith("/") ? path : `/${path}`}`;
};
