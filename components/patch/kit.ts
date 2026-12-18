import { shapeOutline } from "@/lib/shapes";
import type { ShapeId } from "@/pack.config";

/**
 * Shared three.js setup for PUPI patches. Used twice:
 *  - the hero patch (one live canvas, drawn only when something changes)
 *  - the sprite renderer (draws each floating patch once, then hands back images)
 * three.js itself is loaded on demand and only once.
 */
type Three = typeof import("three");
type Libs = {
  THREE: Three;
  RoomEnvironment: typeof import("three/examples/jsm/environments/RoomEnvironment.js").RoomEnvironment;
  mergeVertices: typeof import("three/examples/jsm/utils/BufferGeometryUtils.js").mergeVertices;
};

let libs: Promise<Libs> | null = null;

export function loadThree(): Promise<Libs> {
  return (libs ??= Promise.all([
    import("three"),
    import("three/examples/jsm/environments/RoomEnvironment.js"),
    import("three/examples/jsm/utils/BufferGeometryUtils.js"),
  ]).then(([THREE, env, utils]) => ({
    THREE,
    RoomEnvironment: env.RoomEnvironment,
    mergeVertices: utils.mergeVertices,
  })));
}

/** A thin, soft-edged patch facing +Z, about 2 units across. */
function patchGeometry({ THREE, mergeVertices }: Libs, shape: ShapeId) {
  if (shape === "circle") {
    // Side profile spun around the centre: flat underneath, a low dome on top.
    const profile = [new THREE.Vector2(0, 0), new THREE.Vector2(1, 0)];
    for (let i = 0; i <= 28; i++) {
      const r = Math.cos((i / 28) * (Math.PI / 2));
      profile.push(new THREE.Vector2(r, 0.008 + 0.064 * Math.pow(1 - r * r, 0.55)));
    }
    const lathe = new THREE.LatheGeometry(profile, 128);
    lathe.rotateX(Math.PI / 2);
    lathe.translate(0, 0, -0.036);
    return lathe;
  }
  const outline = new THREE.Shape(shapeOutline(shape).map(([x, y]) => new THREE.Vector2(x, y)));
  const extruded = new THREE.ExtrudeGeometry(outline, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.034,
    bevelSize: 0.06,
    bevelOffset: -0.06,
    bevelSegments: 7,
  });
  extruded.center();
  // Weld the seams so the bevel shades as one soft surface.
  extruded.deleteAttribute("normal");
  extruded.deleteAttribute("uv");
  const welded = mergeVertices(extruded, 1e-4);
  welded.computeVertexNormals();
  extruded.dispose();
  return welded;
}

export type Stage = ReturnType<typeof createStage>;

/** Throws if WebGL is unavailable; callers fall back to flat artwork. */
export function createStage(
  lib: Libs,
  canvas: HTMLCanvasElement,
  options: { preserve?: boolean; opacity?: number; reflections?: number } = {},
) {
  const { THREE, RoomEnvironment } = lib;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: options.preserve ?? false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(28, 1, 2, 12);
  camera.position.set(0, 0, 6.2);

  const material = new THREE.MeshPhysicalMaterial({
    roughness: 0.22,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    sheen: 1,
    sheenRoughness: 0.5,
    transparent: true,
    opacity: options.opacity ?? 0.86,
    envMapIntensity: options.reflections ?? 0.55,
    depthWrite: false,
  });
  const body = new THREE.Mesh(new THREE.BufferGeometry(), material);

  // The cloudy core: where a worn patch has absorbed fluid.
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader:
        "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "varying vec2 vUv; void main(){ float d = distance(vUv, vec2(0.5)) * 2.0; float a = smoothstep(1.0, 0.35, d) * 0.85; gl_FragColor = vec4(1.0, 0.985, 0.975, a); }",
    }),
  );
  core.renderOrder = -1;

  const rig = new THREE.Group();
  rig.add(core, body);
  rig.scale.setScalar(1.28);
  scene.add(rig);

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 4, 5);
  scene.add(key);

  let currentShape: ShapeId | null = null;

  return {
    renderer,
    rig,
    setSize(px: number) {
      renderer.setSize(px, px, false);
    },
    setPatch(shape: ShapeId, colour: string, sheen: string, glass = false) {
      if (shape !== currentShape) {
        body.geometry.dispose();
        body.geometry = patchGeometry(lib, shape);
        core.scale.setScalar(shape === "circle" ? 1 : 0.7);
        currentShape = shape;
      }
      material.color.set(colour);
      material.sheenColor.set(sheen);
      // A clear patch: mostly see-through, defined by its reflections.
      material.opacity = glass ? 0.42 : (options.opacity ?? 0.86);
      material.envMapIntensity = glass ? 1 : (options.reflections ?? 0.55);
    },
    render() {
      renderer.render(scene, camera);
    },
    dispose() {
      body.geometry.dispose();
      material.dispose();
      core.geometry.dispose();
      core.material.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
