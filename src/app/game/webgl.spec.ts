import { isWebGLAvailable } from './webgl';

function docWith(getContext: (type: string) => unknown): Document {
  return {
    createElement: () => ({ getContext }),
  } as unknown as Document;
}

describe('isWebGLAvailable', () => {
  it('is true when WebGL 2 is available, and releases the probe context', () => {
    const loseContext = vi.fn();
    const gl = { getExtension: () => ({ loseContext }) };
    expect(isWebGLAvailable(docWith((t) => (t === 'webgl2' ? gl : null)))).toBe(true);
    expect(loseContext).toHaveBeenCalled();
  });

  it('falls back to WebGL 1', () => {
    const gl = { getExtension: () => null };
    expect(isWebGLAvailable(docWith((t) => (t === 'webgl' ? gl : null)))).toBe(true);
  });

  it('is false when no context can be created', () => {
    expect(isWebGLAvailable(docWith(() => null))).toBe(false);
  });

  it('is false when getContext throws', () => {
    expect(
      isWebGLAvailable(
        docWith(() => {
          throw new Error('blocked');
        }),
      ),
    ).toBe(false);
  });

  it('is false in jsdom (no WebGL)', () => {
    expect(isWebGLAvailable()).toBe(false);
  });
});
