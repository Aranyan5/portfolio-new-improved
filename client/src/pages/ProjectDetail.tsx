import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Github, X } from 'lucide-react';
import type { SiteData } from '../lib/types';
import { assetUrl } from '../lib/api';
import {
  AmbientBackground, Container, CustomCursor, EasterEgg, KeyboardShortcuts, Reveal, RichText,
  applySeo, asRecord, isVisibleItem, sectionStyle, useButtonRipple, useViewBeacon,
} from '../components/ui';
import { GithubStats, ProjectCard } from './Home';

interface GalleryImage { url: string; alt: string; caption?: string }

/** Gallery from imageUrl + gallery/images/galleryImages (strings or objects). */
function galleryImages(project: SiteData['projects'][number]): GalleryImage[] {
  const r = asRecord(project);
  const raw: unknown[] = [
    ...(Array.isArray(r.gallery) ? r.gallery : []),
    ...(Array.isArray(r.images) ? r.images : []),
    ...(Array.isArray(r.galleryImages) ? r.galleryImages : []),
  ];
  const images: GalleryImage[] = raw.map((item) => {
    if (typeof item === 'string') return { url: item, alt: `${project.title} gallery image` };
    const o = asRecord(item);
    return {
      url: String(o.url || o.src || o.imageUrl || ''),
      alt: String(o.alt || `${project.title} gallery image`),
      caption: o.caption ? String(o.caption) : undefined,
    };
  }).filter((i) => i.url);
  if (project.imageUrl && !images.some((i) => i.url === project.imageUrl)) {
    images.unshift({ url: project.imageUrl, alt: `${project.title} preview` });
  }
  return images;
}

export default function ProjectDetail({ site }: { site: SiteData }) {
  useButtonRipple(site.theme);
  const { slug } = useParams();
  const navigate = useNavigate();
  const [lightbox, setLightbox] = useState<GalleryImage | null>(null);
  const project = site.projects.filter(isVisibleItem).find((p) => p.slug === slug);
  useViewBeacon(project ? `project:${project.slug}` : 'project:not-found');

  useEffect(() => {
    if (project) {
      applySeo(site.theme, {
        title: `${project.title} — Aranyan T.`,
        description: project.summary,
      });
    }
  }, [site.theme, project]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightbox(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const shortcuts = (
    <>
      <EasterEgg />
      <KeyboardShortcuts navigate={(hash) => navigate(`/${hash}`)} />
    </>
  );

  if (!project) {
    return (
      <main className="grid min-h-screen place-items-center px-5" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
        {shortcuts}
        <div className="card max-w-md p-9 text-center">
          <h1 className="font-heading text-2xl font-bold">Project not found</h1>
          <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>This project may have been unpublished or renamed in the admin CMS.</p>
          <Link to="/#projects" className="btn-primary mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm"><ArrowLeft size={15} /> Back to projects</Link>
        </div>
      </main>
    );
  }

  const related = site.projects.filter(isVisibleItem).filter((p) => p.slug !== slug).slice(0, 3);
  const gallery = galleryImages(project);
  return (
    <main className="relative min-h-screen overflow-hidden pb-24 pt-28"
      style={{ background: 'var(--bg)', color: 'var(--text)', ...sectionStyle(site.theme, 'projects') }}>
      <AmbientBackground theme={site.theme} />
      <CustomCursor theme={site.theme} />
      {shortcuts}
      <Container className="relative z-10">
        <Link to="/#projects" className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--accent-3)' }}>
          <ArrowLeft size={16} /> All projects
        </Link>
        <Reveal theme={site.theme} sectionId="projects">
          <div className="dossier mt-10">
            <p className="eyebrow">{project.category} · case file</p>
            <h1 className="font-heading display-font section-title mt-4 max-w-3xl font-semibold leading-[1.05]">{project.title}</h1>
            <RichText text={project.summary} className="font-heading mt-6 max-w-3xl text-[1.35rem] italic leading-snug" style={{ color: 'var(--muted)' }} />
            <p className="tag mt-6">{project.tags.join('  ·  ')}</p>
            <GithubStats project={project} />
            <div className="mt-8 flex flex-wrap gap-3">
              {project.githubUrl && (
                <a href={project.githubUrl} target="_blank" rel="noreferrer" className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"><Github size={16} /> View on GitHub</a>
              )}
              {project.liveUrl && (
                <a href={project.liveUrl} target="_blank" rel="noreferrer" className="btn-ghost inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium"><ExternalLink size={15} /> Live demo</a>
              )}
            </div>
          </div>
        </Reveal>

        {gallery.length > 0 && (
          <Reveal theme={site.theme} sectionId="projects" index={1}>
            <div className={gallery.length === 1 ? 'mt-12' : 'project-gallery mt-12'}>
              {gallery.map((image, i) => (
                <figure key={`${image.url}-${i}`} className="gallery-item">
                  <button type="button" onClick={() => setLightbox(image)}
                    aria-label={`Enlarge image: ${image.alt}`} className="gallery-button">
                    <img src={assetUrl(image.url)} alt={image.alt} loading={i === 0 ? 'eager' : 'lazy'}
                      className="w-full border object-cover"
                      style={{ borderColor: 'var(--border)', borderRadius: 'var(--radius)' }} />
                  </button>
                  {image.caption && <figcaption className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>{image.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </Reveal>
        )}

        <Reveal theme={site.theme} sectionId="projects" index={2}>
          <article className="mt-10 max-w-3xl border-t pt-8" style={{ borderColor: 'var(--border)' }}>
            <h2 className="font-heading text-[1.65rem] font-semibold">About this project</h2>
            <RichText text={project.description} className="mt-4" style={{ color: 'var(--muted)' }} />
          </article>
        </Reveal>

        {related.length > 0 && (
          <>
            <h2 className="font-heading mt-20 text-3xl font-semibold">More projects</h2>
            <div className="projects-grid mt-8">
              {related.map((p, i) => <ProjectCard key={p.slug} project={p} theme={site.theme} index={i} />)}
            </div>
          </>
        )}
      </Container>

      {lightbox && (
        <div className="fixed inset-0 z-[80] grid place-items-center px-5" role="dialog" aria-modal="true"
          aria-label={lightbox.alt} style={{ background: 'rgba(26,29,33,0.82)' }}
          onClick={() => setLightbox(null)}>
          <figure className="max-h-[88vh] max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <img src={assetUrl(lightbox.url)} alt={lightbox.alt}
              className="max-h-[80vh] w-full object-contain" style={{ borderRadius: 'var(--radius)' }} />
            {lightbox.caption && <figcaption className="mt-3 text-center text-sm" style={{ color: '#F4EFE6' }}>{lightbox.caption}</figcaption>}
          </figure>
          <button type="button" aria-label="Close image" className="btn-ghost absolute right-5 top-5 p-2"
            style={{ color: '#F4EFE6', borderColor: '#F4EFE6' }} onClick={() => setLightbox(null)}>
            <X size={18} />
          </button>
        </div>
      )}
    </main>
  );
}
