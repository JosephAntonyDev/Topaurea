import { useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, Search, UserPlus, Check, Globe, Lock, Settings, Users, X } from "lucide-react";

import type { Category } from "../domain/models/Category";
import type { TopItem } from "../domain/models/TopItem";
import { Artwork } from "./components/editorial/Identity";

const audiences = [
  { label: "Público", icon: Globe, hint: "Cualquier persona podría ver tu perfil." },
  { label: "Solo amigos", icon: Users, hint: "Solo tus amigos podrían verlo." },
  { label: "Privado", icon: Lock, hint: "Solo tú podrías verlo." },
];
const defaults = { privacy: "Privado", requests: true, favorites: false };
const settingsKey = "topaurea_settings";
const friendsKey = "topaurea_demo_requests";

function read<T extends object>(key: string, initial: T): T {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (data && Object.keys(initial).every(k => typeof data[k] === typeof initial[k as keyof T])) return data;
  } catch { /* Use defaults if storage is unavailable. */ }
  return initial;
}

export function ProfileSettings() {
  const modal = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(defaults);
  const [error, setError] = useState(false);
  return (
    <>
      <button className="settings-trigger" title="Configuración" aria-label="Configuración" aria-haspopup="dialog"
        onClick={() => {
          setDraft(read(settingsKey, defaults));
          setError(false);
          modal.current?.showModal();
          if (modal.current) modal.current.scrollTop = 0;
        }}>
        <Settings size={20} />
      </button>
      <dialog ref={modal} className="editorial-dialog profile-editor settings-panel" aria-labelledby="settings-title"
        onClick={e => { if (e.target === e.currentTarget) modal.current?.close(); }}>
        <form className="dialog-body" onSubmit={e => {
          e.preventDefault();
          try {
            localStorage.setItem(settingsKey, JSON.stringify(draft));
            modal.current?.close();
          } catch { setError(true); }
        }}>
          <div className="editor-head">
            <h2 id="settings-title">Configuración</h2>
            <button type="button" className="icon-button" aria-label="Cerrar" onClick={() => modal.current?.close()}><X /></button>
          </div>
          <p className="demo-note">Vista de prueba. Tus ajustes se guardan en este navegador. El perfil sigue sin publicarse.</p>
          <fieldset>
            <legend>Privacidad del perfil</legend>
            {audiences.map(({label, icon: Icon, hint}) => (
              <label key={label} className="audience">
                <Icon size={20} />
                <span>{label}<small>{hint}</small></span>
                <input type="radio" name="privacy" checked={draft.privacy === label}
                  onChange={() => setDraft({...draft, privacy: label})} />
              </label>
            ))}
          </fieldset>
          <label className="preference">Recibir solicitudes de amistad
            <input type="checkbox" role="switch" checked={draft.requests}
              onChange={e => setDraft({...draft, requests: e.target.checked})} />
          </label>
          <label className="preference">Mostrar favoritos en mi perfil
            <input type="checkbox" role="switch" checked={draft.favorites}
              onChange={e => setDraft({...draft, favorites: e.target.checked})} />
          </label>
          {error && <p role="alert">No se pudieron guardar los ajustes.</p>}
          <button className="button button-dark"><Check size={18} />Guardar ajustes</button>
        </form>
      </dialog>
    </>
  );
}

type Status = "pending" | "accepted" | "ignored";
interface Person {
  name: string;
  id: string;
  interest: string;
  privacy: "Público" | "Solo amigos" | "Privado";
  picks: string[];
  favorites?: string[];
}

const people: Person[] = [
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
const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

interface FriendsProps {
  visitor: string | null;
  visit: (id: string | null) => void;
  query: string;
  setQuery: (text: string) => void;
  categories: Category[];
  open: (entry: TopItem, list: TopItem[]) => void;
}

export function Friends({ visitor, visit, query, setQuery, categories, open }: FriendsProps) {
  const [status, setStatus] = useState(() => read(friendsKey, initial));
  const [error, setError] = useState(false);
  const [section, setSection] = useState("collections");
  const [message, setMessage] = useState("");
  const relation = (p: Person) => status[p.id] ?? (existingFriends.has(p.id) ? "accepted" : "ignored");
  function respond(person: Person, answer: Status) {
    const updated = {...status, [person.id]: answer};
    setStatus(updated);
    setMessage(answer === "accepted" ? person.name + " ahora está en tus amigos." : "Solicitud ignorada.");
    try { localStorage.setItem(friendsKey, JSON.stringify(updated)); }
    catch { setError(true); }
  }
  const feedback = <div role="status">{message}{error && " No se pudo guardar en el navegador."}</div>;
  function actions(person: Person) {
    const state = relation(person);
    if (state === "accepted") return <span className="friend-badge"><Check size={16}/> Amigos</span>;
    return (
      <div className="friend-response">
        <button aria-label={(state === "pending" ? "Aceptar a " : "Agregar a ") + person.name}
          title={state === "pending" ? "Aceptar" : "Agregar amigo"} onClick={() => respond(person,"accepted")}>
          {state === "pending" ? <Check size={19}/> : <UserPlus size={19}/>}
        </button>
        {state === "pending" && <button aria-label={"Ignorar a " + person.name} title="Ignorar" onClick={() => respond(person,"ignored")}><X size={19}/></button>}
      </div>
    );
  }

  if (visitor) {
    const person = people.find(p => p.id === visitor);
    const back = <button className="profile-return" onClick={() => visit(null)}><ChevronLeft size={18}/> Volver a Amigos</button>;
    if (!person) return <div className="empty"><h2>Perfil no disponible</h2>{back}</div>;
    const allowed = person.privacy === "Público" || (person.privacy === "Solo amigos" && relation(person) === "accepted");
    const shelves = allowed ? categories.filter(c => ["characters","videogames","cinema"].includes(c.id))
      .map(c => ({...c, items: c.items.filter(entry => person.picks.includes(entry.id))
        .sort((a,b) => person.picks.indexOf(a.id) - person.picks.indexOf(b.id))
        .map((entry,i) => ({...entry, rank: i + 1}))})).filter(c => c.items.length) : [];
    const selected = shelves.find(c => c.id === section);
    const entries = section === "favorites"
      ? shelves.flatMap(c => c.items.filter(entry => person.favorites?.includes(entry.id)))
      : selected?.items ?? [];
    return <>
      <div className="profile-banner" aria-hidden="true" />
      <section className="wrap profile-info">
        <div className="profile-picture"><img className="portrait" alt="" src={`/artwork/${person.id}-320.webp`} /></div>
        <div className="profile-tools">{actions(person)}</div>
        <h1>{person.name}</h1>
        <p>{person.privacy} · Perfil de ejemplo</p>
        {allowed && <p>{person.interest}</p>}
        {feedback}
      </section>
      <section className="wrap profile-library visitor">
        {back}
        {!allowed ? <div className="empty">
          <Lock />
          <h2>{person.privacy === "Privado" ? "Perfil privado" : "Solo para amigos"}</h2>
          <p>{person.privacy === "Privado" ? "Solo esta persona puede ver sus colecciones y favoritos." : "Agrega a esta persona para ver sus colecciones."}</p>
        </div> : <>
          <div className="profile-switch">
            <button aria-pressed={section !== "favorites"} onClick={() => setSection("collections")}>Colecciones</button>
            <button aria-pressed={section === "favorites"} onClick={() => setSection("favorites")}>Favoritos</button>
          </div>
          {section === "collections" ? <div className="profile-shelves">
            {shelves.map(c => <button key={c.id} onClick={() => setSection(c.id)}>
              <Artwork item={c.items[0]} wide />
              <span><strong>{c.id === "cinema" ? "Cine y series" : c.shortName}</strong>
                <small>{c.items.length} {c.items.length === 1 ? "ficha" : "fichas"}</small></span>
              <ArrowUpRight />
            </button>)}
          </div> : section === "favorites" && !person.favorites
            ? <div className="empty"><Lock/><h2>Favoritos ocultos</h2><p>{person.name} decidió mantenerlos en privado.</p></div>
            : <>
              {selected && <button className="profile-return" onClick={() => setSection("collections")}><ChevronLeft size={18}/>{selected.shortName}</button>}
              <div className="gallery">
                {entries.map(entry => <article className="tile" key={entry.id}>
                  <div className="poster"><Artwork item={entry}/></div>
                  <h2>{entry.title}</h2><p>{entry.work}</p>
                  <button className="open-tile" aria-label={"Ver ficha de " + entry.title} onClick={() => open(entry, entries)}/>
                </article>)}
              </div>
            </>}
        </>}
      </section>
    </>;
  }

  const term = normalize(query.trim());
  const groups: [string, Person[]][] = term
    ? [["Resultados", people.filter(p => normalize(p.name).includes(term))]]
    : [["Mis amigos", people.filter(p => relation(p) === "accepted")],
       ["Solicitudes", people.filter(p => relation(p) === "pending")],
       ["Personas sugeridas", people.filter(p => relation(p) === "ignored")]];
  return (
    <div className="friends">
      <label className="friend-search">
        <Search size={20}/>
        <input type="search" aria-label="Buscar amigos" placeholder="Buscar por nombre…" value={query}
          onChange={e => {setQuery(e.target.value); setMessage("");}}/>
      </label>
      <p className="demo-note">Perfiles de ejemplo. Al agregar a alguien se simula su aceptación en este navegador.</p>
      {feedback}
      {term && !groups[0][1].length && <div className="empty"><p>No encontramos a nadie con ese nombre.</p>
        <button className="button" onClick={() => setQuery("")}>Ver todas las personas</button></div>}
      {groups.map(([title, group]) => group.length > 0 && (
        <section key={title}>
          <h2>{title} <span>{group.length}</span></h2>
          <ul>
            {group.map(person => (
              <li key={person.id}>
                <button className="friend-person" onClick={() => visit(person.id)}>
                  <img src={`/artwork/${person.id}-320.webp`} alt="" />
                  <span>{person.name}<small>{person.privacy === "Privado" ? "Perfil privado" : person.interest}</small></span>
                </button>
                {actions(person)}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
