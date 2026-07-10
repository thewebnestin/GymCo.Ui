'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { 
  Dumbbell, LogOut, Users, Clock, CreditCard, Plus, Search, Check, X, Calendar, DollarSign, User as UserIcon
} from 'lucide-react';
import { motion } from 'framer-motion';

interface MemberDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  membershipStatus: string;
  joinedDate: string;
}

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

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'members' | 'attendance' | 'payments' | 'profile'>('members');

  // Lists & States
  const [members, setMembers] = useState<MemberDto[]>([]);
  const [attendance, setAttendance] = useState<AttendanceDto[]>([]);
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');

  // Form Modals / Forms States
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  
  // Check-In Form State
  const [showCheckInForm, setShowCheckInForm] = useState(false);
  const [checkInMemberId, setCheckInMemberId] = useState('');

  // Payment Form State
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentMemberId, setPaymentMemberId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');

  // 1. Fetch data depending on active tab
  const fetchData = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      if (activeTab === 'members') {
        const res = await api.get('/api/Members');
        setMembers(res.data.data.items || []);
      } else if (activeTab === 'attendance') {
        const res = await api.get('/api/Attendance');
        setAttendance(res.data.data.items || []);
      } else if (activeTab === 'payments') {
        const res = await api.get('/api/Payments');
        setPayments(res.data.data.items || []);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Error communicating with API.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  // 2. Action: Register Member
  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await api.post('/api/Members', {
        firstName,
        lastName,
        email,
        phoneNumber: phone,
        dateOfBirth: '2000-01-01T00:00:00Z',
        joinedDate: new Date().toISOString(),
        password
      });
      // Reset & Reload
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setShowMemberForm(false);
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to create member.');
    }
  };

  // 3. Action: Check-In Member
  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await api.post('/api/Attendance/checkin', {
        memberId: checkInMemberId,
        checkInTime: new Date().toISOString()
      });
      setCheckInMemberId('');
      setShowCheckInForm(false);
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to check in member.');
    }
  };

  // 4. Action: Check-Out Member
  const handleCheckOut = async (attendanceId: string) => {
    setErrorMsg('');
    try {
      await api.post(`/api/Attendance/checkout/${attendanceId}`);
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to check out member.');
    }
  };

  // 5. Action: Log Payment
  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await api.post('/api/Payments', {
        memberId: paymentMemberId,
        amount: parseFloat(paymentAmount),
        paymentDate: new Date().toISOString(),
        paymentMethodId: '00000000-0000-0000-0000-000000000000', // Default / empty GUID
        notes: paymentNotes
      });
      setPaymentMemberId('');
      setPaymentAmount('');
      setPaymentNotes('');
      setShowPaymentForm(false);
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to log payment.');
    }
  };

  // Filtered members list for searching
  const filteredMembers = members.filter(m => 
    `${m.firstName} ${m.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-primary)',
      color: '#FFFFFF',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Admin Dashboard Header */}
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
            GymCo <span style={{ color: 'var(--accent)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', border: '1px solid var(--accent-border)', padding: '0.15rem 0.4rem', borderRadius: '4px', marginLeft: '0.5rem' }}>Management</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Welcome back, <strong style={{ color: '#FFFFFF' }}>{user?.firstName}</strong>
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

      {/* Main Dashboard Workspace */}
      <main className="section-container" style={{ flexGrow: 1, padding: '3.5rem 2.5rem', display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        
        {/* Statistics Widgets */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
          <div className="card-glass" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'var(--accent-muted)', padding: '0.75rem', borderRadius: '10px', display: 'flex', border: '1px solid var(--accent-border)' }}>
              <Users size={24} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Active Members</span>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>
                {members.filter(m => m.membershipStatus === 'Active').length}
              </h3>
            </div>
          </div>

          <div className="card-glass" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(48, 209, 88, 0.1)', padding: '0.75rem', borderRadius: '10px', display: 'flex', border: '1px solid rgba(48, 209, 88, 0.2)' }}>
              <Clock size={24} style={{ color: 'var(--success)' }} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Current Sessions</span>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>
                {attendance.filter(a => !a.checkOutTime).length}
              </h3>
            </div>
          </div>

          <div className="card-glass" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ background: 'rgba(255, 159, 10, 0.1)', padding: '0.75rem', borderRadius: '10px', display: 'flex', border: '1px solid rgba(255, 159, 10, 0.2)' }}>
              <CreditCard size={24} style={{ color: 'var(--warning)' }} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Total Revenue Logged</span>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>
                ${payments.reduce((acc, curr) => acc + curr.amount, 0).toFixed(2)}
              </h3>
            </div>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <div style={{ 
          display: 'flex', 
          gap: '0.5rem', 
          borderBottom: '1px solid var(--border-color)', 
          paddingBottom: '0.1rem',
          overflowX: 'auto'
        }}>
          {(['members', 'attendance', 'payments', 'profile'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                background: 'transparent',
                border: 'none',
                color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
                borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
                padding: '0.75rem 1.5rem',
                fontSize: '0.95rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'var(--transition)',
                textTransform: 'capitalize',
                whiteSpace: 'nowrap'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Global Error Banner */}
        {errorMsg && (
          <div style={{ background: 'rgba(255, 69, 58, 0.1)', border: '1px solid rgba(255, 69, 58, 0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--error)', fontSize: '0.85rem' }}>
            {errorMsg}
          </div>
        )}

        {/* Dynamic Action Forms Panels */}
        {showMemberForm && (
          <div className="card-glass" style={{ border: '1px solid var(--accent-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Add New Gym Member</h3>
              <X size={18} onClick={() => setShowMemberForm(false)} style={{ cursor: 'pointer' }} />
            </div>
            <form onSubmit={handleCreateMember} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.25rem' }}>
              <input type="text" placeholder="First Name" required className="input-premium" value={firstName} onChange={e => setFirstName(e.target.value)} />
              <input type="text" placeholder="Last Name" required className="input-premium" value={lastName} onChange={e => setLastName(e.target.value)} />
              <input type="email" placeholder="Email Address" required className="input-premium" value={email} onChange={e => setEmail(e.target.value)} />
              <input type="text" placeholder="Phone Number" required className="input-premium" value={phone} onChange={e => setPhone(e.target.value)} />
              <input type="password" placeholder="User Password (for Member login)" required className="input-premium" value={password} onChange={e => setPassword(e.target.value)} style={{ gridColumn: 'span 2' }} />
              <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowMemberForm(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Register Member</button>
              </div>
            </form>
          </div>
        )}

        {showCheckInForm && (
          <div className="card-glass" style={{ border: '1px solid var(--accent-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Log Member Attendance Check-In</h3>
              <X size={18} onClick={() => setShowCheckInForm(false)} style={{ cursor: 'pointer' }} />
            </div>
            <form onSubmit={handleCheckIn} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <select 
                required 
                className="input-premium" 
                value={checkInMemberId} 
                onChange={e => setCheckInMemberId(e.target.value)}
                style={{ flexGrow: 1 }}
              >
                <option value="">Select Member to Check In</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.firstName} {m.lastName} ({m.email})</option>
                ))}
              </select>
              <button type="button" className="btn-secondary" onClick={() => setShowCheckInForm(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Execute Check-In</button>
            </form>
          </div>
        )}

        {showPaymentForm && (
          <div className="card-glass" style={{ border: '1px solid var(--accent-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Log New Membership Payment</h3>
              <X size={18} onClick={() => setShowPaymentForm(false)} style={{ cursor: 'pointer' }} />
            </div>
            <form onSubmit={handleCreatePayment} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <select 
                required 
                className="input-premium" 
                value={paymentMemberId} 
                onChange={e => setPaymentMemberId(e.target.value)}
                style={{ gridColumn: 'span 2' }}
              >
                <option value="">Select Member paying billing</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>
                ))}
              </select>
              <input type="number" step="0.01" required placeholder="Amount ($)" className="input-premium" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} />
              <input type="text" placeholder="Notes (e.g., July Membership)" className="input-premium" value={paymentNotes} onChange={e => setPaymentNotes(e.target.value)} />
              <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowPaymentForm(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Log Payment</button>
              </div>
            </form>
          </div>
        )}

        {/* Tab Workspace View rendering dynamic lists */}
        {activeTab === 'members' && (
          <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ position: 'relative', width: '100%', maxWidth: '320px' }}>
                <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  className="input-premium" 
                  placeholder="Search members..." 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
              <button onClick={() => setShowMemberForm(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.2rem' }}>
                <Plus size={16} /> Add Member
              </button>
            </div>

            {isLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
                <div style={{ width: '30px', height: '30px', border: '3px solid rgba(235, 245, 91, 0.1)', borderTop: '3px solid var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            ) : filteredMembers.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem' }}>No members registered yet.</div>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ padding: '1rem' }}>Name</th>
                      <th style={{ padding: '1rem' }}>Email</th>
                      <th style={{ padding: '1rem' }}>Phone</th>
                      <th style={{ padding: '1rem' }}>Status</th>
                      <th style={{ padding: '1rem' }}>Joined Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((m) => (
                      <tr key={m.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '1rem', fontWeight: 600 }}>{m.firstName} {m.lastName}</td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{m.email}</td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{m.phoneNumber}</td>
                        <td style={{ padding: '1rem' }}>
                          <span className={m.membershipStatus === 'Active' ? 'badge-active' : 'badge-inactive'}>
                            {m.membershipStatus}
                          </span>
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{new Date(m.joinedDate).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Today's Live Check-Ins</h3>
              <button onClick={() => setShowCheckInForm(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.2rem' }}>
                <Plus size={16} /> Check In Member
              </button>
            </div>

            {isLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
                <div style={{ width: '30px', height: '30px', border: '3px solid rgba(235, 245, 91, 0.1)', borderTop: '3px solid var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            ) : attendance.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem' }}>No check-ins logged today.</div>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ padding: '1rem' }}>Member Name</th>
                      <th style={{ padding: '1rem' }}>Check In</th>
                      <th style={{ padding: '1rem' }}>Check Out</th>
                      <th style={{ padding: '1rem' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.map((a) => (
                      <tr key={a.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '1rem', fontWeight: 600 }}>{a.memberFullName}</td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Calendar size={14} />
                            {new Date(a.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                          {a.checkOutTime ? (
                            new Date(a.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          ) : (
                            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Active In Gym</span>
                          )}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          {!a.checkOutTime && (
                            <button 
                              onClick={() => handleCheckOut(a.id)}
                              className="btn-secondary" 
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', border: '1px solid var(--accent)', color: 'var(--accent)' }}
                            >
                              Check Out
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Billing & Payment Ledger</h3>
              <button onClick={() => setShowPaymentForm(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.2rem' }}>
                <Plus size={16} /> Log Payment
              </button>
            </div>

            {isLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
                <div style={{ width: '30px', height: '30px', border: '3px solid rgba(235, 245, 91, 0.1)', borderTop: '3px solid var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            ) : payments.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem' }}>No payments logged yet.</div>
            ) : (
              <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border-color)' }}>
                      <th style={{ padding: '1rem' }}>Member Name</th>
                      <th style={{ padding: '1rem' }}>Amount</th>
                      <th style={{ padding: '1rem' }}>Date</th>
                      <th style={{ padding: '1rem' }}>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '1rem', fontWeight: 600 }}>{p.memberFullName}</td>
                        <td style={{ padding: '1rem', color: 'var(--success)', fontWeight: 700 }}>
                          ${p.amount.toFixed(2)}
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                          {new Date(p.paymentDate).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{p.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-glass"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '2.5rem',
              maxWidth: '650px',
              margin: '0 auto',
              width: '100%',
              padding: '2.5rem 2rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{
                background: 'var(--accent)',
                borderRadius: '50%',
                padding: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 20px var(--accent-muted)',
                border: '2px solid rgba(255, 255, 255, 0.1)'
              }}>
                <UserIcon size={36} style={{ color: '#000000' }} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{user?.firstName} {user?.lastName}</h3>
                <span className="badge-active" style={{ fontSize: '0.75rem', marginTop: '0.4rem', display: 'inline-block' }}>
                  Gym Administrator
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Email Address</span>
                <strong style={{ fontSize: '0.95rem' }}>{user?.email}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>User Role</span>
                <strong style={{ fontSize: '0.95rem', color: 'var(--accent)' }}>{user?.roles.join(', ')}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Gym Tenant ID</span>
                <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--accent)' }}>{user?.tenantId}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>System User ID</span>
                <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{user?.id}</span>
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
