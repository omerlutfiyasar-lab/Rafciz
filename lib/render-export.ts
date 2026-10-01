import {Vector2, PerspectiveCamera, type WebGLRenderer, type Scene, type OrthographicCamera} from "three";

export async function renderThreePng(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera | OrthographicCamera,
  width: number,
  height: number,
): Promise<Blob> {
  const oldSize = renderer.getSize(new Vector2());
  const oldRatio = renderer.getPixelRatio();
  const oldAspect = camera instanceof PerspectiveCamera ? camera.aspect : null;
  const output = document.createElement("canvas");
  output.width = width;
  output.height = height;
  const ctx = output.getContext("2d");
  if (!ctx) throw Error("Görsel tuvali oluşturulamadı.");
  try {
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    if(camera instanceof PerspectiveCamera)camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 0, 0, width, height);
  } finally {
    renderer.setPixelRatio(oldRatio);
    renderer.setSize(oldSize.x, oldSize.y, false);
    if(camera instanceof PerspectiveCamera&&oldAspect!==null)camera.aspect = oldAspect;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  return new Promise<Blob>((resolve, reject) =>
    output.toBlob(blob => blob ? resolve(blob) : reject(Error("PNG oluşturulamadı.")), "image/png"),
  );
}

export function downloadPng(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
