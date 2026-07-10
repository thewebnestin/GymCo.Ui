'use client';

import React, { useLayoutEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  // useLayoutEffect runs synchronously before paint.
  // This ensures the page content is NEVER rendered before auth is verified.
  useLayoutEffect(() => {
    if (isLoading) return; // Still resolving token — stay on loading screen

    if (!isAuthenticated || !user) {
      router.replace('/auth/login');
      return;
    }

    const hasAccess = user.roles.some((role) => allowedRoles.includes(role));
    if (!hasAccess) {
      // Redirect to appropriate dashboard based on the user's actual role
      if (user.roles.includes('PlatformAdmin')) {
        router.replace('/superadmin');
      } else if (user.roles.includes('TenantAdmin') || user.roles.includes('Trainer')) {
        router.replace('/admin');
      } else {
        router.replace('/member');
      }
      return;
    }

    // User has access — allow rendering
    setIsAuthorized(true);
  }, [isLoading, isAuthenticated, user, allowedRoles, router]);

  // While loading or not yet authorized, show the premium loading screen
  if (isLoading || !isAuthorized) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        width: '100vw',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#080808',
        color: '#FFFFFF',
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 9999,
      }}>
        {/* Animated Premium Light Yellow Spinner */}
        <div style={{
          width: '40px',
          height: '40px',
          border: '3px solid rgba(235, 245, 91, 0.1)',
          borderTop: '3px solid #EBF55B',
          borderRadius: '50%',
          animation: 'spin 0.8s cubic-bezier(0.68, -0.55, 0.27, 1.55) infinite',
        }} />
        <p style={{ 
          marginTop: '20px', 
          fontSize: '0.8rem', 
          color: '#8E8E93', 
          letterSpacing: '0.2em', 
          textTransform: 'uppercase',
          fontWeight: 600
        }}>
          Verifying Access...
        </p>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return <>{children}</>;
};
export default RoleGuard;
