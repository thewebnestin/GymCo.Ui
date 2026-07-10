'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Dumbbell } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();

  const getDashboardLink = () => {
    if (!user) return '/';
    if (user.roles.includes('PlatformAdmin')) return '/superadmin';
    if (user.roles.includes('TenantAdmin') || user.roles.includes('Trainer')) return '/admin';
    return '/member';
  };

  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      zIndex: 100,
      background: 'rgba(8, 8, 8, 0.75)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
      padding: '1.1rem 2.5rem',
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

      <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
        <a href="#features" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500, transition: 'var(--transition)' }} onMouseEnter={(e) => e.currentTarget.style.color = '#FFFFFF'} onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}>Features</a>
        <a href="#pricing" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500, transition: 'var(--transition)' }} onMouseEnter={(e) => e.currentTarget.style.color = '#FFFFFF'} onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}>Pricing</a>
        <a href="#about" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500, transition: 'var(--transition)' }} onMouseEnter={(e) => e.currentTarget.style.color = '#FFFFFF'} onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}>About</a>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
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
            <Link href="/auth/login" style={{ color: '#FFFFFF', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600, transition: 'var(--transition)' }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--accent)'} onMouseLeave={(e) => e.currentTarget.style.color = '#FFFFFF'}>
              Login
            </Link>
            <Link href="/auth/tenant-signup" className="btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}>
              Onboard Gym
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
