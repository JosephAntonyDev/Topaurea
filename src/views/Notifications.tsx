import { useRef, useState } from "react";
import { Bell, Check, CheckCheck, Layers, UserCheck, UserPlus, X } from "lucide-react";
import { people, useSocial, type Person } from "../data/social";
import "./Notifications.css";

type Notice = {
  id: string;
  person: Person;
  type: "request" | "accepted" | "collection";
};

export function Notifications({ visit }: { visit: (id: string, shelf?: string) => void }) {
  const panel = useRef<HTMLDialogElement>(null);
  const { relation, respondTo, activity, markRead, error } = useSocial();
  const [message, setMessage] = useState("");
  const notices: Notice[] = [];
  function add(person: Person, type: Notice["type"]) {
    notices.push({ id: type + "-" + person.id, person, type });
  }
  for (const id of activity.confirmations) {
    const person = people.find(p => p.id === id);
    if (person && relation(person) === "accepted") add(person, "accepted");
  }
  for (const person of people) {
    if (relation(person) === "pending") add(person, "request");
    if (relation(person) !== "accepted") continue;
    if (person.id === "kakashi-hatake") add(person, "collection");
    if (person.id === "killua-zoldyck") add(person, "accepted");
  }
  const unread = notices.map(n => n.id).filter(id => !activity.read.includes(id));
  return <>
    <button className="icon-button notification-bell" title="Notificaciones" aria-haspopup="dialog"
      aria-label={unread.length ? "Notificaciones sin leer, " + unread.length : "Notificaciones"}
      onClick={() => {
        setMessage("");
        panel.current?.showModal();
        if (panel.current) panel.current.scrollTop = 0;
      }}>
      <Bell size={21} />
      {unread.length > 0 && <span aria-hidden="true">{unread.length}</span>}
    </button>
    <dialog className="editorial-dialog notifications" ref={panel} aria-labelledby="notifications-title"
      onClick={e => { if (e.target === e.currentTarget) panel.current?.close(); }}>
      <div className="inbox">
        <div className="inbox-head">
          <h2 id="notifications-title">Notificaciones</h2>
          <button className="icon-button" aria-label="Cerrar notificaciones" onClick={() => panel.current?.close()}><X size={20}/></button>
        </div>
        <div className="inbox-tools">
          <span>{unread.length ? unread.length + " sin leer" : "Todo al día"}</span>
          {unread.length > 0 && <button onClick={() => markRead(unread)}><CheckCheck size={17}/>Marcar todas como leídas</button>}
        </div>
        <ul>
          {notices.map(({id,person,type}) => {
            const Icon = type === "request" ? UserPlus : type === "collection" ? Layers : UserCheck;
            return <li key={id} className={unread.includes(id) ? "unread" : ""}>
              <button className="inbox-entry" onClick={() => {
                markRead([id]);
                panel.current?.close();
                visit(person.id, type === "collection" ? "videogames" : undefined);
              }}>
                <span className="inbox-avatar">
                  <img alt="" src={`/artwork/${person.id}-320.webp`} />
                  <Icon size={22}/>
                </span>
                <span><strong>{person.name}</strong>{" "}
                  {type === "request" ? "te envió una solicitud de amistad." :
                    type === "accepted" ? "aceptó tu solicitud de amistad." :
                      <>creó la colección <strong>Videojuegos</strong>.</>}
                </span>
                {unread.includes(id) && <span className="inbox-dot" aria-label="Sin leer"/>}
              </button>
              {type === "request" && <div className="inbox-actions">
                <button onClick={() => {
                  respondTo(person,"accepted");
                  setMessage(person.name + " ahora está en tus amigos.");
                }}><Check size={16}/>Aceptar</button>
                <button onClick={() => {
                  respondTo(person,"ignored");
                  setMessage("Solicitud de " + person.name + " ignorada.");
                }}>Ignorar</button>
              </div>}
            </li>;
          })}
        </ul>
        <p role="status">{error ? "No se pudieron guardar los cambios." : message}</p>
        <p className="demo-note">Actividad simulada · Solo en este navegador</p>
      </div>
    </dialog>
  </>;
}
