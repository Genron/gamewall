import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {CSS3DObject, CSS3DRenderer} from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import type {Item} from '../collection/types';
import {adjacentShelf, boxSize, browseFieldOfView, coverSize, detailBox, detailCamera, detailFieldOfView, galleryViewportSize, pedestal, rack, rackHeight, rackWidth, shelfHalfAngle, shelfRingRadius, shortestTurn, slotKey, slotPosition, windowMullionAngles} from './prototypeLayout';
import {coverSampleSize, dominantCoverColor, neutralBoxColor, validCoverColor} from './coverColor';
import type {PrototypeShelf, ShelfId} from './prototypeLayout';
import {ringPoint, shelfFloorPatch, shelfSectorGeometry} from './shelfGeometry';
import {createCameraLights} from './cameraLighting';
import {boxContact, circularContact, liningOcclusion, occlusionTexture, rearOcclusion, shelfContact} from './galleryOcclusion';
import {applySoftGalleryShadows} from './softShadows';

interface DisplayBox {
  game: Item;
  shelfId: ShelfId;
  compartment: Compartment;
  mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial[]>;
  home: THREE.Vector3;
  homeScale: THREE.Vector3;
  facing: number;
  cover: CSS3DObject;
  aperture: THREE.Mesh;
  coverReady: boolean;
  baseColor: string;
  brightness: number;
}

interface Compartment {
  lamp: THREE.MeshBasicMaterial;
  interior: THREE.MeshStandardMaterial[];
  rear: THREE.MeshStandardMaterial;
  level: number;
  target: number;
}

interface GalleryEvents {
  select: (game: Item | null) => void;
  face: (shelf: ShelfId) => void;
  switching: (active: boolean) => void;
  closing: () => void;
}

export function createGalleryScene(host: HTMLDivElement, shelves: PrototypeShelf[], events: GalleryEvents) {
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true});
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0xe1e6d3);
  host.appendChild(canvas);
  const coverLayer = new CSS3DRenderer();
  coverLayer.domElement.className = 'gallery-prototype__covers';
  coverLayer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(coverLayer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.03, 24);
  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();
  const compartments = new Map<string, Compartment>();
  const boxes = new Map<string, DisplayBox>();
  const rayTargets = new Map<THREE.Object3D, DisplayBox>();
  const pickOccluders: THREE.Mesh[] = [];
  const shelfHeight = rackHeight();
  const ringRadius = shelfRingRadius(shelves);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const sectorGeometries = new Map<string, THREE.BufferGeometry>();
  let disposed = false;
  geometries.add(unitBox);

  function material(color: THREE.ColorRepresentation, roughness = 0.84) {
    const result = new THREE.MeshStandardMaterial({color, roughness});
    applySoftGalleryShadows(result);
    materials.add(result);
    return result;
  }

  function ambientTexture(sample: (u: number, v: number) => number) {
    const texture = occlusionTexture(sample);
    textures.add(texture);
    return texture;
  }

  function contactMaterial(sample: (u: number, v: number) => number, opacity: number) {
    const surface = new THREE.MeshBasicMaterial({
      color: 0x594137, alphaMap: ambientTexture(sample), opacity,
      transparent: true, depthWrite: false, toneMapped: false,
    });
    materials.add(surface);
    return surface;
  }

  function mesh(geometry: THREE.BufferGeometry, surface: THREE.Material, parent: THREE.Object3D) {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, surface);
    parent.add(object);
    return object;
  }

  function sector(parent: THREE.Object3D, surface: THREE.Material, width: number, height: number,
    inner: number, outer: number, x: number, y: number) {
    const key = [width, height, inner, outer].join(':');
    let geometry = sectorGeometries.get(key);
    if (!geometry) {
      geometry = shelfSectorGeometry(inner, outer, width, height, ringRadius);
      sectorGeometries.set(key, geometry);
    }
    const part = mesh(geometry, surface, parent);
    part.rotation.y = -x / ringRadius;
    part.position.y = y;
    return part;
  }

  const signHeight = 0.112;
  function label(text: string, background: string, sign?: {width: number; twoLines: boolean}) {
    const image = document.createElement('canvas');
    image.height = sign ? 128 : 512;
    image.width = sign ? Math.round(image.height * sign.width / signHeight) : image.height;
    const textWidth = image.width - (sign ? 32 : 72);
    const context = image.getContext('2d')!;
    if (!sign) {
      context.fillStyle = background;
      context.fillRect(0, 0, image.width, image.height);
    }
    if (sign) {
      context.fillStyle = '#413123';
    } else {
      const {r, g, b} = new THREE.Color(background);
      context.fillStyle = r * 0.2126 + g * 0.7152 + b * 0.0722 >= 0.18 ? '#191919' : '#ffffff';
    }
    context.font = sign ? '600 49px system-ui' : '700 44px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const words = text.split(' ');
    let lines: string[] = [];
    if (sign) {
      lines = [text];
      if (words.length > 1 && (sign.twoLines || context.measureText(text).width > textWidth)) {
        let shortestWidth = Infinity;
        for (let split = 1; split < words.length; split++) {
          const candidate = [words.slice(0, split).join(' '), words.slice(split).join(' ')];
          const width = Math.max(...candidate.map(line => context.measureText(line).width));
          if (width < shortestWidth) {
            lines = candidate;
            shortestWidth = width;
          }
        }
      }
    } else {
      let line = '';
      for (const word of words) {
        const next = line ? line + ' ' + word : word;
        if (line && context.measureText(next).width > textWidth) {
          lines.push(line);
          line = word;
        } else {
          line = next;
        }
      }
      lines.push(line);
    }
    lines.forEach((value, index) => {
      context.fillText(value, image.width / 2, image.height / 2 + (index - (lines.length - 1) / 2) * 54, textWidth);
    });
    const texture = new THREE.CanvasTexture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.add(texture);
    return texture;
  }

  const windowRadius = Math.max(4.52, ringRadius + rack.depth + 0.35);
  const floor = mesh(new THREE.CircleGeometry(windowRadius + 0.1, 96), material(0xd6c7bc, 0.67), scene);
  applySoftGalleryShadows(floor.material as THREE.MeshStandardMaterial, true);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const innerRing = 0.963;
  const outerRing = 0.99;
  const ringEdge = material(0x9c8064);
  const ringInlay = material(0xc7a885, 0.72);
  for (const [inner, outer, surface] of [
    [innerRing, innerRing + 0.004, ringEdge],
    [innerRing + 0.004, outerRing - 0.004, ringInlay],
    [outerRing - 0.004, outerRing, ringEdge],
  ] as const) {
    const ring = mesh(new THREE.RingGeometry(inner, outer, 128), surface, scene);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.001;
    ring.receiveShadow = true;
  }

  const {radius: stoneRadius, height: stoneHeight} = pedestal;
  const pedestalContactRadius = stoneRadius + 0.065;
  const contact = mesh(new THREE.PlaneGeometry(2 * pedestalContactRadius, 2 * pedestalContactRadius),
    contactMaterial(circularContact, 0.38), scene);
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.0015;
  const stoneProfile = [
    [0, 0], [stoneRadius - 0.018, 0], [stoneRadius - 0.006, 0.004],
    [stoneRadius, 0.014], [stoneRadius, stoneHeight - 0.019],
    [stoneRadius - 0.003, stoneHeight - 0.009], [stoneRadius - 0.01, stoneHeight - 0.002],
    [stoneRadius - 0.02, stoneHeight], [0, stoneHeight],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  const stone = mesh(new THREE.LatheGeometry(stoneProfile, 96), material(0xf4e6d8, 0.67), scene);
  pickOccluders.push(stone);
  stone.castShadow = true;
  stone.receiveShadow = true;
  // Complement the dynamic area shadow with an unobstructed, short-range
  // contact shadow where the selected box rests on the pedestal.
  const boxContactMaterial = contactMaterial(boxContact, 0);
  const boxContactPatch = mesh(new THREE.PlaneGeometry(1, 1), boxContactMaterial, scene);
  boxContactPatch.visible = false;
  boxContactPatch.position.y = stoneHeight + 0.0008;

  const frameMaterial = material(0x938675, 0.68);
  const windowHeight = 5.9;
  const ceilingMaterial = new THREE.MeshBasicMaterial({color: 0xf2e9df, toneMapped: false});
  materials.add(ceilingMaterial);
  const ceiling = mesh(new THREE.CircleGeometry(windowRadius + 0.04, 108), ceilingMaterial, scene);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = windowHeight;
  const bottomRail = mesh(new THREE.CylinderGeometry(windowRadius, windowRadius, 0.064, 108, 1, true), frameMaterial, scene);
  const topRail = mesh(new THREE.CylinderGeometry(windowRadius, windowRadius, 0.1, 108, 1, true), frameMaterial, scene);
  frameMaterial.side = THREE.DoubleSide;
  bottomRail.position.y = 0.035;
  topRail.position.y = windowHeight;
  const mullionGeometry = new RoundedBoxGeometry(0.048, windowHeight, 0.075, 2, 0.006);
  for (const angle of windowMullionAngles(windowRadius)) {
    const mullion = mesh(mullionGeometry, frameMaterial, scene);
    mullion.position.copy(ringPoint(angle, windowRadius, windowHeight / 2));
    mullion.rotation.y = -angle;
  }

  // Mirroring a second copy preserves the garden proportions and closes the wrap.
  const gardenRadius = windowRadius + 0.13;
  const gardenMaterial = new THREE.MeshBasicMaterial({color: 0xb2b895, side: THREE.BackSide, toneMapped: false});
  materials.add(gardenMaterial);
  const garden = mesh(new THREE.CylinderGeometry(gardenRadius, gardenRadius, windowHeight + 0.5, 108, 1, true), gardenMaterial, scene);
  garden.position.y = windowHeight / 2;
  const glazing = new THREE.MeshBasicMaterial({
    color: 0xdfcfe9, side: THREE.BackSide, transparent: true, opacity: 0.17, depthWrite: false, toneMapped: false,
  });
  materials.add(glazing);
  const glass = mesh(new THREE.CylinderGeometry(windowRadius + 0.02, windowRadius + 0.02, windowHeight, 108, 1, true), glazing, scene);
  glass.position.y = windowHeight / 2;
  const gardenTexture = new THREE.TextureLoader().load(
    `${process.env.PUBLIC_URL}/gallery-garden.jpg`,
    texture => {
      if (disposed) return;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.MirroredRepeatWrapping;
      texture.repeat.x = 2;
      gardenMaterial.map = texture;
      gardenMaterial.color.setHex(0xffffff);
      gardenMaterial.needsUpdate = true;
      renderSoon();
    },
    undefined,
    () => { /* The solid backdrop remains visible if the image fails to load. */ },
  );
  textures.add(gardenTexture);

  const lighting = createCameraLights(scene, ringRadius, shelfHeight);

  const wood = material(0xf0e0d1, 0.72);
  const trim = material(0xf7e8db, 0.65);
  const back = material(0xe2d2c2);
  const plaque = material(0xf3e3d4, 0.72);
  const interiorDim = new THREE.Color(0x483c32);
  const interiorLit = new THREE.Color(0xc9b59f);
  const shelfContactMaterial = contactMaterial(shelfContact, 0.34);
  const rearAO = ambientTexture(rearOcclusion);
  const boardAO = ambientTexture(liningOcclusion);
  const sideAO = ambientTexture((u, v) => liningOcclusion(v, u));
  const lampDim = new THREE.Color(0xa28b72);
  const lampLit = new THREE.Color(0xffefd2);
  const lampGeometry = new THREE.CylinderGeometry(0.035, 0.035, 0.01, 24);
  const lightImage = document.createElement('canvas');
  lightImage.width = lightImage.height = 128;
  const lightContext = lightImage.getContext('2d')!;
  const falloff = lightContext.createRadialGradient(64, 7, 4, 64, 7, 110);
  falloff.addColorStop(0, '#ffffff');
  falloff.addColorStop(0.35, '#d9d9d9');
  falloff.addColorStop(0.7, '#767676');
  falloff.addColorStop(1, '#000000');
  lightContext.fillStyle = falloff;
  lightContext.fillRect(0, 0, 128, 128);
  const rearLight = new THREE.CanvasTexture(lightImage);
  rearLight.colorSpace = THREE.SRGBColorSpace;
  textures.add(rearLight);

  shelves.forEach(shelf => {
    const {columns} = shelf;
    const width = rackWidth(columns);
    const group = new THREE.Group();
    group.rotation.y = -shelf.angle;
    scene.add(group);
    const front = ringRadius;
    const rearEdge = front + rack.depth;
    mesh(shelfFloorPatch(front - 0.12, rearEdge + 0.1, width + 0.24, front), shelfContactMaterial, group);

    function structure(surface: THREE.Material, width: number, height: number,
      inner: number, outer: number, x: number, y: number) {
      const part = sector(group, surface, width, height, inner, outer, x, y);
      pickOccluders.push(part);
      part.castShadow = true;
      part.receiveShadow = true;
    }
    const trimHeight = 0.05;
    const crownY = shelfHeight - 0.015;
    const panelBottom = trimHeight / 2;
    const insideWidth = width - 2 * rack.divider;
    const sideX = (width - rack.divider) / 2;
    for (const side of [-1, 1]) {
      structure(wood, rack.divider, crownY - panelBottom,
        front, rearEdge, side * sideX, (panelBottom + crownY) / 2);
    }
    structure(wood, insideWidth, rack.plinth, front + 0.004, rearEdge, 0, rack.plinth / 2);
    structure(trim, width + 0.04, trimHeight, front - 0.016, rearEdge + 0.016, 0, trimHeight / 2);
    const rearThickness = 0.05;
    const top = shelfHeight - rack.header;
    structure(back, insideWidth, top - rack.plinth,
      rearEdge - rearThickness, rearEdge, 0, (top + rack.plinth) / 2);
    const cellPitch = rack.clearOpening + rack.divider;
    for (let level = 0; level <= rack.levels; level++) {
      const boardY = rack.lowerOpening + level * rack.levelPitch - rack.board / 2;
      structure(wood, insideWidth, rack.board, front + 0.004, rearEdge - rearThickness, 0, boardY);
      if (level === rack.levels) break;
      for (let index = 1; index < columns; index++) {
        const x = (index - columns / 2) * cellPitch;
        structure(wood, rack.divider, rack.clearOpening, front + 0.004, rearEdge - rearThickness,
          x, boardY + (rack.board + rack.clearOpening) / 2);
      }
    }
    for (let slot = 0; slot < rack.levels * columns; slot++) {
      const {x, bottom} = slotPosition(slot, columns);
      const opening = rack.clearOpening;
      const liningFront = front + 0.026;
      const liningRear = rearEdge - rearThickness - 0.003;
      const interior = [boardAO, sideAO].map(occlusion => {
        const surface = material(interiorDim);
        surface.map = occlusion;
        surface.aoMap = occlusion;
        surface.aoMapIntensity = 0.6;
        surface.emissive.setHex(0xeab475);
        surface.emissiveIntensity = 0;
        return surface;
      });
      const rear = material(interiorDim);
      rear.map = rearAO;
      rear.aoMap = rearAO;
      rear.aoMapIntensity = 0.6;
      rear.emissive.setHex(0xffbb72);
      rear.emissiveMap = rearLight;
      rear.emissiveIntensity = 0;
      const lining = 0.002;
      const middle = bottom + opening / 2;
      sector(group, rear, opening, opening, liningRear, liningRear + lining, x, middle).receiveShadow = true;
      for (const edge of [-1, 1]) {
        sector(group, interior[0], opening, lining, liningFront, liningRear,
          x, middle + edge * (opening - lining) / 2).receiveShadow = true;
        sector(group, interior[1], lining, opening, liningFront, liningRear,
          x + edge * (opening - lining) / 2, middle).receiveShadow = true;
      }
      const lamp = new THREE.MeshBasicMaterial({color: lampDim, toneMapped: false});
      materials.add(lamp);
      mesh(lampGeometry, lamp, group).position.copy(ringPoint(x / front, front + 0.055, bottom + opening - 0.006));
      compartments.set(slotKey(shelf.id, slot), {lamp, interior, rear, level: 0, target: 0});
    }
    const signY = top + rack.header / 2;
    const signWidth = Math.min(width - 0.1, 1.45);
    structure(wood, insideWidth, rack.header, front + 0.004, rearEdge, 0, signY);
    structure(trim, width + 0.04, 0.055, front - 0.02, rearEdge + 0.02, 0, crownY);
    structure(plaque, signWidth + 0.045, 0.123, front - 0.027, front + 0.006, 0, signY);
    const sign = material(0xffffff);
    sign.map = label(shelf.name, '', {width: signWidth, twoLines: columns <= 2});
    sign.alphaTest = 0.2;
    sector(group, sign, signWidth, signHeight, front - 0.028, front - 0.028, 0, signY);
  });
  scene.updateMatrixWorld(true);

  // The browser loads the remote covers as images. WebGL exposes them through
  // depth-tested openings in its canvas, so nearer geometry can hide any part.
  const coverGeometry = new THREE.PlaneGeometry(1, 1);
  const coverOpening = new THREE.MeshBasicMaterial({
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.ZeroFactor,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  materials.add(coverOpening);

  shelves.forEach(shelf => {
    shelf.games.forEach((game, slot) => {
      const {x, bottom} = slotPosition(slot, shelf.columns);
      const color = validCoverColor(game.coverColor) ? game.coverColor : neutralBoxColor;
      const face = material(0xffffff);
      face.map = label(game.name, color);
      const side = material(color);
      const box = new THREE.Mesh(unitBox, [side, side, side, side, face, side]);
      box.castShadow = true;
      box.receiveShadow = true;
      const angle = shelf.angle + x / ringRadius;
      box.rotation.y = -angle;
      box.scale.set(boxSize.longEdge, boxSize.longEdge, boxSize.depth);
      const home = ringPoint(angle, ringRadius + boxSize.inset, bottom + boxSize.longEdge / 2 + boxSize.clearance);
      box.position.copy(home);
      const image = document.createElement('img');
      image.alt = '';
      image.decoding = 'async';
      image.className = 'gallery-prototype__cover';
      const cover = new CSS3DObject(image);
      cover.position.z = 0.5;
      const aperture = mesh(coverGeometry, coverOpening, box);
      aperture.position.z = cover.position.z;
      aperture.renderOrder = 1;
      aperture.visible = false;
      cover.scale.setScalar(1 / 300);
      cover.visible = false;
      box.add(cover);
      scene.add(box);
      const key = slotKey(shelf.id, slot);
      const placement: DisplayBox = {
        game, shelfId: shelf.id, compartment: compartments.get(key)!, mesh: box, home, facing: -angle,
        homeScale: box.scale.clone(), cover, aperture, coverReady: false, baseColor: color, brightness: 1,
      };
      boxes.set(key, placement);
      rayTargets.set(box, placement);
    });
  });

  const coverSources = new Map<number, DisplayBox[]>();
  boxes.forEach(placement => {
    const matching = coverSources.get(placement.game.id) ?? [];
    matching.push(placement);
    coverSources.set(placement.game.id, matching);
  });

  const pendingCovers = new Set<HTMLImageElement>();
  const detailCovers = new Map<number, HTMLImageElement>();

  function updateSideColor(placement: DisplayBox) {
    placement.mesh.material[0].color.set(placement.baseColor).multiplyScalar(placement.brightness ** 2);
  }

  // Older catalogues may not contain the imported colour yet. Keep this
  // request separate from the displayed cover: a CDN can allow ordinary
  // images but disallow reading their pixels (CORS).
  function loadCoverColor(placements: DisplayBox[], urls: string[]) {
    const source = new Image();
    source.crossOrigin = 'anonymous';
    pendingCovers.add(source);
    let index = 0;
    const next = () => {
      if (!disposed && ++index < urls.length) source.src = urls[index];
      else pendingCovers.delete(source);
    };
    source.addEventListener('load', () => {
      if (disposed) return;
      try {
        const sample = document.createElement('canvas');
        sample.width = sample.height = coverSampleSize;
        const context = sample.getContext('2d', {willReadFrequently: true});
        if (context) {
          context.drawImage(source, 0, 0, sample.width, sample.height);
          const color = dominantCoverColor(context.getImageData(0, 0, sample.width, sample.height).data,
            sample.width, sample.height);
          if (color) {
            pendingCovers.delete(source);
            placements.forEach(placement => {
              placement.baseColor = color;
              updateSideColor(placement);
              if (!placement.coverReady) {
                const face = placement.mesh.material[4];
                if (face.map) {
                  textures.delete(face.map);
                  face.map.dispose();
                }
                face.map = label(placement.game.name, color);
              }
            });
            renderSoon();
            return;
          }
        }
      } catch {
        // A blocked or unreadable image must not prevent cover display.
      }
      next();
    });
    source.addEventListener('error', next);
    source.src = urls[0];
  }

  function applyCover(placement: DisplayBox, source: HTMLImageElement) {
    if (!placement.coverReady) {
      const size = coverSize(source.naturalWidth, source.naturalHeight);
      placement.home.y += (size.height - placement.homeScale.y) / 2;
      placement.homeScale.set(size.width, size.height, boxSize.depth);
      returnHome(placement);
      placement.coverReady = true;
      placement.cover.visible = true;
      placement.aperture.visible = true;
    }
    const image = placement.cover.element as HTMLImageElement;
    if (image.src !== source.src) image.src = source.src;
  }

  function loadDetailCover({game}: DisplayBox) {
    const url = game.backgroundImage;
    if (!url || url === game.thumbnail || detailCovers.has(game.id)) return;
    const source = new Image();
    detailCovers.set(game.id, source);
    pendingCovers.add(source);
    source.addEventListener('load', () => {
      pendingCovers.delete(source);
      if (disposed || !source.naturalWidth || !source.naturalHeight) return;
      coverSources.get(game.id)?.forEach(placement => applyCover(placement, source));
      renderSoon();
    }, {once: true});
    source.addEventListener('error', () => {
      pendingCovers.delete(source);
      detailCovers.delete(game.id);
    }, {once: true});
    source.src = url;
  }
  coverSources.forEach(placements => {
    const {game} = placements[0];
    const urls = Array.from(new Set([game.thumbnail, game.backgroundImage].filter(Boolean)));
    if (urls.length === 0) return;
    if (!validCoverColor(game.coverColor)) loadCoverColor(placements, urls);
    const source = new Image();
    pendingCovers.add(source);
    let index = 0;
    source.addEventListener('load', () => {
      pendingCovers.delete(source);
      if (disposed || !source.naturalWidth || !source.naturalHeight) return;
      const detail = detailCovers.get(game.id);
      const best = detail?.naturalWidth ? detail : source;
      placements.forEach(placement => applyCover(placement, best));
      renderSoon();
    }, {once: true});
    const onError = () => {
      index++;
      if (!disposed && index < urls.length) source.src = urls[index];
      else pendingCovers.delete(source);
    };
    source.addEventListener('error', onError);
    source.src = urls[index];
  });

  let yaw = 0;
  let targetYaw = 0;
  const browseHeight = shelfHeight / 2 + 0.14;
  const browsePitch = Math.atan2(shelfHeight / 2 - browseHeight, ringRadius);
  let displayed: DisplayBox | null = null;
  let boxTurn = 0;
  let closing = false;
  let hitSwitch: {outgoing: DisplayBox; elapsed: number; initialProgress: number;
    initialYaw: number; outgoingTurn: number; lateral: THREE.Vector3} | null = null;
  let cameraFocus = 0;
  let activeShelf = shelves.find(shelf => shelf.angle === 0)!;
  const shelfFieldOfView = () => browseFieldOfView(camera.aspect, ringRadius, activeShelf.columns);
  let targetBrowseFov = shelfFieldOfView();
  let browseFov = targetBrowseFov;
  let detailFov = detailFieldOfView(camera.aspect, ringRadius);
  let frame = 0;
  let previousTime = 0;
  const look = new THREE.Vector3();
  const destination = new THREE.Vector3();
  const direction = new THREE.Vector3();
  function moveBox(placement: DisplayBox, progress: number, turn: number, lateral?: THREE.Vector3, lateralProgress = 0) {
    const {mesh: body, facing} = placement;
    const arc = Math.sin(progress * Math.PI);
    const scale = THREE.MathUtils.lerp(1, detailBox.scale, THREE.MathUtils.smoothstep(progress, 0.4, 1));
    body.scale.copy(placement.homeScale).multiplyScalar(scale);
    destination.set(0, pedestal.height + body.scale.y / 2 + 0.002, 0);
    body.position.lerpVectors(placement.home, destination, progress);
    body.position.y += arc * 0.39;
    if (lateral) body.position.addScaledVector(lateral, lateralProgress);
    body.rotation.y = facing + (shortestTurn(facing, -yaw + detailBox.yaw) + turn) * progress;
  }

  function draw(time: number) {
    frame = 0;
    const elapsed = previousTime ? Math.min(0.04, (time - previousTime) / 1000) : 1 / 60;
    previousTime = time;
    const instant = reducedMotion.matches;
    const focusTarget = displayed && !closing ? 1 : 0;
    cameraFocus = instant ? focusTarget
      : THREE.MathUtils.clamp(cameraFocus + Math.sign(focusTarget - cameraFocus) * elapsed / 0.82, 0, 1);
    if (Math.abs(cameraFocus - focusTarget) < 0.025) cameraFocus = focusTarget;
    const cameraProgress = THREE.MathUtils.smoothstep(cameraFocus, 0, 1);
    let progress = cameraProgress;
    let returningProgress = 0;
    if (hitSwitch) {
      hitSwitch.elapsed += elapsed;
      progress = instant ? 1 : THREE.MathUtils.smoothstep(hitSwitch.elapsed, 0, 1.2);
      yaw = THREE.MathUtils.lerp(hitSwitch.initialYaw, targetYaw, progress);
      returningProgress = hitSwitch.initialProgress * (1 - progress);
    } else {
      yaw = instant ? targetYaw : THREE.MathUtils.damp(yaw, targetYaw, 15, elapsed);
    }
    const cameraTurning = Math.abs(yaw - targetYaw) > 0.001;
    const lateralProgress = Math.sin(progress * Math.PI);
    direction.set(Math.sin(yaw), 0, -Math.cos(yaw));
    browseFov = instant || Math.abs(browseFov - targetBrowseFov) < 0.01
      ? targetBrowseFov : THREE.MathUtils.damp(browseFov, targetBrowseFov, 12, elapsed);
    const fov = THREE.MathUtils.lerp(browseFov, detailFov, cameraProgress);
    if (fov !== camera.fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(direction).multiplyScalar(-detailCamera.distance * cameraProgress);
    camera.position.y = THREE.MathUtils.lerp(browseHeight, detailCamera.height, cameraProgress);
    look.copy(camera.position).add(direction);
    look.y += Math.tan(THREE.MathUtils.lerp(browsePitch, detailCamera.pitch, cameraProgress));
    camera.lookAt(look);
    lighting.rotateTo(yaw);

    if (displayed) {
      moveBox(displayed, progress, boxTurn, hitSwitch?.lateral, lateralProgress);
      if (closing && cameraFocus === 0) {
        returnHome(displayed);
        displayed = null;
        closing = false;
        events.select(null);
      }
    }
    if (hitSwitch) {
      moveBox(hitSwitch.outgoing, returningProgress, hitSwitch.outgoingTurn, hitSwitch.lateral, -lateralProgress);
      if (progress === 1) {
        returnHome(hitSwitch.outgoing);
        hitSwitch = null;
        events.switching(false);
      }
    }
    boxContactPatch.visible = false;
    for (const placement of [displayed, hitSwitch?.outgoing]) {
      if (!placement) continue;
      const {position, scale, rotation} = placement.mesh;
      const clearance = position.y - scale.y / 2 - stoneHeight;
      const width = scale.x + 0.07;
      const depth = scale.z + 0.07;
      if (clearance < 0 || clearance > 0.07 ||
        Math.hypot(position.x, position.z) + Math.hypot(width, depth) / 2 > stoneRadius - 0.02) continue;
      boxContactPatch.visible = true;
      boxContactPatch.position.x = position.x;
      boxContactPatch.position.z = position.z;
      boxContactPatch.scale.set(width, depth, 1);
      boxContactPatch.rotation.set(-Math.PI / 2, 0, rotation.y);
      boxContactMaterial.opacity = 0.50 * (1 - THREE.MathUtils.smoothstep(clearance, 0.002, 0.07));
      break;
    }
    let lightingChanging = false;
    compartments.forEach(compartment => {
      const {level, target, lamp, interior, rear} = compartment;
      if (level === target) return;
      const next = instant ? target : THREE.MathUtils.damp(level, target, 12, elapsed);
      compartment.level = Math.abs(next - target) < 0.003 ? target : next;
      lightingChanging ||= compartment.level !== target;
      interior.forEach(surface => {
        surface.color.lerpColors(interiorDim, interiorLit, compartment.level);
        surface.emissiveIntensity = 0.14 * compartment.level;
      });
      rear.color.copy(interior[0].color);
      rear.emissiveIntensity = 0.95 * compartment.level;
      lamp.color.lerpColors(lampDim, lampLit, compartment.level);
    });
    boxes.forEach(placement => {
      const boxProgress = placement === displayed ? progress : placement === hitSwitch?.outgoing ? returningProgress : 0;
      const lightLevel = THREE.MathUtils.lerp(placement.compartment.level, 1, boxProgress);
      const brightness = THREE.MathUtils.lerp(0.32, 1, lightLevel);
      if (brightness === placement.brightness) return;
      placement.brightness = brightness;
      placement.cover.element.style.filter = brightness === 1 ? '' : `brightness(${brightness})`;
      updateSideColor(placement);
      placement.mesh.material[4].color.setScalar(brightness ** 2);
    });
    renderer.render(scene, camera);
    coverLayer.render(scene, camera);
    if (hitSwitch || lightingChanging || cameraFocus !== focusTarget || cameraTurning || browseFov !== targetBrowseFov) {
      renderSoon();
    } else {
      previousTime = 0;
    }
  }

  function renderSoon() {
    if (!disposed && !frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const {width: clientWidth, height: clientHeight} = galleryViewportSize(host.clientWidth, host.clientHeight);
    if (!clientWidth || !clientHeight) return;
    camera.aspect = clientWidth / clientHeight;
    targetBrowseFov = shelfFieldOfView();
    detailFov = detailFieldOfView(camera.aspect, ringRadius);
    camera.updateProjectionMatrix();
    // Update the actual canvas CSS size as well, not just its drawing buffer.
    renderer.setSize(clientWidth, clientHeight, true);
    coverLayer.setSize(clientWidth, clientHeight);
    renderSoon();
  }

  function aim(angle: number, keepFraming = false) {
    targetYaw = angle;
    const distance = (shelf: PrototypeShelf) => Math.abs(shortestTurn(angle, shelf.angle))
      - shelfHalfAngle(shelf.columns, ringRadius);
    const next = shelves.reduce((closest, shelf) => distance(shelf) < distance(closest) ? shelf : closest);
    if (activeShelf !== next) {
      activeShelf = next;
      events.face(next.id);
    }
    targetBrowseFov = keepFraming ? browseFov : shelfFieldOfView();
    renderSoon();
  }

  function turnTo(angle: number, keepFraming = false) {
    if (hitSwitch || (displayed && !closing)) return;
    aim(angle, keepFraming);
  }

  function aimAtDisplayShelf(placement: DisplayBox) {
    const {angle} = shelves.find(shelf => shelf.id === placement.shelfId)!;
    aim(yaw + shortestTurn(yaw, angle));
  }

  function faceShelf(shelfId: ShelfId, keepFraming = false) {
    const angle = shelves.find(entry => entry.id === shelfId)!.angle;
    const currentAngle = keepFraming ? yaw : targetYaw;
    turnTo(currentAngle + shortestTurn(currentAngle, angle), keepFraming);
  }

  function returnHome(placement: DisplayBox) {
    placement.mesh.position.copy(placement.home);
    placement.mesh.scale.copy(placement.homeScale);
    placement.mesh.rotation.y = placement.facing;
  }

  function show(placement: DisplayBox) {
    displayed = placement;
    boxTurn = 0;
    events.select(placement.game);
    loadDetailCover(placement);
    renderSoon();
  }

  function open(placement: DisplayBox) {
    if (displayed || hitSwitch) return;
    aimAtDisplayShelf(placement);
    show(placement);
  }

  function openSlot(key: string) {
    const placement = boxes.get(key);
    if (placement) open(placement);
  }

  function replace(placement: DisplayBox) {
    if (!displayed || closing || hitSwitch || displayed === placement) return;
    aimAtDisplayShelf(placement);
    if (reducedMotion.matches) {
      returnHome(displayed);
      show(placement);
      return;
    }
    const midYaw = (yaw + targetYaw) / 2;
    const lateral = new THREE.Vector3(Math.cos(midYaw), 0, Math.sin(midYaw));
    const separation = lateral.dot(new THREE.Vector3().subVectors(placement.home, displayed.home));
    lateral.multiplyScalar(separation < 0 ? -0.27 : 0.27);
    hitSwitch = {
      outgoing: displayed, elapsed: 0, initialProgress: THREE.MathUtils.smoothstep(cameraFocus, 0, 1),
      initialYaw: yaw, outgoingTurn: boxTurn, lateral,
    };
    events.switching(true);
    show(placement);
  }

  function close() {
    if (!displayed || closing || hitSwitch) return;
    closing = true;
    events.closing();
    if (displayed.shelfId !== activeShelf.id) faceShelf(displayed.shelfId);
    renderSoon();
  }

  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const pickable = Array.from(rayTargets.keys());
  const detailPickable = [...pickable, ...pickOccluders];
  function hit(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hitObject = ray.intersectObjects(displayed ? detailPickable : pickable, false)[0]?.object;
    return hitObject ? rayTargets.get(hitObject) : undefined;
  }

  function canRotateBox() {
    return displayed !== null && cameraFocus === 1 && !closing && !hitSwitch;
  }

  function setBoxTurn(angle: number) {
    boxTurn = shortestTurn(0, angle);
    renderSoon();
  }

  function rotateBox(delta: number) {
    if (canRotateBox()) setBoxTurn(boxTurn + delta);
  }

  let drag: {id: number; x: number; y: number; startAngle: number; box: DisplayBox | null; moved: boolean} | null = null;
  function pointerDown(event: PointerEvent) {
    if ((displayed && !canRotateBox()) || !event.isPrimary || event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY,
      startAngle: displayed ? boxTurn : targetYaw, box: displayed, moved: false};
    canvas.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) {
      const clickable = displayed ? canRotateBox() && hit(event) !== displayed : Boolean(hit(event));
      canvas.style.cursor = clickable ? 'pointer' : 'grab';
      return;
    }
    if (drag.box !== displayed || (displayed && !canRotateBox())) return;
    const offset = event.clientX - drag.x;
    if (drag.moved || Math.hypot(offset, event.clientY - drag.y) >= 5) {
      drag.moved = true;
      canvas.style.cursor = 'grabbing';
      if (drag.box) setBoxTurn(drag.startAngle + offset * 0.012);
      else turnTo(drag.startAngle - offset * 0.0037);
    }
  }

  function pointerEnd(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const click = event.type === 'pointerup' && !drag.moved && drag.box === displayed &&
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5;
    drag = null;
    canvas.style.cursor = 'grab';
    if (!click) return;
    const {left, right, top, bottom} = canvas.getBoundingClientRect();
    if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom) return;
    if (displayed && !canRotateBox()) return;
    const placement = hit(event);
    if (displayed) {
      if (placement) replace(placement);
      else close();
    } else if (placement) {
      open(placement);
    }
  }

  function wheel(event: WheelEvent) {
    if (event.ctrlKey || (displayed && !canRotateBox())) return;
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const unit = event.deltaMode === 1 ? 0.025 : event.deltaMode === 2 ? 0.28 : 0.0018;
    const turn = THREE.MathUtils.clamp(delta * unit, -0.48, 0.48);
    if (displayed) rotateBox(turn * 2.6);
    else turnTo(targetYaw + turn);
  }

  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerEnd);
  canvas.addEventListener('pointercancel', pointerEnd);
  canvas.addEventListener('lostpointercapture', pointerEnd);
  canvas.addEventListener('wheel', wheel, {passive: false});
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  return {
    openSlot,
    close,
    rotateBox,
    setLitSlots(slots: ReadonlySet<string>) {
      compartments.forEach((compartment, key) => {
        compartment.target = slots.has(key) ? 1 : 0;
      });
      renderSoon();
    },
    replaceSlot(key: string) {
      const placement = boxes.get(key);
      if (placement) replace(placement);
    },
    step: (direction: -1 | 1) => faceShelf(adjacentShelf(shelves, activeShelf.id, direction).id),
    face: faceShelf,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', pointerEnd);
      canvas.removeEventListener('pointercancel', pointerEnd);
      canvas.removeEventListener('lostpointercapture', pointerEnd);
      canvas.removeEventListener('wheel', wheel);
      pendingCovers.forEach(source => source.removeAttribute('src'));
      pendingCovers.clear();
      detailCovers.clear();
      coverLayer.domElement.remove();
      textures.forEach(texture => texture.dispose());
      materials.forEach(surface => surface.dispose());
      geometries.forEach(geometry => geometry.dispose());
      lighting.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
