import {Button} from '@rmwc/button';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {KeyboardEvent} from 'react';
import type {Collection, Item} from '../collection/types';
import {emptyGalleryFilters, findGalleryHits, galleryOptions, nextGalleryHit} from './galleryFilters';
import {createGalleryScene} from './galleryScene';
import {planPrototypeShelves, rack, slotKey} from './prototypeLayout';
import type {ShelfId} from './prototypeLayout';
import './GalleryPrototype.css';

export default function GalleryPrototype({items}: {items: Collection}) {
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const scene = useRef<ReturnType<typeof createGalleryScene> | null>(null);
  const [shelfId, setShelfId] = useState<ShelfId>('K1');
  const [selected, setSelected] = useState<Item | null>(null);
  const [switchingHit, setSwitchingHit] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [filters, setFilters] = useState(emptyGalleryFilters);
  const shelves = useMemo(() => planPrototypeShelves(items), [items]);
  const options = useMemo(() => galleryOptions(shelves), [shelves]);
  const hits = useMemo(() => findGalleryHits(shelves, filters), [shelves, filters]);
  const hasFilters = Object.values(filters).some(Boolean);
  const hasSelection = selected !== null;
  const nextHit = selected ? nextGalleryHit(hits.games, selected.id) : undefined;
  const shelf = shelves.find(entry => entry.id === shelfId)!;

  useEffect(() => {
    const host = viewport.current;
    if (!host) return;
    try {
      scene.current = createGalleryScene(host, shelves, {
        select: setSelected,
        face: setShelfId,
        switching: setSwitchingHit,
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
    if (hasSelection) {
      detail.current?.focus({preventScroll: true});
    } else if (previousFocus.current) {
      const target = previousFocus.current.isConnected ? previousFocus.current : stage.current;
      target?.focus({preventScroll: true});
      previousFocus.current = null;
    }
  }, [hasSelection]);

  function face(id: ShelfId) {
    if (scene.current) scene.current.face(id);
    else setShelfId(id);
  }

  function step(direction: -1 | 1) {
    if (scene.current) {
      scene.current.step(direction);
    } else {
      const index = shelves.indexOf(shelf);
      face(shelves[(index + direction + shelves.length) % shelves.length].id);
    }
  }

  function showNextHit() {
    if (!nextHit || switchingHit) return;
    if (scene.current) scene.current.replaceSlot(nextHit.key);
    else {
      setShelfId(nextHit.shelfId);
      setSelected(nextHit.game);
    }
  }

  function choose(game: Item, slot: number, button: HTMLElement) {
    previousFocus.current = button;
    if (scene.current) scene.current.openSlot(slotKey(shelfId, slot));
    else setSelected(game);
  }

  function close() {
    if (switchingHit) return;
    if (scene.current) scene.current.close();
    else setSelected(null);
  }

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && selected) {
      event.preventDefault();
      close();
    }
    if (!selected && event.target === stage.current && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  return (
    <section className="gallery-prototype" aria-labelledby="gallery-title" onKeyDown={handleKey}>
      <div className="gallery-prototype__heading">
        <h1 id="gallery-title">3D-Galerie</h1>
        <nav className="gallery-prototype__shelves" aria-label="Regal wählen">
          {shelves.map(entry => (
            <Button key={entry.id} outlined={entry.id !== shelfId} unelevated={entry.id === shelfId}
              aria-pressed={entry.id === shelfId} disabled={!!selected} onClick={() => face(entry.id)}>
              {entry.name}
            </Button>
          ))}
        </nav>
      </div>

      <div className="gallery-prototype__filters" role="group" aria-label="Regalfilter">
        <label>Personen
          <select value={filters.players} onChange={event => setFilters({...filters, players: event.target.value})}>
            <option value="">Alle</option>
            {options.players.map(count => <option key={count}>{count}</option>)}
          </select>
        </label>
        <label>Max. Minuten
          <select value={filters.minutes} onChange={event => setFilters({...filters, minutes: event.target.value})}>
            <option value="">Alle</option>
            {[15, 30, 45, 60, 90, 120, 180].map(minutes => <option key={minutes}>{minutes}</option>)}
          </select>
        </label>
        <label>Thema
          <select value={filters.theme} onChange={event => setFilters({...filters, theme: event.target.value})}>
            <option value="">Alle</option>
            {options.themes.map(({label}) => <option key={label}>{label}</option>)}
          </select>
        </label>
        <label>Schwierigkeit
          <select value={filters.difficulty} onChange={event => setFilters({...filters, difficulty: event.target.value})}>
            <option value="">Alle</option>
            {['Leicht', 'Mittel', 'Komplex', 'Schwer', 'Brutal'].map(label => <option key={label}>{label}</option>)}
          </select>
        </label>
        <Button outlined onClick={() => setFilters(emptyGalleryFilters)} disabled={!hasFilters}>Filter zurücksetzen</Button>
        <p className="gallery-prototype__hit-status" role="status">
          {hits.games.length ? `${hits.games.length} Treffer` : 'Keine passenden Spiele'}
        </p>
      </div>

      <div className={'gallery-prototype__frame' + (webglUnavailable ? ' gallery-prototype__frame--fallback' : '')}>
        <div ref={stage} className="gallery-prototype__stage" tabIndex={0}
          aria-label="Drehbare Regalansicht" aria-describedby="gallery-controls"
          onPointerDown={() => { previousFocus.current = stage.current; }}>
          <div ref={viewport} className="gallery-prototype__canvas"/>
          {webglUnavailable && <p role="status">Die 3D-Ansicht ist nicht verfügbar. Du kannst die Spiele unten auswählen.</p>}
        </div>
        {selected && (
          <aside ref={detail} className="gallery-prototype__detail" tabIndex={-1} aria-labelledby="gallery-game-title">
            <h2 id="gallery-game-title" aria-live="polite">{selected.name}</h2>
            <dl>
              {selected.minPlayers > 0 && <div>
                <dt>Personen</dt><dd>{range(selected.minPlayers, selected.maxPlayers)}</dd>
              </div>}
              {selected.minPlayTime > 0 && <div>
                <dt>Spielzeit</dt><dd>{range(selected.minPlayTime, selected.maxPlayTime)} Min.</dd>
              </div>}
              {selected.weight && <div><dt>Schwierigkeit</dt><dd>{selected.weight}</dd></div>}
            </dl>
            <div className="gallery-prototype__detail-actions">
              <Button outlined onClick={close} aria-disabled={switchingHit || undefined}>Zurück ins Regal</Button>
              <Button unelevated onClick={showNextHit} disabled={!nextHit && !switchingHit}
                aria-disabled={switchingHit || undefined}>Nächster Treffer</Button>
            </div>
          </aside>
        )}
      </div>

      <div className="gallery-prototype__controls" id="gallery-controls">
        <Button outlined aria-label="Blick nach links drehen" onClick={() => step(-1)} disabled={!!selected}>←</Button>
        <p>{webglUnavailable ? 'Regal wechseln' : 'Ziehen, scrollen oder Pfeiltasten zum Drehen'}</p>
        <Button outlined aria-label="Blick nach rechts drehen" onClick={() => step(1)} disabled={!!selected}>→</Button>
      </div>

      <details className="gallery-prototype__games" open={webglUnavailable || undefined}>
        <summary>Spiele im Regal {shelf.name}</summary>
        {shelf.rows.map(({label, games}, row) => (
          <div className="gallery-prototype__player-row" key={row}>
            <h2>{label}</h2>
            <ul>
              {games.map((game, column) => {
                const slot = row * rack.columns + column;
                const key = slotKey(shelf.id, slot);
                const isHit = hits.slots.has(key);
                return (
                  <li key={key}>
                    <Button outlined disabled={!!selected} onClick={event => choose(game, slot, event.currentTarget)}>
                      {game.name}{hasFilters && !isHit ? ' (außerhalb des Filters)' : ''}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </details>
    </section>
  );
}

function range(min: number, max: number) {
  return min === max || max < min ? String(min) : `${min}–${max}`;
}
