import { defineConfig } from 'vite';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PreviewServer, ViteDevServer } from 'vite';
import { attachCoop } from './server/relay.mjs';
import { attachCoop3d } from './server/relay3d.mjs';
import { coopConfig } from './server/coop-config.mjs';
import {arrivalHollow}from'./scripts/arrival-hollow-plugin';

// Use the same URL for the game, rooms and LAN devices in dev and preview.
function rooms(server: ViteDevServer | PreviewServer) {
  if (!server.httpServer) return;
  const base = server.config.base.startsWith('/') ? server.config.base : '/';
  const path = base.replace(/\/$/, '') + '/coop';
  const relay = attachCoop(server.httpServer, { path });
  attachCoop3d(server.httpServer, { path: path + '3d' });
  server.middlewares.use(base.replace(/\/$/, '') + '/api/coop-config', (req, res) => coopConfig(req, res, { integratedPath: path }));
  server.middlewares.use(path + '/health', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(relay.status()));
  });
}

// Dev only: the 3D layout editor (3d.html?editor) saves src/three/layouts/<name>.json here.
function layoutSave(server: ViteDevServer) {
  const base = server.config.base.replace(/\/$/, '');
  server.middlewares.use(base + '/__layout/', (req, res, next) => {
    if (req.method !== 'POST') return next();
    const name = (req.url ?? '').replace(/^\//, '').split('?')[0];
    if (!/^(camp|domain)$/.test(name)) { res.statusCode = 400; return res.end('unknown layout'); }
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 2_000_000) req.destroy(); });
    req.on('end', () => {
      try {
        const j = JSON.parse(body);
        if (j.version !== 1 || !Array.isArray(j.props) || !Array.isArray(j.mounds)) throw new Error('shape');
        writeFileSync(resolve(server.config.root, 'src/three/layouts', name + '.json'), body.endsWith('\n') ? body : body + '\n');
        res.end('ok');
      } catch (e) { res.statusCode = 400; res.end('invalid layout: ' + (e as Error).message); }
    });
  });
}

export default defineConfig({
  plugins: [arrivalHollow(),{ name: 'dante-rooms', configureServer: rooms, configurePreviewServer: rooms },{ name: 'dante-layout-save', configureServer: layoutSave }],
  build: {
    rollupOptions: {
      input: { new3d:'3d.html',arrivalWorkshop:'arrival-workshop.html',arrival3d:'arrival-3d.html',frontier3d:'frontier-3d.html',soundtrack:'soundtrack-playtest.html', creatureFinish:'creature-finish.html',worldFinish:'world-finish-playtest.html',forestFinish:'forest-finish.html',cinematicCompatibility:'cinematic-compatibility.html',cinematicReview:'cinematic-review.html',cinematicWorkprint:'cinematic-workprint.html',wholeBody:'whole-body-playtest.html',cinematicOpening:'cinematic-opening.html',cinematicBridge:'cinematic-bridge-pilot.html',cinematicMotion:'cinematic-motion-test.html',cinematicPilot:'cinematic-pilot.html',characterCohesion:'character-cohesion.html',campaignPlaytest:'campaign-playtest.html',partyPlaytest:'party-playtest.html',xenobinderPlaytest:'xenobinder-playtest.html',calderaPlaytest:'caldera-playtest.html',astralPlaytest:'astral-playtest.html',threatPlaytest:'threat-playtest.html',game: 'index.html',basePlaytest:'base-playtest.html', inventoryPlaytest:'inventory-playtest.html', testLibrary: 'test-library.html', characterPlaytest: 'character-playtest.html', renderingLab: 'rendering-lab.html', qualityReference: 'quality-reference.html', glacierPlaytest: 'glacier-playtest.html' },
    },
  },
});
