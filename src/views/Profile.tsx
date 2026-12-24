import { useRef, useState } from "react";
import { ArrowUpRight, Bookmark, Check, Pencil, Plus, X } from "lucide-react";
import type { Category } from "../domain/models/Category";
import type { TopItem } from "../domain/models/TopItem";
import { Artwork } from "./components/editorial/Identity";
import "./Profile.css";
import { ProfileSettings, Friends } from "./ProfileSocial";

import { profileKey, type Identity } from "../data/profile";

export function Avatar({ profile }: { profile: Identity }) {
  return <img className="portrait" alt="" src={`/artwork/${profile.avatar}-320.webp`} />;
}

interface Props {
  visitKey: number;
  visitor: string | null;
  visit: (id: string | null) => void;
  openFriendItem: (entry: TopItem, list: TopItem[]) => void;
  profile: Identity;
  onSave: (data: Identity) => void;
  categories: Category[];
  favorites: TopItem[];
  select: (id: string) => void;
  open: (entry: TopItem) => void;
  create: () => void;
}

export function Profile({ profile, onSave, categories, favorites, select, open, create, visitor, visit, visitKey, openFriendItem }: Props) {
  const editor = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(profile);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(visitor ? "friends" : "collections");
  const [query, setQuery] = useState("");
  const characters = categories.find(c => c.id === "characters")?.items ?? [];
  const total = categories.reduce((sum, category) => sum + category.items.length, 0);

  const social = <Friends key={visitKey} visitor={visitor} categories={categories} open={openFriendItem}
    visit={id => { setTab("friends"); visit(id); }} query={query} setQuery={setQuery} />;
  if (visitor) return <main className="profile" id="collection">{social}</main>;

  return (
    <main className="profile" id="collection">
      <div className="profile-banner" aria-hidden="true" />
      <section className="wrap profile-info" aria-label="Mi perfil">
        <div className="profile-picture"><Avatar profile={profile} /></div>
        <div className="profile-tools">
        <button className="edit-profile" onClick={() => {
          setDraft(profile);
          setError("");
          editor.current?.showModal();
        }}>
          <Pencil size={16} /> Editar perfil
        </button>
        <ProfileSettings />
        </div>
        <h1>{profile.name}</h1>
        {profile.bio && <p>{profile.bio}</p>}
        <dl>
          {[[categories.length, categories.length === 1 ? "Colección" : "Colecciones"],
            [total, total === 1 ? "Ficha" : "Fichas"],
            [favorites.length, favorites.length === 1 ? "Favorito" : "Favoritos"]].map(([count, label]) =>
            <div key={label}><dt>{label}</dt><dd>{count}</dd></div>
          )}
        </dl>
      </section>
      <section className="wrap profile-library" aria-label="Biblioteca personal">
        <div className="profile-switch">
          <button aria-pressed={tab === "collections"} onClick={() => setTab("collections")}>Mis colecciones</button>
          <button aria-pressed={tab === "favorites"} onClick={() => setTab("favorites")}>Favoritos</button>
          <button aria-pressed={tab === "friends"} onClick={() => setTab("friends")}>Amigos</button>
          {tab === "collections" && <button onClick={create} aria-label="Nueva colección"><Plus size={18} /><span>Nueva colección</span></button>}
        </div>
        {tab === "friends" ? social : tab === "collections" ? (
          <div className="profile-shelves">
            {categories.map(c => (
              <button key={c.id} onClick={() => select(c.id)}>
                {c.items[0] && <Artwork item={c.items[0]} wide />}
                <span>
                  <strong>{c.id === "cinema" ? "Cine y series" : c.shortName || c.name}</strong>
                  <small>{c.items.length} {c.items.length === 1 ? "ficha" : "fichas"}</small>
                </span>
                <ArrowUpRight />
              </button>
            ))}
          </div>
        ) : favorites.length ? (
          <div className="gallery">
            {favorites.map(entry => (
              <article key={entry.id} className="tile">
                <div className="poster"><Artwork item={entry} /></div>
                <h2>{entry.title}</h2>
                <p>{entry.work}</p>
                <button className="open-tile" aria-label={"Ver ficha de " + entry.title} onClick={() => open(entry)} />
              </article>
            ))}
          </div>
        ) : (
          <div className="empty">
            <Bookmark size={32} />
            <h2>Aún no has guardado favoritos</h2>
            <p>Usa el marcador de cualquier ficha para verla aquí.</p>
            <button className="button button-dark" onClick={() => setTab("collections")}>Ver mis colecciones</button>
          </div>
        )}
      </section>
      <dialog ref={editor} className="editorial-dialog profile-editor" aria-labelledby="edit-title"
        onClick={e => { if (e.target === e.currentTarget) editor.current?.close(); }}>
        <form className="collection-form dialog-body" onSubmit={e => {
          e.preventDefault();
          const data = { ...draft, name: draft.name.trim(), bio: draft.bio.trim() };
          if (!data.name) return setError("Escribe tu nombre.");
          try {
            localStorage.setItem(profileKey, JSON.stringify(data));
            onSave(data);
            editor.current?.close();
          } catch { setError("No se pudo guardar el perfil en este navegador."); }
        }}>
          <div className="editor-head">
            <h2 id="edit-title">Editar perfil</h2>
            <button type="button" className="icon-button" aria-label="Cerrar" onClick={() => editor.current?.close()}><X /></button>
          </div>
          <fieldset>
            <legend>Elige tu avatar</legend>
            <div className="portrait-options">
              {characters.map(entry =>
                <button type="button" key={entry.id} aria-label={entry.title} aria-pressed={draft.avatar === entry.id}
                  onClick={() => setDraft({...draft, avatar: entry.id})}>
                  <Avatar profile={{...draft, avatar: entry.id}} />
                </button>
              )}
            </div>
          </fieldset>
          <label>Nombre
            <input required placeholder="Tu nombre" maxLength={32} value={draft.name}
              onFocus={e => { if (draft.name === "Mi perfil") e.currentTarget.select(); }}
              onChange={e => setDraft({...draft, name: e.target.value})} />
          </label>
          <label>Biografía
            <textarea maxLength={150} placeholder="¿Qué te gusta coleccionar?" value={draft.bio} onChange={e => setDraft({...draft, bio: e.target.value})} />
          </label>
          <p className="form-hint">Tu perfil se guarda en este navegador.</p>
          {error && <p role="alert">{error}</p>}
          <button className="button button-dark"><Check size={18} />Guardar cambios</button>
        </form>
      </dialog>
    </main>
  );
}
