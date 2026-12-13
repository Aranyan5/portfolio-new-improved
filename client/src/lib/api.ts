import type { SiteData } from './types';
import { fallbackContent, fallbackTheme, fallbackProjects, fallbackSkills, fallbackExperience, fallbackCertificates } from './fallback';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

/** Resolve an uploaded-file URL returned by the API for display. */
export function assetUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('/api/uploads/') || url.startsWith('/uploads/')) return apiUrl(url);
  return url;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(apiUrl(path), {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
    ...init,
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

export async function loadSite(): Promise<SiteData> {
  try {
    const data = await apiFetch<Omit<SiteData, 'fromApi'>>('/api/public/site');
    return { ...data, fromApi: true };
  } catch {
    return {
      content: fallbackContent as SiteData['content'],
      theme: fallbackTheme as SiteData['theme'],
      projects: fallbackProjects, skills: fallbackSkills,
      experience: fallbackExperience, certificates: fallbackCertificates,
      fromApi: false,
    };
  }
}

/** Lightweight published-version check for real-time refresh. */
export async function loadPublishedVersion(): Promise<string | null> {
  try {
    const r = await apiFetch<{ version: string }>('/api/public/version');
    return r.version || null;
  } catch { return null; }
}

/** A file record as returned by the admin file-manager endpoints.
 *  Field names are read defensively because older uploads only carry a
 *  subset (filename/contentType/size/createdAt). */
export interface AdminFile {
  _id?: string;
  id?: string;
  name?: string;
  filename?: string;
  originalName?: string;
  url?: string;
  folder?: string;
  alt?: string;
  altText?: string;
  size?: number;
  contentType?: string;
  mimeType?: string;
  type?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export function fileId(file: AdminFile): string {
  return String(file._id || file.id || '');
}
export function fileName(file: AdminFile): string {
  return String(file.name || file.originalName || file.filename || 'Untitled file');
}
export function fileUrl(file: AdminFile): string {
  if (file.url) return String(file.url);
  const id = fileId(file);
  return id ? `/api/uploads/${id}` : '';
}
export function fileKind(file: AdminFile): 'image' | 'pdf' | 'video' | 'svg' | 'audio' | 'other' {
  const mime = String(file.contentType || file.mimeType || file.type || '').toLowerCase();
  const name = fileName(file).toLowerCase();
  if (mime.includes('svg') || name.endsWith('.svg')) return 'svg';
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif)$/.test(name)) return 'image';
  if (mime.includes('pdf') || name.endsWith('.pdf')) return 'pdf';
  if (mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac)$/.test(name)) return 'audio';
  if (mime.startsWith('video/') || /\.(mp4|webm|mov)$/.test(name)) return 'video';
  return 'other';
}

async function uploadRequest(path: string, file: File, folder?: string): Promise<Record<string, unknown>> {
  const form = new FormData();
  form.append('file', file);
  if (folder !== undefined) form.append('folder', folder);
  const res = await fetch(apiUrl(path), { method: 'POST', credentials: 'include', body: form });
  const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string; file?: AdminFile };
  if (!res.ok) throw new Error(body.error || 'Upload failed');
  return body as Record<string, unknown>;
}

/** Upload and return the full server response ({ url, file?, ... }). */
export async function uploadFileRecord(file: File, folder?: string): Promise<{ url: string; file?: AdminFile }> {
  const body = await uploadRequest('/api/admin/upload', file, folder);
  const record = (body.file || body.item || undefined) as AdminFile | undefined;
  const url = String(body.url || (record ? fileUrl(record) : '') || '');
  if (!url) throw new Error('Upload failed: server returned no URL');
  return { url, file: record };
}

export async function uploadFile(file: File, folder?: string): Promise<string> {
  return (await uploadFileRecord(file, folder)).url;
}

/* ---------- Admin file manager ---------- */

export async function listAdminFiles(): Promise<AdminFile[]> {
  const body = await apiFetch<{ files?: AdminFile[]; items?: AdminFile[] } | AdminFile[]>('/api/admin/files');
  if (Array.isArray(body)) return body;
  return body.files || body.items || [];
}

export async function patchAdminFile(id: string, patch: { name?: string; folder?: string; alt?: string }): Promise<AdminFile | undefined> {
  const body = await apiFetch<{ file?: AdminFile; item?: AdminFile }>(`/api/admin/files/${id}`, {
    method: 'PATCH',
    // Server filePatchSchema expects `filename` (not `name`).
    body: JSON.stringify({ filename: patch.name, folder: patch.folder, alt: patch.alt }),
  });
  return body.file || body.item;
}

export async function deleteAdminFile(id: string): Promise<void> {
  await apiFetch(`/api/admin/files/${id}`, { method: 'DELETE' });
}

export async function replaceAdminFile(id: string, file: File): Promise<{ url: string; file?: AdminFile }> {
  const body = await uploadRequest(`/api/admin/files/${id}/replace`, file);
  const record = (body.file || body.item || undefined) as AdminFile | undefined;
  return { url: String(body.url || (record ? fileUrl(record) : '') || ''), file: record };
}

/** Duplicate an entity via POST /api/admin/<collection>/:id/duplicate. */
export async function duplicateEntity(collection: string, id: string): Promise<unknown> {
  return apiFetch(`/api/admin/${collection}/${id}/duplicate`, { method: 'POST' });
}

/* ---------- Guestbook / shelf / stats (defensive response shapes) ---------- */

export interface GuestbookEntry {
  _id?: string; id?: string; name?: string; email?: string; message?: string;
  approved?: boolean; status?: string; createdAt?: string;
  [key: string]: unknown;
}

export async function listGuestbook(): Promise<GuestbookEntry[]> {
  const body = await apiFetch<{ entries?: GuestbookEntry[]; messages?: GuestbookEntry[]; items?: GuestbookEntry[] } | GuestbookEntry[]>('/api/admin/guestbook');
  if (Array.isArray(body)) return body;
  return body.entries || body.messages || body.items || [];
}

/** Approve/reject a guestbook entry. Tries PATCH {approved,status} first,
 *  then POST /:id/approve|reject, so either server convention works. */
export async function moderateGuestbook(id: string, action: 'approve' | 'reject'): Promise<void> {
  const approved = action === 'approve';
  try {
    await apiFetch(`/api/admin/guestbook/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ approved, status: approved ? 'approved' : 'rejected' }),
    });
  } catch {
    await apiFetch(`/api/admin/guestbook/${id}/${action}`, { method: 'POST' });
  }
}

export async function deleteGuestbookEntry(id: string): Promise<void> {
  await apiFetch(`/api/admin/guestbook/${id}`, { method: 'DELETE' });
}

export interface ShelfItem {
  _id?: string; title: string; author?: string; creator?: string; type?: string;
  category?: string; description?: string; note?: string; url?: string; link?: string;
  imageUrl?: string; coverUrl?: string; status?: string; rating?: number; source?: string;
  order: number; visible?: boolean;
  [key: string]: unknown;
}

export async function listShelf(): Promise<ShelfItem[]> {
  const body = await apiFetch<{ items?: ShelfItem[]; shelf?: ShelfItem[] } | ShelfItem[]>('/api/admin/shelf');
  if (Array.isArray(body)) return body;
  return body.items || body.shelf || [];
}

export interface AdminStats {
  views?: { total: number; byPath?: { path: string; count: number }[]; byDay?: { day: string; count: number }[]; windowDays?: number };
  contacts?: { total: number; unread: number } | number;
  guestbook?: { pending: number; approved: number };
  visitors?: number; visitorCount?: number; totalVisitors?: number;
  pageViews?: number;
  contactCount?: number; messages?: number; unread?: number;
  contactsByDay?: { date?: string; day?: string; label?: string; count?: number; value?: number }[];
  messagesByDay?: { date?: string; day?: string; label?: string; count?: number; value?: number }[];
  daily?: { date?: string; day?: string; label?: string; count?: number; value?: number; contacts?: number; visitors?: number }[];
  chart?: { date?: string; day?: string; label?: string; count?: number; value?: number }[];
  [key: string]: unknown;
}

export async function getAdminStats(): Promise<AdminStats> {
  const body = await apiFetch<{ stats?: AdminStats } | AdminStats>('/api/admin/stats');
  return (body as { stats?: AdminStats }).stats || (body as AdminStats);
}
