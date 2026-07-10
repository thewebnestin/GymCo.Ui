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
  status: string;
  joinedDate: string;
  dateOfBirth: string;
  height: number;
  weight: number;
}

interface AttendanceDto {
  id: string;
  memberId: string;
  memberName: string;
  checkedInAt: string;
  checkedOutAt: string | null;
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
  const [dob, setDob] = useState('2000-01-01');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  
  // Check-In Form State
  const [showCheckInForm, setShowCheckInForm] = useState(false);
  const [checkInMemberId, setCheckInMemberId] = useState('');

  const [tenantName, setTenantName] = useState('');
  const [tenantLogoUrl, setTenantLogoUrl] = useState('');
  const [brandingMsg, setBrandingMsg] = useState('');
  const [brandingError, setBrandingError] = useState('');
  const [isSavingBranding, setIsSavingBranding] = useState(false);

  // Payment Form State
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentMemberId, setPaymentMemberId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Calculate Age utility
  const calculateAge = (dobString: string) => {
    if (!dobString) return 0;
    const today = new Date();
    const birthDate = new Date(dobString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // Calculate BMI utility
  const calculateBmi = (wVal = weight, hVal = height) => {
    const w = parseFloat(wVal);
    const h = parseFloat(hVal);
    if (!w || !h) return null;
    const bmiVal = w / ((h / 100) * (h / 100));
    return bmiVal.toFixed(1);
  };

  const getBmiCategory = (bmi: number) => {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
  };

  // Fetch data depending on active tab
  const fetchData = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      if (activeTab === 'members') {
        const response = await api.get('/api/Members');
        setMembers(response.data.data.items || []);
      } else if (activeTab === 'attendance') {
        const response = await api.get('/api/Attendance');
        setAttendance(response.data.data.items || []);
      } else if (activeTab === 'payments') {
        const response = await api.get('/api/Payments');
        setPayments(response.data.data.items || []);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to fetch dashboard data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
      fetchTenantBranding();
    }
  }, [activeTab, user]);

  const fetchTenantBranding = async () => {
    try {
      const response = await api.get('/api/Tenants/my-gym');
      setTenantName(response.data.data.name || '');
      setTenantLogoUrl(response.data.data.logoUrl || '');
    } catch {
      setTenantName('');
      setTenantLogoUrl('');
    }
  };

  const handleUpdateBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setBrandingMsg('');
    setBrandingError('');
    setIsSavingBranding(true);

    try {
      const payload: { name?: string; logoUrl?: string } = {};
      if (tenantName.trim()) payload.name = tenantName.trim();
      if (tenantLogoUrl.trim()) payload.logoUrl = tenantLogoUrl.trim();

      await api.put('/api/Tenants/my-gym', payload);
      setBrandingMsg('Gym branding updated successfully.');
      fetchTenantBranding();
    } catch (err: any) {
      setBrandingError(err.response?.data?.message || 'Failed to update gym branding.');
    } finally {
      setIsSavingBranding(false);
    }
  };

  // Load members list once for check-in / payment selection helpers
  const [allMembersCache, setAllMembersCache] = useState<MemberDto[]>([]);
  useEffect(() => {
    if (user) {
      api.get('/api/Members').then(res => {
        setAllMembersCache(res.data.data.items || []);
      }).catch(() => {});
    }
  }, [user, activeTab]);

  // 2. Action: Create Gym Member
  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await api.post('/api/Members', {
        firstName,
        lastName,
        email,
        phoneNumber: phone,
        dateOfBirth: new Date(dob).toISOString(),
        joinedDate: new Date().toISOString(),
        height: parseFloat(height) || 0,
        weight: parseFloat(weight) || 0,
        password
      });
      
      // Reset & Reload
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setHeight('');
      setWeight('');
      setDob('2000-01-01');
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
        memberId: checkInMemberId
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
  const handleLogPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const targetMember = allMembersCache.find(m => m.id === paymentMemberId);
    if (!targetMember) {
      setErrorMsg('Invalid member selected.');
      return;
    }

    try {
      await api.post('/api/Payments', {
        memberId: paymentMemberId,
        memberFullName: `${targetMember.firstName} ${targetMember.lastName}`,
        amount: parseFloat(paymentAmount),
        paymentDate: new Date().toISOString(),
        notes: paymentNotes
      });
      setPaymentMemberId('');
      setPaymentAmount('');
      setPaymentNotes('');
      setShowPaymentForm(false);
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to process payment.');
    }
  };

  // Filter members on search query
  const filteredMembers = members.filter(m => {
    const term = searchQuery.toLowerCase();
    return (
      m.firstName.toLowerCase().includes(term) ||
      m.lastName.toLowerCase().includes(term) ||
      m.email.toLowerCase().includes(term)
    );
  });

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-primary)',
      color: '#FFFFFF',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Header Bar */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '14px',
            overflow: 'hidden',
            display: 'grid',
            placeItems: 'center',
            background: 'var(--accent)'
          }}>
            {tenantLogoUrl ? (
              <img src={tenantLogoUrl} alt="Gym logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Dumbbell size={18} style={{ color: '#000000' }} />
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
            <span style={{ fontWeight: 700, fontSize: '1.1rem', letterSpacing: '-0.04em' }}>
              {tenantName ? `${tenantName} Admin` : 'GymCo Admin'}
            </span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {tenantName ? 'Tenant dashboard' : 'Manage tenant branding'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }} className="desktop-nav">
            Logged in: <strong style={{ color: '#FFFFFF' }}>{user?.firstName}</strong> ({user?.roles.join(', ')})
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

      {/* Main Container */}
      <main className="section-container" style={{ flexGrow: 1, padding: '2.5rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        
        {/* Dashboard Stat Cards */}
        {activeTab !== 'profile' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
            <div className="card-glass" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div style={{ background: 'rgba(235, 245, 91, 0.1)', padding: '0.75rem', borderRadius: '10px', display: 'flex', border: '1px solid rgba(235, 245, 91, 0.2)' }}>
                <Users size={24} style={{ color: 'var(--accent)' }} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Total Members</span>
                <h3 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>{allMembersCache.length}</h3>
              </div>
            </div>

            <div className="card-glass" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div style={{ background: 'rgba(48, 209, 88, 0.1)', padding: '0.75rem', borderRadius: '10px', display: 'flex', border: '1px solid rgba(48, 209, 88, 0.2)' }}>
                <Clock size={24} style={{ color: 'var(--success)' }} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Current Sessions</span>
                <h3 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>
                  {attendance.filter(a => !a.checkedOutAt).length}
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
        )}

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

        {/* Action Panels */}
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
              
              {/* DOB Picker */}
              <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Date of Birth (DOB) - Age: {calculateAge(dob)} years old</label>
                <input type="date" required className="input-premium" value={dob} onChange={e => setDob(e.target.value)} />
              </div>

              {/* Height & Weight BMI inputs */}
              <input type="number" step="0.1" placeholder="Height (cm)" required className="input-premium" value={height} onChange={e => setHeight(e.target.value)} />
              <input type="number" step="0.1" placeholder="Weight (kg)" required className="input-premium" value={weight} onChange={e => setWeight(e.target.value)} />

              {/* BMI Output */}
              {height && weight && calculateBmi() && (
                <div style={{ gridColumn: 'span 2', background: 'rgba(235, 245, 91, 0.05)', border: '1px solid rgba(235, 245, 91, 0.2)', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem' }}>
                  Calculated Body Mass Index (BMI): <strong style={{ color: 'var(--accent)' }}>{calculateBmi()}</strong> ({getBmiCategory(parseFloat(calculateBmi() || '0'))})
                </div>
              )}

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
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Scan Attendance Check-In</h3>
              <X size={18} onClick={() => setShowCheckInForm(false)} style={{ cursor: 'pointer' }} />
            </div>
            <form onSubmit={handleCheckIn} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <select required className="input-premium" style={{ background: '#111111' }} value={checkInMemberId} onChange={e => setCheckInMemberId(e.target.value)}>
                <option value="">-- Select Member --</option>
                {allMembersCache.map(m => (
                  <option key={m.id} value={m.id}>{m.firstName} {m.lastName} ({m.email})</option>
                ))}
              </select>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowCheckInForm(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Verify Scan & Check-in</button>
              </div>
            </form>
          </div>
        )}

        {showPaymentForm && (
          <div className="card-glass" style={{ border: '1px solid var(--accent-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Log Membership Payment</h3>
              <X size={18} onClick={() => setShowPaymentForm(false)} style={{ cursor: 'pointer' }} />
            </div>
            <form onSubmit={handleLogPayment} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.25rem' }}>
              <select required className="input-premium" style={{ background: '#111111', gridColumn: 'span 2' }} value={paymentMemberId} onChange={e => setPaymentMemberId(e.target.value)}>
                <option value="">-- Select Member --</option>
                {allMembersCache.map(m => (
                  <option key={m.id} value={m.id}>{m.firstName} {m.lastName} ({m.email})</option>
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
                      <th style={{ padding: '1rem' }}>Age</th>
                      <th style={{ padding: '1rem' }}>Stats (H/W)</th>
                      <th style={{ padding: '1rem' }}>BMI</th>
                      <th style={{ padding: '1rem' }}>Status</th>
                      <th style={{ padding: '1rem' }}>Joined Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((m) => {
                      const bmiVal = calculateBmi(m.weight?.toString(), m.height?.toString());
                      return (
                        <tr key={m.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td style={{ padding: '1rem', fontWeight: 600 }}>{m.firstName} {m.lastName}</td>
                          <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{m.email}</td>
                          <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{m.dateOfBirth ? calculateAge(m.dateOfBirth) : '-'}</td>
                          <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{m.height && m.weight ? `${m.height}cm / ${m.weight}kg` : '-'}</td>
                          <td style={{ padding: '1rem' }}>
                            {bmiVal ? (
                              <span style={{ fontWeight: 700, color: 'var(--accent)' }}>
                                {bmiVal} <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-secondary)' }}>({getBmiCategory(parseFloat(bmiVal))})</span>
                              </span>
                            ) : '-'}
                          </td>
                          <td style={{ padding: '1rem' }}>
                            <span className={m.status === 'Active' ? 'badge-active' : 'badge-inactive'}>
                              {m.status}
                            </span>
                          </td>
                          <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{new Date(m.joinedDate).toLocaleDateString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Attendance logs</h3>
              <button onClick={() => setShowCheckInForm(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.2rem' }}>
                <Plus size={16} /> Scan Scan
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
                        <td style={{ padding: '1rem', fontWeight: 600 }}>{a.memberName}</td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Calendar size={14} />
                            {new Date(a.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                          {a.checkedOutAt ? (
                            new Date(a.checkedOutAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          ) : (
                            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Active In Gym</span>
                          )}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          {!a.checkedOutAt && (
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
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
                <h3 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>{user?.firstName} {user?.lastName}</h3>
                <span className="badge-active" style={{ fontSize: '0.75rem', marginTop: '0.4rem', display: 'inline-block' }}>
                  Gym Administrator
                </span>
              </div>
            </div>

            <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  display: 'grid',
                  placeItems: 'center',
                  background: 'var(--accent)'
                }}>
                  {tenantLogoUrl ? (
                    <img src={tenantLogoUrl} alt="Gym branding" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Dumbbell size={20} style={{ color: '#000000' }} />
                  )}
                </div>
                <div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Gym Branding</h4>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Update the tenant name and logo URL used across member-facing pages.</p>
                </div>
              </div>

              {brandingMsg && (
                <div style={{ background: 'rgba(48, 209, 88, 0.1)', border: '1px solid rgba(48, 209, 88, 0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--success)', fontSize: '0.85rem' }}>
                  {brandingMsg}
                </div>
              )}
              {brandingError && (
                <div style={{ background: 'rgba(255, 69, 58, 0.1)', border: '1px solid rgba(255, 69, 58, 0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--error)', fontSize: '0.85rem' }}>
                  {brandingError}
                </div>
              )}

              <form onSubmit={handleUpdateBranding} style={{ display: 'grid', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Gym Name</label>
                  <input type="text" className="input-premium" value={tenantName} onChange={e => setTenantName(e.target.value)} placeholder="Enter gym name" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Logo URL</label>
                  <input type="url" className="input-premium" value={tenantLogoUrl} onChange={e => setTenantLogoUrl(e.target.value)} placeholder="https://example.com/logo.png" />
                </div>
                <button type="submit" className="btn-primary" disabled={isSavingBranding} style={{ width: 'fit-content' }}>
                  {isSavingBranding ? 'Saving...' : 'Update Branding'}
                </button>
              </form>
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
