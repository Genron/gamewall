import React, {lazy, Suspense, useEffect, useState} from 'react';
import {BrowserRouter, Route, Routes, useSearchParams} from 'react-router-dom';
import {DrawerAppContent, Portal, PortalProvider, RMWCProvider, ThemeProvider, Typography} from 'rmwc';
import {useCollection} from '../collection/useCollection';
import {Home} from '../home/Home';
import {SearchDrawer} from '../search/SearchDrawer';
import ErrorBoundary from './ErrorBoundary';
import {isClassicGallery} from './galleryView';
import {Header} from './Header';
import {getTheme} from './theme-picker';

const GalleryPrototype = lazy(() => import('../gallery/GalleryPrototype'));

export function App() {
  return (
    <RMWCProvider>
      <BrowserRouter basename={process.env.PUBLIC_URL ? process.env.PUBLIC_URL.replace(/\/?$/, '/') : '/'}>
        <ThemeProvider options={getTheme('Baseline')} className="app__root" tag="div" id="Home">
          <ErrorBoundary>
            <CollectionScreen/>
          </ErrorBoundary>
        </ThemeProvider>
      </BrowserRouter>
    </RMWCProvider>
  );
}

function CollectionScreen() {
  const collection = useCollection();
  const [searchParams] = useSearchParams();
  const showClassicGallery = isClassicGallery(searchParams);
  const [isMobile, setMobile] = useState(() => window.innerWidth < 640);
  const [menuIsOpen, setMenuIsOpen] = useState(false);

  useEffect(() => {
    const updateWidth = () => setMobile(window.innerWidth < 640);
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  if (collection.status !== 'ready') {
    return (
      <main className="app__content">
        <Typography use="body1" tag="p" role={collection.status === 'error' ? 'alert' : 'status'}>
          {collection.status === 'error'
            ? 'Die Sammlung konnte nicht geladen werden. Bitte lade die Seite erneut.'
            : 'Die Sammlung wird geladen …'}
        </Typography>
      </main>
    );
  }

  if (!showClassicGallery) {
    return (
      <Routes>
        <Route path="/" element={(
          <Suspense fallback={<p role="status">Die 3D-Galerie wird geladen …</p>}>
            <GalleryPrototype items={collection.items}/>
          </Suspense>
        )}/>
      </Routes>
    );
  }

  return (
    <PortalProvider>
      <Header onSearch={() => setMenuIsOpen(open => !open)}/>
      <div className="demo-content">
        <SearchDrawer
          items={collection.items}
          open={menuIsOpen}
          dismissible={!isMobile}
          modal={isMobile}
          onRequestClose={() => setMenuIsOpen(false)}
          dir="rtl"
        />
        <DrawerAppContent tag="main" className="app__content">
          <Routes>
            <Route path="/" element={<Home items={collection.items} links={collection.links}/>}/>
          </Routes>
        </DrawerAppContent>
      </div>
      <Portal/>
    </PortalProvider>
  );
}
