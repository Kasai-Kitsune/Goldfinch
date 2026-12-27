// Render-cost probe: draw calls, mesh counts, shadow casters, lights per level.
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low');
  await sleep(1600);
  await page.click('#load-enter').catch(() => {});
  await sleep(600);
  return await ev(() => {
    const g = window.__game; const rows = [];
    for (const id of g.levelOrder) {
      g.debugStart(id, 2); g.testNoAI = true;
      for (let i = 0; i < 4; i++) g.frame(0.05);
      const w = g.world; const info = g.renderer.info;
      info.autoReset = false; info.reset();
      g.renderer.render(g.scene, g.camera);
      info.autoReset = true;
      let meshes = 0, cast = 0, lights = 0, smallCast = 0, boxDirect = 0;
      const mats = new Map();
      w.root.traverse((o) => {
        if (o.isMesh) {
          meshes++;
          if (o.castShadow) {
            cast++;
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            const b = o.geometry.boundingBox; const d = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z);
            if (d < 0.9) smallCast++;
          }
          if (o.parent === w.root && o.geometry.type === 'BoxGeometry' && o.visible) { boxDirect++; mats.set(o.material, (mats.get(o.material) || 0) + 1); }
        } else if (o.isLight) lights++;
      });
      rows.push({ id, calls: info.render.calls, tris: info.render.triangles, meshes, cast, smallCast, lights, boxDirect, boxMatGroups: mats.size, quality: g.settings.quality });
    }
    g.phase = 'menu'; g.ui.showMenu('main');
    return rows;
  });
};
