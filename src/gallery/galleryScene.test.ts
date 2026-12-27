import {PerspectiveCamera, Scene, Vector3, WebGLRenderer} from 'three';
import {game} from '../collection/gameFixture';
import {createGalleryScene} from './galleryScene';
import {boxSize, PrototypeShelf, rack, slotKey, slotPosition} from './prototypeLayout';
import {ringPoint} from './shelfGeometry';

jest.mock('three', () => ({
  ...jest.requireActual('three'),
  WebGLRenderer: jest.fn(),
}));

jest.mock('three/examples/jsm/geometries/RoundedBoxGeometry.js', () => ({
  RoundedBoxGeometry: jest.requireActual('three').BoxGeometry,
}));

jest.mock('three/examples/jsm/renderers/CSS3DRenderer.js', () => ({
  CSS3DObject: class extends jest.requireActual('three').Object3D {
    element: HTMLElement;
    constructor(element: HTMLElement) {
      super();
      this.element = element;
    }
  },
  CSS3DRenderer: class {
    domElement = globalThis.document.createElement('div');
    render = jest.fn();
    setSize = jest.fn();
  },
}));

test('detail view keeps the displayed box on a click or drag, replaces it from the shelf, and closes on the room', () => {
  const host = document.createElement('div');
  Object.defineProperties(host, {clientWidth: {value: 1200}, clientHeight: {value: 700}});
  const shelf: PrototypeShelf = {
    id: 'K1', areaId: 'K', areaName: 'Duelle', name: 'Duelle', angle: 0, columns: 5,
    games: [game(1), game(2), game(3), game(4), game(5)],
  };
  const events = {select: jest.fn(), face: jest.fn(), switching: jest.fn(), closing: jest.fn()};
  const render = jest.fn((scene: Scene, camera: PerspectiveCamera) => {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
  });
  const canvas = document.createElement('canvas');
  (WebGLRenderer as unknown as jest.Mock).mockImplementation(() => ({
    domElement: canvas, shadowMap: {}, render,
    setPixelRatio: jest.fn(), setClearColor: jest.fn(), setSize: jest.fn(),
    dispose: jest.fn(), forceContextLoss: jest.fn(),
  }));
  const frames: FrameRequestCallback[] = [];
  const frame = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => frames.push(callback));
  const context = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: jest.fn(), fillText: jest.fn(), measureText: () => ({width: 100}),
    createRadialGradient: () => ({addColorStop: jest.fn()}),
  } as unknown as CanvasRenderingContext2D);
  const matchMedia = window.matchMedia;
  const resizeObserver = window.ResizeObserver;
  window.matchMedia = jest.fn(() => ({matches: true} as MediaQueryList));
  window.ResizeObserver = jest.fn(() => ({observe: jest.fn(), unobserve: jest.fn(), disconnect: jest.fn()}));
  let scene: ReturnType<typeof createGalleryScene> | undefined;
  try {
    scene = createGalleryScene(host, [shelf], events);
    canvas.getBoundingClientRect = () => ({left: 0, right: 1200, top: 0, bottom: 700, width: 1200, height: 700} as DOMRect);
    canvas.setPointerCapture = jest.fn();
    const draw = () => frames.shift()!(performance.now());
    const pointer = (type: string, x: number, y: number) => {
      const event = new MouseEvent(type, {clientX: x, clientY: y, button: 0});
      Object.defineProperties(event, {pointerId: {value: 1}, isPrimary: {value: true}});
      canvas.dispatchEvent(event);
    };
    const click = (x: number, y: number) => {
      pointer('pointerdown', x, y);
      pointer('pointerup', x, y);
    };
    const clickWorld = (position: Vector3) => {
      const camera = render.mock.calls.slice(-1)[0][1];
      position.project(camera);
      click((position.x + 1) * 600, (1 - position.y) * 350);
    };

    scene.openSlot(slotKey(shelf.id, 0));
    draw();
    clickWorld(new Vector3(0, 0.5, 0));
    pointer('pointerdown', 60, 600);
    pointer('pointermove', 60, 650);
    pointer('pointerup', 60, 650);
    expect(events.select.mock.calls).toEqual([[shelf.games[0]]]);
    expect(events.closing).not.toHaveBeenCalled();

    const {x, bottom} = slotPosition(4, shelf.columns);
    clickWorld(ringPoint(x / rack.radius, rack.radius + boxSize.inset, bottom + boxSize.longEdge / 2));
    expect(events.select).toHaveBeenLastCalledWith(shelf.games[4]);
    draw();

    click(60, 650);
    expect(events.closing).toHaveBeenCalledTimes(1);
    draw();
    expect(events.select).toHaveBeenLastCalledWith(null);
  } finally {
    scene?.dispose();
    frame.mockRestore();
    context.mockRestore();
    window.matchMedia = matchMedia;
    window.ResizeObserver = resizeObserver;
  }
});
