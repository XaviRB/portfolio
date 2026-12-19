/**
 * Fullscreen quad vertex shader.
 *
 * Renders two triangles that together fill the entire canvas.
 * The fragment shader then runs once per pixel on that surface.
 * This is the standard WebGL pattern for full-canvas effects like fractals.
 */
export const fullVertexShader = `
attribute vec4 position;

void main() {
  gl_Position = position;
}
`;

/**
 * Two triangles covering the full clip space [-1, 1].
 * Passed to twgl.createBufferInfoFromArrays to create the geometry.
 */
export const fullscreenVertexArray = {
  position: {
    data: [-1, -1, 0, 1, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, 1, 0],
    numComponents: 3,
  },
};
