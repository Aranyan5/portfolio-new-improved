import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import type { Response } from 'express';
import jwt from 'jsonwebtoken';
import { contactSchema, loginSchema, setupSchema, changePasswordSchema, projectSchema, themeSchema, contentSchema, guestbookSchema, guestbookPatchSchema, pageViewSchema, shelfSchema } from '../src/validation';
import { markThemeAdminSaved, normalizeTheme, V3_THEME } from '../src/design';
import { hashPassword, verifyPassword, requireAdmin, signAdminToken, COOKIE_NAME } from '../src/auth';
import { createApp, parseGithubRepo, fetchGithubStats, clearGithubStatsCache, guestbookStatusFromPatch, pageViewKey } from '../src/app';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-at-least-16-chars-long';
  process.env.NODE_ENV = 'test';
});

describe('contact validation', () => {
  it('accepts a valid message', () => {
    const r = contactSchema.safeParse({ name: 'Recruiter', email: 'hr@example.com', subject: 'Internship', message: 'Hello Aranyan, we would like to talk.' });
    expect(r.success).toBe(true);
  });
  it('rejects bad email and short message', () => {
    expect(contactSchema.safeParse({ name: 'A', email: 'nope', message: 'hi' }).success).toBe(false);
  });
  it('rejects honeypot-filled submissions', () => {
    expect(contactSchema.safeParse({ name: 'Bot', email: 'b@example.com', message: 'spam spam spam', website: 'http://spam' }).success).toBe(false);
  });
});

describe('login + project validation', () => {
  it('validates login payload shape', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'nope', password: '' }).success).toBe(false);
  });
  it('requires kebab-case project slug and valid URLs', () => {
    expect(projectSchema.safeParse({ slug: 'my-project', title: 'My Project' }).success).toBe(true);
    expect(projectSchema.safeParse({ slug: 'My Project!', title: 'My Project' }).success).toBe(false);
    expect(projectSchema.safeParse({ slug: 'ok', title: 'Ok', liveUrl: 'not-a-url' }).success).toBe(false);
  });
});

describe('first-run setup validation', () => {
  it('accepts a valid setup payload', () => {
    expect(setupSchema.safeParse({
      email: 'aranyan098@gmail.com', password: 'a-long-password', confirmPassword: 'a-long-password',
    }).success).toBe(true);
  });
  it('rejects short and mismatched passwords', () => {
    expect(setupSchema.safeParse({
      email: 'aranyan098@gmail.com', password: 'short', confirmPassword: 'short',
    }).success).toBe(false);
    expect(setupSchema.safeParse({
      email: 'aranyan098@gmail.com', password: 'a-long-password', confirmPassword: 'different-pass',
    }).success).toBe(false);
  });
});

describe('change password validation', () => {
  it('accepts a valid change payload', () => {
    expect(changePasswordSchema.safeParse({
      currentPassword: 'old-password-1', newPassword: 'new-password-2', confirmPassword: 'new-password-2',
    }).success).toBe(true);
  });
  it('rejects a short new password', () => {
    expect(changePasswordSchema.safeParse({ currentPassword: 'old-password-1', newPassword: 'short' }).success).toBe(false);
  });
  it('rejects mismatched confirmation and reusing the current password', () => {
    expect(changePasswordSchema.safeParse({
      currentPassword: 'old-password-1', newPassword: 'new-password-2', confirmPassword: 'different-22',
    }).success).toBe(false);
    expect(changePasswordSchema.safeParse({
      currentPassword: 'same-password-1', newPassword: 'same-password-1',
    }).success).toBe(false);
  });
});

describe('password hashing (bcrypt)', () => {
  it('hashes and verifies, rejects wrong password', async () => {
    const hash = await hashPassword('correct horse battery staple');
    expect(hash).not.toContain('correct horse');
    expect(await verifyPassword('correct horse battery staple', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });
});

describe('requireAdmin middleware', () => {
  const mockRes = () => {
    const res = { statusCode: 0, body: undefined as unknown } as { statusCode: number; body: unknown; status: (c: number) => unknown; json: (b: unknown) => unknown };
    res.status = (c: number) => { res.statusCode = c; return res; };
    res.json = (b: unknown) => { res.body = b; return res; };
    return res;
  };
  it('rejects requests without a cookie', async () => {
    const res = mockRes(); let nextCalled = false;
    await requireAdmin({ cookies: {} } as never, res as unknown as Response, () => { nextCalled = true; });
    expect(res.statusCode).toBe(401); expect(nextCalled).toBe(false);
  });
  it('rejects a tampered token', async () => {
    const res = mockRes(); let nextCalled = false;
    await requireAdmin({ cookies: { [COOKIE_NAME]: 'tampered.token.value' } } as never, res as unknown as Response, () => { nextCalled = true; });
    expect(res.statusCode).toBe(401); expect(nextCalled).toBe(false);
  });
  it('signs tokens with role, subject and token version claims', () => {
    const token = signAdminToken({ id: '507f1f77bcf86cd799439011', email: 'aranyan098@gmail.com', tokenVersion: 3 });
    const payload = jwt.decode(token) as jwt.JwtPayload;
    expect(payload.role).toBe('admin');
    expect(payload.sub).toBe('507f1f77bcf86cd799439011');
    expect(payload.tv).toBe(3);
  });
  it('rejects a well-signed token whose subject is not a real admin id', async () => {
    const token = signAdminToken({ id: 'admin1', email: 'aranyan098@gmail.com' });
    const res = mockRes(); let nextCalled = false;
    await requireAdmin({ cookies: { [COOKIE_NAME]: token } } as never, res as unknown as Response, () => { nextCalled = true; });
    expect(res.statusCode).toBe(401); expect(nextCalled).toBe(false);
  });
});

describe('HTTP surface (no Mongo required)', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(200); expect(res.body.ok).toBe(true);
  });
  it('admin routes reject unauthenticated requests', async () => {
    const app = createApp();
    for (const path of ['/api/admin/me', '/api/admin/messages', '/api/admin/site']) {
      const res = await request(app).get(path);
      expect(res.status, path).toBe(401);
    }
    const change = await request(app).post('/api/admin/change-password')
      .send({ currentPassword: 'whatever-123', newPassword: 'brand-new-pass-1', confirmPassword: 'brand-new-pass-1' });
    expect(change.status).toBe(401);
  });
  it('invalid contact payload is rejected with 400 before touching the DB', async () => {
    const res = await request(createApp()).post('/api/contact').send({ name: 'A', email: 'bad', message: 'hi' });
    expect(res.status).toBe(400);
    expect(String(res.body.error)).toContain('email');
  });
  it('unknown API route returns JSON 404', async () => {
    const res = await request(createApp()).get('/api/does-not-exist');
    expect(res.status).toBe(404);
  });
});

describe('deep graphite design config (designVersion 8)', () => {
  it('accepts a valid Admin Studio theme with graphite defaults', () => {
    expect(themeSchema.safeParse({ ...V3_THEME }).success).toBe(true);
    expect(V3_THEME.designVersion).toBe(11);
    expect(V3_THEME.colorPreset).toBe('graphite-3d');
    expect(V3_THEME.bg).toBe('#0B0E12');
    expect(V3_THEME.bgSecondary).toBe('#131820');
    expect(V3_THEME.sectionBg).toBe('#131820');
    expect(V3_THEME.card).toBe('#1B222C');
    expect(V3_THEME.elevated).toBe('#232C38');
    expect(V3_THEME.text).toBe('#F3F4F2');
    expect(V3_THEME.muted).toBe('#A8B0B9');
    expect(V3_THEME.accent).toBe('#B6C2CE');
    expect(V3_THEME.accent2).toBe('#728CA5');
    expect(V3_THEME.accent3).toBe('#B18C68');
    expect(V3_THEME.border).toBe('#2A333F');
    expect(V3_THEME.buttonBg).toBe('#B6C2CE');
    expect(V3_THEME.buttonText).toBe('#0B0E12');
    expect(V3_THEME.hoverColor).toBe('#D3DCE5');
    expect(V3_THEME.gradientFrom).toBe('#242D38');
    expect(V3_THEME.gradientTo).toBe('#131820');
    expect(V3_THEME.glassOpacity).toBe(0.72);
    expect(V3_THEME.blurIntensity).toBe(14);
    expect(V3_THEME.glowIntensity).toBe(0.08);
    expect(V3_THEME.particleDensity).toBe(0.5);
    expect(V3_THEME.shadowIntensity).toBe(0.45);
    expect(V3_THEME.particlesEnabled).toBe(true);
    expect(V3_THEME.tiltEnabled).toBe(true);
    expect(V3_THEME.shapesEnabled).toBe(false);
    expect(V3_THEME.glowEnabled).toBe(false);
    expect(V3_THEME.idCardEnabled).toBe(true);
    expect(V3_THEME.imageBlendEnabled).toBe(true);
    expect(V3_THEME.cursor.color).toBe('#B6C2CE');
    expect(V3_THEME.cursor.outline).toBe('#B6C2CE');
    expect(V3_THEME.threeD.enabled).toBe(true);
    expect(V3_THEME.threeD.graphStyle).toBe('paper'); // mirrors customize.graphs.type 'bar3d'
  });
  it('ships scene3d + sound defaults', () => {
    const scene = V3_THEME.scene3d;
    expect(scene.enabled).toBe(false);
    expect(scene.background).toBe('#0B0E12');
    expect(scene.lighting).toBe('studio');
    expect([scene.cameraX, scene.cameraY, scene.cameraZ]).toEqual([0, 0, 9]);
    expect(scene.cameraMovement).toBe(1);
    expect(scene.depth).toBe(1);
    expect(scene.objects).toHaveLength(6);
    expect(scene.objects.map((o) => o.type)).toEqual(['sphere', 'torus', 'icosahedron', 'box', 'ring', 'panel']);
    for (const o of scene.objects) {
      expect(o.id).toBeTruthy();
      expect(['metal', 'glass', 'matte', 'wireframe']).toContain(o.material);
      expect(o.color).toMatch(/^#[0-9A-F]{6}$/);
      expect(o.scale).toBeGreaterThan(0);
      expect(typeof o.rotation).toBe('number');
      expect(typeof o.speed).toBe('number');
      expect(typeof o.positionX).toBe('number');
      expect(typeof o.positionY).toBe('number');
      expect(typeof o.positionZ).toBe('number');
      expect(o.hover).toBe(true);
    }
    expect(scene.ambientLight).toBe(0.55);
    expect(scene.directionalLight).toBe(1.4);
    expect(scene.pointLight).toBe(1);
    expect(scene.lightIntensity).toBe(1);
    expect(scene.shadowIntensity).toBe(0.4);
    expect(scene.reflection).toBe(0.6);
    expect(scene.mouseSensitivity).toBe(1);
    expect(scene.scrollSensitivity).toBe(1);
    expect(scene.hoverEffects).toBe(true);
    expect(scene.clickInteractions).toBe(true);
    expect(scene.rotationIntensity).toBe(1);
    expect(scene.parallaxIntensity).toBe(1);
    expect(scene.duration).toBe(1);
    expect(scene.speed).toBe(1);
    expect(scene.easing).toBe('ease-out');
    expect(scene.scrollTriggers).toBe(true);
    expect(scene.objectMovement).toBe(true);
    expect(scene.cameraAnimation).toBe(true);
    expect(scene.quality).toBe('auto');
    expect(V3_THEME.sound).toEqual({ enabled: true, theme: 'minecraft', defaultVolume: 0.65, ambient: true, uiSounds: true, customUrls: { click: '', hover: '', transition: '', success: '', ambient: '' }, volumes: { click: 1, hover: 1, transition: 1, success: 1, ambient: 1 } });
  });
  it('rejects out-of-range / invalid design values', () => {
    expect(themeSchema.safeParse({ cardRadius: 999 }).success).toBe(false);
    expect(themeSchema.safeParse({ accent: 'red; background:url(x)' }).success).toBe(false);
    expect(themeSchema.safeParse({ animationPreset: 'wild' }).success).toBe(false);
    expect(themeSchema.safeParse({ glassOpacity: 2 }).success).toBe(false);
    expect(themeSchema.safeParse({ threeD: { perspective: 10 } }).success).toBe(false);
    expect(themeSchema.safeParse({ cursor: { mode: 'neon' } }).success).toBe(false);
    expect(themeSchema.safeParse({ sectionColors: { hero: { bg: 'url(x)' } } }).success).toBe(false);
    expect(themeSchema.safeParse({ photoUrl: '/api/files/abc', photoZoom: 1.5, photoFocalX: 40, photoFocalY: 30, photoGrayscale: 0.5 }).success).toBe(true);
    expect(themeSchema.safeParse({ photoUrl: '' }).success).toBe(true);
    expect(themeSchema.safeParse({ photoUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(themeSchema.safeParse({ photoZoom: 9 }).success).toBe(false);
    expect(themeSchema.safeParse({ photoRotate: 45, photoBrightness: 1.2, photoContrast: 0.9, photoSaturation: 1.4 }).success).toBe(true);
    expect(themeSchema.safeParse({ photoRotate: 999 }).success).toBe(false);
    expect(normalizeTheme({ designVersion: 8, photoUrl: '/api/files/abc', photoZoom: 2 }).photoUrl).toBe('/api/files/abc');
  });
  it('validates template library config and GLB objects', () => {
    expect(themeSchema.safeParse({ templateLibrary: {
      favourites: ['spatial-studio'], sectionAssignments: { hero: { templateId: 'chrome-objects', mode: 'visual-only' } },
      material: { type: 'chrome', roughness: 0.2 }, objects: [{ type: 'glb', url: '/api/uploads/abc', material: 'stone' }],
      performance: { quality: 'auto', particleMax: 600, fpsCap: 60 },
    } }).success).toBe(true);
    expect(themeSchema.safeParse({ templateLibrary: { material: { type: 'neon' } } }).success).toBe(false);
    expect(themeSchema.safeParse({ templateLibrary: { objects: [{ type: 'glb', url: 'http://x.test/a.exe' }] } }).success).toBe(false);
  });
  it('validates scene3d and sound ranges/enums', () => {
    expect(themeSchema.safeParse({ scene3d: V3_THEME.scene3d, sound: V3_THEME.sound }).success).toBe(true);
    expect(themeSchema.safeParse({ scene3d: { enabled: false, quality: 'high', lighting: 'soft', easing: 'spring' } }).success).toBe(true);
    expect(themeSchema.safeParse({ scene3d: { objects: [{ id: 'a', type: 'sphere', material: 'metal', color: '#B6C2CE', scale: 1, rotation: 0, speed: 1, positionX: 0, positionY: 0, positionZ: 0, hover: true }] } }).success).toBe(true);
    expect(themeSchema.safeParse({ scene3d: { objects: Array.from({ length: 25 }, (_, i) => ({ id: `o-${i}`, type: 'box' })) } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { objects: [{ type: 'pyramid' }] } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { objects: [{ material: 'neon' }] } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { objects: [{ color: 'url(x)' }] } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { objects: [{ scale: 99 }] } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { objects: [{ positionX: 999 }] } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { background: 'not-a-colour' } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { lighting: 'disco' } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { cameraZ: 0 } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { cameraX: 999 } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { ambientLight: 99 } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { reflection: 2 } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { mouseSensitivity: -1 } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { easing: 'bounce' } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { quality: 'cinematic' } }).success).toBe(false);
    expect(themeSchema.safeParse({ scene3d: { hoverEffects: 'yes' } }).success).toBe(false);
    expect(themeSchema.safeParse({ sound: { enabled: true, defaultVolume: 0.8, ambient: true, uiSounds: false } }).success).toBe(true);
    expect(themeSchema.safeParse({ sound: { defaultVolume: 1.5 } }).success).toBe(false);
    expect(themeSchema.safeParse({ sound: { defaultVolume: -0.1 } }).success).toBe(false);
    expect(themeSchema.safeParse({ sound: { ambient: 'on' } }).success).toBe(false);
  });
  it('migrates the live V7 Paper & Ink theme to Deep Graphite', () => {
    // Simulates the live DB: published theme is V7 Paper & Ink with the
    // ID card + hero blend on, overriding code defaults.
    const dbTheme = {
      designVersion: 7, colorPreset: 'paper-ink',
      bg: '#F4EFE6', bgSecondary: '#EDE4D3', sectionBg: '#EDE4D3',
      accent: '#B63A1F', accent2: '#14665A', accent3: '#8A5F0E',
      text: '#1A1D21', muted: '#5C5548', card: '#FFFDF8', border: '#D8CDB8',
      buttonBg: '#B63A1F', buttonText: '#FFFDF8', hoverColor: '#93300F',
      gradientFrom: '#B63A1F', gradientTo: '#8A5F0E',
      glassOpacity: 0.92, blurIntensity: 6, glowIntensity: 0.03, particleDensity: 0.25, shadowIntensity: 0.22,
      particlesEnabled: false, tiltEnabled: false, glowEnabled: false, shapesEnabled: false,
      idCardEnabled: true, imageBlendEnabled: true, photoUrl: '/api/files/abc', photoZoom: 2,
      cursor: { color: '#B63A1F', outline: '#B63A1F', size: 40 },
      threeD: { enabled: false, graphStyle: 'paper', perspective: 1200 },
      sectionSpacing: 96, containerWidth: 1100,
    };
    const t = normalizeTheme(dbTheme);
    expect(t.designVersion).toBe(11);
    expect(t.colorPreset).toBe('graphite-3d');
    expect(t.bg).toBe('#0B0E12');
    expect(t.bgSecondary).toBe('#131820');
    expect(t.sectionBg).toBe('#131820');
    expect(t.accent).toBe('#B6C2CE');
    expect(t.accent2).toBe('#728CA5');
    expect(t.accent3).toBe('#B18C68');
    expect(t.text).toBe('#F3F4F2');
    expect(t.muted).toBe('#A8B0B9');
    expect(t.card).toBe('#1B222C');
    expect(t.elevated).toBe('#232C38');
    expect(t.border).toBe('#2A333F');
    expect(t.buttonBg).toBe('#B6C2CE');
    expect(t.buttonText).toBe('#0B0E12');
    expect(t.hoverColor).toBe('#D3DCE5');
    expect(t.gradientFrom).toBe('#242D38');
    expect(t.gradientTo).toBe('#131820');
    expect(t.glassOpacity).toBe(0.72);
    expect(t.blurIntensity).toBe(14);
    expect(t.glowIntensity).toBe(0.08);
    expect(t.particleDensity).toBe(0.5);
    expect(t.shadowIntensity).toBe(0.45);
    expect(t.particlesEnabled).toBe(true);
    expect(t.tiltEnabled).toBe(true);
    expect(t.shapesEnabled).toBe(false);
    expect(t.glowEnabled).toBe(false);
    expect(t.idCardEnabled).toBe(true);
    expect(t.imageBlendEnabled).toBe(true);
    expect(t.photoUrl).toBe('/api/files/abc'); // photo editor choices kept
    expect(t.photoZoom).toBe(2);
    expect(t.sectionSpacing).toBe(96); // layout choices kept
    expect(t.containerWidth).toBe(1400); // migration widens container
    expect((t.threeD as any).enabled).toBe(true);
    expect((t.threeD as any).graphStyle).toBe('flat');
    expect((t.threeD as any).perspective).toBe(1200); // other 3D choices kept
    expect((t.cursor as any).color).toBe('#B6C2CE');
    expect((t.cursor as any).size).toBe(40);
    expect((t.scene3d as any).enabled).toBe(false);
    expect((t.scene3d as any).background).toBe('#0B0E12');
    expect((t.scene3d as any).objects).toHaveLength(6);
    expect(t.sound).toEqual({ enabled: true, theme: 'minecraft', defaultVolume: 0.65, ambient: true, uiSounds: true, customUrls: { click: '', hover: '', transition: '', success: '', ambient: '' }, volumes: { click: 1, hover: 1, transition: 1, success: 1, ambient: 1 } });
    expect((t.seo as any).ogImageUrl).toBe('');
  });
  it('migrates a mixed dark-navy/paper theme to Deep Graphite consistently', () => {
    // Stored pre-V8 theme mixing ink-navy surfaces with Paper & Ink cream
    // cards and near-white text — preset-derived, not a custom design.
    const t = normalizeTheme({
      designVersion: 7, colorPreset: 'paper-ink',
      bg: '#0E1626', bgSecondary: '#16233A', sectionBg: '#0E1626',
      accent: '#B63A1F', accent2: '#14665A', accent3: '#8A5F0E',
      text: '#F5F1E8', muted: '#C9C0AC', card: '#FFFDF8', border: '#D8CDB8',
      buttonBg: '#B63A1F', buttonText: '#FFFDF8', hoverColor: '#93300F',
      gradientFrom: '#B63A1F', gradientTo: '#8A5F0E',
      particlesEnabled: false, tiltEnabled: false, shapesEnabled: false,
      idCardEnabled: true, imageBlendEnabled: true,
      cursor: { color: '#B63A1F', outline: '#B63A1F' },
      sectionSpacing: 96,
    });
    expect(t.designVersion).toBe(11);
    expect(t.colorPreset).toBe('graphite-3d');
    expect(t.bg).toBe('#0B0E12');
    expect(t.bgSecondary).toBe('#131820');
    expect(t.sectionBg).toBe('#131820');
    expect(t.card).toBe('#1B222C'); // no leftover cream card
    expect(t.elevated).toBe('#232C38');
    expect(t.text).toBe('#F3F4F2');
    expect(t.muted).toBe('#A8B0B9');
    expect(t.accent).toBe('#B6C2CE');
    expect(t.buttonBg).toBe('#B6C2CE');
    expect(t.buttonText).toBe('#0B0E12');
    expect(t.border).toBe('#2A333F');
    expect(t.idCardEnabled).toBe(true);
    expect(t.imageBlendEnabled).toBe(true);
    expect(t.particlesEnabled).toBe(true);
    expect(t.tiltEnabled).toBe(true);
    expect(t.shapesEnabled).toBe(false);
    expect((t.cursor as any).color).toBe('#B6C2CE');
    expect((t.scene3d as any).background).toBe('#0B0E12');
    expect(t.sectionSpacing).toBe(96);
  });
  it('migrates untouched clay / charcoal / coastal / violet preset themes to Deep Graphite', () => {
    for (const old of [
      { designVersion: 6, bg: '#0B0714', bgSecondary: '#140D24', accent: '#A78BFA', text: '#F3EFFF', card: '#1B1230' },
      { designVersion: 6, bg: '#101613', accent: '#E08A63', text: '#F2EDE4' },
      { designVersion: 5, bg: '#0B0D10', accent: '#C7CBD1', text: '#F4F4F5' },
      { designVersion: 4, bg: '#081114', accent: '#2DD4BF', text: '#F2F0E9' },
      { designVersion: 3, bg: '#090B10', accent: '#8B5CF6', text: '#F1F5F9' },
    ]) {
      const t = normalizeTheme(old);
      expect(t.designVersion).toBe(11);
      expect(t.bg).toBe('#0B0E12');
      expect(t.accent).toBe('#B6C2CE');
      expect(t.text).toBe('#F3F4F2');
      expect(t.idCardEnabled).toBe(true);
      expect(t.imageBlendEnabled).toBe(true);
      expect((t.scene3d as any).objects).toHaveLength(6);
    }
  });
  it('migrates unmarked custom colours once (no admin-save marker)', () => {
    const t = normalizeTheme({
      designVersion: 7, bg: '#123123', accent: '#FF0000', text: '#FEFEFE', card: '#0A0A0A',
      idCardEnabled: true, imageBlendEnabled: true, particlesEnabled: false,
    });
    expect(t.designVersion).toBe(11);
    expect(t.colorPreset).toBe('graphite-3d');
    expect(t.bg).toBe('#0B0E12');
    expect(t.accent).toBe('#B6C2CE');
    expect(t.idCardEnabled).toBe(true);
    expect(t.imageBlendEnabled).toBe(true);
    expect((t.scene3d as any).enabled).toBe(false);
    expect((t.scene3d as any).objects).toHaveLength(6);
    expect(t.sound).toEqual({ enabled: true, theme: 'minecraft', defaultVolume: 0.65, ambient: true, uiSounds: true, customUrls: { click: '', hover: '', transition: '', success: '', ambient: '' }, volumes: { click: 1, hover: 1, transition: 1, success: 1, ambient: 1 } });
  });
  it('regression: exact live modern-editorial payload migrates to graphite', () => {
    for (const designVersion of [7, 8]) {
      const t = normalizeTheme({
        designVersion, colorPreset: 'modern-editorial',
        bg: '#0F172A', bgSecondary: '#1E293B', sectionBg: '#1E293B',
        accent: '#F0B429', accent2: '#38BDF8', accent3: '#F0B429',
        text: '#F8FAFC', muted: '#94A3B8', card: '#1E293B', border: '#334155',
        buttonBg: '#F0B429', buttonText: '#0F172A', hoverColor: '#FBBF24',
        gradientFrom: '#0F172A', gradientTo: '#F0B429',
        idCardEnabled: true, imageBlendEnabled: true, containerWidth: 1200,
        layout: { sectionWidth: 1200, alignment: 'left' },
      });
      expect(t.designVersion).toBe(11);
      expect(t.colorPreset).toBe('graphite-3d');
      expect(t.bg).toBe('#0B0E12');
      expect(t.accent).toBe('#B6C2CE');
      expect(t.accent2).toBe('#728CA5');
      expect(t.idCardEnabled).toBe(true);
      expect(t.imageBlendEnabled).toBe(true);
      expect(t.containerWidth).toBe(1400);
      expect((t.layout as any).sectionWidth).toBe(1400);
      expect(t.themeUpdatedByAdminAt).toBeUndefined();
    }
    // Explicit admin save stamps the marker; that choice then survives reads.
    const saved = markThemeAdminSaved(
      { designVersion: 8, colorPreset: 'modern-editorial', bg: '#0F172A', accent: '#F0B429', idCardEnabled: true },
      new Date('2026-12-13T16:30:00.000Z'),
    );
    expect(saved.themeUpdatedByAdminAt).toBe('2026-12-13T16:30:00.000Z');
    const reread = normalizeTheme(saved);
    expect(reread.colorPreset).toBe('modern-editorial');
    expect(reread.bg).toBe('#0F172A');
    expect(reread.idCardEnabled).toBe(true);
    // Publish of a never-saved legacy draft migrates, then stamps.
    const published = markThemeAdminSaved(
      { designVersion: 8, colorPreset: 'modern-editorial', bg: '#0F172A', accent: '#F0B429', idCardEnabled: true },
      new Date('2026-12-13T16:30:00.000Z'), true,
    );
    expect(published.colorPreset).toBe('graphite-3d');
    expect(published.bg).toBe('#0B0E12');
    expect(published.idCardEnabled).toBe(true);
    expect(published.themeUpdatedByAdminAt).toBe('2026-12-13T16:30:00.000Z');
  });
  it('preserves a deliberate V8 Paper & Ink preset choice saved by admin', () => {
    const t = normalizeTheme({
      designVersion: 8, colorPreset: 'paper-ink', themeUpdatedByAdminAt: '2026-12-13T16:00:00.000Z',
      bg: '#F4EFE6', accent: '#B63A1F', text: '#1A1D21', card: '#FFFDF8',
      idCardEnabled: true, imageBlendEnabled: true,
    });
    expect(t.designVersion).toBe(11);
    expect(t.bg).toBe('#F4EFE6');
    expect(t.accent).toBe('#B63A1F');
    expect(t.idCardEnabled).toBe(true);
    expect(t.imageBlendEnabled).toBe(true);
    expect((t.scene3d as any).enabled).toBe(false); // nested defaults still filled
    expect((t.threeD as any).enabled).toBe(true);
  });
  it('upgrades a pre-V3 preset-derived theme to Deep Graphite, keeping layout choices', () => {
    const upgraded = normalizeTheme({ bg: '#0F1416', accent: '#6FA8A0', cardRadius: 4, sectionSpacing: 96, animationsEnabled: false });
    expect(upgraded.designVersion).toBe(11);
    expect(upgraded.bg).toBe('#0B0E12');
    expect(upgraded.accent).toBe('#B6C2CE');
    expect(upgraded.cardRadius).toBe(16);
    expect(upgraded.sectionSpacing).toBe(96);
    expect(upgraded.animationsEnabled).toBe(false);
  });
  it('validates cursor controls', () => {
    expect(themeSchema.safeParse({ cursorEnabled: true, cursorSize: 36, cursorStyle: 'ring' }).success).toBe(true);
    expect(themeSchema.safeParse({ cursorSize: 999 }).success).toBe(false);
    expect(themeSchema.safeParse({ cursorStyle: 'neon' }).success).toBe(false);
  });
  it('validates section order incl. custom sections', () => {
    expect(contentSchema.safeParse({ sectionsOrder: ['hero', 'projects', 'about'], hiddenSections: ['skills'] }).success).toBe(true);
    expect(contentSchema.safeParse({ sectionsOrder: ['hero', 'my-custom-section'], customSections: [{ id: 'my-custom-section', heading: 'Hi' }] }).success).toBe(true);
    expect(contentSchema.safeParse({ sectionsOrder: ['hero', 'hero'] }).success).toBe(false);
    expect(contentSchema.safeParse({ sectionsOrder: ['Not Kebab!'] }).success).toBe(false);
    expect(contentSchema.safeParse({ sectionsOrder: Array.from({ length: 31 }, (_, i) => `s-${i}`) }).success).toBe(false);
  });
});

describe('guestbook moderation', () => {
  it('validates entries and rejects honeypot spam', () => {
    expect(guestbookSchema.safeParse({ name: 'Visitor', message: 'Great portfolio!' }).success).toBe(true);
    expect(guestbookSchema.safeParse({ name: 'Bot', message: 'spam', website: 'http://spam' }).success).toBe(false);
    expect(guestbookSchema.safeParse({ name: 'A', message: '' }).success).toBe(false);
  });
  it('maps admin patch bodies to moderation statuses', () => {
    expect(guestbookStatusFromPatch({ status: 'approved' })).toBe('approved');
    expect(guestbookStatusFromPatch({ status: 'rejected' })).toBe('rejected');
    expect(guestbookStatusFromPatch({ approved: true })).toBe('approved');
    expect(guestbookStatusFromPatch({ approved: false })).toBe('rejected');
    expect(guestbookPatchSchema.safeParse({}).success).toBe(false);
    expect(guestbookPatchSchema.safeParse({ status: 'maybe' }).success).toBe(false);
  });
  it('rejects invalid guestbook posts and unauthenticated moderation before the DB', async () => {
    const app = createApp();
    expect((await request(app).post('/api/guestbook').send({ name: 'A', message: '' })).status).toBe(400);
    expect((await request(app).get('/api/admin/guestbook')).status).toBe(401);
    expect((await request(app).patch('/api/admin/guestbook/507f1f77bcf86cd799439011').send({ status: 'approved' })).status).toBe(401);
    expect((await request(app).get('/api/admin/stats')).status).toBe(401);
    expect((await request(app).get('/api/admin/shelf')).status).toBe(401);
    expect((await request(app).get('/api/admin/files')).status).toBe(401);
  });
});

describe('page view counter', () => {
  it('keys counters by path + UTC day only', () => {
    expect(pageViewKey('/projects', new Date('2026-12-13T23:30:00Z'))).toEqual({ path: '/projects', day: '2026-12-13' });
    expect(pageViewSchema.safeParse({ path: '/' }).success).toBe(true);
    expect(pageViewSchema.safeParse({ path: '/projects/my-project' }).success).toBe(true);
    expect(pageViewSchema.safeParse({ path: 'https://evil.example/x' }).success).toBe(false);
    expect(pageViewSchema.safeParse({ path: '/?utm=1' }).success).toBe(false);
  });
  it('rejects invalid view payloads with 400 before the DB', async () => {
    const res = await request(createApp()).post('/api/public/view').send({ path: 'not-a-path' });
    expect(res.status).toBe(400);
  });
});

describe('github project stats (graceful, never faked)', () => {
  it('parses only real github.com repo URLs', () => {
    expect(parseGithubRepo('https://github.com/Aranyan5/portfolio-new-improved')).toEqual({ owner: 'Aranyan5', repo: 'portfolio-new-improved' });
    expect(parseGithubRepo('https://github.com/Aranyan5/repo.git')).toEqual({ owner: 'Aranyan5', repo: 'repo' });
    expect(parseGithubRepo('https://gitlab.com/a/b')).toBeNull();
    expect(parseGithubRepo('')).toBeNull();
    expect(parseGithubRepo('not a url')).toBeNull();
  });
  it('returns live stats and caches them', async () => {
    clearGithubStatsCache();
    let calls = 0;
    const fakeFetch = async () => {
      calls += 1;
      return { ok: true, json: async () => ({ stargazers_count: 7, forks_count: 2, watchers_count: 7, open_issues_count: 1, language: 'TypeScript', updated_at: '2026-12-01T00:00:00Z', pushed_at: '2026-11-30T00:00:00Z' }) };
    };
    const first = await fetchGithubStats('https://github.com/Aranyan5/demo', fakeFetch as never);
    expect(first.stats?.stars).toBe(7);
    expect(first.cached).toBe(false);
    const second = await fetchGithubStats('https://github.com/Aranyan5/demo', fakeFetch as never);
    expect(second.cached).toBe(true);
    expect(calls).toBe(1);
  });
  it('fails gracefully to null on network/HTTP errors and non-GitHub URLs', async () => {
    clearGithubStatsCache();
    const boom = async () => { throw new Error('network down'); };
    expect((await fetchGithubStats('https://github.com/Aranyan5/demo', boom as never)).stats).toBeNull();
    clearGithubStatsCache();
    const notFound = async () => ({ ok: false, status: 404, json: async () => ({}) });
    expect((await fetchGithubStats('https://github.com/Aranyan5/missing', notFound as never)).stats).toBeNull();
    expect((await fetchGithubStats('', boom as never)).stats).toBeNull();
  });
  it('validates shelf items', () => {
    expect(shelfSchema.safeParse({ title: 'Apache Spark', type: 'topic', status: 'learning' }).success).toBe(true);
    expect(shelfSchema.safeParse({ title: 'X', type: 'spaceship' }).success).toBe(false);
  });
});

describe('Vercel API rewrite URL reconstruction (api/_url.mjs)', () => {
  it('rebuilds nested API paths from __path', async () => {
    // @ts-expect-error plain .mjs helper shared with the Vercel function
    const { reconstructApiUrl } = await import('../../api/_url.mjs');
    expect(reconstructApiUrl('/api/index?__path=admin/login')).toBe('/api/admin/login');
    expect(reconstructApiUrl('/api/index?__path=admin/me')).toBe('/api/admin/me');
    expect(reconstructApiUrl('/api/index?__path=public/site')).toBe('/api/public/site');
    expect(reconstructApiUrl('/api/index?__path=health')).toBe('/api/health');
    expect(reconstructApiUrl('/api/index?__path=admin/messages/abc123/read')).toBe('/api/admin/messages/abc123/read');
  });
  it('preserves other query params and drops __path', async () => {
    // @ts-expect-error plain .mjs helper shared with the Vercel function
    const { reconstructApiUrl } = await import('../../api/_url.mjs');
    expect(reconstructApiUrl('/api/index?__path=public/projects/my-slug&ref=home')).toBe('/api/public/projects/my-slug?ref=home');
    expect(reconstructApiUrl('/api/index?page=2&__path=admin/messages')).toBe('/api/admin/messages?page=2');
  });
  it('leaves bare /api and direct hits unchanged', async () => {
    // @ts-expect-error plain .mjs helper shared with the Vercel function
    const { reconstructApiUrl } = await import('../../api/_url.mjs');
    expect(reconstructApiUrl('/api')).toBe('/api');
    expect(reconstructApiUrl('/api/health')).toBe('/api/health');
    expect(reconstructApiUrl('/api/index?__path=')).toBe('/api');
    expect(reconstructApiUrl(undefined)).toBe('/api');
  });
  it('cannot escape the /api prefix via dot segments', async () => {
    // @ts-expect-error plain .mjs helper shared with the Vercel function
    const { reconstructApiUrl } = await import('../../api/_url.mjs');
    expect(reconstructApiUrl('/api/index?__path=../admin/login')).toBe('/api/admin/login');
    expect(reconstructApiUrl('/api/index?__path=../../etc/passwd')).toBe('/api/etc/passwd');
    expect(reconstructApiUrl('/api/index?__path=%2e%2e%2fadmin')).toBe('/api/admin');
  });
});

describe('designVersion 10 aura + ID card migration', () => {
  it('pre-v10 marked theme enables id/blend/aura, disables scene/shapes once', () => {
    const t:any = normalizeTheme({designVersion:9,colorPreset:'graphite-3d',themeUpdatedByAdminAt:'2026-12-13T16:00:00.000Z',bg:'#0B0E12',accent:'#B6C2CE',idCardEnabled:false,imageBlendEnabled:false,shapesEnabled:true,scene3d:{enabled:true},threeD:{floatingShapes:true},photoUrl:'/api/uploads/x'});
    expect(t.designVersion).toBe(11); expect(t.idCardEnabled).toBe(true); expect(t.imageBlendEnabled).toBe(true);
    expect(t.aura.enabled).toBe(true); expect(t.scene3d.enabled).toBe(false); expect(t.shapesEnabled).toBe(false);
    expect(t.threeD.floatingShapes).toBe(false); expect(t.photoUrl).toBe('/api/uploads/x');
  });
  it('v11 admin choices preserved', () => {
    const t:any = normalizeTheme({designVersion:11,colorPreset:'graphite-3d',themeUpdatedByAdminAt:'2026-12-13T17:00:00.000Z',bg:'#0B0E12',accent:'#B6C2CE',idCardEnabled:false,imageBlendEnabled:false,aura:{enabled:false,intensity:0.2},scene3d:{enabled:true}});
    expect(t.idCardEnabled).toBe(false); expect(t.aura.enabled).toBe(false); expect(t.scene3d.enabled).toBe(true);
  });
});

describe('designVersion 11 minecraft sound + visible blend migration', () => {
  it('pre-v11 marked theme enables minecraft sound and raises faint blend once', () => {
    const t:any = normalizeTheme({designVersion:10,colorPreset:'graphite-3d',themeUpdatedByAdminAt:'2026-12-13T17:00:00.000Z',bg:'#0B0E12',accent:'#B6C2CE',imageBlendOpacity:0.12,sound:{enabled:false,theme:'minimal',uiSounds:false,ambient:false,defaultVolume:0.4,customUrls:{click:'https://example.com/c.mp3'}}});
    expect(t.designVersion).toBe(11);
    expect(t.sound.enabled).toBe(true); expect(t.sound.theme).toBe('minecraft');
    expect(t.sound.uiSounds).toBe(true); expect(t.sound.ambient).toBe(true);
    expect(t.sound.defaultVolume).toBe(0.65);
    expect(t.sound.customUrls.click).toBe('https://example.com/c.mp3');
    expect(t.imageBlendEnabled).toBe(true); expect(t.imageBlendOpacity).toBe(0.26);
  });
  it('v11 admin sound/blend choices preserved', () => {
    const t:any = normalizeTheme({designVersion:11,colorPreset:'graphite-3d',themeUpdatedByAdminAt:'2026-12-13T18:00:00.000Z',bg:'#0B0E12',accent:'#B6C2CE',imageBlendOpacity:0.1,sound:{enabled:false,theme:'minimal',uiSounds:false,ambient:false,defaultVolume:0.3}});
    expect(t.sound.theme).toBe('minimal'); expect(t.sound.enabled).toBe(false);
    expect(t.imageBlendOpacity).toBe(0.1);
  });
});

describe('customize + graphs config', () => {
  it('accepts valid customize/graphs and defaults are present', () => {
    const t: any = normalizeTheme({ designVersion: 11, colorPreset: 'graphite-3d', themeUpdatedByAdminAt: '2026-12-13T17:00:00.000Z', bg: '#0B0E12', accent: '#B6C2CE' });
    expect(t.customize.hero.showName).toBe(true);
    expect(t.customize.rotation.wheelFriction).toBeGreaterThan(0.8);
    expect(t.customize.graphs.type).toBe('bar3d');
    expect(themeSchema.safeParse({ customize: { hero: { align: 'center', flipDuration: 800 },
      graphs: { type: 'donut', source: 'projects', placement: 'about', colours: ['#B6C2CE'] },
      rotation: { wheelFriction: 0.97, wheelSnap: true } } }).success).toBe(true);
  });
  it('rejects invalid customize/graphs values', () => {
    expect(themeSchema.safeParse({ customize: { graphs: { type: 'pie3d' } } }).success).toBe(false);
    expect(themeSchema.safeParse({ customize: { graphs: { source: 'secrets' } } }).success).toBe(false);
    expect(themeSchema.safeParse({ customize: { rotation: { wheelFriction: 2 } } }).success).toBe(false);
    expect(themeSchema.safeParse({ customize: { sections: { hero: { bg: 'url(x)' } } } }).success).toBe(false);
    expect(themeSchema.safeParse({ customize: { hero: { idCardSize: 9999 } } }).success).toBe(false);
  });
  it('preserves admin customize choices on normalize', () => {
    const t: any = normalizeTheme({ designVersion: 11, colorPreset: 'graphite-3d', themeUpdatedByAdminAt: '2026-12-13T17:00:00.000Z', bg: '#0B0E12', accent: '#B6C2CE',
      customize: { hero: { showName: false }, graphs: { type: 'line', placement: 'contact' } } });
    expect(t.customize.hero.showName).toBe(false);
    expect(t.customize.hero.showHeadline).toBe(true);
    expect(t.customize.graphs.type).toBe('line');
  });
});

import { readFileSync } from 'node:fs';
import { EMPTY_CONTACT, EMPTY_GUESTBOOK, submitContact, submitGuestbook } from '../../client/src/lib/forms';

describe('frontend contact/guestbook submit (simulated)', () => {
  it('contact success: ok state, fields cleared, no reset/currentTarget involved', async () => {
    const calls: any[] = [];
    const post = async (path: string, init: RequestInit) => {
      calls.push([path, JSON.parse(String(init.body))]);
      return { message: 'Message received.' };
    };
    const values = { name: 'Recruiter', email: 'hr@example.com', subject: 'Internship', message: 'Hello Aranyan, we would like to talk.', website: '' };
    const r = await submitContact(values, post as any);
    expect(calls).toEqual([['/api/contact', values]]);
    expect(r.state).toEqual({ kind: 'ok', text: 'Message received.' });
    expect(r.values).toEqual(EMPTY_CONTACT);
  });
  it('guestbook success: pending-approval feedback, fields cleared', async () => {
    const post = async () => ({});
    const r = await submitGuestbook({ name: 'Visitor', message: 'Nice portfolio!', website: '' }, post as any);
    expect(r.state.kind).toBe('ok');
    expect((r.state as any).text).toMatch(/pending approval/i);
    expect(r.values).toEqual(EMPTY_GUESTBOOK);
  });
  it('error: clear error state, typed values preserved for retry', async () => {
    const post = async () => { throw new Error('Too many messages. Please wait.'); };
    const values = { name: 'Visitor', message: 'Hello there', website: '' };
    const r = await submitGuestbook(values, post as any);
    expect(r.state).toEqual({ kind: 'error', text: 'Too many messages. Please wait.' });
    expect(r.values).toEqual(values);
  });
  it('Home contact+guestbook never call form reset or read currentTarget', () => {
    const home = readFileSync(new URL('../../client/src/pages/Home.tsx', import.meta.url), 'utf8');
    const formsRegion = home.slice(home.indexOf('function Contact('), home.indexOf('Section composition'));
    expect(formsRegion).not.toContain('.reset()');
    expect(formsRegion).not.toContain('currentTarget');
    expect(formsRegion).not.toContain('new FormData');
    expect(formsRegion).toContain('submitContact');
    expect(formsRegion).toContain('submitGuestbook');
  });
});
