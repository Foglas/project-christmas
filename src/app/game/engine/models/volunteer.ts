import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh } from 'three';
import { NPC_PALETTE as K, SCENE_PALETTE as P, flat } from '../materials';
import { Lantern, buildLantern } from './lantern';

export interface Volunteer {
  /** Feet at y = 0, facing +Z. */
  readonly group: Group;
  readonly lantern: Lantern;
}

/**
 * A generic chapel volunteer (not a real person): a simple low-poly figure in a dark
 * coat and a red beanie, holding a lit lantern out towards her.
 */
export function buildVolunteer(reducedMotion: boolean): Volunteer {
  const group = new Group();
  group.name = 'volunteer';
  const part = (m: Mesh, x: number, y: number, z: number) => {
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  for (const s of [-1, 1]) {
    part(new Mesh(new CylinderGeometry(0.07, 0.06, 0.8, 6), flat(K.jeans)), s * 0.09, 0.4, 0);
  }
  part(new Mesh(new CylinderGeometry(0.2, 0.25, 0.85, 8), flat(P.coatDark)), 0, 1.2, 0).scale.z =
    0.7;
  part(new Mesh(new IcosahedronGeometry(0.12, 1), flat(K.skin)), 0, 1.76, 0);
  part(new Mesh(new CylinderGeometry(0.1, 0.125, 0.11, 8), flat(P.berryRed)), 0, 1.86, 0);
  part(new Mesh(new IcosahedronGeometry(0.04, 0), flat(P.snow)), 0, 1.95, 0);
  part(
    new Mesh(new CylinderGeometry(0.05, 0.045, 0.3, 6), flat(P.coatDark)),
    -0.24,
    1.25,
    0,
  ).rotation.z = -0.15;
  const arm = part(new Mesh(new BoxGeometry(0.1, 0.1, 0.45), flat(P.coatDark)), 0.22, 1.35, 0.2);
  arm.rotation.x = 0.35;
  const lantern = buildLantern({ reducedMotion, lit: true });
  lantern.group.scale.setScalar(1.4);
  lantern.group.position.set(0.22, 1.27, 0.43);
  group.add(lantern.group);
  return { group, lantern };
}
