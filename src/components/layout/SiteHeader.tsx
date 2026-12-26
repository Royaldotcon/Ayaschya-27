'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X, ExternalLink } from 'lucide-react';
import { AyaschyaLogo } from '@/components/artwork/BrandLogos';
import { Button } from '@/components/ui/Button';

interface SiteHeaderProps {
  texavisionUrl?: string;
}

export function SiteHeader({ texavisionUrl = 'https://texavision.co.in' }: SiteHeaderProps) {
  const [open, setOpen] = useState(false);

  const navItems = [
    { label: 'Home', href: '/' },
    { label: 'Events', href: '/events' },
    { label: 'Team', href: '/team' },
    { label: 'About', href: '/about' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Contact', href: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[rgba(34,240,140,0.14)] bg-[#050A08]/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-3 whitespace-nowrap">
          <AyaschyaLogo className="h-9 w-9 shrink-0" />
          <div className="leading-tight">
            <span className="block font-sans text-base font-bold tracking-tight text-[#F2F7F4]">
              AYASCHYA <span className="text-[#22F08C]">27</span>
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#98ABA2]">
              GCETTS // TEXAVISION 2K27
            </span>
          </div>
        </Link>

        <nav
          className="hidden items-center gap-4 font-mono text-[11px] uppercase tracking-[0.14em] lg:flex xl:gap-6 xl:tracking-[0.16em]"
          aria-label="Primary Navigation"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-[#C2D4CA] transition-colors duration-150 ease-out hover:text-[#22F08C]"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={texavisionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 whitespace-nowrap text-[#C2D4CA] transition-colors duration-150 ease-out hover:text-[#22F08C]"
          >
            Texavision <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        </nav>

        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <Button
            href="/admin/login"
            variant="secondary"
            className="whitespace-nowrap px-3.5 py-2 text-[11px]"
          >
            Admin Login
          </Button>
          <Button
            href="/student/login"
            variant="quiet"
            className="whitespace-nowrap px-4 py-2 text-[11px]"
          >
            Participate Now
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav-drawer"
          aria-label="Toggle navigation menu"
          className="shrink-0 rounded-lg border border-[rgba(34,240,140,0.22)] bg-[#050A08]/80 p-2 text-[#F2F7F4] lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile & Tablet Drawer Nav */}
      {open && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[rgba(34,240,140,0.16)] bg-[#050A08]/95 px-4 py-5 backdrop-blur-lg lg:hidden"
        >
          <nav
            className="flex flex-col gap-3 font-mono text-xs uppercase tracking-[0.16em]"
            aria-label="Mobile Navigation"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-2 py-2 text-[#C2D4CA] transition-colors hover:bg-[rgba(34,240,140,0.08)] hover:text-[#22F08C]"
              >
                {item.label}
              </Link>
            ))}
            <a
              href={texavisionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-2 text-[#C2D4CA] hover:text-[#22F08C]"
            >
              Texavision <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <div className="flex flex-col gap-2 pt-2">
              <Button href="/admin/login" variant="secondary" className="w-full">
                Admin Login
              </Button>
              <Button href="/student/login" variant="primary" className="w-full">
                Participate Now
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
