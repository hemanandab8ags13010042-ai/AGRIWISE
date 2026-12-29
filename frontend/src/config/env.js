export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  return `${API_BASE_URL}${path}`;
}
