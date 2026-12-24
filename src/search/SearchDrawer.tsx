import React, {ChangeEvent, useMemo, useState} from "react";
import {Drawer, DrawerContent, DrawerProps, TextField} from "rmwc";
import {Typography} from "@rmwc/typography";
import {Item} from "../collection/types";
import {findGames} from "./findGames";
import "./SearchDrawer.css";
import {getPlayerRecommendation, getPlayTimeRecommendation} from "../collection/formatGame";

interface SearchDrawerProps extends DrawerProps {
    dir: "ltr" | "rtl";
    items: Item[];
    onRequestClose: () => void;
}

export function SearchDrawer({items, onRequestClose, ...drawerProps}: SearchDrawerProps) {
    const [search, setSearch] = useState<string>('');

    const results = useMemo(() => findGames(items, search), [items, search]);
    const trimmedSearch = search.trim();

    const onResultClick = (item: Item) => {
        window.open(item.externalSrc, '_blank', 'noopener,noreferrer');
        onRequestClose();
    };

    return (
        <Drawer id="search-drawer" {...drawerProps} onClose={onRequestClose}>
            <DrawerContent dir={'ltr'} className="search-drawer__content">
                <TextField
                    autoFocus
                    value={search}
                    onChange={(c: ChangeEvent<HTMLInputElement>) => setSearch(c.target.value)}
                    fullwidth
                    outlined={false}
                    placeholder="Nach Spiel suchen..."
                    aria-label="Nach Spiel suchen"
                    icon={{
                        icon: 'west',
                        onClick: onRequestClose,
                        tabIndex: 0,
                    }}
                    style={{
                        paddingLeft: '16px',
                    }}
                    trailingIcon={search && {
                        icon: 'close',
                        tabIndex: 0,
                        onClick: () => setSearch(''),
                    }}
                />
                <SearchSection title={`${results.length} ${results.length === 1 ? 'Spiel' : 'Spiele'}`}>
                    {results.length > 0 ? results.map((item) => (
                        <SearchResultItem
                            key={item.id}
                            item={item}
                            query={trimmedSearch}
                            onClick={() => onResultClick(item)}
                        />
                    )) : (
                        <div className="search-drawer__empty">
                            <Typography use="body1" tag="span">Keine passenden Spiele gefunden.</Typography>
                            <Typography use="body2" tag="span" theme="textSecondaryOnBackground">
                                Prüfe die Schreibweise oder suche nach einem anderen Begriff.
                            </Typography>
                        </div>
                    )}
                </SearchSection>
            </DrawerContent>
        </Drawer>
    );
}

function SearchSection({title, children}: {title: string; children: React.ReactNode}) {
    return (
        <section className="search-drawer__section" aria-label={title}>
            <div className="search-drawer__section-header">
                <Typography use="subtitle2" tag="span">{title}</Typography>
            </div>
            <div>{children}</div>
        </section>
    );
}

function SearchResultItem({item, query, onClick}: { item: Item; query: string; onClick: () => void }) {
    return (
        <button type="button" className="search-drawer__result" onClick={onClick}>
            <span
                className="search-drawer__thumbnail"
                aria-hidden="true"
                style={{backgroundImage: `url("${item.thumbnail}")`}}
            />
            <span className="search-drawer__result-content">
                <Typography use="body1" tag="span" className="max-row-2">
                  {highlightMatch(item.name, query)}
                </Typography>
                <Typography use="body2" tag="span" theme="textSecondaryOnBackground" className="max-row-1">
                  {highlightMatch(`${item.year}`, query)}, Spieler {getPlayerRecommendation(item)}, {getPlayTimeRecommendation(item)}, {item.weight}
                </Typography>
                {item.tags.length > 0 && (
                    <Typography use="caption" tag="span" theme="textSecondaryOnBackground" className="max-row-1">
                        {highlightMatch(item.tags.join(', '), query)}
                    </Typography>
                )}
            </span>
            <span className="material-icons search-drawer__result-arrow" aria-hidden="true">chevron_right</span>
        </button>
    );
}

function highlightMatch(value: string, query: string): React.ReactNode {
    const tokens = query.trim().split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);
    if (tokens.length === 0) {
        return value;
    }

    const pattern = tokens.map(escapeRegExp).join('|');
    const regex = new RegExp(`(${pattern})`, 'gi');
    return value.split(regex).map((part, index) =>
        tokens.some((token) => part.toLocaleLowerCase() === token.toLocaleLowerCase())
            ? <mark key={index}>{part}</mark>
            : <React.Fragment key={index}>{part}</React.Fragment>
    );
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
