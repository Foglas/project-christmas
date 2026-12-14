import {
  AdditiveBlending,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PointLight,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { SCENE_PALETTE as P, flat, unlit } from '../materials';

/** Height to the top of the star, in metres. */
export const TREE_HEIGHT = 2.6;
/** Radius of the widest (lowest) tier. */
export const TREE_RADIUS = 0.86;
/** Taps at or above this height (the upper third) count as the tip. */
export const TOP_ZONE_Y = TREE_HEIGHT * (2 / 3);

/** The four tiers: lower rim height, rim radius, apex height. Slots hang on tiers 0-2. */
const TIERS: readonly { rim: number; radius: number; apex: number }[] = [
  { rim: 0.3, radius: TREE_RADIUS, apex: 1.12 },
  { rim: 0.86, radius: 0.69, apex: 1.68 },
  { rim: 1.42, radius: 0.5, apex: 2.2 },
  { rim: 1.94, radius: 0.31, apex: 2.48 },
];
/** Slot angles from the viewer's side of the tree (radians), 4 per tier, left to right. */
const SLOT_ANGLES = [-0.9, -0.28, 0.28, 0.9];
/** Slot height above each tier's rim. */
const SLOT_LIFT = 0.1;

export interface Tree {
  readonly group: Group;
  /** 12 named anchors where ornaments hang (tiers 1-3, 4 each, left to right). */
  readonly slots: readonly Object3D[];
  /** Where the star sits. */
  readonly starAnchor: Object3D;
  /** Invisible meshes for raycasting: the body (lower two thirds) and the top zone. */
  readonly hitBody: Mesh;
  readonly hitTop: Mesh;
  lightsOn(): void;
  update(elapsed: number): void;
}

/**
 * A 2.6 m low-poly spruce in a red stand. `facing` is the world-space yaw (radians)
 * pointing from the tree towards the viewer, so the 12 slots face the camera.
 */
export function buildTree(facing: number, reducedMotion: boolean): Tree {
  const group = new Group();
  group.name = 'tree';
  const front = new Group();
  front.rotation.y = facing;
  group.add(front);

  // Stand and trunk.
  const stand = new Mesh(new CylinderGeometry(0.2, 0.26, 0.24, 8), flat(P.berryRed));
  stand.position.y = 0.12;
  const rim = new Mesh(new CylinderGeometry(0.21, 0.21, 0.04, 8), flat(P.standShade));
  rim.position.y = 0.25;
  const trunk = new Mesh(new CylinderGeometry(0.06, 0.08, 0.45, 6), flat(P.trunk));
  trunk.position.y = 0.42;
  group.add(stand, rim, trunk);

  // Tiers: faceted cones, alternating shades, each slightly rotated.
  const shades = [P.pineGreen, P.pineDark, P.pineGreen, P.pineLight];
  TIERS.forEach((t, i) => {
    const h = t.apex - t.rim;
    const cone = new Mesh(new ConeGeometry(t.radius, h, 9, 2), flat(shades[i]));
    cone.position.y = t.rim + h / 2;
    cone.rotation.y = i * 0.35;
    // A darker skirt under each tier gives the drooping branch tips.
    const skirt = new Mesh(new ConeGeometry(t.radius * 1.03, 0.14, 9, 1, true), flat(P.pineDark));
    skirt.position.y = t.rim + 0.05;
    skirt.rotation.y = i * 0.35 + 0.17;
    group.add(cone, skirt);
  });

  // Slot anchors on the cone surface, facing the viewer.
  const slots: Object3D[] = [];
  TIERS.slice(0, 3).forEach((t, tier) => {
    const y = t.rim + SLOT_LIFT;
    const r = (t.radius * (t.apex - y)) / (t.apex - t.rim) + 0.05;
    SLOT_ANGLES.forEach((a, j) => {
      const anchor = new Object3D();
      anchor.name = `slot-${tier * 4 + j}`;
      anchor.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      front.add(anchor);
      slots.push(anchor);
    });
  });
  // Order as in the design: bottom tier first, each tier left to right (seen from the viewer).

  const starAnchor = new Object3D();
  starAnchor.name = 'star-anchor';
  starAnchor.position.set(0, TIERS[3].apex + 0.06, 0);
  group.add(starAnchor);

  // Hit volumes, a little fuller than the cones so taps near an edge count.
  const hitMaterial = new MeshBasicMaterial({ visible: false });
  const bodyH = TOP_ZONE_Y - 0.05;
  const hitBody = new Mesh(new CylinderGeometry(0.42, 0.98, bodyH, 10), hitMaterial);
  hitBody.position.y = 0.05 + bodyH / 2;
  hitBody.name = 'hit-body';
  const topH = TREE_HEIGHT + 0.15 - TOP_ZONE_Y;
  const hitTop = new Mesh(new CylinderGeometry(0.2, 0.5, topH, 10), hitMaterial);
  hitTop.position.y = TOP_ZONE_Y + topH / 2;
  hitTop.name = 'hit-top';
  group.add(hitBody, hitTop);

  // Light strings: bulbs on a gentle spiral over the front of each tier.
  const bulbs: Mesh[] = [];
  const glows: Sprite[] = [];
  const bulbGeo = new IcosahedronGeometry(0.025, 0);
  const glowMaterial = new SpriteMaterial({
    map: glowTexture(),
    color: P.candleGold,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  TIERS.forEach((t, tier) => {
    const n = tier === 3 ? 4 : 7;
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1);
      const a = -1.25 + u * 2.5;
      const y = t.rim + 0.18 + (t.apex - t.rim) * 0.18 * (1 - Math.cos(u * Math.PI)) * 0.5;
      const r = (t.radius * (t.apex - y)) / (t.apex - t.rim) + 0.03;
      const bulb = new Mesh(bulbGeo, flat(P.bulbOff));
      bulb.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      front.add(bulb);
      bulbs.push(bulb);
      const glow = new Sprite(glowMaterial.clone()); // own opacity, for the twinkle
      glow.scale.setScalar(0.16);
      glow.position.copy(bulb.position);
      glow.visible = false;
      front.add(glow);
      glows.push(glow);
    }
  });
  const warm = new PointLight(P.candleGold, 0, 3.2, 1.6);
  warm.position.set(0, 1.3, 0.6);
  front.add(warm);

  let on = false;
  return {
    group,
    slots,
    starAnchor,
    hitBody,
    hitTop,
    lightsOn(): void {
      if (on) return;
      on = true;
      const lit = unlit(P.goldPale);
      bulbs.forEach((b) => (b.material = lit));
      glows.forEach((g) => (g.visible = true));
      warm.intensity = 2.4;
    },
    update(elapsed: number): void {
      if (!on || reducedMotion) return;
      glows.forEach((g, i) => {
        g.material.opacity = 0.75 + 0.25 * Math.sin(elapsed * 2.2 + i * 1.7);
      });
    },
  };
}

/** World position of an anchor. */
export function worldOf(anchor: Object3D): Vector3 {
  return anchor.getWorldPosition(new Vector3());
}

/** A soft round glow for the bulbs (radial gradient on a small canvas). */
export function glowTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(c);
}
