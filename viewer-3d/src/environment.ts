import { EquirectangularReflectionMapping, PMREMGenerator, type Texture, type WebGLRenderer } from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

const envCache = new Map<string, Promise<Texture>>();

function loadEquirectTexture(url: string): Promise<Texture> {
  const lower = url.toLowerCase();
  if (lower.endsWith(".exr")) {
    const loader = new EXRLoader();
    return loader.loadAsync(url);
  }

  const loader = new RGBELoader();
  return loader.loadAsync(url);
}

export async function loadEnvironmentMap(renderer: WebGLRenderer, url: string): Promise<Texture> {
  if (envCache.has(url)) {
    return envCache.get(url)!;
  }

  const promise = (async () => {
    const equirect = await loadEquirectTexture(url);
    equirect.mapping = EquirectangularReflectionMapping;

    const pmrem = new PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envTexture = pmrem.fromEquirectangular(equirect).texture;
    equirect.dispose();
    pmrem.dispose();
    return envTexture;
  })().catch((error) => {
    envCache.delete(url);
    throw error;
  });

  envCache.set(url, promise);
  return promise;
}
