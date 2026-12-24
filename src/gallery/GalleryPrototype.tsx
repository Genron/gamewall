import {Button} from '@rmwc/button';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {KeyboardEvent} from 'react';
import type {Collection, Item} from '../collection/types';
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
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const shelves = useMemo(() => planPrototypeShelves(items), [items]);
  const shelf = shelves.find(entry => entry.id === shelfId)!;

  useEffect(() => {
    const host = viewport.current;
    if (!host) return;
    try {
      scene.current = createGalleryScene(host, shelves, {select: setSelected, face: setShelfId});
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
    if (selected) {
      detail.current?.focus({preventScroll: true});
    } else if (previousFocus.current) {
      const target = previousFocus.current.isConnected ? previousFocus.current : stage.current;
      target?.focus({preventScroll: true});
      previousFocus.current = null;
    }
  }, [selected]);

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

  function choose(game: Item, slot: number, button: HTMLElement) {
    previousFocus.current = button;
    if (scene.current) scene.current.openSlot(slotKey(shelfId, slot));
    else setSelected(game);
  }

  function close() {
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

      <div className={'gallery-prototype__frame' + (webglUnavailable ? ' gallery-prototype__frame--fallback' : '')}>
        <div ref={stage} className="gallery-prototype__stage" tabIndex={0}
          aria-label="Drehbare Regalansicht" aria-describedby="gallery-controls"
          onPointerDown={() => { previousFocus.current = stage.current; }}>
          <div ref={viewport} className="gallery-prototype__canvas"/>
          {webglUnavailable && <p role="status">Die 3D-Ansicht ist nicht verfügbar. Du kannst die Spiele unten auswählen.</p>}
        </div>
        {selected && (
          <aside ref={detail} className="gallery-prototype__detail" tabIndex={-1} aria-labelledby="gallery-game-title">
            <h2 id="gallery-game-title">{selected.name}</h2>
            <dl>
              {selected.minPlayers > 0 && <div>
                <dt>Personen</dt><dd>{range(selected.minPlayers, selected.maxPlayers)}</dd>
              </div>}
              {selected.minPlayTime > 0 && <div>
                <dt>Spielzeit</dt><dd>{range(selected.minPlayTime, selected.maxPlayTime)} Min.</dd>
              </div>}
              {selected.weight && <div><dt>Schwierigkeit</dt><dd>{selected.weight}</dd></div>}
            </dl>
            <Button unelevated onClick={close}>Zurück ins Regal</Button>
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
                return (
                  <li key={slotKey(shelf.id, slot)}>
                    <Button outlined disabled={!!selected} onClick={event => choose(game, slot, event.currentTarget)}>
                      {game.name}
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
