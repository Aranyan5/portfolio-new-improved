import { useMemo, useRef, useState } from 'react';
import { ANIMATION_PRESETS, MATERIALS, OBJECT_LIBRARY, SECTION_IDS, TEMPLATES_3D, type Template3D } from '../lib/templates';
import { uploadFile } from '../lib/api';

type AnyObj = Record<string, any>;
const inp = 'input w-full px-3 py-2 text-sm';
const btn = 'btn-ghost px-3.5 py-2 text-[13px] font-semibold';
const primary = 'btn-primary px-4 py-2 text-[13px] font-semibold';

export function TemplatePreview({ t, large, rot = { x: 8, y: -14 }, zoom = 1, playing = true, material }: {
  t: Template3D; large?: boolean; rot?: { x: number; y: number }; zoom?: number; playing?: boolean; material?: string;
}) {
  const mat = material || t.material;
  return (
    <div className={`tpl-preview ${large ? 'tpl-preview-large' : ''} tpl-${t.id}`} aria-hidden
      style={{ '--tpl-a': t.accent, '--tpl-b': t.accent2 } as React.CSSProperties}>
      <span className="tpl-grid" />
      <div className="tpl-stage" style={{ transform: `perspective(900px) rotateX(${rot.x}deg) rotateY(${rot.y}deg) scale(${zoom})` }}>
        {t.shapes.map((s, i) => (
          <span key={i} className={`tpl-shape tpl-shape-${s} tpl-mat-${mat} ${playing ? 'tpl-anim' : ''}`}
            style={{ animationDelay: `${i * 0.35}s` }}>{s === 'type' ? 'Aa' : s === 'particles' ? '✦ ✦ ✦' : ''}</span>
        ))}
        <span className="tpl-floor" />
      </div>
      {t.previewImage && <img src={t.previewImage} alt="" className="tpl-preview-img" />}
    </div>
  );
}

export default function TemplateLibrary({ theme, setTheme, notify, openPicker }: {
  theme: AnyObj; setTheme: (patch: AnyObj) => void; notify: (m: string) => void;
  openPicker: (title: string, cb: (url: string) => void, kind?: string) => void;
}) {
  const lib: AnyObj = theme.templateLibrary || {};
  const favourites: string[] = lib.favourites || [];
  const recent: string[] = lib.recent || [];
  const custom: Template3D[] = lib.custom || [];
  const assignments: AnyObj = lib.sectionAssignments || {};
  const perf: AnyObj = lib.performance || { quality: 'auto', particleMax: 600, textureRes: 1024, shadowQuality: 'medium', fpsCap: 60, pauseInactive: true };
  const materialCfg: AnyObj = lib.material || { type: 'chrome', roughness: 0.25, metallicness: 0.9, transparency: 0.15, reflectivity: 0.8, opacity: 1, color: '#B6C2CE', texture: 'none', shadow: 0.4 };
  const objects: AnyObj[] = lib.objects || [];
  const anim: AnyObj = lib.animation || { preset: 'float', duration: 1, speed: 1, direction: 'normal', delay: 0, easing: 'ease-out' };
  const setLib = (patch: AnyObj) => setTheme({ templateLibrary: { ...lib, ...patch } });

  const [search, setSearch] = useState(''); const [cat, setCat] = useState('All');
  const [tab, setTab] = useState<'all' | 'favourites' | 'recent' | 'mine'>('all');
  const [sort, setSort] = useState('name'); const [selected, setSelected] = useState<Template3D | null>(null);
  const [section, setSection] = useState('hero'); const [mode, setMode] = useState('visual-only');
  const [rot, setRot] = useState({ x: 8, y: -14 }); const [zoom, setZoom] = useState(1);
  const [playing, setPlaying] = useState(true); const [device, setDevice] = useState('desktop');
  const [persp, setPersp] = useState(900); const drag = useRef<{ x: number; y: number } | null>(null);
  const [history, setHistory] = useState<AnyObj[]>([]); const [future, setFuture] = useState<AnyObj[]>([]);
  const [customName, setCustomName] = useState(''); const [customDesc, setCustomDesc] = useState('');
  const [glbUrl, setGlbUrl] = useState('');

  const all = useMemo(() => [...TEMPLATES_3D, ...custom], [custom]);
  const visible = all
    .filter((t) => tab === 'all' ? true : tab === 'favourites' ? favourites.includes(t.id)
      : tab === 'recent' ? recent.includes(t.id) : !t.builtin)
    .filter((t) => cat === 'All' || t.category === cat)
    .filter((t) => `${t.name} ${t.desc} ${t.category}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name)
      : sort === 'category' ? a.category.localeCompare(b.category)
      : recent.indexOf(a.id) - recent.indexOf(b.id));

  const snapshot = () => { setHistory((h) => [...h.slice(-19), structuredClone(lib)]); setFuture([]); };
  const undo = () => { const prev = history[history.length - 1]; if (!prev) return; setFuture((f) => [structuredClone(lib), ...f]); setHistory(history.slice(0, -1)); setTheme({ templateLibrary: prev }); };
  const redo = () => { const next = future[0]; if (!next) return; setHistory((h) => [...h, structuredClone(lib)]); setFuture(future.slice(1)); setTheme({ templateLibrary: next }); };

  const apply = (t: Template3D) => {
    snapshot();
    setLib({
      sectionAssignments: { ...assignments, [section]: { templateId: t.id, mode, material: materialCfg.type, animation: anim.preset } },
      recent: [t.id, ...recent.filter((r) => r !== t.id)].slice(0, 8),
      activeTemplate: t.id,
    });
    if (mode === 'replace-scene') {
      const scene = theme.scene3d || {};
      setTheme({
        templateLibrary: { ...lib, sectionAssignments: { ...assignments, [section]: { templateId: t.id, mode, material: materialCfg.type, animation: anim.preset } }, recent: [t.id, ...recent.filter((r: string) => r !== t.id)].slice(0, 8), activeTemplate: t.id },
        scene3d: { ...scene, enabled: true },
      });
    }
    notify(`“${t.name}” applied to ${section} in the draft — preview, then publish. Content preserved.`);
  };

  const saveCustom = () => {
    if (!customName.trim()) { notify('Give your template a name first.'); return; }
    const base = selected || TEMPLATES_3D[0];
    const tpl: Template3D = { ...base, id: `custom-${Date.now().toString(36)}`, name: customName.trim(),
      desc: customDesc.trim() || base.desc, builtin: false,
      config: { material: materialCfg, animation: anim, objects, performance: perf } };
    snapshot(); setLib({ custom: [...custom, tpl] }); setCustomName(''); setCustomDesc('');
    notify(`Template “${tpl.name}” saved to My Templates (draft).`);
  };
  const exportJson = (t: Template3D) => {
    const blob = new Blob([JSON.stringify(t, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `${t.id}.template.json`; a.click(); URL.revokeObjectURL(a.href);
  };
  const importJson = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as Template3D;
      if (!data.name || !data.category || !Array.isArray(data.shapes)) throw new Error('bad');
      const tpl = { ...data, id: `custom-${Date.now().toString(36)}`, builtin: false };
      snapshot(); setLib({ custom: [...custom, tpl] }); notify(`Imported “${tpl.name}”.`);
    } catch { notify('Import failed — not a valid template JSON.'); }
  };
  const addObject = (type: string, url = '') => {
    snapshot();
    setLib({ objects: [...objects, { id: `obj-${Date.now().toString(36)}`, name: type === 'glb' ? 'Custom model' : type,
      type, url, material: materialCfg.type, color: materialCfg.color, scale: 1, rotation: 0, x: 0, y: 0, z: 0, group: 'Default' }] });
  };
  const setObject = (i: number, patch: AnyObj) => setLib({ objects: objects.map((o, j) => j === i ? { ...o, ...patch } : o) });
  const moveObject = (i: number, dir: number) => {
    const next = [...objects]; const j = i + dir; if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]]; snapshot(); setLib({ objects: next });
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">3D Template Library</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
          Pick a 3D design template, preview it live, customise materials/objects/animation,
          assign it to a section, then publish. Built-in templates never rotate in the background
          unless you apply one in “Replace scene” mode. Content is always preserved.
        </p>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-center gap-3">
          <input className={`${inp} max-w-xs`} placeholder="Search templates…" value={search}
            onChange={(e) => setSearch(e.target.value)} aria-label="Search templates" />
          <select className={inp + ' w-auto'} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
            <option>All</option>{[...new Set(all.map((t) => t.category))].map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className={inp + ' w-auto'} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="name">Sort: Name</option><option value="category">Sort: Category</option><option value="recent">Sort: Recent</option>
          </select>
          {(['all', 'favourites', 'recent', 'mine'] as const).map((t) => (
            <button key={t} type="button" className={tab === t ? primary : btn} onClick={() => setTab(t)}>
              {t === 'all' ? 'All' : t === 'favourites' ? '★ Favourites' : t === 'recent' ? 'Recent' : 'My Templates'}
            </button>
          ))}
          <span className="ml-auto flex gap-2">
            <button type="button" className={btn} disabled={!history.length} onClick={undo}>Undo</button>
            <button type="button" className={btn} disabled={!future.length} onClick={redo}>Redo</button>
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm">Apply to section
            <select className={`${inp} mt-1`} value={section} onChange={(e) => setSection(e.target.value)}>
              {SECTION_IDS.map((s) => <option key={s} value={s}>{s}{assignments[s] ? ` (now: ${assignments[s].templateId})` : ''}</option>)}
            </select></label>
          <label className="text-sm">Mode
            <select className={`${inp} mt-1`} value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="visual-only">Visual layer only (recommended)</option>
              <option value="replace-scene">Replace 3D scene (animated)</option>
            </select></label>
          <p className="text-[13px]" style={{ color: 'var(--muted)' }}>
            Current on {section}: {assignments[section]?.templateId || 'none'} · Draft saves automatically; publish to go live.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((t) => (
          <article key={t.id} className="card overflow-hidden">
            <TemplatePreview t={t} material={materialCfg.type} />
            <div className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: 'var(--muted)' }}>
                {t.category} · {t.builtin ? 'Built-in' : 'Mine'} · {t.devices}</p>
              <h2 className="font-heading mt-1 text-xl font-bold">{t.name}</h2>
              <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>{t.desc}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={primary} onClick={() => apply(t)}>Apply</button>
                <button type="button" className={btn} onClick={() => { setSelected(t); setRot({ x: 8, y: -14 }); setZoom(1); }}>Preview</button>
                <button type="button" className={btn} onClick={() => { setSelected(t); notify('Customise materials, objects and animation below, then Apply.'); }}>Customise</button>
                <button type="button" className={btn} aria-pressed={favourites.includes(t.id)}
                  onClick={() => setLib({ favourites: favourites.includes(t.id) ? favourites.filter((f) => f !== t.id) : [...favourites, t.id] })}>
                  {favourites.includes(t.id) ? '★ Favourited' : '☆ Favourite'}</button>
                <button type="button" className={btn} onClick={() => {
                  const next = { ...assignments }; delete next[section]; snapshot(); setLib({ sectionAssignments: next });
                  notify(`Template removed from ${section} (reset).`); }}>Reset section</button>
                {!t.builtin && <>
                  <button type="button" className={btn} onClick={() => { snapshot(); setLib({ custom: [...custom, { ...t, id: `custom-${Date.now().toString(36)}`, name: `${t.name} copy` }] }); }}>Duplicate</button>
                  <button type="button" className={btn} onClick={() => exportJson(t)}>Export JSON</button>
                  <button type="button" className={btn} onClick={() => { snapshot(); setLib({ custom: custom.filter((c) => c.id !== t.id) }); }}>Delete</button>
                </>}
              </div>
            </div>
          </article>
        ))}
        {!visible.length && <p className="text-sm" style={{ color: 'var(--muted)' }}>No templates match — clear search or save a custom template below.</p>}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-heading text-xl font-bold">Materials</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {MATERIALS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={materialCfg.type === id}
                className={`tpl-swatch tpl-mat-${id} ${materialCfg.type === id ? 'is-active' : ''}`}
                onClick={() => setLib({ material: { ...materialCfg, type: id } })}>{label}</button>
            ))}
          </div>
          {([['roughness', 'Roughness'], ['metallicness', 'Metallicness'], ['transparency', 'Transparency'],
            ['reflectivity', 'Reflectivity'], ['opacity', 'Opacity'], ['shadow', 'Shadow']] as const).map(([k, label]) => (
            <label key={k} className="mt-3 block text-sm">{label}: {Number(materialCfg[k] ?? 0).toFixed(2)}
              <input type="range" min={0} max={1} step={0.05} className="w-full" value={Number(materialCfg[k] ?? 0)}
                onChange={(e) => setLib({ material: { ...materialCfg, [k]: Number(e.target.value) } })} /></label>
          ))}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-sm">Colour<input type="color" className="mt-1 block h-10 w-full" value={String(materialCfg.color || '#B6C2CE')}
              onChange={(e) => setLib({ material: { ...materialCfg, color: e.target.value } })} /></label>
            <label className="text-sm">Texture<select className={`${inp} mt-1`} value={String(materialCfg.texture || 'none')}
              onChange={(e) => setLib({ material: { ...materialCfg, texture: e.target.value } })}>
              {['none', 'brushed', 'grain', 'grid', 'marble', 'fabric'].map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-heading text-xl font-bold">Animation presets</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {ANIMATION_PRESETS.map((a) => (
              <button key={a} type="button" className={anim.preset === a ? primary : btn}
                onClick={() => setLib({ animation: { ...anim, preset: a } })}>{a}</button>
            ))}
          </div>
          {([['duration', 'Duration (s)', 0.1, 5], ['speed', 'Speed', 0.1, 3], ['delay', 'Delay (s)', 0, 3]] as const).map(([k, label, min, max]) => (
            <label key={k} className="mt-3 block text-sm">{label}: {Number(anim[k] ?? 1)}
              <input type="range" min={min} max={max} step={0.1} className="w-full" value={Number(anim[k] ?? 1)}
                onChange={(e) => setLib({ animation: { ...anim, [k]: Number(e.target.value) } })} /></label>
          ))}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-sm">Direction<select className={`${inp} mt-1`} value={String(anim.direction || 'normal')}
              onChange={(e) => setLib({ animation: { ...anim, direction: e.target.value } })}>
              {['normal', 'reverse', 'alternate'].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="text-sm">Easing<select className={`${inp} mt-1`} value={String(anim.easing || 'ease-out')}
              onChange={(e) => setLib({ animation: { ...anim, easing: e.target.value } })}>
              {['ease', 'ease-out', 'ease-in', 'ease-in-out', 'linear', 'spring'].map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>
          <h3 className="font-heading mt-6 text-lg font-bold">Performance</h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-sm">Quality<select className={`${inp} mt-1`} value={String(perf.quality || 'auto')}
              onChange={(e) => setLib({ performance: { ...perf, quality: e.target.value } })}>
              {['auto', 'low', 'balanced', 'high', 'ultra'].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="text-sm">Shadow quality<select className={`${inp} mt-1`} value={String(perf.shadowQuality || 'medium')}
              onChange={(e) => setLib({ performance: { ...perf, shadowQuality: e.target.value } })}>
              {['off', 'low', 'medium', 'high'].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="text-sm">Max particles<input type="number" className={`${inp} mt-1`} min={0} max={3000} value={Number(perf.particleMax ?? 600)}
              onChange={(e) => setLib({ performance: { ...perf, particleMax: Number(e.target.value) } })} /></label>
            <label className="text-sm">FPS cap<input type="number" className={`${inp} mt-1`} min={10} max={120} value={Number(perf.fpsCap ?? 60)}
              onChange={(e) => setLib({ performance: { ...perf, fpsCap: Number(e.target.value) } })} /></label>
            <label className="text-sm">Texture resolution<select className={`${inp} mt-1`} value={Number(perf.textureRes ?? 1024)}
              onChange={(e) => setLib({ performance: { ...perf, textureRes: Number(e.target.value) } })}>
              {[256, 512, 1024, 2048].map((x) => <option key={x} value={x}>{x}px</option>)}</select></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={perf.pauseInactive !== false}
              onChange={(e) => setLib({ performance: { ...perf, pauseInactive: e.target.checked } })} /> Pause when inactive / reduced motion</label>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-heading text-xl font-bold">Object library & scene builder layers</h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>Add objects, reorder layers (drag buttons), rename, group, resize, move, rotate and set material. Scene background/camera/lighting live in 3D Studio.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {OBJECT_LIBRARY.filter(([id]) => id !== 'glb').map(([id, label]) => (
            <button key={id} type="button" className={btn} onClick={() => addObject(id)}>+ {label}</button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm">Custom GLB/GLTF URL<input className={`${inp} mt-1 w-72`} value={glbUrl}
            placeholder="https://…/model.glb or uploaded file" onChange={(e) => setGlbUrl(e.target.value)} /></label>
          <button type="button" className={btn} disabled={!glbUrl} onClick={() => { addObject('glb', glbUrl); setGlbUrl(''); }}>Add model</button>
          <label className={`${btn} cursor-pointer`}>Upload GLB/GLTF
            <input type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" className="hidden"
              onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
                if (f.size > 4 * 1024 * 1024) { notify('Model too large — max 4 MB.'); return; }
                try { const u = await uploadFile(f, 'models'); addObject('glb', u); notify('Model uploaded and added.'); }
                catch { notify('Model upload failed — use a valid .glb/.gltf under 4 MB.'); } }} /></label>
          <button type="button" className={btn} onClick={() => openPicker('Choose 3D model', (u) => addObject('glb', u), 'model')}>File Manager</button>
          <button type="button" className={btn} onClick={() => { snapshot(); setLib({ objects: [] }); }}>Reset objects</button>
        </div>
        <div className="mt-5 space-y-3">
          {objects.map((o, i) => (
            <div key={o.id || i} className="grid gap-3 rounded-xl border p-3 md:grid-cols-[auto_1fr_auto]" style={{ borderColor: 'var(--border)' }}>
              <span className="flex gap-1">
                <button type="button" className={btn} aria-label="Move layer up" onClick={() => moveObject(i, -1)}>↑</button>
                <button type="button" className={btn} aria-label="Move layer down" onClick={() => moveObject(i, 1)}>↓</button>
              </span>
              <span className="grid gap-2 sm:grid-cols-3">
                <input className={inp} value={String(o.name || o.type)} aria-label="Object name" onChange={(e) => setObject(i, { name: e.target.value })} />
                <input className={inp} value={String(o.group || 'Default')} aria-label="Group" onChange={(e) => setObject(i, { group: e.target.value })} />
                <select className={inp} value={String(o.material || 'chrome')} aria-label="Material" onChange={(e) => setObject(i, { material: e.target.value })}>
                  {MATERIALS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
                {([['scale', 'Size', 0.1, 4], ['rotation', 'Rotate', -180, 180], ['x', 'Move X', -10, 10], ['y', 'Move Y', -10, 10], ['z', 'Depth Z', -10, 10]] as const).map(([k, label, min, max]) => (
                  <label key={k} className="text-xs">{label}<input type="range" className="w-full" min={min} max={max} step={0.1}
                    value={Number(o[k] ?? (k === 'scale' ? 1 : 0))} onChange={(e) => setObject(i, { [k]: Number(e.target.value) })} /></label>
                ))}
                {o.url && <span className="truncate text-xs" style={{ color: 'var(--muted)' }}>{String(o.url)}</span>}
              </span>
              <span className="flex gap-2">
                <button type="button" className={btn} onClick={() => { snapshot(); setLib({ objects: [...objects, { ...o, id: `obj-${Date.now().toString(36)}`, name: `${o.name || o.type} copy` }] }); }}>Duplicate</button>
                <button type="button" className={btn} onClick={() => { snapshot(); setLib({ objects: objects.filter((_, j) => j !== i) }); }}>Remove</button>
              </span>
            </div>
          ))}
          {!objects.length && <p className="text-sm" style={{ color: 'var(--muted)' }}>No objects yet — add one above.</p>}
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-heading text-xl font-bold">My custom templates</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <input className={inp} placeholder="Template name" value={customName} onChange={(e) => setCustomName(e.target.value)} />
          <input className={inp} placeholder="Description" value={customDesc} onChange={(e) => setCustomDesc(e.target.value)} />
          <span className="flex gap-2">
            <button type="button" className={primary} onClick={saveCustom}>Save current as template</button>
            <label className={`${btn} cursor-pointer`}>Import JSON
              <input type="file" accept="application/json,.json" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importJson(f); }} /></label>
          </span>
        </div>
        <p className="mt-2 text-[13px]" style={{ color: 'var(--muted)' }}>Saves current material, animation, objects and performance settings. Preview image can be set from File Manager on the saved template card in a later edit; built-in vs mine is labelled on every card.</p>
      </div>

      {selected && (
        <div className="tpl-modal" role="dialog" aria-modal="true" aria-label={`${selected.name} preview`}>
          <div className={`tpl-modal-card ${device === 'mobile' ? 'tpl-device-mobile' : device === 'tablet' ? 'tpl-device-tablet' : ''}`}>
            <div className="flex flex-wrap items-center gap-2 p-4">
              <h2 className="font-heading mr-auto text-xl font-bold">{selected.name}</h2>
              {(['desktop', 'tablet', 'mobile'] as const).map((d) => (
                <button key={d} type="button" className={device === d ? primary : btn} onClick={() => setDevice(d)}>{d}</button>
              ))}
              <button type="button" className={btn} onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
              <button type="button" className={btn} onClick={() => { setRot({ x: 8, y: -14 }); setZoom(1); setPersp(900); }}>Reset camera</button>
              <button type="button" className={btn} onClick={() => document.querySelector('.tpl-modal-card')?.requestFullscreen?.().catch(() => undefined)}>Fullscreen</button>
              <button type="button" className={primary} onClick={() => apply(selected)}>Apply to {section}</button>
              <button type="button" className={btn} onClick={() => setSelected(null)}>Close</button>
            </div>
            <div className="tpl-modal-stage" style={{ perspective: persp }}
              onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; }}
              onPointerMove={(e) => { if (!drag.current) return;
                setRot((r) => ({ x: Math.max(-45, Math.min(45, r.x - (e.clientY - drag.current!.y) * 0.25)),
                  y: Math.max(-60, Math.min(60, r.y + (e.clientX - drag.current!.x) * 0.25)) }));
                drag.current = { x: e.clientX, y: e.clientY }; }}
              onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}>
              <TemplatePreview t={selected} large rot={rot} zoom={zoom} playing={playing} material={materialCfg.type} />
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-3">
              <label className="text-sm">Zoom<input type="range" className="w-full" min={0.5} max={2} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
              <label className="text-sm">Perspective<input type="range" className="w-full" min={400} max={1600} step={50} value={persp} onChange={(e) => setPersp(Number(e.target.value))} /></label>
              <label className="text-sm">Camera rotate Y<input type="range" className="w-full" min={-60} max={60} value={rot.y} onChange={(e) => setRot({ ...rot, y: Number(e.target.value) })} /></label>
            </div>
            <p className="px-4 pb-4 text-sm" style={{ color: 'var(--muted)' }}>Drag to rotate · hover highlights shapes · {selected.devices} · Material: {materialCfg.type}</p>
          </div>
        </div>
      )}
    </section>
  );
}
