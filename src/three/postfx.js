import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { state, ctx } from '../state/appState.js';

/**
 * Lazily initializes GPU post-processing (GTAO + UnrealBloom + OutputPass)
 * with graceful fallback on software WebGL renderers.
 */
export function ensurePostProcessing() {
  if (ctx.composer) return true;
  if (!ctx.renderer || !ctx.scene || !ctx.camera) return false;
  try {
    const gl = ctx.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuName = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(gpuName)) {
      state.postFxOn = false;
      ctx.postFxSupported = false;
      const cb = document.getElementById('chk-postfx');
      if (cb) cb.checked = false;
      return false;
    }

    ctx.composer = new EffectComposer(ctx.renderer);
    ctx.composer.addPass(new RenderPass(ctx.scene, ctx.camera));

    ctx.gtaoPass = new GTAOPass(ctx.scene, ctx.camera, window.innerWidth, window.innerHeight);
    ctx.gtaoPass.output = GTAOPass.OUTPUT.Default;
    ctx.gtaoPass.updateGtaoMaterial({ radius: 16.0, distanceExponent: 1.7, thickness: 10.0, scale: 1.0, samples: 8 });
    ctx.composer.addPass(ctx.gtaoPass);

    ctx.bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.16, 0.36, 0.90);
    ctx.composer.addPass(ctx.bloomPass);
    ctx.composer.addPass(new OutputPass());
    ctx.postFxSupported = true;
    return true;
  } catch (err) {
    console.warn('Post-processing fallback to direct WebGL render:', err);
    ctx.composer = null;
    ctx.postFxSupported = false;
    state.postFxOn = false;
    return false;
  }
}
