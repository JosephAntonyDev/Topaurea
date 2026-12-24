import { useSyncExternalStore } from "react";

type Status = "pending" | "accepted" | "ignored";
export interface Person {
  name: string;
  id: string;
  interest: string;
  privacy: "Público" | "Solo amigos" | "Privado";
  picks: string[];
  favorites?: string[];
}

export const people: Person[] = [
  { name: "Luna Vega", id: "killua-zoldyck", interest: "Anime y manga", privacy: "Solo amigos",
    picks: ["killua-zoldyck","gojo-satoru","kakashi-hatake","nier-automata","elden-ring"], favorites: ["killua-zoldyck","nier-automata"] },
  { name: "Leo Ortiz", id: "kakashi-hatake", interest: "Videojuegos", privacy: "Público",
    picks: ["elden-ring","minecraft","subnautica-2","red-dead-redemption-2","interstellar"] },
  { name: "Mara Cruz", id: "rick-sanchez", interest: "Cine y series", privacy: "Privado", picks: [] },
  { name: "Nico Reyes", id: "goku-ultra-instinct", interest: "Anime y videojuegos", privacy: "Solo amigos",
    picks: ["goku-ultra-instinct","garou","brawl-stars","roblox"], favorites: ["garou","roblox"] },
  { name: "Alba Torres", id: "sylphiette-greyrat", interest: "Fantasía", privacy: "Público",
    picks: ["sylphiette-greyrat","elden-ring","gojo-satoru"], favorites: ["elden-ring"] },
  { name: "Sofía Marín", id: "gojo-satoru", interest: "Ciencia ficción", privacy: "Solo amigos",
    picks: ["interstellar","blade-runner-2049","rick-y-morty","nier-automata","subnautica-2"], favorites: ["interstellar","subnautica-2"] },
  { name: "Diego Ríos", id: "garou", interest: "Acción y aventura", privacy: "Público",
    picks: ["garou","kakashi-hatake","red-dead-redemption-2","elden-ring"], favorites: ["garou"] },
  { name: "Valeria Sol", id: "lelouch-vi-britannia", interest: "Misterio", privacy: "Solo amigos",
    picks: ["el-mentalista","el-muro-negro","william-james-moriarty"] },
];
const existingFriends = new Set(["killua-zoldyck", "kakashi-hatake", "rick-sanchez"]);
const initial: Record<string, Status> = {
  "goku-ultra-instinct": "pending", "sylphiette-greyrat": "pending",
};

const friendsKey = "topaurea_demo_requests";
const activityKey = "topaurea_demo_activity";
type Activity = { read: string[]; confirmations: string[] };

function load() {
  try {
    const status = JSON.parse(localStorage.getItem(friendsKey) || "{}");
    const data = JSON.parse(localStorage.getItem(activityKey) || "{}");
    const activity: Activity = {
      read: Array.isArray(data?.read) ? data.read : [],
      confirmations: Array.isArray(data?.confirmations) ? data.confirmations : [],
    };
    return { status: { ...initial, ...status } as Record<string, Status>, activity, error: false };
  } catch {
    return { status: initial, activity: { read: [], confirmations: [] } as Activity, error: true };
  }
}

let state = load();
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function save(status: Record<string, Status>, activity: Activity) {
  state = { status, activity, error: false };
  try {
    localStorage.setItem(friendsKey, JSON.stringify(status));
    localStorage.setItem(activityKey, JSON.stringify(activity));
  } catch { state.error = true; }
  listeners.forEach(listener => listener());
}

export function useSocial() {
  const { status, activity, error } = useSyncExternalStore(subscribe, () => state);
  function relation(p: Person): Status {
    return status[p.id] ?? (existingFriends.has(p.id) ? "accepted" : "ignored");
  }
  function respondTo(p: Person, answer: "accepted" | "ignored") {
    // Only outgoing mock requests trigger an acceptance notification.
    const outgoing = relation(p) === "ignored" && answer === "accepted";
    save({ ...status, [p.id]: answer }, outgoing
      ? { ...activity, confirmations: [p.id, ...activity.confirmations] }
      : activity);
  }
  function markRead(ids: string[]) {
    save(status, { ...activity, read: [...new Set([...activity.read, ...ids])] });
  }
  return { relation, respondTo, activity, markRead, error };
}
