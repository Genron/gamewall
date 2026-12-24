import React from "react";
import {
  TopAppBar,
  TopAppBarFixedAdjust,
  TopAppBarNavigationIcon,
  TopAppBarRow,
  TopAppBarSection,
  TopAppBarTitle
} from "rmwc";
import {Link} from "react-router-dom";
import logo from './powered-by-bgg-rgb.svg';

interface HeaderProps {
  showPrototype: boolean;
  onSearch: (evt: React.SyntheticEvent<HTMLElement>) => void;
}

export function Header({
                         onSearch,
                         showPrototype,
                       }: HeaderProps) {
  return (
    <>
      <TopAppBar fixed className="app__top-app-bar">
        <TopAppBarRow>
          <TopAppBarSection alignStart>
            <TopAppBarTitle tag={Link} to="https://boardgamegeek.com/" target={"_blank"} rel={"noopener noreferrer"}>
              <img src={logo} alt={'bgg'} style={{height: '35px'}}/>
            </TopAppBarTitle>
          </TopAppBarSection>
          <TopAppBarSection alignEnd>
            <Link className="app__gallery-link" to={showPrototype ? "/" : "/?ansicht=3d"}>
              {showPrototype ? "Sammlung" : "3D-Galerie"}
            </Link>
            <TopAppBarNavigationIcon aria-label="Suche" onClick={onSearch} icon={'search'}/>
          </TopAppBarSection>
        </TopAppBarRow>
      </TopAppBar>
      <TopAppBarFixedAdjust/>
    </>
  );
}