import {useEffect, useState} from 'react';
import {applyGameOverrides} from './gameOverrides';
import type {Collection, Links} from './types';

type CollectionState =
  | {status: 'loading' | 'error'}
  | {status: 'ready'; items: Collection; links: Links};

async function loadJson(filename: string, signal: AbortSignal): Promise<unknown> {
  const base = (process.env.PUBLIC_URL ?? '').replace(/\/$/, '');
  const response = await fetch(base + '/' + filename, {signal, cache: 'no-cache'});
  if (!response.ok) {
    throw new Error('Loading ' + filename + ' failed (HTTP ' + response.status + ')');
  }
  return response.json();
}

export function useCollection(): CollectionState {
  const [state, setState] = useState<CollectionState>({status: 'loading'});

  useEffect(() => {
    const controller = new AbortController();
    const {signal} = controller;

    async function load() {
      try {
        const [items, links] = await Promise.all([
          loadJson('gamewall.json', signal),
          loadJson('links.json', signal),
        ]);
        if (!Array.isArray(items) || !links || typeof links !== 'object' || Array.isArray(links)) {
          throw new Error('Invalid collection data');
        }
        if (!signal.aborted) {
          setState({status: 'ready', items: applyGameOverrides(items), links: links as Links});
        }
      } catch {
        if (!signal.aborted) {
          setState({status: 'error'});
          controller.abort();
        }
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  return state;
}
