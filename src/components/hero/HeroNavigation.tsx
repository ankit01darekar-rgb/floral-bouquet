"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { siteContent } from "@/data/siteContent";

interface HeroNavigationProps {
  visible: boolean;
  onHome: () => void;
}

/** Wordmark on the left, minimal navigation on the right, sheet menu on phones. */
export default function HeroNavigation({ visible, onHome }: HeroNavigationProps) {
  const { brand, navigation, ui } = siteContent;
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header" data-visible={visible}>
      <a
        className="site-header__brand wordmark"
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onHome();
        }}
      >
        {brand.name}
      </a>

      <nav className="site-nav" aria-label="Primary">
        <ul className="site-nav__list">
          {navigation.map((item) => (
            <li key={item.label}>
              <a className="site-nav__link" href={item.href}>
                <span>{item.label}</span>
                {"count" in item && <span className="site-nav__count">{item.count}</span>}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <button
        type="button"
        className="site-header__toggle eyebrow"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? ui.close : ui.menu}
      </button>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            className="mobile-menu"
            aria-label="Mobile"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <ul>
              {navigation.map((item, i) => (
                <motion.li
                  key={item.label}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.06 * i + 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  <a href={item.href} onClick={() => setOpen(false)}>
                    {item.label}
                    {"count" in item && <span className="site-nav__count">{item.count}</span>}
                  </a>
                </motion.li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
