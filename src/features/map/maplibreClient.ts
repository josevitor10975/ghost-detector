import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

let workerConfigured = false;

export function isWebGLSupported(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  if (
    typeof window.WebGL2RenderingContext === 'undefined' &&
    typeof window.WebGLRenderingContext === 'undefined'
  ) {
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    const context =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    return Boolean(context);
  } catch {
    return false;
  }
}

export async function loadMapLibre() {
  const maplibregl = await import('maplibre-gl');

  if (!workerConfigured && typeof maplibregl.setWorkerUrl === 'function' && workerUrl) {
    maplibregl.setWorkerUrl(workerUrl);
    workerConfigured = true;
  }

  return maplibregl;
}
