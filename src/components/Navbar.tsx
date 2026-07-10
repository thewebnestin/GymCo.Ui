'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Dumbbell, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const Navbar: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const getDashboardLink = () => {
    if (!user) return '/';
    if (user.roles.includes('PlatformAdmin')) return '/superadmin';
    if (user.roles.includes('TenantAdmin') || user.roles.includes('Trainer')) return '/admin';
    return '/member';
  };

  const toggleMenu = () => setIsOpen(!isOpen);

  return (
    <>
      <nav style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        zIndex: 100,
        background: 'rgba(8, 8, 8, 0.75)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
        padding: '1.1rem 2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        transition: 'var(--transition)'
      }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', color: '#FFFFFF' }}>
          <div style={{
            background: 'var(--accent)',
            borderRadius: '8px',
            padding: '0.4rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Dumbbell size={20} style={{ color: '#000000' }} />
          </div>
          <span style={{ fontWeight: 700, fontSize: '1.3rem', letterSpacing: '-0.04em' }}>
            Gym<span style={{ color: 'var(--accent)' }}>Co</span>
          </span>
        </Link>

        {/* Desktop Links */}
        <div className="desktop-nav">
          <a href="#features" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500 }}>Features</a>
          <a href="#pricing" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500 }}>Pricing</a>
          <a href="#about" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500 }}>About</a>
        </div>

        {/* Desktop Actions */}
        <div className="desktop-nav">
          {isAuthenticated ? (
            <>
              <Link href={getDashboardLink()} className="btn-secondary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}>
                Dashboard
              </Link>
              <button onClick={logout} className="btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem', background: 'var(--error)', color: '#FFFFFF' }}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/auth/login" style={{ color: '#FFFFFF', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600, marginRight: '1rem' }}>
                Login
              </Link>
              <Link href="/auth/tenant-signup" className="btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}>
                Onboard Gym
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle Button */}
        <button onClick={toggleMenu} className="mobile-menu-btn" aria-label="Toggle Menu">
          {isOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </nav>

      {/* Fullscreen Mobile Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100vh',
              background: '#080808',
              zIndex: 99,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '2rem',
              gap: '2.5rem'
            }}
          >
            {/* Big Navlinks */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
              <a 
                href="#features" 
                onClick={toggleMenu} 
                style={{ color: '#FFFFFF', textDecoration: 'none', fontSize: '2.25rem', fontWeight: 700, letterSpacing: '-0.02em' }}
              >
                Features
              </a>
              <a 
                href="#pricing" 
                onClick={toggleMenu} 
                style={{ color: '#FFFFFF', textDecoration: 'none', fontSize: '2.25rem', fontWeight: 700, letterSpacing: '-0.02em' }}
              >
                Pricing
              </a>
              <a 
                href="#about" 
                onClick={toggleMenu} 
                style={{ color: '#FFFFFF', textDecoration: 'none', fontSize: '2.25rem', fontWeight: 700, letterSpacing: '-0.02em' }}
              >
                About
              </a>
            </div>

            <div style={{
              width: '100%',
              maxWidth: '280px',
              height: '1px',
              background: 'var(--border-color)'
            }} />

            {/* Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '280px', gap: '1rem', textAlign: 'center' }}>
              {isAuthenticated ? (
                <>
                  <Link 
                    href={getDashboardLink()} 
                    onClick={toggleMenu} 
                    className="btn-secondary" 
                    style={{ padding: '0.85rem', width: '100%' }}
                  >
                    Go to Dashboard
                  </Link>
                  <button 
                    onClick={() => { toggleMenu(); logout(); }} 
                    className="btn-primary" 
                    style={{ padding: '0.85rem', width: '100%', background: 'var(--error)', color: '#FFFFFF' }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link 
                    href="/auth/login" 
                    onClick={toggleMenu} 
                    style={{ color: '#FFFFFF', textDecoration: 'none', fontSize: '1.1rem', fontWeight: 600, padding: '0.5rem' }}
                  >
                    Login
                  </Link>
                  <Link 
                    href="/auth/tenant-signup" 
                    onClick={toggleMenu} 
                    className="btn-primary" 
                    style={{ padding: '0.85rem', width: '100%' }}
                  >
                    Onboard Gym
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
