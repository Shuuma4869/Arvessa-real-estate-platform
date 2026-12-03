/**
 * Count draw batches targeting consecutive draw framebuffers in one WebGL2 frame.
 * Resolve/blit and PMREM setup are outside this measurement. Restore methods before
 * returning so camera interaction and the FPS benchmark carry no instrumentation.
 */
export function profileFrame(gl: WebGL2RenderingContext, render: () => void) {
  const bind = gl.bindFramebuffer;
  const arrays = gl.drawArrays;
  const arraysInstanced = gl.drawArraysInstanced;
  const elements = gl.drawElements;
  const elementsInstanced = gl.drawElementsInstanced;
  let target = gl.getParameter(
    gl.DRAW_FRAMEBUFFER_BINDING,
  ) as WebGLFramebuffer | null;
  let previous: WebGLFramebuffer | null | undefined;
  let passes = 0;
  let draws = 0;
  function draw() {
    draws++;
    if (target !== previous) {
      passes++;
      previous = target;
    }
  }
  try {
    gl.bindFramebuffer = (binding, framebuffer) => {
      if (binding !== gl.READ_FRAMEBUFFER) target = framebuffer;
      bind.call(gl, binding, framebuffer);
    };
    gl.drawArrays = (...args) => {
      draw();
      arrays.call(gl, ...args);
    };
    gl.drawElements = (...args) => {
      draw();
      elements.call(gl, ...args);
    };
    gl.drawArraysInstanced = (...args) => {
      draw();
      arraysInstanced.call(gl, ...args);
    };
    gl.drawElementsInstanced = (...args) => {
      draw();
      elementsInstanced.call(gl, ...args);
    };
    render();
    return { passes, draws };
  } finally {
    gl.bindFramebuffer = bind;
    gl.drawArrays = arrays;
    gl.drawElements = elements;
    gl.drawArraysInstanced = arraysInstanced;
    gl.drawElementsInstanced = elementsInstanced;
  }
}
