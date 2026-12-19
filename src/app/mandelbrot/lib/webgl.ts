/**
 * Frees a linked program and the shaders attached to it.
 *
 * twgl.createProgramInfo compiles fresh vertex and fragment shaders for every
 * program and only deletes them when linking fails, so deleting just the program
 * would still leave both shader objects behind on every recompile.
 */
export const deleteProgramAndShaders = (
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  program: WebGLProgram,
): void => {
  for (const shader of gl.getAttachedShaders(program) ?? []) gl.deleteShader(shader);
  gl.deleteProgram(program);
};
