'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { 
  Dumbbell, LogOut, Calendar as CalendarIcon, DollarSign, Activity, CreditCard, Clock, Plus, Trash2, CheckCircle2, Circle, X, User as UserIcon, Edit2, Play, Pause, RotateCcw, FastForward, Lock, Building2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface MemberProfileDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  joinedDate: string;
  status: string;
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

interface ExerciseSet {
  id: string;
  setNumber: number;
  reps: number;
  weight: number;
  completed: boolean;
}

interface Subworkout {
  id: string;
  name: string;
  sets: ExerciseSet[];
}

interface DailyWorkout {
  dayName: string; // "Monday", "Tuesday", etc.
  mainWorkout: string; // e.g. "Leg Day"
  status: 'Active' | 'Completed' | 'Skipped' | 'Pending';
  subworkouts: Subworkout[];
}

const DEFAULT_DAYS = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

export default function MemberDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'workouts' | 'profile'>('overview');
  
  // Profile & Logs States
  const [profile, setProfile] = useState<MemberProfileDto | null>(null);
  const [attendance, setAttendance] = useState<AttendanceDto[]>([]);
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  
  // Edit Profile Stats States
  const [isEditingStats, setIsEditingStats] = useState(false);
  const [editHeight, setEditHeight] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  // Gym Name State
  const [gymName, setGymName] = useState<string>('');
  const [gymLogoUrl, setGymLogoUrl] = useState<string>('');

  // Change Password States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  
  // Workouts State (Weekly Program)
  const [weeklyProgram, setWeeklyProgram] = useState<DailyWorkout[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>('Monday');
  
  // Workout Session Timer
  const [workoutSeconds, setWorkoutSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // UI & Loading States
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeSession, setActiveSession] = useState<AttendanceDto | null>(null);
  const [sessionDuration, setSessionDuration] = useState('00:00:00');

  // Form States for adding routines
  const [showRoutineForm, setShowRoutineForm] = useState(false);
  const [newMainWorkout, setNewMainWorkout] = useState('');
  const [newSubworkoutName, setNewSubworkoutName] = useState('');
  const [setsInput, setSetsInput] = useState<Omit<ExerciseSet, 'id' | 'completed'>[]>([
    { setNumber: 1, reps: 12, weight: 60 },
    { setNumber: 2, reps: 10, weight: 70 },
    { setNumber: 3, reps: 8, weight: 80 }
  ]);

  // Dynamic calculations helpers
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

  const calculateBmi = (w = profile?.weight, h = profile?.height) => {
    if (!w || !h) return null;
    const bmiVal = w / ((h / 100) * (h / 100));
    return bmiVal.toFixed(1);
  };

  const getBmiCategory = (bmi: number) => {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal weight';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
  };

  // Safe date parser that handles both ISO strings and .NET date formats
  const safeParseDate = (dateStr: string): Date => {
    if (!dateStr) return new Date(NaN);
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date(NaN) : d;
  };

  // Fetch Gym Name from Tenant
  const fetchGymName = async () => {
    try {
      const res = await api.get('/api/Tenants/my-gym');
      setGymName(res.data.data.name || 'My Gym');
      setGymLogoUrl(res.data.data.logoUrl || '');
    } catch {
      setGymName('My Gym');
      setGymLogoUrl('');
    }
  };

  // Fetch Member Profile and isolated logs
  const fetchMemberDetails = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      // 1. Fetch member profile
      const profileResponse = await api.get('/api/Members/profile');
      const memberProfile: MemberProfileDto = profileResponse.data.data;
      setProfile(memberProfile);
      setEditHeight(memberProfile.height?.toString() || '');
      setEditWeight(memberProfile.weight?.toString() || '');

      // 2. Fetch logs (automatically tenant-filtered by backend, client-filtered for this member)
      const [attendanceRes, paymentsRes] = await Promise.all([
        api.get('/api/Attendance'),
        api.get('/api/Payments')
      ]);

      const allAttendance: AttendanceDto[] = attendanceRes.data.data.items || [];
      const allPayments: PaymentDto[] = paymentsRes.data.data.items || [];

      // Filter by Member ID
      const memberAttendance = allAttendance.filter(a => a.memberId === memberProfile.id);
      const memberPayments = allPayments.filter(p => 
        p.memberFullName.trim().toLowerCase() === `${memberProfile.firstName} ${memberProfile.lastName}`.trim().toLowerCase()
      );

      setAttendance(memberAttendance);
      setPayments(memberPayments);

      // 3. Resolve active check-in session (where checkedOutAt is null)
      const active = memberAttendance.find(a => !a.checkedOutAt);
      setActiveSession(active || null);
    } catch (err: any) {
      setErrorMsg('Could not retrieve member profile. Gym admin registration required.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchMemberDetails();
      fetchGymName();
    }
  }, [user]);

  // Load Workouts Weekly Program from Local Storage on mount
  useEffect(() => {
    if (user) {
      const stored = localStorage.getItem(`weekly_program_${user.id}`);
      if (stored) {
        setWeeklyProgram(JSON.parse(stored));
      } else {
        // Initialize default empty program for all days
        const defaults: DailyWorkout[] = DEFAULT_DAYS.map(d => ({
          dayName: d,
          mainWorkout: d === 'Sunday' ? 'Rest Day' : 'Workout Program',
          status: 'Pending',
          subworkouts: []
        }));
        setWeeklyProgram(defaults);
      }
    }
  }, [user]);

  // Save Weekly Program helper
  const saveWeeklyProgram = (updated: DailyWorkout[]) => {
    setWeeklyProgram(updated);
    if (user) {
      localStorage.setItem(`weekly_program_${user.id}`, JSON.stringify(updated));
    }
  };

  // Session Duration Counter
  useEffect(() => {
    let interval: any;
    if (activeSession) {
      const checkInDate = safeParseDate(activeSession.checkedInAt).getTime();
      
      if (isNaN(checkInDate)) {
        setSessionDuration('00:00:00');
        return;
      }

      const updateDuration = () => {
        const diff = Date.now() - checkInDate;
        if (diff < 0) { setSessionDuration('00:00:00'); return; }
        const hrs = Math.floor(diff / 3600000).toString().padStart(2, '0');
        const mins = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
        const secs = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
        setSessionDuration(`${hrs}:${mins}:${secs}`);
      };

      updateDuration();
      interval = setInterval(updateDuration, 1000);
    } else {
      setSessionDuration('00:00:00');
    }
    return () => clearInterval(interval);
  }, [activeSession]);

  // Workout Session Stop Watch Timer
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setWorkoutSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  const formatStopwatch = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600).toString().padStart(2, '0');
    const mins = Math.floor((totalSecs % 3600) / 60).toString().padStart(2, '0');
    const secs = (totalSecs % 60).toString().padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  };

  // Action: Check-in member directly
  const handleCheckIn = async () => {
    if (!profile) return;
    setErrorMsg('');
    try {
      const response = await api.post('/api/Attendance/checkin', {
        memberId: profile.id
      });
      const newSession = response.data.data;
      setActiveSession(newSession);
      fetchMemberDetails();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Check-in failed.');
    }
  };

  // Action: Check-out member directly
  const handleCheckOut = async () => {
    if (!activeSession) return;
    setErrorMsg('');
    try {
      await api.post(`/api/Attendance/checkout/${activeSession.id}`);
      setActiveSession(null);
      setSessionDuration('00:00:00');
      fetchMemberDetails();
    } catch (err: any) {
      // If already checked out, clear the stale session and refresh
      if (err.response?.data?.message?.includes('already checked out')) {
        setActiveSession(null);
        setSessionDuration('00:00:00');
        fetchMemberDetails();
      } else {
        setErrorMsg(err.response?.data?.message || 'Check-out failed.');
      }
    }
  };

  // Action: Change Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg('');
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }

    setIsChangingPassword(true);
    try {
      await api.post('/api/Auth/change-password', {
        currentPassword,
        newPassword
      });
      setPasswordMsg('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordError(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Action: Save updated Height and Weight profile records
  const handleUpdateProfileStats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaveSuccessMsg('');
    setErrorMsg('');
    try {
      await api.put(`/api/Members/${profile.id}`, {
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        phoneNumber: profile.phoneNumber,
        dateOfBirth: profile.dateOfBirth,
        status: profile.status,
        height: parseFloat(editHeight) || 0,
        weight: parseFloat(editWeight) || 0
      });
      setSaveSuccessMsg('Health stats updated successfully!');
      setIsEditingStats(false);
      fetchMemberDetails();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to update stats.');
    }
  };

  // Action: Toggle Subworkout set completion status
  const handleToggleSet = (day: string, subworkoutId: string, setId: string) => {
    const updated = weeklyProgram.map(d => {
      if (d.dayName === day) {
        return {
          ...d,
          subworkouts: d.subworkouts.map(sub => {
            if (sub.id === subworkoutId) {
              return {
                ...sub,
                sets: sub.sets.map(s => s.id === setId ? { ...s, completed: !s.completed } : s)
              };
            }
            return sub;
          })
        };
      }
      return d;
    });
    saveWeeklyProgram(updated);
  };

  // Action: Skip / Activate/ Complete day routine
  const handleUpdateDayStatus = (day: string, status: DailyWorkout['status']) => {
    const updated = weeklyProgram.map(d => {
      if (d.dayName === day) {
        return { ...d, status };
      }
      return d;
    });
    saveWeeklyProgram(updated);
  };

  // Action: Add set definition to builder
  const handleAddSetToBuilder = () => {
    const nextSetNumber = setsInput.length + 1;
    setSetsInput([...setsInput, { setNumber: nextSetNumber, reps: 10, weight: 60 }]);
  };

  // Action: Remove set from builder
  const handleRemoveSetFromBuilder = (index: number) => {
    const filtered = setsInput.filter((_, i) => i !== index).map((s, idx) => ({ ...s, setNumber: idx + 1 }));
    setSetsInput(filtered);
  };

  // Action: Save Subworkout routine under Main Workout
  const handleSaveSubworkoutRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMainWorkout.trim() || !newSubworkoutName.trim()) return;

    const updated = weeklyProgram.map(d => {
      if (d.dayName === selectedDay) {
        // Build subworkout object
        const newSub: Subworkout = {
          id: Math.random().toString(36).substr(2, 9),
          name: newSubworkoutName,
          sets: setsInput.map(s => ({
            ...s,
            id: Math.random().toString(36).substr(2, 9),
            completed: false
          }))
        };
        
        return {
          ...d,
          mainWorkout: newMainWorkout,
          status: d.status === 'Pending' ? 'Active' : d.status,
          subworkouts: [...d.subworkouts, newSub]
        };
      }
      return d;
    });

    saveWeeklyProgram(updated);
    setNewSubworkoutName('');
    setSetsInput([{ setNumber: 1, reps: 12, weight: 60 }]);
    setShowRoutineForm(false);
  };

  // Action: Delete Subworkout
  const handleDeleteSubworkout = (day: string, subId: string) => {
    const updated = weeklyProgram.map(d => {
      if (d.dayName === day) {
        return {
          ...d,
          subworkouts: d.subworkouts.filter(sub => sub.id !== subId)
        };
      }
      return d;
    });
    saveWeeklyProgram(updated);
  };

  // Calendar parameters generator
  const getDaysInMonth = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const date = new Date(year, month, 1);
    const days = [];
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  };

  const daysInMonth = getDaysInMonth();
  const checkedInDates = attendance.map(a => new Date(a.checkedInAt).toDateString());
  const activeDayData = weeklyProgram.find(d => d.dayName === selectedDay);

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
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            overflow: 'hidden',
            display: 'grid',
            placeItems: 'center',
            background: 'var(--accent)'
          }}>
            {gymLogoUrl ? (
              <img src={gymLogoUrl} alt="Gym logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Dumbbell size={22} style={{ color: '#000000' }} />
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
            <span style={{ fontWeight: 700, fontSize: '1.2rem', letterSpacing: '-0.04em' }}>{gymName}</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Member dashboard</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }} className="desktop-nav">
            Logged in: <strong style={{ color: '#FFFFFF' }}>{user?.firstName}</strong>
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

      {/* Main Workspace */}
      <main className="section-container" style={{ flexGrow: 1, padding: '2rem 1.5rem' }}>
        <div className="member-dashboard-layout">
          <aside className="member-sidebar card-glass" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', marginBottom: '1.5rem' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                overflow: 'hidden',
                display: 'grid',
                placeItems: 'center',
                background: 'var(--accent)'
              }}>
                {gymLogoUrl ? (
                  <img src={gymLogoUrl} alt="Gym logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <Dumbbell size={20} style={{ color: '#000000' }} />
                )}
              </div>
              <div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>{gymName}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Official gym tenant</div>
              </div>
            </div>

            <nav style={{ display: 'grid', gap: '0.65rem', marginBottom: '1.5rem' }}>
              {(['overview', 'workouts', 'profile'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '12px',
                    background: activeTab === tab ? 'rgba(235, 245, 91, 0.12)' : 'transparent',
                    color: activeTab === tab ? '#FFFFFF' : 'var(--text-secondary)',
                    padding: '0.9rem 1rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'var(--transition)'
                  }}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </nav>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ minWidth: '120px' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.4rem' }}>Visits</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent)' }}>{attendance.length}</div>
                </div>
                <div style={{ minWidth: '120px' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.4rem' }}>Payments</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--success)' }}>{payments.length}</div>
                </div>
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Use this dashboard to check in, follow your workouts, and update wellness stats in a mobile-friendly layout.
              </div>
            </div>
          </aside>

          <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ 
              display: 'flex', 
              gap: '0.5rem', 
              borderBottom: '1px solid var(--border-color)', 
              paddingBottom: '0.1rem',
              overflowX: 'auto' 
            }}>
              {(['overview', 'workouts', 'profile'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
                    borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
                    padding: '0.75rem 1.25rem',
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

            {errorMsg && (
              <div style={{ background: 'rgba(255, 69, 58, 0.1)', border: '1px solid rgba(255, 69, 58, 0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--error)', fontSize: '0.85rem' }}>
                {errorMsg}
              </div>
            )}

            {saveSuccessMsg && (
              <div style={{ background: 'rgba(48, 209, 88, 0.1)', border: '1px solid rgba(48, 209, 88, 0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--success)', fontSize: '0.85rem' }}>
                {saveSuccessMsg}
              </div>
            )}

            {/* Workspace Panels */}
          </section>
        </div>
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}
            >
              <div className="dashboard-grid">
                {/* Short Profile Welcome Card */}
                <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gym Member Status</span>
                  <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Hello, {profile?.firstName || user?.firstName}!</h2>
                  
                  {profile && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      <div>Age: <strong style={{ color: '#FFFFFF' }}>{profile.dateOfBirth ? calculateAge(profile.dateOfBirth) : '-'} years old</strong></div>
                      <div>Stats: <strong style={{ color: '#FFFFFF' }}>{profile.height}cm / {profile.weight}kg</strong></div>
                      {calculateBmi() && (
                        <div>BMI: <strong style={{ color: 'var(--accent)' }}>{calculateBmi()}</strong> ({getBmiCategory(parseFloat(calculateBmi() || '0'))})</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Attendance Terminal */}
                <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', justifyContent: 'center', border: activeSession ? '1px solid var(--accent)' : '1px solid var(--border-color)' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: activeSession ? 'var(--accent)' : 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Attendance Terminal
                  </span>
                  
                  {activeSession ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent)' }}>
                        <Clock size={20} className="animate-pulse" />
                        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>Active Session: {sessionDuration}</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                        Checked in at: {(() => { const d = safeParseDate(activeSession.checkedInAt); return isNaN(d.getTime()) ? 'Just now' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); })()}
                      </p>
                      <button onClick={handleCheckOut} className="btn-primary" style={{ background: 'var(--error)', color: '#FFFFFF', width: '100%' }}>
                        Check Out of Gym
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                        <Clock size={20} />
                        <span style={{ fontWeight: 600 }}>Outside of Gym</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                        Simulate check-in to log your workout attendance session.
                      </p>
                      <button onClick={handleCheckIn} className="btn-primary" style={{ width: '100%' }} disabled={!profile}>
                        Check Into Gym
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Joined Calendar & Payments list */}
              <div className="dashboard-split-grid">
                {/* Joined Calendar */}
                <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <CalendarIcon size={20} style={{ color: 'var(--accent)' }} />
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Joined Calendar</h3>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600, background: 'var(--accent-muted)', padding: '0.2rem 0.6rem', borderRadius: '12px' }}>
                      {attendance.length} Visits
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.4rem', textAlign: 'center', fontSize: '0.75rem' }}>
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                      <div key={i} style={{ color: 'var(--text-secondary)', fontWeight: 600, paddingBottom: '0.4rem' }}>{day}</div>
                    ))}
                    
                    {daysInMonth.map((day, idx) => {
                      const dateStr = day.toDateString();
                      const isCheckedIn = checkedInDates.includes(dateStr);
                      const isToday = new Date().toDateString() === dateStr;

                      return (
                        <div 
                          key={idx} 
                          style={{
                            height: '32px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '50%',
                            fontWeight: 600,
                            background: isCheckedIn ? 'var(--accent)' : 'rgba(255, 255, 255, 0.02)',
                            color: isCheckedIn ? '#000000' : isToday ? 'var(--accent)' : '#FFFFFF',
                            border: isToday ? '1px solid var(--accent)' : 'none',
                            boxShadow: isCheckedIn ? '0 0 10px rgba(235, 245, 91, 0.3)' : 'none'
                          }}
                        >
                          {day.getDate()}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Billing Logs */}
                <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <CreditCard size={20} style={{ color: 'var(--accent)' }} />
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Billing Logs</h3>
                  </div>

                  {payments.length === 0 ? (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem' }}>No billing transactions registered.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '230px', overflowY: 'auto' }}>
                      {payments.map(p => (
                        <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                          <div>
                            <h4 style={{ fontSize: '0.85rem', fontWeight: 600 }}>{p.notes || 'Monthly Membership'}</h4>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{new Date(p.paymentDate).toLocaleDateString()}</span>
                          </div>
                          <span style={{ color: 'var(--success)', fontWeight: 700, fontSize: '0.95rem' }}>+${p.amount.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'workouts' && (
            <motion.div
              key="workouts"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
            >
              {/* Day Selector Row */}
              <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                {DEFAULT_DAYS.map(day => {
                  const dayData = weeklyProgram.find(d => d.dayName === day);
                  const isSelected = selectedDay === day;
                  let badgeColor = 'rgba(255,255,255,0.1)';
                  if (dayData?.status === 'Completed') badgeColor = 'rgba(48, 209, 88, 0.2)';
                  if (dayData?.status === 'Skipped') badgeColor = 'rgba(255, 69, 58, 0.2)';
                  if (dayData?.status === 'Active') badgeColor = 'rgba(235, 245, 91, 0.2)';

                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(day)}
                      style={{
                        padding: '0.6rem 1rem',
                        background: isSelected ? 'var(--accent)' : 'var(--bg-secondary)',
                        color: isSelected ? '#000000' : '#FFFFFF',
                        border: isSelected ? '1px solid var(--accent)' : '1px solid var(--border-color)',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.25rem',
                        minWidth: '90px'
                      }}
                    >
                      <span>{day.substring(0, 3)}</span>
                      <span style={{ 
                        fontSize: '0.65rem', 
                        padding: '0.1rem 0.4rem', 
                        borderRadius: '6px', 
                        background: isSelected ? 'rgba(0,0,0,0.1)' : badgeColor,
                        color: isSelected ? '#000000' : '#FFFFFF'
                      }}>
                        {dayData?.status || 'Pending'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Day Program Console */}
              {activeDayData && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }} className="dashboard-grid">
                  
                  {/* Workout Details Card */}
                  <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase' }}>Daily Routine Program</span>
                        <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginTop: '0.2rem' }}>
                          {activeDayData.mainWorkout} ({activeDayData.dayName})
                        </h3>
                      </div>
                      
                      {/* Day status controls */}
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          onClick={() => handleUpdateDayStatus(selectedDay, 'Skipped')} 
                          className="btn-secondary" 
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderColor: 'var(--error)', color: 'var(--error)' }}
                        >
                          Skip Day
                        </button>
                        <button 
                          onClick={() => handleUpdateDayStatus(selectedDay, 'Completed')} 
                          className="btn-primary" 
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', background: 'var(--success)', color: '#FFFFFF' }}
                        >
                          Complete Day
                        </button>
                        <button 
                          onClick={() => setShowRoutineForm(true)} 
                          className="btn-primary" 
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}
                        >
                          Configure Workout
                        </button>
                      </div>
                    </div>

                    {/* Workout stopwatch widget */}
                    <div style={{ 
                      background: 'rgba(235, 245, 91, 0.04)', 
                      border: '1px solid var(--accent-border)', 
                      borderRadius: '8px', 
                      padding: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Clock size={18} style={{ color: 'var(--accent)' }} />
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Workout Session Stopwatch</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span style={{ fontSize: '1.25rem', fontFamily: 'monospace', fontWeight: 700 }}>
                          {formatStopwatch(workoutSeconds)}
                        </span>
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          {isTimerRunning ? (
                            <button onClick={() => setIsTimerRunning(false)} style={{ background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer' }} title="Pause">
                              <Pause size={18} />
                            </button>
                          ) : (
                            <button onClick={() => setIsTimerRunning(true)} style={{ background: 'transparent', border: 'none', color: 'var(--accent)', cursor: 'pointer' }} title="Start">
                              <Play size={18} />
                            </button>
                          )}
                          <button onClick={() => { setIsTimerRunning(false); setWorkoutSeconds(0); }} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }} title="Reset">
                            <RotateCcw size={18} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* List of subworkouts and checklists */}
                    {activeDayData.subworkouts.length === 0 ? (
                      <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2.5rem', border: '1px dashed var(--border-color)', borderRadius: '8px' }}>
                        No routines configured for this day. Click "Configure Workout" to add checklists!
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        {activeDayData.subworkouts.map((sub) => (
                          <div key={sub.id} style={{ border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem', background: 'rgba(255, 255, 255, 0.01)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                              <h4 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--accent)' }}>{sub.name}</h4>
                              <Trash2 
                                size={16} 
                                onClick={() => handleDeleteSubworkout(selectedDay, sub.id)}
                                style={{ cursor: 'pointer', color: 'var(--text-secondary)' }}
                                onMouseEnter={e => e.currentTarget.style.color = 'var(--error)'}
                                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
                              />
                            </div>

                            {/* Subworkout Sets Checklist */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {sub.sets.map((set) => (
                                <div 
                                  key={set.id}
                                  onClick={() => handleToggleSet(selectedDay, sub.id, set.id)}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '0.5rem 0.75rem',
                                    background: set.completed ? 'rgba(48, 209, 88, 0.04)' : 'rgba(255, 255, 255, 0.01)',
                                    border: set.completed ? '1px solid rgba(48, 209, 88, 0.2)' : '1px solid var(--border-color)',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    transition: 'var(--transition)'
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                    {set.completed ? (
                                      <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                                    ) : (
                                      <Circle size={16} style={{ color: 'var(--text-muted)' }} />
                                    )}
                                    <span style={{ 
                                      fontSize: '0.85rem', 
                                      textDecoration: set.completed ? 'line-through' : 'none', 
                                      color: set.completed ? 'var(--text-secondary)' : '#FFFFFF' 
                                    }}>
                                      Set {set.setNumber}
                                    </span>
                                  </div>
                                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                    {set.reps} reps @ {set.weight} kg
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Configure workout routines Form overlay */}
              {showRoutineForm && (
                <div className="card-glass" style={{ border: '1px solid var(--accent-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h4 style={{ fontWeight: 700 }}>Configure {selectedDay} Program</h4>
                    <X size={18} onClick={() => setShowRoutineForm(false)} style={{ cursor: 'pointer' }} />
                  </div>

                  <form onSubmit={handleSaveSubworkoutRoutine} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <input 
                      type="text" 
                      required 
                      placeholder="Main Workout Theme (e.g. Leg Day, Chest/Triceps)" 
                      className="input-premium" 
                      value={newMainWorkout} 
                      onChange={e => setNewMainWorkout(e.target.value)} 
                    />

                    <div style={{ border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--accent)' }}>Exercise Checklist Definition</span>
                      
                      <input 
                        type="text" 
                        required 
                        placeholder="Exercise Name (e.g. 1. Squats, 2. Leg Press)" 
                        className="input-premium" 
                        value={newSubworkoutName} 
                        onChange={e => setNewSubworkoutName(e.target.value)} 
                      />

                      {/* Sets checklist builders */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {setsInput.map((set, i) => (
                          <div key={i} style={{ display: 'grid', gridTemplateColumns: '1.5fr 2fr 2fr 0.5fr', gap: '0.5rem', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Set {set.setNumber}</span>
                            <input 
                              type="number" 
                              placeholder="Reps" 
                              className="input-premium" 
                              value={set.reps} 
                              onChange={e => {
                                const val = parseInt(e.target.value) || 0;
                                const updated = [...setsInput];
                                updated[i].reps = val;
                                setSetsInput(updated);
                              }} 
                            />
                            <input 
                              type="number" 
                              placeholder="Weight (kg)" 
                              className="input-premium" 
                              value={set.weight} 
                              onChange={e => {
                                const val = parseFloat(e.target.value) || 0;
                                const updated = [...setsInput];
                                updated[i].weight = val;
                                setSetsInput(updated);
                              }} 
                            />
                            {setsInput.length > 1 && (
                              <Trash2 
                                size={16} 
                                onClick={() => handleRemoveSetFromBuilder(i)}
                                style={{ cursor: 'pointer', color: 'var(--error)' }}
                              />
                            )}
                          </div>
                        ))}
                      </div>

                      <button type="button" className="btn-secondary" onClick={handleAddSetToBuilder} style={{ padding: '0.5rem', fontSize: '0.8rem' }}>
                        Add Set
                      </button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                      <button type="button" className="btn-secondary" onClick={() => setShowRoutineForm(false)}>Cancel</button>
                      <button type="submit" className="btn-primary">Save Checklist</button>
                    </div>
                  </form>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '2rem',
                maxWidth: '650px',
                margin: '0 auto',
                width: '100%'
              }}
            >
              {/* Profile Card */}
              <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '2.5rem 2rem' }}>
                {/* Profile Card Header */}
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
                    <h3 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{profile?.firstName} {profile?.lastName}</h3>
                    <span className="badge-active" style={{ fontSize: '0.75rem', marginTop: '0.4rem', display: 'inline-block' }}>
                      Gym Member
                    </span>
                    {gymName && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        <Building2 size={14} style={{ color: 'var(--accent)' }} />
                        <span>{gymName}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Editable Health statistics form */}
                {isEditingStats ? (
                  <form onSubmit={handleUpdateProfileStats} style={{ border: '1px solid var(--accent-border)', borderRadius: '8px', padding: '1.25rem', background: 'rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)' }}>Edit Health Statistics</span>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Height (cm)</label>
                        <input type="number" step="0.1" required className="input-premium" value={editHeight} onChange={e => setEditHeight(e.target.value)} />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Weight (kg)</label>
                        <input type="number" step="0.1" required className="input-premium" value={editWeight} onChange={e => setEditWeight(e.target.value)} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                      <button type="button" className="btn-secondary" onClick={() => setIsEditingStats(false)} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>Cancel</button>
                      <button type="submit" className="btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>Save Stats</button>
                    </div>
                  </form>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button onClick={() => setIsEditingStats(true)} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 1rem', fontSize: '0.8rem' }}>
                      <Edit2 size={14} /> Update Health Stats
                    </button>
                  </div>
                )}

                {/* Profile Details List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                  {gymName && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Gym Name</span>
                      <strong style={{ fontSize: '0.95rem', color: 'var(--accent)' }}>{gymName}</strong>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Email Address</span>
                    <strong style={{ fontSize: '0.95rem' }}>{profile?.email}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Phone Number</span>
                    <strong style={{ fontSize: '0.95rem' }}>{profile?.phoneNumber || '-'}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Calculated Age</span>
                    <strong style={{ fontSize: '0.95rem' }}>{profile?.dateOfBirth ? `${calculateAge(profile.dateOfBirth)} years old` : '-'}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Height / Weight</span>
                    <strong style={{ fontSize: '0.95rem' }}>{profile?.height} cm / {profile?.weight} kg</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Body Mass Index (BMI)</span>
                    {calculateBmi() ? (
                      <strong style={{ fontSize: '0.95rem', color: 'var(--accent)' }}>
                        {calculateBmi()} ({getBmiCategory(parseFloat(calculateBmi() || '0'))})
                      </strong>
                    ) : <strong>-</strong>}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Membership Onboarded</span>
                    <strong style={{ fontSize: '0.95rem' }}>{profile ? new Date(profile.joinedDate).toLocaleDateString() : '-'}</strong>
                  </div>
                </div>
              </div>

              {/* Change Password Card */}
              <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Lock size={20} style={{ color: 'var(--accent)' }} />
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Change Password</h3>
                </div>

                {passwordMsg && (
                  <div style={{ background: 'rgba(48, 209, 88, 0.1)', border: '1px solid rgba(48, 209, 88, 0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--success)', fontSize: '0.85rem' }}>
                    {passwordMsg}
                  </div>
                )}
                {passwordError && (
                  <div style={{ background: 'rgba(255, 69, 58, 0.1)', border: '1px solid rgba(255, 69, 58, 0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: 'var(--error)', fontSize: '0.85rem' }}>
                    {passwordError}
                  </div>
                )}

                <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Current Password</label>
                    <input type="password" required className="input-premium" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="Enter current password" />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>New Password</label>
                    <input type="password" required className="input-premium" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Enter new password" />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Confirm New Password</label>
                    <input type="password" required className="input-premium" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm new password" />
                  </div>
                  <button type="submit" className="btn-primary" disabled={isChangingPassword} style={{ marginTop: '0.5rem' }}>
                    {isChangingPassword ? 'Changing...' : 'Change Password'}
                  </button>
                </form>

                {/* Gym Social - Coming Soon */}
                <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', opacity: 0.5 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Building2 size={18} style={{ color: 'var(--accent)' }} />
                    <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Gym Social Profile</span>
                    <span style={{ fontSize: '0.7rem', background: 'var(--accent-muted)', color: 'var(--accent)', padding: '0.15rem 0.5rem', borderRadius: '12px', fontWeight: 600 }}>Coming Soon</span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Follow gym members, post updates, and interact with your gym community — like an Instagram for your gym!
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
