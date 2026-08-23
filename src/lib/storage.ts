export type UserProfile = {
  id: string;
  name: string;
  currency: string;
};

// Global keys that should NOT be scoped by profile
const GLOBAL_KEYS = [
  "mm_user", 
  "mm_theme", 
  "mm_token", 
  "mm_profiles", 
  "mm_active_profile_id",
  "mm_sidebar_collapsed" // if any
];

export function getProfiles(): UserProfile[] {
  try {
    const raw = localStorage.getItem("mm_profiles");
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  
  // Default fallback if no profiles exist
  let user: any = {};
  try {
    user = JSON.parse(localStorage.getItem("mm_user") || "{}") || {};
  } catch (e) {}

  return [{
    id: "default",
    name: "Main Profile",
    currency: user?.currency || "USD"
  }];
}

export function saveProfiles(profiles: UserProfile[]) {
  localStorage.setItem("mm_profiles", JSON.stringify(profiles));
}

export function getActiveProfileId(): string {
  return localStorage.getItem("mm_active_profile_id") || "default";
}

export function setActiveProfileId(id: string) {
  localStorage.setItem("mm_active_profile_id", id);
}

export function getActiveProfile(): UserProfile {
  const profiles = getProfiles();
  const activeId = getActiveProfileId();
  return profiles.find(p => p.id === activeId) || profiles[0];
}

export function getProfiledKey(key: string): string {
  if (GLOBAL_KEYS.includes(key)) return key;
  const activeId = getActiveProfileId();
  // For backward compatibility, the default profile doesn't use a suffix
  if (activeId === "default") return key;
  return `${key}_${activeId}`;
}

export const storage = {
  getItem: (key: string) => {
    return localStorage.getItem(getProfiledKey(key));
  },
  setItem: (key: string, value: string) => {
    localStorage.setItem(getProfiledKey(key), value);
  },
  removeItem: (key: string) => {
    localStorage.removeItem(getProfiledKey(key));
  },
  clear: () => {
    // We shouldn't use storage.clear() blindly because it would wipe everything.
    // Use it selectively if needed.
    localStorage.clear();
  }
};
