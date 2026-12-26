import {spawn} from 'node:child_process';
import {coverSampleSize, dominantCoverColor} from '../../src/gallery/coverColor.js';

const size = coverSampleSize;

// Decode common image formats independently of browser CORS restrictions.
// FFmpeg only returns a small RGBA sample.
export function decodeCover(bytes) {
    return new Promise((resolve, reject) => {
        const child = spawn('ffmpeg', [
            '-hide_banner', '-loglevel', 'error', '-protocol_whitelist', 'pipe',
            '-threads', '1', '-i', 'pipe:0', '-filter_threads', '1',
            '-vf', 'scale=' + size + ':' + size + ':flags=area',
            '-frames:v', '1', '-threads', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1',
        ], {signal: AbortSignal.timeout(15000)});
        const chunks = [];
        let error = '';
        child.stdout.on('data', chunk => chunks.push(chunk));
        child.stderr.on('data', chunk => { error += chunk; });
        child.on('error', reject);
        child.stdin.on('error', () => { /* FFmpeg can close its input after decoding a frame. */ });
        child.on('close', code => {
            const pixels = Buffer.concat(chunks);
            if (code !== 0 || pixels.length !== size * size * 4) {
                reject(new Error('Cover decoding failed: ' + error.trim()));
            } else {
                resolve(pixels);
            }
        });
        child.stdin.end(bytes);
    });
}

export async function addCoverColors(items, {fetchImpl = fetch, decode = decodeCover, warn = console.warn} = {}) {
    const colors = new Map();
    function colorFor(url) {
        if (!colors.has(url)) {
            colors.set(url, (async () => {
                try {
                    const response = await fetchImpl(url, {signal: AbortSignal.timeout(15000)});
                    if (!response.ok) {
                        await response.body?.cancel();
                        throw new Error('HTTP ' + response.status);
                    }
                    const bytes = Buffer.from(await response.arrayBuffer());
                    return dominantCoverColor(await decode(bytes), size, size);
                } catch (error) {
                    if (error.code === 'ENOENT') {
                        throw new Error('FFmpeg is required to calculate cover colors. Add it to PATH.', {cause: error});
                    }
                    warn('Could not calculate cover color for ' + url + ': ' + error.message);
                    return undefined;
                }
            })());
        }
        return colors.get(url);
    }

    // Bound simultaneous downloads/decoders and reuse identical cover URLs.
    let index = 0;
    async function worker() {
        while (index < items.length) {
            const game = items[index++];
            for (const url of new Set([game.thumbnail, game.backgroundImage].filter(Boolean))) {
                const color = await colorFor(url);
                if (color) {
                    game.coverColor = color;
                    break;
                }
            }
        }
    }
    await Promise.all(Array.from({length: Math.min(4, items.length)}, worker));
}
