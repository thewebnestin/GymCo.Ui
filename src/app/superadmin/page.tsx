'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Dumbbell, LogOut, Users, Activity, Plus, Shield, Globe } from 'lucide-react';

interface TenantDto {
  id: string;
  name: string;
  identifier: string;
  createdAt: string;
}

export default function SuperAdminDashboard() {
  const { user, logout } = useAuth();
  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: Fetch all onboarded tenants on mount
  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const response = await api.get('/api/Tenants');
        // Parse our standardized ApiResponse wrapper
        setTenants(response.data.data.items || []);
      } catch (err: any) {
        setErrorMsg('Failed to load tenants. Please verify network connectivity.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchTenants();
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-primary)',
      color: '#FFFFFF',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Platform Header */}
      <header style={{
        background: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        padding: '1.25rem 2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{
            background: 'var(--accent)',
            borderRadius: '6px',
            padding: '0.35rem',
            display: 'flex'
          }}>
            <Shield size={18} style={{ color: '#000000' }} />
          </div>
          <span style={{ fontWeight: 700, fontSize: '1.15rem', letterSpacing: '-0.03em' }}>
            GymCo <span style={{ color: 'var(--accent)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', border: '1px solid var(--accent-border)', padding: '0.15rem 0.4rem', borderRadius: '4px', marginLeft: '0.5rem' }}>SuperAdmin</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Logged in as: <strong style={{ color: '#FFFFFF' }}>{user?.firstName} {user?.lastName}</strong>
          </span>
          <button 
            onClick={logout} 
            style={{
              background: 'transparent',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              borderRadius: '6px',
              padding: '0.45rem 1rem',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              cursor: 'pointer',
              transition: 'var(--transition)'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#FFFFFF'; e.currentTarget.style.borderColor = 'var(--error)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border-color)'; }}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="section-container" style={{ flexGrow: 1, padding: '3rem 2rem', display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        {/* Welcome Section */}
        <div>
          <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem' }}>Platform Control Panel</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Monitor dynamic tenant containers, manage subscription states, and review global metrics.
          </p>
        </div>

        {/* Metric Cards Row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.5rem'
        }}>
          <div className="card-glass" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'var(--accent-muted)', padding: '0.75rem', borderRadius: '10px', display: 'flex', border: '1px solid var(--accent-border)' }}>
              <Globe size={24} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Total Gyms Onboarded</span>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>{isLoading ? '...' : tenants.length}</h3>
            </div>
          </div>

          <div className="card-glass" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(48, 209, 88, 0.1)', padding: '0.75rem', borderRadius: '10px', display: 'flex', border: '1px solid rgba(48, 209, 88, 0.2)' }}>
              <Activity size={24} style={{ color: 'var(--success)' }} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Database Instance</span>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.5rem', color: 'var(--success)' }}>Neon PostgreSQL</h3>
            </div>
          </div>

          <div className="card-glass" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(255, 159, 10, 0.1)', padding: '0.75rem', borderRadius: '10px', display: 'flex', border: '1px solid rgba(255, 159, 10, 0.2)' }}>
              <Users size={24} style={{ color: 'var(--warning)' }} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Total Users Managed</span>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>Global Mode</h3>
            </div>
          </div>
        </div>

        {/* Tenant Table List */}
        <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Active Tenants (Gyms)</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                List of registered independent tenant databases and subdomains.
              </p>
            </div>
            <Link href="/auth/tenant-signup" className="btn-primary" style={{ textDecoration: 'none', padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Plus size={16} /> Add Tenant
            </Link>
          </div>

          {isLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
              <div style={{ width: '30px', height: '30px', border: '3px solid rgba(235, 245, 91, 0.1)', borderTop: '3px solid var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
            </div>
          ) : errorMsg ? (
            <div style={{ color: 'var(--error)', padding: '2rem', textAlign: 'center', fontSize: '0.9rem' }}>{errorMsg}</div>
          ) : tenants.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              No tenants onboarded yet. Get started by registering a new Gym brand!
            </div>
          ) : (
            <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '1rem' }}>Gym Name</th>
                    <th style={{ padding: '1rem' }}>Subdomain</th>
                    <th style={{ padding: '1rem' }}>Tenant ID</th>
                    <th style={{ padding: '1rem' }}>Created At</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map((tenant) => (
                    <tr key={tenant.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.01)'} onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '1rem', fontWeight: 600 }}>{tenant.name}</td>
                      <td style={{ padding: '1rem', color: 'var(--accent)' }}>
                        {tenant.identifier}.gymco.com
                      </td>
                      <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                        {tenant.id}
                      </td>
                      <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                        {new Date(tenant.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
