/**
 * True when the browser can create a WebGL context (WebGL 2, else WebGL 1).
 * Any failure counts as "no WebGL", so the game falls back to the 2D letter path.
 */
export function isWebGLAvailable(doc: Document = document): boolean {
  try {
    const canvas = doc.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
