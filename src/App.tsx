import { useEffect, useState, useLayoutEffect, useRef } from "react";
import {
  ArrowUpRight,
  ArrowDownUp,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Grid2X2,
  Gamepad2,
  Film,
  Users,
  Layers,
  List,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Trophy,
  X,
} from "lucide-react";
import { useCategoryViewModel } from "./viewmodels/useCategoryViewModel";
import { useItemDetailViewModel } from "./viewmodels/useItemDetailViewModel";
import type { TopItem } from "./domain/models/TopItem";
import { Artwork, BrandMark } from "./views/components/editorial/Identity";
import { CollectionDialogs } from "./views/components/editorial/CollectionDialogs";
import "./App.css";
import { readProfile } from "./data/profile";
import { Profile, Avatar } from "./views/Profile";
import { Notifications } from "./views/Notifications";

const pad = (n: number) => String(n).padStart(2, "0");
const views = [
  ["cards", "Cuadrícula", Grid2X2],
  ["compact", "Lista", List],
  ["podium", "Podio", Trophy],
] as const;
const categoryFromUrl = () =>
  new URLSearchParams(location.search).get("coleccion") || "characters";

// Keep the last painted scene behind the incoming artwork, even on slow links.
function Backdrop({ item }: { item: TopItem }) {
  const [visible, setVisible] = useState(item);
  const changing = !!item.imageUrl && visible.imageUrl !== item.imageUrl;
  return (
    <>
      {changing && (
        <div className="scene" key={visible.imageUrl} aria-hidden>
          <Artwork item={visible} priority wide />
        </div>
      )}
      <div
        key={item.imageUrl}
        className={changing ? "scene incoming" : "scene"}
        onLoadCapture={(event) => {
          if (!changing) return;
          if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setVisible(item);
            return;
          }
          event.currentTarget.classList.add("ready");
        }}
        onErrorCapture={() => setVisible(item)}
        onAnimationEnd={() => setVisible(item)}
      >
        <Artwork item={item} priority wide />
      </div>
    </>
  );
}

export function App() {
  const [profile, setProfile] = useState(readProfile);
  const [visitor, setVisitor] = useState(() => new URLSearchParams(location.search).get("amigo"));
  const [friendItems, setFriendItems] = useState<TopItem[]>([]);
  const [visitKey, setVisitKey] = useState(0);
  function visit(id: string | null, shelf?: string) {
    const url = new URL(location.href);
    url.searchParams.set("vista", "perfil");
    url.hash = "";
    if (id) url.searchParams.set("amigo", id);
    else url.searchParams.delete("amigo");
    history.pushState({ shelf }, "", url);
    setInProfile(true);
    setVisitKey(k => k + 1);
    setVisitor(id);
    window.scrollTo(0, 0);
  }
  const [inProfile, setInProfile] = useState(() => new URLSearchParams(location.search).get("vista") === "perfil");
  const detail = useItemDetailViewModel();
  const vm = useCategoryViewModel(categoryFromUrl(), detail.favoriteIds);
  const savedItems = inProfile
    ? vm.categories.flatMap(c => c.items.filter(entry => detail.isFavorite(entry.id)))
    : [];
  const [dialog, setDialog] = useState<
    "share" | "create" | "brand" | "about" | null
  >(null);
  const [filters, setFilters] = useState(false);
  const [search, setSearch] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, setToast] = useState("");
  const [slide, setSlide] = useState(0);
  const category = vm.currentCategory;
  const favorites = vm.showFavoritesOnly;
  const all = category?.items || [];
  const highlights = [...all]
    .sort(
      (a, b) =>
        Number(!!a.isHonorary) - Number(!!b.isHonorary) || a.rank - b.rank,
    )
    .slice(0, 3);
  const hero = highlights[slide] || highlights[0];
  const podium = vm.viewMode === "podium";
  const results = podium
    ? [...vm.displayItems]
        .sort(
          (a, b) =>
            Number(!!a.isHonorary) - Number(!!b.isHonorary) || a.rank - b.rank,
        )
        .slice(0, 3)
    : vm.displayItems;

  const [mobile, setMobile] = useState(() => matchMedia("(max-width: 600px)").matches);
  useEffect(() => {
    const query = matchMedia("(max-width: 600px)");
    const resize = () => setMobile(query.matches);
    query.addEventListener("change", resize);
    return () => query.removeEventListener("change", resize);
  }, []);
  const size = mobile ? 8 : 20;
  const pages = Math.ceil(results.length / size);
  const scope = JSON.stringify([category?.id, vm.viewMode, vm.sortBy, vm.searchQuery, vm.selectedTag, favorites, size]);
  const [pagination, setPagination] = useState({scope, page: 1});
  if (pagination.scope !== scope) setPagination({scope, page: 1});
  const page = pagination.scope === scope ? Math.min(pagination.page, pages || 1) : 1;
  const visibleItems = results.slice((page - 1) * size, page * size);
  function goToPage(next: number) {
    setPagination({scope, page: next});
    requestAnimationFrame(() => {
      const catalog = document.getElementById("collection");
      catalog?.querySelector("h1")?.focus({preventScroll:true});
      catalog?.scrollIntoView({block:"start"});
    });
  }
  const swipe = useRef<{x:number; y:number; time:number} | null>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<Element, DOMRect>());
  function captureOrder() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const card of gallery.current?.children ?? []) {
      positions.current.set(card, card.getBoundingClientRect());
    }
  }
  useLayoutEffect(() => {
    const before = positions.current;
    if (!before.size) return;
    const moves = Array.from(before, ([card, start]) => {
      card.getAnimations().forEach((animation) => animation.cancel());
      return { card, start };
    }).filter(({ card }) => card.isConnected)
      .map(({ card, start }) => ({ card, start, end: card.getBoundingClientRect() }));
    before.clear();
    for (const { card, start, end } of moves) {
      const x = start.left - end.left;
      const y = start.top - end.top;
      if ((!x && !y) || end.bottom < 0 || end.top > innerHeight) continue;
      card.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }],
        { duration: 410, easing: "cubic-bezier(.2,.75,.2,1)" },
      );
    }
  });

  function reset() {
    setPagination({scope, page: 1});
    vm.setSearchQuery("");
    vm.setSelectedTag(null);
    vm.setShowFavoritesOnly(false);
    setFilters(false);
    setSearch(false);
    setConfirmDelete(false);
    setSlide(0);
  }
  function select(id: string) {
    const url = new URL(location.href);
    url.searchParams.delete("vista");
    url.searchParams.delete("amigo");
    setVisitor(null);
    setInProfile(false);
    url.searchParams.set("coleccion", id);
    url.hash = "";
    if (url.href !== location.href) history.pushState(null, "", url);
    vm.setActiveCategoryId(id);
    reset();
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const back = () => {
      setVisitKey(k => k + 1);
      setVisitor(new URLSearchParams(location.search).get("amigo"));
      setInProfile(new URLSearchParams(location.search).get("vista") === "perfil");
      detail.closeDetail();
      setDialog(null);
      vm.setActiveCategoryId(categoryFromUrl());
      reset();
    };
    const key = (e: KeyboardEvent) => {
      if (inProfile || document.querySelector("dialog[open]")) return;
      if (e.key === "/" && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        setSearch(true);
        document.querySelector<HTMLInputElement>("input[type=search]")?.focus();
      }
      if (e.key === "Escape") {
        setSearch(false);
        vm.setSearchQuery("");
        setFilters(false);
        document.getElementById("find")?.focus();
      }
    };
    window.addEventListener("popstate", back);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener("keydown", key);
    };
  });
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    document.title = (inProfile ? "Mi perfil" : category?.shortName || "Colecciones") + " · Topáurea";
  }, [category, inProfile]);
  function favorite(id: string) {
    setToast(
      detail.isFavorite(id)
        ? "Eliminado de favoritos"
        : "Guardado en favoritos",
    );
    detail.toggleFavorite(id);
  }
  function save(item: TopItem) {
    const saved = detail.isFavorite(item.id);
    return (
      <button
        className="save icon-button"
        aria-pressed={saved}
        title={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
        aria-label={
          (saved ? "Quitar de favoritos a " : "Guardar en favoritos a ") +
          item.title
        }
        onClick={() => favorite(item.id)}
      >
        <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
      </button>
    );
  }
  if (vm.isLoading && !category)
    return (
      <main className="boot" aria-label="Cargando colección" aria-busy="true">
        <BrandMark />
      </main>
    );
  return (
    <>
      <a href="#collection" className="skip">
        {inProfile ? "Ir al perfil" : "Ir al ranking"}
      </a>
      <header className="mast">
        <div className="wrap head">
          <button
            className="brand"
            onClick={() => select("characters")}
            aria-label="Topáurea, inicio"
          >
            <BrandMark />
            Topáurea
          </button>
          <nav aria-label="Colecciones">
            {vm.categories.map((c) => (
              <button
                key={c.id}
                aria-current={!inProfile && category?.id === c.id ? "page" : undefined}
                onClick={() => select(c.id)}
              >
                {c.id === "cinema" ? <Film /> : c.id === "videogames" ? <Gamepad2 /> : c.id === "characters" ? <Users /> : <Layers />}
                <span>{c.id === "cinema" ? "Cine y series" : c.shortName || c.name}</span>
              </button>
            ))}
            <button
              aria-label="Nueva colección"
              title="Nueva colección"
              onClick={() => setDialog("create")}
            >
              <Plus size={18} />
              <span className="new-label">Nueva</span>
            </button>
          </nav>
          <div className="actions">
            {inProfile ? (
              <button className="profile-return" onClick={() => visitor ? visit(null) : select(vm.activeCategoryId)}>
                <ChevronLeft size={18} /> Volver
              </button>
            ) : <>
            <button
              id="find"
              className="icon-button"
              aria-label="Buscar"
              aria-expanded={search}
              onClick={() => {
                window.scrollTo(0, 0);
                setSearch(!search);
                vm.setSearchQuery("");
              }}
            >
              <Search size={21} />
            </button>
            <button
              className="icon-button"
              aria-label="Favoritos de la colección"
              title="Favoritos de la colección"
              aria-pressed={favorites}
              onClick={() => {
                window.scrollTo(0, 0);
                reset();
                vm.setShowFavoritesOnly(!favorites);
              }}
            >
              <Bookmark size={21} fill={favorites ? "currentColor" : "none"} />
            </button>
            <button
              className="share"
              aria-label="Compartir colección"
              onClick={() => setDialog("share")}
            >
              <Share2 size={17} />
              <span>Compartir</span>
            </button>
            </>}
            <Notifications visit={visit} />
            <a
              className="profile-link"
              aria-label="Mi perfil"
              title="Mi perfil"
              aria-current={inProfile && !visitor ? "page" : undefined}
              href={`?vista=perfil&coleccion=${encodeURIComponent(vm.activeCategoryId)}`}
              onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                if (inProfile && visitor) return visit(null);
                if (!inProfile) history.pushState(null, "", event.currentTarget.href);
                setInProfile(true);
                window.scrollTo(0, 0);
              }}
            >
              <Avatar profile={profile} />
            </a>
          </div>
        </div>
      </header>
      {inProfile ? (
        <Profile
          visitKey={visitKey}
          visitor={visitor}
          visit={visit}
          openFriendItem={(entry, list) => {
            setFriendItems(list);
            detail.openDetail(entry);
          }}
          profile={profile}
          onSave={setProfile}
          categories={vm.categories}
          favorites={savedItems}
          select={select}
          open={detail.openDetail}
          create={() => setDialog("create")}
        />
      ) : <main>
        {search && (
          <div className="wrap search">
            <Search />
            <input
              autoFocus
              type="search"
              aria-label="Buscar en esta colección"
              placeholder={"Buscar en " + category?.shortName + "…"}
              value={vm.searchQuery}
              onChange={(e) => vm.setSearchQuery(e.target.value)}
            />
            <button
              className="icon-button"
              aria-label="Cerrar búsqueda"
              onClick={() => {
                setSearch(false);
                vm.setSearchQuery("");
                document.getElementById("find")?.focus();
              }}
            >
              <X />
            </button>
          </div>
        )}
        {hero && !favorites && !search && (
          <section
            className="spot"
            onTouchStart={(e) => {
              const t = e.touches[0];
              swipe.current = e.touches.length === 1 && highlights.length > 1 && !(e.target as Element).closest("button")
                ? {x:t.clientX,y:t.clientY,time:e.timeStamp} : null;
            }}
            onTouchCancel={() => { swipe.current = null; }}
            onTouchEnd={(e) => {
              const start = swipe.current;
              swipe.current = null;
              if (!start || e.touches.length) return;
              const t = e.changedTouches[0];
              const dx = t.clientX - start.x;
              const dy = t.clientY - start.y;
              const threshold = e.timeStamp - start.time < 260 ? 30 : 56;
              if (Math.abs(dx) < Math.max(threshold, Math.abs(dy) * 1.5)) return;
              setSlide(i => (i + highlights.length - Math.sign(dx)) % highlights.length);
            }}
            aria-label="Destacados"
            aria-roledescription="carrusel"
          >
            <Backdrop key={hero.imageUrl ? "art" : "fallback"} item={hero} />
            <div className="wrap cover">
              <div className="story" aria-live="polite" aria-atomic="true">
                <div className="kicker" key={"work-" + hero.id}>
                  <Crown size={19} fill="currentColor" /> Top {hero.rank}
                  <i />
                  {hero.work}
                </div>
                <h2 key={hero.id} data-item={hero.id} className={hero.title.length > 12 ? "long" : ""}>
                  {hero.title}
                </h2>
                <p key={"quote-" + hero.id}>
                  {hero.quote
                    ? "“" + hero.quote + "”"
                    : hero.whyFavorite || hero.subtitle}
                </p>
                <div className="hero-actions">
                  <button
                    className="button button-dark"
                    onClick={() => detail.openDetail(hero)}
                  >
                    Ver ficha <ArrowUpRight size={19} />
                  </button>
                  {save(hero)}
                </div>
              </div>
              {highlights.length > 1 && (
                <div className="pager">
                  <div className="steps">
                    {highlights.map((h, i) => (
                      <button
                        key={h.id}
                        aria-label={"Mostrar " + h.title}
                        aria-pressed={hero.id === h.id}
                        onClick={() => setSlide(i)}
                      />
                    ))}
                  </div>
                  <div className="arrows">
                    <span>
                      {pad(slide + 1)} <b>/</b> {pad(highlights.length)}
                    </span>
                    <button
                      className="icon-button"
                      aria-label="Anterior"
                      onClick={() =>
                        setSlide(
                          (slide + highlights.length - 1) % highlights.length,
                        )
                      }
                    >
                      <ChevronLeft />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Siguiente"
                      onClick={() => setSlide((slide + 1) % highlights.length)}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
        <section
          className="wrap catalog"
          id="collection"
          aria-label="Colección"
        >
          <div className="tools">
            <h1 tabIndex={-1}>
              {favorites
                ? "Favoritos"
                : search
                  ? "Resultados"
                  : podium
                    ? "Podio"
                    : "Mi ranking"}{" "}
              <small aria-live="polite">{results.length}</small>
            </h1>
            <div className="options">
              {!podium && (
                <label className="sort">
                  <ArrowDownUp size={16} />
                  <select
                    value={vm.sortBy}
                    aria-label="Ordenar"
                    onChange={(e) => {
                      captureOrder();
                      vm.setSortBy(e.target.value as typeof vm.sortBy);
                    }}
                  >
                    <option value="rank">Posición</option>
                    <option value="name">Nombre</option>
                    <option value="work">Obra</option>
                  </select>
                </label>
              )}
              <button
                className="filter"
                aria-label="Filtros"
                aria-expanded={filters}
                onClick={() => setFilters(!filters)}
              >
                <SlidersHorizontal size={16} />
                <span>Filtros</span>
              </button>
              <div className="modes" role="group" aria-label="Vista">
                {views.map(([v, label, Icon]) => (
                  <button
                    key={v}
                    className="icon-button"
                    title={label}
                    aria-label={label}
                    aria-pressed={vm.viewMode === v}
                    onClick={() => vm.setViewMode(v)}
                  >
                    <Icon size={18} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          {(filters || vm.selectedTag) && (
            <div className="chips" onClickCapture={captureOrder}>
              {filters && (
                <button
                  aria-pressed={!vm.selectedTag}
                  onClick={() => vm.setSelectedTag(null)}
                >
                  Todas las obras
                </button>
              )}
              {vm.availableTags
                .filter((t) => filters || t === vm.selectedTag)
                .map((t) => (
                  <button
                    key={t}
                    aria-pressed={t === vm.selectedTag}
                    onClick={() =>
                      vm.setSelectedTag(t === vm.selectedTag ? null : t)
                    }
                  >
                    {t}
                    {t === vm.selectedTag && <X size={14} />}
                  </button>
                ))}
            </div>
          )}
          {vm.isLoading ? (
            <p role="status">Cargando…</p>
          ) : vm.errorMessage ? (
            <button onClick={vm.refreshCategories}>Reintentar carga</button>
          ) : !results.length ? (
            <div className="empty">
              <h2>
                {!all.length
                  ? "Colección vacía"
                  : favorites && !vm.categoryFavoritesCount
                    ? "Aún no tienes favoritos aquí"
                    : "Sin resultados"}
              </h2>
              <p>
                {favorites
                  ? "Usa el marcador para guardar tus favoritos en esta colección."
                  : vm.searchQuery
                    ? "Prueba con otro nombre o quita los filtros."
                    : category?.description}
              </p>
              <button
                className="button button-dark"
                onClick={() => (all.length ? reset() : setDialog("create"))}
              >
                {all.length ? "Ver toda la colección" : "Importar colección"}
              </button>
            </div>
          ) : (
            <div ref={gallery} key={vm.viewMode + category?.id + page} className={"gallery " + vm.viewMode}>
              {visibleItems.map((item) => (
                <article key={item.id} className="tile">
                  <div className="poster">
                    <Artwork item={item} />
                  </div>
                  <span className="place">
                    {item.isHonorary ? "★" : pad(item.rank)}
                  </span>
                  <h2>{item.title}</h2>
                  <button
                    className="open-tile"
                    aria-label={"Ver ficha de " + item.title}
                    aria-haspopup="dialog"
                    onClick={() => detail.openDetail(item)}
                  />
                  <p>{item.work}</p>
                  {save(item)}
                </article>
              ))}
            </div>
          )}
          {pages > 1 && (
            <div className="pagination" role="navigation" aria-label="Páginas del ranking">
              <button disabled={page === 1} aria-label="Página anterior" onClick={() => goToPage(page - 1)}><ChevronLeft /></button>
              {Array.from({ length: Math.min(3, pages) }, (_, i) => Math.max(1, Math.min(page - 1, pages - 2)) + i).map(n =>
                <button key={n} aria-label={`Página ${n} de ${pages}`} aria-current={page === n ? "page" : undefined} onClick={() => goToPage(n)}>{n}</button>
              )}
              <button disabled={page === pages} aria-label="Página siguiente" onClick={() => goToPage(page + 1)}><ChevronRight /></button>
            </div>
          )}
          {vm.isCurrentCategoryCustom && (
            <div className="delete">
              {confirmDelete ? (
                <>
                  <span>¿Eliminar esta colección del dispositivo?</span>
                  <button onClick={() => setConfirmDelete(false)}>
                    Cancelar
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await vm.deleteCategory(vm.activeCategoryId);
                        select("characters");
                      } catch {
                        setToast("No se pudo eliminar");
                      }
                    }}
                  >
                    Sí, eliminar
                  </button>
                </>
              ) : (
                <button onClick={() => setConfirmDelete(true)}>
                  Eliminar colección
                </button>
              )}
            </div>
          )}
        </section>
      </main>}
      <footer className="wrap">
        <div className="brand">
          <BrandMark />
          Topáurea
        </div>
        <button onClick={() => setDialog("about")}>El manifiesto</button>
        <button onClick={() => setDialog("brand")}>Identidad de marca</button>
        <button onClick={() => setDialog("create")}>Nueva colección</button>
      </footer>
      <CollectionDialogs
        dialog={dialog}
        onClose={() => setDialog(null)}
        detail={detail}
        category={category}
        items={inProfile ? (visitor ? friendItems : savedItems) : results}
        onFavorite={favorite}
        onAddCategory={async (c) => {
          await vm.addNewCategory(c);
          select(c.id);
        }}
        onToast={setToast}
      />
      <div role="status" className="notice">
        {toast && (
          <>
            <Check size={17} />
            {toast}
          </>
        )}
      </div>
    </>
  );
}
export default App;
