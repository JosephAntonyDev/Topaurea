export const profileKey = "topaurea_profile";
const initial = { name: "Mi perfil", bio: "", avatar: "gojo-satoru" };
export type Identity = typeof initial;

export function readProfile(): Identity {
  try {
    const data = JSON.parse(localStorage.getItem(profileKey) || "null");
    if (typeof data?.name === "string" && data.name.trim() && typeof data.bio === "string"
      && /^[a-z0-9-]+$/.test(data.avatar)) return data;
  } catch { /* Storage may be disabled. */ }
  return initial;
}
