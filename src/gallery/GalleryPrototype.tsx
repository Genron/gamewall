import {Button} from '@rmwc/button';
import {useEffect, useId, useMemo, useRef, useState} from 'react';
import type {KeyboardEvent} from 'react';
import {Link} from 'react-router-dom';
import {classicGalleryPath} from '../app/galleryView';
import {ReactComponent as BggLogo} from '../app/powered-by-bgg-rgb.svg';
import type {Collection, Item} from '../collection/types';
import {findGames} from '../search/findGames';
import {canApplyGalleryFilter, emptyGalleryFilters, findGalleryHits, galleryOptions, nextGalleryHit} from './galleryFilters';
import type {GalleryFilters} from './galleryFilters';
import {createGalleryScene} from './galleryScene';
import {adjacentShelf, initialShelfId, planPrototypeShelves, slotKey} from './prototypeLayout';
import type {ShelfId} from './prototypeLayout';
import './GalleryPrototype.css';

const icons = {
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  people: <><circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3ZM5 4a3 3 0 0 0 0 6m14-6a3 3 0 0 1 0 6M5 13a4 4 0 0 0-4 4v2h3m15-6a4 4 0 0 1 4 4v2h-3"/></>,
  clock: <><circle cx="12" cy="12" r="10"/><path d="M12 5v7l4 2"/></>,
  theme: <><path d="m2 11 4-7 4 2h4l4-2 4 7-4 2-4-4-3 2-2-1 3-4M6 13l-4-2m4 2 6 6 2-1 2-1 2-2v-2m-7 2 3 3m0-5 3 3"/></>,
  difficulty: <><path d="m9 3 1-2h4l1 2 2 1 2-1 2 2-1 2 1 2 2 1v4l-2 1-1 2 1 2-2 2-2-1-2 1-1 2h-4l-1-2-2-1-2 1-2-2 1-2-1-2-2-1v-4l2-1 1-2-1-2 2-2 2 1Z"/><circle cx="12" cy="12" r="3"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  recommended: <><circle cx="8" cy="7" r="3"/><path d="M2 21v-3a6 6 0 0 1 12 0v3Zm13-10 2 2 4-5"/></>,
  age: <path d="m12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6Zm-3 9 2 2 4-4"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  next: <path d="m9 5 7 7-7 7"/>,
  reset: <path d="M3 12a9 9 0 1 1 2.5 6.2M3 5v7h7"/>,
  back: <path d="m8 4-5 5 5 5M3 9h11a6 6 0 0 1 0 12H8"/>,
  star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="currentColor"/>,
  external: <path d="M13 5h6v6m0-6-8 8m7 0v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>,
};

function Icon({name}: {name: keyof typeof icons}) {
  return <svg className="gallery-prototype__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}

function ButtonLabel({full, short}: {full: string; short: string}) {
  return <>
    <span className="gallery-prototype__label-full">{full}</span>
    <span className="gallery-prototype__label-short">{short}</span>
  </>;
}

function Filter({label, icon, value, change, options}: {
  label: string;
  icon: keyof typeof icons;
  value: string;
  change: (value: string) => void;
  options: {value: string; label: string; disabled: boolean}[];
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (!open) {
      setOpen(true);
      return;
    }
    const choices = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? []);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const index = choices.indexOf(document.activeElement as HTMLButtonElement);
    const target = index < 0 ? (step === 1 ? 0 : choices.length - 1) : (index + step + choices.length) % choices.length;
    choices[target]?.focus();
  }

  const currentLabel = options.find(option => option.value === value)?.label ?? label;
  return (
    <div className="gallery-prototype__filter" onKeyDown={handleKeys}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button type="button" ref={trigger} className="gallery-prototype__filter-trigger"
        aria-label={value ? `${label}: ${currentLabel}` : label} aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}>
        <Icon name={icon}/><span>{currentLabel}</span><Icon name="down"/>
      </button>
      {open && <div className="gallery-prototype__dropdown" id={id} ref={menu} role="group" aria-label={label}>
        {[{value: '', label: `Alle`, disabled: false}, ...options].map(option => (
          <button key={option.value} type="button" aria-pressed={option.value === value} disabled={option.disabled}
            onClick={() => { change(option.value); trigger.current?.focus(); setOpen(false); }}>{option.label}</button>
        ))}
      </div>}
    </div>
  );
}

function GallerySearch({items, choose}: {items: Collection; choose: (item: Item, trigger: HTMLElement) => boolean}) {
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const results = useMemo(() => query.trim() ? findGames(items, query) : [], [items, query]);
  const expanded = open && !!query.trim();

  useEffect(() => {
    if (expanded && active >= 0) list.current?.children[active]?.scrollIntoView({block: 'nearest'});
  }, [active, expanded]);

  function select(item: Item) {
    if (!input.current || !choose(item, input.current)) return;
    setQuery('');
    setOpen(false);
    setActive(-1);
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && expanded && results.length) {
      event.preventDefault();
      select(results[active] ?? results[0]);
    }
    if (event.key === 'Escape' && expanded) {
      event.stopPropagation();
      setOpen(false);
      setActive(-1);
    }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && results.length) {
      event.preventDefault();
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive(active < 0 ? (step === 1 ? 0 : results.length - 1) : (active + step + results.length) % results.length);
    }
  }

  return (
    <form className="gallery-prototype__search" role="search"
      onBlur={() => { setOpen(false); setActive(-1); }}
      onSubmit={event => { event.preventDefault(); if (expanded && results.length) select(results[active] ?? results[0]); }}>
      <Icon name="search"/>
      <input ref={input} type="search" role="combobox" aria-label="Spiele suchen" placeholder="Suche" value={query}
        autoComplete="off" aria-autocomplete="list" aria-expanded={expanded} aria-controls={expanded ? id : undefined}
        aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
        onFocus={() => setOpen(true)} onKeyDown={handleKeys}
        onChange={event => { setQuery(event.target.value); setOpen(true); setActive(-1); }}/>
      {expanded && <div className="gallery-prototype__dropdown" id={id} ref={list} role="listbox" aria-label="Suchergebnisse">
        {results.map((item, index) => (
          <button key={item.id} id={`${id}-${index}`} role="option" tabIndex={-1} type="button"
            aria-selected={index === active} onPointerDown={event => event.preventDefault()} onClick={() => select(item)}>
            {item.name}{item.year > 0 && <small> ({item.year})</small>}
          </button>
        ))}
        {!results.length && <div className="gallery-prototype__search-empty" role="status">Keine Spiele gefunden.</div>}
      </div>}
    </form>
  );
}

export default function GalleryPrototype({items}: {items: Collection}) {
  const room = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLElement>(null);
  const gameList = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const scene = useRef<ReturnType<typeof createGalleryScene> | null>(null);
  const [shelfId, setShelfId] = useState<ShelfId>(initialShelfId);
  const [selected, setSelected] = useState<Item | null>(null);
  const [switchingHit, setSwitchingHit] = useState(false);
  const [closingDetail, setClosingDetail] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [showGames, setShowGames] = useState(false);
  const [filters, setFilters] = useState(emptyGalleryFilters);
  const shelves = useMemo(() => planPrototypeShelves(items), [items]);
  const options = useMemo(() => galleryOptions(shelves), [shelves]);
  const allHits = useMemo(() => findGalleryHits(shelves, emptyGalleryFilters), [shelves]);
  const hits = useMemo(() => filters === emptyGalleryFilters ? allHits : findGalleryHits(shelves, filters),
    [shelves, filters, allHits]);
  const lastAimedHits = useRef(hits);
  const firstHit = hits.games[0];
  const hasFilters = Object.values(filters).some(Boolean);
  const selectedId = selected?.id;
  const hasSelection = selected !== null;
  const nextHit = selected ? nextGalleryHit(hits.games, selected.id) : firstHit;
  const busy = switchingHit || closingDetail;
  const hitLabel = hits.games.length === 1 ? '1 passendes Spiel' : `${hits.games.length} passende Spiele`;
  const shelf = shelves.find(entry => entry.id === shelfId) ?? shelves[0];
  const description = selected?.description ?? selected?.caption;

  const fields: {field: keyof GalleryFilters; label: string; icon: keyof typeof icons;
    choices: {value: string; label: string}[]}[] = [
    {field: 'players', label: 'Personen', icon: 'people', choices: options.players.map(count => ({
      value: String(count), label: count === 1 ? '1 Person' : `${count} Personen`,
    }))},
    {field: 'minutes', label: 'Spielzeit', icon: 'clock', choices: [15, 30, 45, 60, 90, 120, 180].map(minutes => ({
      value: String(minutes), label: `Bis ${minutes} Minuten`,
    }))},
    {field: 'theme', label: 'Thema', icon: 'theme', choices: options.themes.map(({label}) => ({value: label, label}))},
    {field: 'difficulty', label: 'Schwierigkeit', icon: 'difficulty',
      choices: ['Leicht', 'Mittel', 'Komplex', 'Schwer', 'Brutal'].map(label => ({value: label, label}))},
  ];

  useEffect(() => {
    const host = viewport.current;
    if (!host) return;
    try {
      scene.current = createGalleryScene(host, shelves, {
        select: game => {
          setSelected(game);
          if (!game) setClosingDetail(false);
        },
        face: setShelfId,
        switching: setSwitchingHit,
        closing: () => setClosingDetail(true),
      });
    } catch (error) {
      console.warn('Die 3D-Galerie konnte nicht gestartet werden.', error);
      setWebglUnavailable(true);
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [shelves]);

  useEffect(() => {
    scene.current?.setLitSlots(hits.slots);
  }, [hits]);

  useEffect(() => {
    if (hasSelection || lastAimedHits.current === hits) return;
    lastAimedHits.current = hits;
    if (!hasFilters || !firstHit) return;

    if (previousFocus.current) previousFocus.current = stage.current;
    if (scene.current) scene.current.face(firstHit.shelfId, true);
    else setShelfId(firstHit.shelfId);
  }, [firstHit, hasFilters, hasSelection, hits]);

  useEffect(() => {
    if (hasSelection) {
      detail.current?.focus({preventScroll: true});
    } else if (previousFocus.current) {
      const target = previousFocus.current.isConnected ? previousFocus.current : stage.current;
      target?.focus({preventScroll: true});
      previousFocus.current = null;
    }
  }, [hasSelection]);

  useEffect(() => {
    const scrollArea = room.current;
    if (selectedId === undefined || webglUnavailable || !scrollArea?.scrollTop) return;
    detail.current?.focus({preventScroll: true});
    scrollArea.scrollTop = 0;
  }, [selectedId, webglUnavailable]);

  useEffect(() => {
    if (showGames) gameList.current?.focus();
  }, [showGames]);

  function face(id: ShelfId) {
    if (scene.current) scene.current.face(id);
    else setShelfId(id);
  }

  function step(direction: -1 | 1) {
    if (scene.current) scene.current.step(direction);
    else face(adjacentShelf(shelves, shelf.id, direction).id);
  }

  function showHit(hit: typeof nextHit, button: HTMLElement) {
    if (!hit || busy) return;
    setShowGames(false);
    if (!selected) previousFocus.current = button;
    if (scene.current) {
      if (selected) scene.current.replaceSlot(hit.key);
      else scene.current.openSlot(hit.key);
    } else {
      setShelfId(hit.shelfId);
      setSelected(hit.game);
    }
  }

  function chooseSearchResult(item: Item, trigger: HTMLElement) {
    const hit = allHits.games.find(entry => entry.game.id === item.id);
    if (!hit || busy) return false;
    setFilters(emptyGalleryFilters);
    if (selected?.id !== item.id) showHit(hit, trigger);
    return true;
  }

  function choose(game: Item, slot: number, button: HTMLElement) {
    previousFocus.current = webglUnavailable ? button : stage.current;
    setShowGames(false);
    if (scene.current) scene.current.openSlot(slotKey(shelf.id, slot));
    else setSelected(game);
  }

  function close() {
    if (busy) return;
    if (scene.current) scene.current.close();
    else setSelected(null);
  }

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && selected) {
      event.preventDefault();
      close();
    } else if (event.key === 'Escape' && showGames) {
      setShowGames(false);
      stage.current?.focus();
    }
    if (event.target !== stage.current) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      if (selected) scene.current?.rotateBox(direction * Math.PI / 8);
      else step(direction);
    } else if (!selected && event.key === 'Enter' && !webglUnavailable) {
      event.preventDefault();
      setShowGames(true);
    }
  }

  return (
    <main className="gallery-prototype" aria-label="Gamewall – 3D-Galerie" onKeyDown={handleKey}>
      <header className="gallery-prototype__header">
        <div className="gallery-prototype__top">
          <a className="gallery-prototype__logo" href="https://boardgamegeek.com/" target="_blank"
            rel="noopener noreferrer" aria-label="Powered by BoardGameGeek">
            <BggLogo aria-hidden="true"/>
          </a>
          <Link className="gallery-prototype__classic-link" to={classicGalleryPath} aria-label="2D-Galerie">
            2D
          </Link>
          <GallerySearch items={items} choose={chooseSearchResult}/>
        </div>

        <div className="gallery-prototype__filters" role="group" aria-label="Regalfilter">
          {fields.map(({field, label, icon, choices}) => (
            <Filter key={field} label={label} icon={icon} value={filters[field]}
              change={value => setFilters(current => ({...current, [field]: value}))}
              options={choices.map(option => ({...option,
                disabled: !canApplyGalleryFilter(items, filters, field, option.value),
              }))}/>
          ))}
          <div className="gallery-prototype__results">
            <span className="gallery-prototype__sr-only" role="status">{hitLabel}</span>
            <Button unelevated className="gallery-prototype__hit-status" disabled={!nextHit} aria-disabled={busy || undefined}
              aria-label={hitLabel} title="Nächsten Treffer anzeigen" onClick={event => showHit(nextHit, event.currentTarget)}>
              <ButtonLabel full={hitLabel} short={`${hits.games.length} Treffer`}/>
            </Button>
            <Button outlined className="gallery-prototype__reset" disabled={!hasFilters} aria-label="Filter zurücksetzen"
              onClick={() => setFilters(emptyGalleryFilters)}>
              <Icon name="reset"/> <ButtonLabel full="Filter zurücksetzen" short="Zurücksetzen"/>
            </Button>
          </div>
        </div>
      </header>

      <div ref={room} className={'gallery-prototype__room' + (webglUnavailable ? ' gallery-prototype__room--fallback' : '')}>
        <div ref={stage} className="gallery-prototype__stage" tabIndex={0}
          aria-label={selected ? 'Drehbare Spielschachtel' : 'Drehbare Regalansicht'} aria-describedby="gallery-controls"
          onPointerDown={() => { if (!selected) previousFocus.current = stage.current; }}>
          <div ref={viewport} className="gallery-prototype__canvas"/>
          {webglUnavailable && <p role="status">Die 3D-Ansicht ist nicht verfügbar. Du kannst die Spiele aus der Regalliste öffnen.</p>}
        </div>

        <nav className="gallery-prototype__ring" aria-label="Regal wählen">
          <div className="gallery-prototype__ring-track">
            <svg viewBox="0 0 460 42" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 41 Q230 -29 460 41" fill="none" stroke="currentColor"/>
            </svg>
            {shelves.map((entry, index) => {
              const position = (index + 1) / (shelves.length + 1);
              return (
                <button key={entry.id} type="button" title={entry.name} aria-label={entry.name}
                  aria-current={entry.id === shelf.id ? 'true' : undefined} disabled={hasSelection}
                  style={{left: `${position * 100}%`, top: `${(41 - 140 * position * (1 - position)) / 42 * 100}%`}}
                  onClick={() => face(entry.id)}/>
              );
            })}
          </div>
          <span className="gallery-prototype__ring-label" aria-hidden="true">
            {selected ? 'Schachtel drehen mit Ziehen oder Scrollen' : 'Ziehen zum Drehen'}
          </span>
        </nav>
        <span className="gallery-prototype__sr-only" id="gallery-controls">
          {selected ? 'Schachtel durch Ziehen, Scrollen oder mit den Pfeiltasten drehen.'
            : 'Mit Pfeiltasten das Regal wechseln. Mit Enter die Spiele im Regal anzeigen.'}
        </span>

        {selected && (
          <aside ref={detail} className="gallery-prototype__detail" tabIndex={-1} aria-labelledby="gallery-game-title">
            <div key={selected.id} className="gallery-prototype__detail-body" tabIndex={0} aria-label="Spieldaten">
              <div className="gallery-prototype__detail-heading">
                <h2 id="gallery-game-title" aria-live="polite">{selected.name}</h2>
                {selected.rating > 0 && <dl className="gallery-prototype__rating">
                  <dt>BGG<span className="gallery-prototype__sr-only">-Wertung</span></dt>
                  <dd><Icon name="star"/> {formatNumber(selected.rating)}<small>/10</small></dd>
                </dl>}
              </div>
              <dl className="gallery-prototype__key-facts">
                <div><dt><Icon name="calendar"/> Erschienen</dt><dd>{selected.year > 0 ? selected.year : '–'}</dd></div>
                <div>
                  <dt><Icon name="difficulty"/> Anspruch</dt>
                  <dd>{selected.weight || '–'}{selected.weight && selected.weight_raw > 0 && (
                    <small> · {formatNumber(selected.weight_raw)}/5</small>
                  )}</dd>
                </div>
                <div>
                  <dt><Icon name="clock"/> Spielzeit</dt>
                  <dd>{selected.minPlayTime > 0 ? <>{range(selected.minPlayTime, selected.maxPlayTime)} <small>Min.</small></> : '–'}</dd>
                </div>
                <div>
                  <dt><Icon name="people"/> Personen</dt>
                  <dd>{selected.minPlayers > 0 ? range(selected.minPlayers, selected.maxPlayers) : '–'}</dd>
                </div>
                <div><dt><Icon name="recommended"/> Ideal mit</dt><dd>{selected.bestPlayers || '–'}</dd></div>
                <div><dt><Icon name="age"/> Mindestalter</dt><dd>{selected.minAge ? `${selected.minAge} Jahre` : '–'}</dd></div>
              </dl>
              {description && (
                <div className="gallery-prototype__description">
                  <h3>Zum Spiel</h3>
                  <p>{description}</p>
                </div>
              )}
              <a className="gallery-prototype__game-link" href={selected.externalSrc} target="_blank"
                rel="noopener noreferrer">Auf BoardGameGeek ansehen <Icon name="external"/></a>
            </div>
            <div className="gallery-prototype__detail-actions">
              <Button unelevated className="gallery-prototype__detail-next" disabled={!nextHit} aria-disabled={busy || undefined}
                aria-label="Nächster Treffer" onClick={event => showHit(nextHit, event.currentTarget)}>
                <ButtonLabel full="Nächster Treffer" short="Weiter"/> <Icon name="next"/>
              </Button>
              <Button outlined onClick={close} aria-label="Zurück ins Regal" aria-disabled={busy || undefined}>
                <Icon name="back"/> <ButtonLabel full="Zurück ins Regal" short="Ins Regal"/>
              </Button>
            </div>
          </aside>
        )}

        {(webglUnavailable || showGames) && (
          <section className="gallery-prototype__games" ref={gameList} tabIndex={-1} aria-labelledby="gallery-shelf-title">
            <h2 id="gallery-shelf-title">Spiele im Regal {shelf.name}</h2>
            {!webglUnavailable && <Button outlined onClick={() => {
              setShowGames(false);
              stage.current?.focus();
            }}>Liste schließen</Button>}
            <ul>
              {shelf.games.map((game, slot) => {
                const key = slotKey(shelf.id, slot);
                return (
                  <li key={key}>
                    <Button outlined disabled={hasSelection} onClick={event => choose(game, slot, event.currentTarget)}>
                      {game.name}{hasFilters && !hits.slots.has(key) ? ' (außerhalb des Filters)' : ''}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

function range(min: number, max: number) {
  return min === max || max < min ? String(min) : `${min}–${max}`;
}

const numberFormat = new Intl.NumberFormat('de', {maximumFractionDigits: 1});
const formatNumber = (value: number) => numberFormat.format(value);
