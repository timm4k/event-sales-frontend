export function apiUrl(path: string) {
  const base = import.meta.env.VITE_API_URL;
  if (!base) throw new Error("VITE_API_URL is missing");
  return `${base.replace(/\/$/, "")}${path}`;
}
