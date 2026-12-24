import React from 'react';
import {createRoot} from 'react-dom/client';
import 'rmwc/styles';
import './styles.css';
import './styles';
import {App} from './app/App';

createRoot(document.getElementById('root')!).render(<App/>);
