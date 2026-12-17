import {
  BufferGeometry,
  Color,
  ColorRepresentation,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { vertexColored } from '../materials';

/**
 * Collects many small coloured primitives (facades, windows, cobbles) into one
 * vertex-coloured mesh, so a street is a handful of draw calls, not hundreds.
 */
export class Batch {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly matrix = new Matrix4();
  private readonly normalMatrix = new Matrix4();
  private readonly v = new Vector3();

  /** Adds `geo` (disposed afterwards) placed at x, y, z with an optional rotation and scale. */
  add(
    geo: BufferGeometry,
    color: ColorRepresentation,
    x = 0,
    y = 0,
    z = 0,
    rotation: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1],
  ): this {
    this.matrix.compose(
      new Vector3(x, y, z),
      new Quaternion().setFromEuler(new Euler(...rotation)),
      new Vector3(...scale),
    );
    return this.addWith(geo, color, this.matrix);
  }

  /** Adds `geo` (disposed afterwards) transformed by `matrix`. */
  addWith(geo: BufferGeometry, color: ColorRepresentation, matrix: Matrix4): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pos = g.getAttribute('position');
    g.computeVertexNormals();
    const nor = g.getAttribute('normal');
    const c = new Color(color);
    this.normalMatrix.copy(matrix).invert().transpose();
    for (let i = 0; i < pos.count; i++) {
      this.v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      this.positions.push(this.v.x, this.v.y, this.v.z);
      this.v.fromBufferAttribute(nor, i).transformDirection(this.normalMatrix);
      this.normals.push(this.v.x, this.v.y, this.v.z);
      this.colors.push(c.r, c.g, c.b);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }

  get empty(): boolean {
    return this.positions.length === 0;
  }

  geometry(): BufferGeometry {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    geo.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    return geo;
  }

  /** A flat-shaded mesh lit by the scene lights. */
  lit(): Mesh {
    const material = vertexColored();
    // Hand-built prisms don't all share one winding: draw both faces.
    material.side = DoubleSide;
    return new Mesh(this.geometry(), material);
  }

  /** An unlit mesh (lit windows, glass, silhouettes); `fog: false` keeps far shapes crisp. */
  unlit(fog = true): Mesh {
    return new Mesh(this.geometry(), new MeshBasicMaterial({ vertexColors: true, fog }));
  }
}
