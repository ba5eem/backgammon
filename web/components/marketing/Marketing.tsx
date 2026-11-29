import Link from 'next/link';
import Image from 'next/image';
import type { ReactNode } from 'react';

export function Brand() {
  return (
    <Link
      href="/"
      prefetch={false}
      className="mk-brand"
      aria-label="Matchroom home"
    >
      <span className="mk-brand-symbol" aria-hidden="true">
        <i />
        <i />
      </span>
      <span>
        matchroom<span className="mk-brand-period">.</span>
      </span>
    </Link>
  );
}

export function PlayLink({
  label = 'Play now',
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <Link
      prefetch={false}
      className={`mk-button mk-primary${compact ? ' mk-button-compact' : ''}`}
      href="/play"
    >
      {label}
      <span aria-hidden="true">↗</span>
    </Link>
  );
}

export function TextLink({
  href,
  children,
  inverse = false,
}: {
  href: string;
  children: ReactNode;
  inverse?: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={`mk-text-link${inverse ? ' mk-inverse-link' : ''}`}
    >
      {children}
      <span aria-hidden="true">↗</span>
    </Link>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="mk-kicker">{children}</span>;
}

export function NativeCapture({
  name,
  alt,
  label,
  priority = false,
}: {
  name: string;
  alt: string;
  label?: string;
  priority?: boolean;
}) {
  return (
    <figure className="mk-capture">
      <picture>
        <source media="(max-width: 600px) and (max-resolution: 1.7dppx)"
          srcSet={`/marketing/${name}-320.webp`} />
        <Image
          unoptimized
          src={`/marketing/${name}.webp`}
          alt={alt}
          width={720}
          height={1560}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
        />
      </picture>
      {label && <figcaption>{label}</figcaption>}
    </figure>
  );
}

export function Portrait({ id, size = 92 }: { id: string; size?: number }) {
  return (
    <Image
      unoptimized
      src={`/marketing/portraits/${id}.webp`}
      width={size}
      height={size}
      alt=""
      className="mk-portrait"
    />
  );
}

export function EndSection({ title = 'Your next move.' }: { title?: string }) {
  return (
    <section className="mk-end">
      <div className="mk-wrap mk-end-inner">
        <div>
          <Tag>PLAY MATCHROOM</Tag>
          <h2>{title}</h2>
        </div>
        <PlayLink label="Play backgammon" />
      </div>
    </section>
  );
}
