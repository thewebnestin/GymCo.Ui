'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Dumbbell, LogOut, Calendar, DollarSign, Activity, CreditCard } from 'lucide-react';

interface AttendanceDto {
  id: string;
  memberId: string;
  memberFullName: string;
  checkInTime: string;
  checkOutTime: string | null;
}

interface PaymentDto {
  id: string;
  memberFullName: string;
  amount: number;
  paymentDate: string;
  notes: string;
}

export default function MemberDashboard() {
  const { user, logout } = useAuth();
  const [attendance, setAttendance] = useState<AttendanceDto[]>([]);
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const fetchMemberData = async () => {
      setIsLoading(true);
      setErrorMsg('');
      try {
        // Query global tenant logs; database automatically query filters to user's TenantId.
        // We filter client-side for the user's specific records.
        const [attendanceRes, paymentsRes] = await Promise.all([
          api.get('/api/Attendance'),
          api.get('/api/Payments')
        ]);
        
        // Since current user is member, filter logs by name or id match
        const allAttendance: AttendanceDto[] = attendanceRes.data.data.items || [];
        const allPayments: PaymentDto[] = paymentsRes.data.data.items || [];

        const fullName = `${user?.firstName} ${user?.lastName}`.trim().toLowerCase();

        const memberAttendance = allAttendance.filter(a => 
          a.memberFullName.trim().toLowerCase() === fullName
        );
        
        const memberPayments = allPayments.filter(p => 
          p.memberFullName.trim().toLowerCase() === fullName
        );

        setAttendance(memberAttendance);
        setPayments(memberPayments);
      } catch (err: any) {
        setErrorMsg('Failed to load member records. Please contact gym administration.');
      } finally {
        setIsLoading(false);
      }
    };

    if (user) {
      fetchMemberData();
    }
  }, [user]);

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-primary)',
      color: '#FFFFFF',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Member Header */}
      <header style={{
        background: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        padding: '1.25rem 2.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ background: 'var(--accent)', borderRadius: '6px', padding: '0.35rem', display: 'flex' }}>
            <Dumbbell size={18} style={{ color: '#000000' }} />
          </div>
          <span style={{ fontWeight: 700, fontSize: '1.2rem', letterSpacing: '-0.04em' }}>
            Gym<span style={{ color: 'var(--accent)' }}>Co</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Welcome, <strong style={{ color: '#FFFFFF' }}>{user?.firstName}</strong>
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

      {/* Member Dashboard Panel */}
      <main className="section-container" style={{ flexGrow: 1, padding: '3.5rem 2.5rem', display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        
        {/* Profile and Membership State Card */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2rem', alignItems: 'stretch' }}>
          <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gym Member Profile</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 700 }}>{user?.firstName} {user?.lastName}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              <div>Email: <strong style={{ color: '#FFFFFF' }}>{user?.email}</strong></div>
              <div>Tenant ID: <span style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{user?.tenantId}</span></div>
            </div>
          </div>

          <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center', borderLeft: '4px solid var(--accent)' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Membership Status</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="badge-active" style={{ fontSize: '1rem', padding: '0.4rem 1rem' }}>Active Member</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Full access to facilities, equipment, and automated attendance logging.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div style={{ background: 'rgba(255, 69, 58, 0.1)', border: '1px solid rgba(255, 69, 58, 0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--error)', fontSize: '0.85rem' }}>
            {errorMsg}
          </div>
        )}

        {/* Dashboard Sections Split */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.5rem', alignItems: 'start' }}>
          
          {/* Attendance History Card */}
          <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Activity size={20} style={{ color: 'var(--accent)' }} />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Your Attendance History</h3>
            </div>

            {isLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                <div style={{ width: '24px', height: '24px', border: '2.5px solid rgba(235, 245, 91, 0.1)', borderTop: '2.5px solid var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            ) : attendance.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '1rem' }}>No attendance sessions logged yet.</p>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ padding: '0.75rem' }}>Date</th>
                      <th style={{ padding: '0.75rem' }}>Checked In</th>
                      <th style={{ padding: '0.75rem' }}>Checked Out</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.map((a) => (
                      <tr key={a.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '0.75rem', fontWeight: 600 }}>{new Date(a.checkInTime).toLocaleDateString()}</td>
                        <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>
                          {new Date(a.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>
                          {a.checkOutTime ? (
                            new Date(a.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          ) : (
                            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Active In Gym</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payment History Card */}
          <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <CreditCard size={20} style={{ color: 'var(--accent)' }} />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Your Payment Ledger</h3>
            </div>

            {isLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                <div style={{ width: '24px', height: '24px', border: '2.5px solid rgba(235, 245, 91, 0.1)', borderTop: '2.5px solid var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            ) : payments.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '1rem' }}>No payments logged yet.</p>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ padding: '0.75rem' }}>Date</th>
                      <th style={{ padding: '0.75rem' }}>Amount</th>
                      <th style={{ padding: '0.75rem' }}>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '0.75rem' }}>{new Date(p.paymentDate).toLocaleDateString()}</td>
                        <td style={{ padding: '0.75rem', color: 'var(--success)', fontWeight: 700 }}>
                          ${p.amount.toFixed(2)}
                        </td>
                        <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>{p.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          
        </div>
      </main>
    </div>
  );
}
