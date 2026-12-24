import React from 'react';
import {Collection, Links} from "../collection/types";
import {Filters, OptionFilters} from "./Filters";
import {Category} from "./Category";
import {
  Options,
  PlayerFilterOptions,
  selectAllGames,
  selectNewAndPreorderedGames,
  selectPartyGames,
  selectSocialDeductionGames,
  selectSoloAndCoOpGames,
  SortByOptions
} from "./gameFilters";

export function Home({items, links}: {items: Collection; links: Links}) {
  const options: Options = Object.entries(links)
    .filter(([, count]) => count > 4)
    .map(([key]) => ({value: key, label: key}));

  return (
    <>
      <Category
        title={`Alle Spiele (${items.length})`}
        items={selectAllGames(items)}
      />
      <Filters
        options={SortByOptions}
        items={items}
      />
      <Category
        title={'Neuzugänge'}
        items={selectNewAndPreorderedGames(items)}
      />
      <Category
        title={'Solo & Co-Op'}
        items={selectSoloAndCoOpGames(items)}
      />
      <Filters
        options={PlayerFilterOptions}
        items={items}
      />
      <Category
        title={'Partyspiele'}
        items={selectPartyGames(items)}
      />
      <Category
        title={'Deduktion'}
        items={selectSocialDeductionGames(items)}
      />
      {options.length > 0 && <OptionFilters options={options} items={items}/>}
    </>
  );
}
