import { useRef, useState } from "react";
import { Check, Globe, Lock, Settings, Users, X } from "lucide-react";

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

const people = [
  ["Luna Vega", "killua-zoldyck", "Anime y manga"],
  ["Leo Ortiz", "kakashi-hatake", "Videojuegos"],
  ["Mara Cruz", "rick-sanchez", "Cine y series"],
  ["Nico Reyes", "goku-ultra-instinct", "Anime y videojuegos"],
  ["Alba Torres", "sylphiette-greyrat", "Fantasía"],
];
type Status = "pending" | "accepted" | "ignored";
const initial: Record<string, Status> = { "goku-ultra-instinct": "pending", "sylphiette-greyrat": "pending" };

export function Friends() {
  const [status, setStatus] = useState(() => read(friendsKey, initial));
  const [error, setError] = useState(false);
  function respond(id: string, answer: Status) {
    const updated = {...status, [id]: answer};
    setStatus(updated);
    try { localStorage.setItem(friendsKey, JSON.stringify(updated)); }
    catch { setError(true); }
  }
  const friends = people.filter(([,id]) => !status[id] || status[id] === "accepted");
  const pending = people.filter(([,id]) => status[id] === "pending");
  return (
    <div className="friends">
      <p className="demo-note">Perfiles de ejemplo. Las respuestas solo se guardan en este dispositivo.</p>
      {error && <p role="alert">No se pudo guardar la respuesta.</p>}
      {[friends, pending].map((group, index) => group.length > 0 && (
        <section key={index}>
          <h2>{index ? "Solicitudes" : "Mis amigos"} <span>{group.length}</span></h2>
          <ul>
            {group.map(([name,id,interest]) => (
              <li key={id}>
                <img src={`/artwork/${id}-320.webp`} alt="" />
                <div>{name}<small>{interest}</small></div>
                {index === 1 && <div className="friend-response">
                  <button aria-label={"Aceptar a " + name} title="Aceptar" onClick={() => respond(id,"accepted")}><Check size={19}/></button>
                  <button aria-label={"Ignorar a " + name} title="Ignorar" onClick={() => respond(id,"ignored")}><X size={19}/></button>
                </div>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
