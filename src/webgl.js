// Can this browser draw the 3D world? `make` builds the probe canvas, so tests can pass a fake one.
export function webglSupported(make = () => document.createElement("canvas")) {
  try {
    const canvas = make();
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl) return false;
    gl.getExtension?.("WEBGL_lose_context")?.loseContext();   // free the probe context; browsers cap live contexts
    return true;
  } catch {
    return false;
  }
}

// three.js throws "Error creating WebGL context." when the GPU or driver refuses one.
export const isWebglError = (error) => /webgl/i.test(String(error?.message ?? error ?? ""));
