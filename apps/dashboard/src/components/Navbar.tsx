'use client';

// ─── Navbar Component (Design §7.1) ───
// 48px tall shell header: Project switcher, tab navigation, user badge.

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Glyph } from './Glyph';

interface NavbarProps {
  currentProject: string | null;
  onProjectChange?: (slug: string) => void;
}

export function Navbar({
  currentProject,
  onProjectChange,
}: NavbarProps) {
  const pathname = usePathname();
  const [projects, setProjects] = useState<{ slug: string; platform: string }[]>([]);
  const [userEmail, setEmail] = useState('');
  useEffect(() => {
    fetch('/api/projects')
      .then((r) => (r.ok ? r.json() : { projects: [] }))
      .then((d) => {
        setProjects(d.projects);
        setEmail(d.user?.email ?? '');
      })
      .catch(() => setProjects([]));
  }, [currentProject]);

  const navItems = [
    { label: 'Issues', href: '/' },
    { label: 'Status', href: '/status' },
    // The load generator refuses to run in production
    ...(process.env.NODE_ENV === 'production' ? [] : [{ label: 'Flood Lab', href: '/flood' }]),
    { label: 'Settings', href: '/settings' },
  ];

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    window.location.assign('/sign-in');
  }

  return (
    <header className="shell">
      <Link href="/" className="brand">
        <Glyph hash="fingerprint" level="error" size={20} />
        <span>Fingerprint</span>
      </Link>

      {currentProject && (
        <select aria-label="Project" className="project-select" value={currentProject} onChange={(e) => onProjectChange?.(e.target.value)}>
          {/* Until the list loads, keep the current project selectable */}
          {(projects.length ? projects : [{ slug: currentProject, platform: '' }]).map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.slug}
            </option>
          ))}
        </select>
      )}

      <nav>
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} aria-current={(item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)) ? 'page' : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="account">
        <span className="email">{userEmail}</span>
        <button type="button" onClick={signOut}>Sign out</button>
      </div>
    </header>
  );
}
