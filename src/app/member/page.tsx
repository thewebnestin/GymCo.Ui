'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { 
  Dumbbell, LogOut, Calendar as CalendarIcon, DollarSign, Activity, CreditCard, Clock, Plus, Trash2, CheckCircle2, Circle, X, User as UserIcon, Edit2, Play, Pause, RotateCcw, FastForward, Lock, Building2, Eye, EyeOff, Settings, AlertCircle, Info
} from 'lucide-react';
import gsap from 'gsap';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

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
  
  // Edit Profile States
  const [isEditingStats, setIsEditingStats] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhoneNumber, setEditPhoneNumber] = useState('');
  const [editDateOfBirth, setEditDateOfBirth] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editWeight, setEditWeight] = useState('');

  // Settings Modal State
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Toast System State
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Gym Name State
  const [gymName, setGymName] = useState<string>('');
  const [gymLogoUrl, setGymLogoUrl] = useState<string>('');

  // Change Password States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Workouts State (Weekly Program)
  const [weeklyProgram, setWeeklyProgram] = useState<DailyWorkout[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>('Monday');
  
  // Workout Session Timer
  const [workoutSeconds, setWorkoutSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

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
      setEditFirstName(memberProfile.firstName || '');
      setEditLastName(memberProfile.lastName || '');
      setEditPhoneNumber(memberProfile.phoneNumber || '');
      setEditDateOfBirth(memberProfile.dateOfBirth ? memberProfile.dateOfBirth.split('T')[0] : '');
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

  // GSAP Tab Panel Animation Trigger
  useEffect(() => {
    if (panelRef.current) {
      gsap.killTweensOf(panelRef.current);
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
      );
    }
  }, [activeTab]);

  const formatStopwatch = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600).toString().padStart(2, '0');
    const mins = Math.floor((totalSecs % 3600) / 60).toString().padStart(2, '0');
    const secs = (totalSecs % 60).toString().padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  };

  // Action: Check-in member directly
  const handleCheckIn = async () => {
    if (!profile) return;
    try {
      const response = await api.post('/api/Attendance/checkin', {
        memberId: profile.id
      });
      const newSession = response.data.data;
      setActiveSession(newSession);
      showToast('Checked into the gym successfully!', 'success');
      fetchMemberDetails();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Check-in failed.', 'error');
    }
  };

  // Action: Check-out member directly
  const handleCheckOut = async () => {
    if (!activeSession) return;
    try {
      await api.post(`/api/Attendance/checkout/${activeSession.id}`);
      setActiveSession(null);
      setSessionDuration('00:00:00');
      showToast('Checked out of the gym successfully!', 'success');
      fetchMemberDetails();
    } catch (err: any) {
      // If already checked out, clear the stale session and refresh
      if (err.response?.data?.message?.includes('already checked out')) {
        setActiveSession(null);
        setSessionDuration('00:00:00');
        showToast('Session already checked out.', 'info');
        fetchMemberDetails();
      } else {
        showToast(err.response?.data?.message || 'Check-out failed.', 'error');
      }
    }
  };

  // Action: Change Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }

    setIsChangingPassword(true);
    try {
      await api.post('/api/Auth/change-password', {
        currentPassword,
        newPassword
      });
      showToast('Password changed successfully!', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowSettingsModal(false);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to change password.', 'error');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Action: Save updated profile records
  const handleUpdateProfileStats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      await api.put(`/api/Members/${profile.id}`, {
        firstName: editFirstName,
        lastName: editLastName,
        email: profile.email,
        phoneNumber: editPhoneNumber,
        dateOfBirth: editDateOfBirth,
        status: profile.status,
        height: parseFloat(editHeight) || 0,
        weight: parseFloat(editWeight) || 0
      });
      showToast('Profile details updated successfully!', 'success');
      setIsEditingStats(false);
      fetchMemberDetails();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to update profile.', 'error');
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
    showToast(`Day routine marked as ${status}!`, 'info');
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
    showToast('Exercise routine saved successfully!', 'success');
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
    showToast('Exercise routine deleted.', 'info');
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
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[rgba(255,255,255,0.08)] bg-[#121212] px-6 md:px-10 py-4 md:py-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl overflow-hidden grid place-items-center bg-[var(--accent)]">
            {gymLogoUrl ? (
              <img src={gymLogoUrl} alt="Gym logo" className="w-full h-full object-cover" />
            ) : (
              <Dumbbell size={22} className="text-[#000000]" />
            )}
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-lg md:text-xl tracking-tight text-white">{gymName}</span>
            <span className="text-xs md:text-sm text-[var(--text-secondary)]">Member dashboard</span>
          </div>
        </div>

        <div className="flex items-center gap-4 md:gap-6">
          <span className="text-sm text-[var(--text-secondary)] hidden md:inline-block">
            Logged in: <strong className="text-white">{user?.firstName}</strong>
          </span>
          <button
            onClick={() => setShowSettingsModal(true)}
            className="bg-transparent border border-[rgba(255,255,255,0.08)] text-[var(--text-secondary)] hover:text-white rounded-md p-2 flex items-center justify-center cursor-pointer transition-all duration-300"
            title="Account Settings"
          >
            <Settings size={18} />
          </button>
          <button
            onClick={logout}
            className="bg-transparent border border-[rgba(255,255,255,0.08)] text-[var(--text-secondary)] hover:text-white hover:border-[var(--error)] rounded-md px-4 py-2 text-xs md:text-sm flex items-center gap-2 cursor-pointer transition-all duration-300"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1200px] w-full flex-grow px-4 md:px-6 py-6 md:py-8">
        <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-6 md:gap-7 items-start">
          <aside className="bg-[#121212]/70 backdrop-blur-md border border-[rgba(255,255,255,0.08)] hover:border-[rgba(235,245,91,0.15)] rounded-xl p-6 transition-all duration-300 hidden md:block w-full">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl overflow-hidden grid place-items-center bg-[var(--accent)]">
                {gymLogoUrl ? (
                  <img src={gymLogoUrl} alt="Gym logo" className="w-full h-full object-cover" />
                ) : (
                  <Dumbbell size={20} className="text-[#000000]" />
                )}
              </div>
              <div>
                <div className="text-sm font-bold text-white">{gymName}</div>
                <div className="text-xs text-[var(--text-secondary)]">Official gym tenant</div>
              </div>
            </div>

            <nav className="grid gap-2.5 mb-6">
              {(['overview', 'workouts', 'profile'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`w-full text-left border border-[rgba(255,255,255,0.08)] rounded-xl py-3 px-4 font-bold text-sm cursor-pointer transition-all duration-300 ${activeTab === tab ? 'bg-[var(--accent)]/15 text-white border-[rgba(235,245,91,0.25)]' : 'bg-transparent text-[var(--text-secondary)] hover:text-white hover:bg-white/[0.02]'}`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </nav>

            <div className="flex flex-col gap-4">
              <div className="flex justify-between gap-4 flex-wrap">
                <div className="min-w-[100px]">
                  <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1 font-semibold">Visits</div>
                  <div className="text-xl font-bold text-[var(--accent)]">{attendance.length}</div>
                </div>
                <div className="min-w-[100px]">
                  <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1 font-semibold">Payments</div>
                  <div className="text-xl font-bold text-[var(--success)]">{payments.length}</div>
                </div>
              </div>
              <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Use this dashboard to check in, follow your workouts, and update wellness stats in a mobile-friendly layout.
              </div>
            </div>
          </aside>

          <section className="flex flex-col gap-6 w-full">
            <div className="flex gap-2 border-b border-[rgba(255,255,255,0.08)] pb-0.5 overflow-x-auto md:hidden w-full">
              {(['overview', 'workouts', 'profile'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`bg-transparent border-none py-3 px-5 text-sm font-bold cursor-pointer transition-all duration-300 capitalize whitespace-nowrap border-b-2 ${activeTab === tab ? 'text-[var(--accent)] border-[var(--accent)]' : 'text-[var(--text-secondary)] border-transparent hover:text-white'}`}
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


            {/* Workspace Panels */}
            <div ref={panelRef} className="w-full flex flex-col gap-6">
              {activeTab === 'overview' && (
                <div className="flex flex-col gap-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                    {/* Short Profile Welcome Card */}
                    <div className="bg-[#121212]/70 backdrop-blur-md border border-[rgba(255,255,255,0.08)] hover:border-[rgba(235,245,91,0.15)] rounded-xl p-6 transition-all duration-300 flex flex-col gap-4 justify-center">
                      <span className="text-xs font-bold text-[var(--accent)] uppercase tracking-wider">Gym Member Status</span>
                      <h2 className="text-2xl font-bold tracking-tight text-white">Hello, {profile?.firstName || user?.firstName}!</h2>
                      
                      {profile && (
                        <div className="flex flex-col gap-2 text-sm text-[var(--text-secondary)]">
                          <div>Age: <strong className="text-white">{profile.dateOfBirth ? calculateAge(profile.dateOfBirth) : '-'} years old</strong></div>
                          <div>Stats: <strong className="text-white">{profile.height}cm / {profile.weight}kg</strong></div>
                          {calculateBmi() && (
                            <div>BMI: <strong className="text-[var(--accent)] font-semibold">{calculateBmi()}</strong> ({getBmiCategory(parseFloat(calculateBmi() || '0'))})</div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Attendance Terminal */}
                    <div className={`bg-[#121212]/70 backdrop-blur-md border rounded-xl p-6 transition-all duration-300 flex flex-col gap-4 justify-center ${activeSession ? 'border-[var(--accent)] shadow-[0_0_15px_var(--accent-muted)]' : 'border-[rgba(255,255,255,0.08)] hover:border-[rgba(235,245,91,0.15)]'}`}>
                      <span className={`text-xs font-bold uppercase tracking-wider ${activeSession ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`}>
                        Attendance Terminal
                      </span>
                      
                      {activeSession ? (
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center gap-2 text-[var(--accent)]">
                            <Clock size={20} className="animate-pulse" />
                            <span className="font-bold text-lg">Active Session: {sessionDuration}</span>
                          </div>
                          <p className="text-sm text-[var(--text-secondary)]">
                            Checked in at: {(() => { const d = safeParseDate(activeSession.checkedInAt); return isNaN(d.getTime()) ? 'Just now' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); })()}
                          </p>
                          <button onClick={handleCheckOut} className="btn-primary bg-[var(--error)] hover:bg-[var(--error)]/80 text-white w-full cursor-pointer transition-all duration-300 py-3 rounded-xl font-semibold shadow-none hover:shadow-lg hover:shadow-red-500/10">
                            Check Out of Gym
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                            <Clock size={20} />
                            <span className="font-bold text-lg text-white">Outside of Gym</span>
                          </div>
                          <p className="text-sm text-[var(--text-secondary)]">
                            Simulate check-in to log your workout attendance session.
                          </p>
                          <button onClick={handleCheckIn} className="btn-primary w-full cursor-pointer transition-all duration-300 py-3 rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed" disabled={!profile}>
                            Check Into Gym
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Quick Stats (Mobile Only) */}
                    <div className="bg-[#121212]/70 backdrop-blur-md border border-[rgba(255,255,255,0.08)] rounded-xl p-5 md:hidden">
                      <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider block mb-3">
                        Quick Stats
                      </span>
                      <div className="flex gap-6 flex-wrap">
                        <div className="min-w-[90px]">
                          <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1 font-semibold">Visits</div>
                          <div className="text-xl font-bold text-[var(--accent)]">{attendance.length}</div>
                        </div>
                        <div className="min-w-[90px]">
                          <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1 font-semibold">Payments</div>
                          <div className="text-xl font-bold text-[var(--success)]">{payments.length}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Joined Calendar & Payments list */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    {/* Joined Calendar */}
                    <div className="bg-[#121212]/70 backdrop-blur-md border border-[rgba(255,255,255,0.08)] hover:border-[rgba(235,245,91,0.15)] rounded-xl p-6 transition-all duration-300 flex flex-col gap-6">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2 text-white">
                          <CalendarIcon size={20} style={{ color: 'var(--accent)' }} />
                          <h3 className="text-lg font-bold">Joined Calendar</h3>
                        </div>
                        <span className="text-xs font-bold text-[var(--accent)] bg-[var(--accent-muted)] border border-[var(--accent-border)] px-2.5 py-1 rounded-full">
                          {attendance.length} Visits
                        </span>
                      </div>

                      <div className="grid grid-cols-7 gap-2.5 text-center text-xs">
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                          <div key={i} className="text-[var(--text-secondary)] font-bold pb-2">{day}</div>
                        ))}
                        
                        {daysInMonth.map((day, idx) => {
                          const dateStr = day.toDateString();
                          const isCheckedIn = checkedInDates.includes(dateStr);
                          const isToday = new Date().toDateString() === dateStr;

                          return (
                            <div 
                              key={idx} 
                              className={`h-8 w-8 mx-auto flex items-center justify-center rounded-full font-bold transition-all duration-300 ${
                                isCheckedIn 
                                  ? 'bg-[var(--accent)] text-[#000000] shadow-[0_0_10px_var(--accent-border)]' 
                                  : isToday 
                                    ? 'border border-[var(--accent)] text-[var(--accent)]' 
                                    : 'bg-white/[0.02] text-white hover:bg-white/[0.06]'
                              }`}
                            >
                              {day.getDate()}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Billing Logs */}
                    <div className="bg-[#121212]/70 backdrop-blur-md border border-[rgba(255,255,255,0.08)] hover:border-[rgba(235,245,91,0.15)] rounded-xl p-6 transition-all duration-300 flex flex-col gap-6 h-full">
                      <div className="flex items-center gap-2 text-white">
                        <CreditCard size={20} style={{ color: 'var(--accent)' }} />
                        <h3 className="text-lg font-bold">Billing Logs</h3>
                      </div>

                      {payments.length === 0 ? (
                        <p className="text-sm text-[var(--text-secondary)] text-center py-8">No billing transactions registered.</p>
                      ) : (
                        <div className="flex flex-col gap-4 max-h-[240px] overflow-y-auto pr-1">
                          {payments.map(p => (
                            <div key={p.id} className="flex justify-between items-center border-b border-[rgba(255,255,255,0.04)] pb-3 last:border-b-0 last:pb-0">
                              <div>
                                <h4 className="text-sm font-bold text-white">{p.notes || 'Monthly Membership'}</h4>
                                <span className="text-xs text-[var(--text-secondary)] block mt-0.5">{new Date(p.paymentDate).toLocaleDateString()}</span>
                              </div>
                              <span className="text-sm font-extrabold text-[var(--success)]">+${p.amount.toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'workouts' && (
                <div className="flex flex-col gap-6">
                  {/* Day Selector Row */}
                  <div className="flex gap-2.5 overflow-x-auto pb-2 w-full scrollbar-none">
                    {DEFAULT_DAYS.map(day => {
                      const dayData = weeklyProgram.find(d => d.dayName === day);
                      const isSelected = selectedDay === day;
                      let badgeColor = 'bg-white/10 text-[var(--text-secondary)] border-transparent';
                      if (dayData?.status === 'Completed') badgeColor = 'bg-[var(--success)]/10 border-[var(--success)]/20 text-[var(--success)]';
                      if (dayData?.status === 'Skipped') badgeColor = 'bg-[var(--error)]/10 border-[var(--error)]/20 text-[var(--error)]';
                      if (dayData?.status === 'Active') badgeColor = 'bg-[var(--accent)]/10 border-[var(--accent)]/20 text-[var(--accent)]';

                      return (
                        <button
                          key={day}
                          onClick={() => setSelectedDay(day)}
                          className={`px-4 py-3 bg-[var(--bg-secondary)] border rounded-xl text-sm font-bold cursor-pointer flex flex-col items-center gap-1.5 min-w-[90px] transition-all duration-300 ${isSelected ? 'bg-[var(--accent)] text-[#000000] border-[var(--accent)] shadow-[0_4px_12px_var(--accent-muted)]' : 'border-[rgba(255,255,255,0.08)] text-white hover:bg-white/[0.02]'}`}
                        >
                          <span>{day.substring(0, 3)}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold border ${isSelected ? 'bg-[#000000]/10 border-transparent text-[#000000]' : badgeColor}`}>
                            {dayData?.status || 'Pending'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Day Program Console */}
                  {activeDayData && (
                    <div className="grid grid-cols-1 gap-6">
                      {/* Workout Details Card */}
                      <div className="bg-[#121212]/70 backdrop-blur-md border border-[rgba(255,255,255,0.08)] hover:border-[rgba(235,245,91,0.15)] rounded-xl p-6 transition-all duration-300 flex flex-col gap-6">
                        <div className="flex justify-between items-start flex-wrap gap-4">
                          <div>
                            <span className="text-xs font-bold text-[var(--accent)] uppercase tracking-wider">Daily Routine Program</span>
                            <h3 className="text-xl font-bold tracking-tight text-white mt-1">
                              {activeDayData.mainWorkout} ({activeDayData.dayName})
                            </h3>
                          </div>
                          
                          {/* Day status controls */}
                          <div className="flex gap-2 flex-wrap">
                            <button 
                              onClick={() => handleUpdateDayStatus(selectedDay, 'Skipped')} 
                              className="btn-secondary px-3.5 py-2 text-xs border-[var(--error)] text-[var(--error)] hover:bg-[var(--error)]/10 hover:border-[var(--error)]"
                            >
                              Skip Day
                            </button>
                            <button 
                              onClick={() => handleUpdateDayStatus(selectedDay, 'Completed')} 
                              className="btn-primary px-3.5 py-2 text-xs bg-[var(--success)] hover:bg-[var(--success)]/80 text-white hover:shadow-green-500/10"
                            >
                              Complete Day
                            </button>
                            <button 
                              onClick={() => setShowRoutineForm(true)} 
                              className="btn-primary px-3.5 py-2 text-xs"
                            >
                              Configure Workout
                            </button>
                          </div>
                        </div>

                        {/* Workout stopwatch widget */}
                        <div className="bg-[var(--accent)]/5 border border-[var(--accent-border)] rounded-xl p-4 flex items-center justify-between flex-wrap gap-3">
                          <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                            <Clock size={18} style={{ color: 'var(--accent)' }} />
                            <span>Workout Session Stopwatch</span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-lg font-bold font-mono text-white">
                              {formatStopwatch(workoutSeconds)}
                            </span>
                            <div className="flex gap-2">
                              {isTimerRunning ? (
                                <button onClick={() => setIsTimerRunning(false)} className="bg-transparent border-none text-[var(--accent)] cursor-pointer" title="Pause">
                                  <Pause size={18} />
                                </button>
                              ) : (
                                <button onClick={() => setIsTimerRunning(true)} className="bg-transparent border-none text-[var(--accent)] cursor-pointer" title="Start">
                                  <Play size={18} />
                                </button>
                              )}
                              <button onClick={() => { setIsTimerRunning(false); setWorkoutSeconds(0); }} className="bg-transparent border-none text-[var(--text-muted)] cursor-pointer" title="Reset">
                                <RotateCcw size={18} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* List of subworkouts and checklists */}
                        {activeDayData.subworkouts.length === 0 ? (
                          <div className="text-center text-[var(--text-secondary)] py-10 px-4 border border-dashed border-[rgba(255,255,255,0.08)] rounded-xl">
                            No routines configured for this day. Click "Configure Workout" to add checklists!
                          </div>
                        ) : (
                          <div className="flex flex-col gap-5">
                            {activeDayData.subworkouts.map((sub) => (
                              <div key={sub.id} className="border border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.15)] rounded-xl p-5 bg-white/[0.01] transition-all duration-300">
                                <div className="flex justify-between items-center mb-4">
                                  <h4 className="font-bold text-base text-[var(--accent)]">{sub.name}</h4>
                                  <Trash2 
                                    size={16} 
                                    onClick={() => handleDeleteSubworkout(selectedDay, sub.id)}
                                    className="cursor-pointer text-[var(--text-secondary)] hover:text-[var(--error)] transition-colors duration-300"
                                  />
                                </div>

                                {/* Subworkout Sets Checklist */}
                                <div className="flex flex-col gap-3">
                                  {sub.sets.map((set) => (
                                    <div 
                                      key={set.id}
                                      onClick={() => handleToggleSet(selectedDay, sub.id, set.id)}
                                      className={`flex justify-between items-center p-3 border rounded-xl cursor-pointer transition-all duration-300 ${set.completed ? 'bg-[var(--success)]/5 border-[var(--success)]/20 shadow-[0_2px_8px_rgba(48,209,88,0.02)]' : 'bg-white/[0.01] border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.15)]'}`}
                                    >
                                      <div className="flex items-center gap-2.5">
                                        {set.completed ? (
                                          <CheckCircle2 size={16} className="text-[var(--success)]" />
                                        ) : (
                                          <Circle size={16} className="text-[var(--text-muted)]" />
                                        )}
                                        <span className={`text-sm font-semibold transition-all duration-300 ${set.completed ? 'line-through text-[var(--text-secondary)]' : 'text-white'}`}>
                                          Set {set.setNumber}
                                        </span>
                                      </div>
                                      <span className="text-xs text-[var(--text-secondary)] font-medium">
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
                    <div className="bg-[#121212]/70 backdrop-blur-md border border-[var(--accent-border)] rounded-xl p-6 transition-all duration-300 flex flex-col gap-6 w-full">
                      <div className="flex justify-between items-center pb-3 border-b border-[rgba(255,255,255,0.08)]">
                        <h4 className="font-bold text-lg text-white">Configure {selectedDay} Program</h4>
                        <X size={18} onClick={() => setShowRoutineForm(false)} className="cursor-pointer text-[var(--text-secondary)] hover:text-white transition-colors duration-300" />
                      </div>

                      <form onSubmit={handleSaveSubworkoutRoutine} className="flex flex-col gap-5">
                        <input 
                          type="text" 
                          required 
                          placeholder="Main Workout Theme (e.g. Leg Day, Chest/Triceps)" 
                          className="input-premium" 
                          value={newMainWorkout} 
                          onChange={e => setNewMainWorkout(e.target.value)} 
                        />

                        <div className="border border-[rgba(255,255,255,0.08)] rounded-xl p-5 flex flex-col gap-4 bg-white/[0.01]">
                          <span className="text-xs font-bold text-[var(--accent)] uppercase tracking-wider">Exercise Checklist Definition</span>
                          
                          <input 
                            type="text" 
                            required 
                            placeholder="Exercise Name (e.g. 1. Squats, 2. Leg Press)" 
                            className="input-premium" 
                            value={newSubworkoutName} 
                            onChange={e => setNewSubworkoutName(e.target.value)} 
                          />

                          {/* Sets checklist builders */}
                          <div className="flex flex-col gap-3">
                            {setsInput.map((set, i) => (
                              <div key={i} className="grid grid-cols-[80px_1fr_1fr_auto] gap-3 items-center">
                                <span className="text-xs font-bold text-white">Set {set.setNumber}</span>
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
                                    className="cursor-pointer text-[var(--text-secondary)] hover:text-[var(--error)] transition-all duration-300"
                                  />
                                )}
                              </div>
                            ))}
                          </div>

                          <button type="button" className="btn-secondary py-2.5 text-xs" onClick={handleAddSetToBuilder}>
                            Add Set
                          </button>
                        </div>

                        <div className="flex justify-end gap-3 pt-3 border-t border-[rgba(255,255,255,0.08)]">
                          <button type="button" className="btn-secondary" onClick={() => setShowRoutineForm(false)}>Cancel</button>
                          <button type="submit" className="btn-primary">Save Checklist</button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'profile' && (
                <div className="flex flex-col gap-6 max-w-[650px] mx-auto w-full">
                  {/* Profile Card */}
                  <div className="bg-[#121212]/70 backdrop-blur-md border border-[rgba(255,255,255,0.08)] hover:border-[rgba(235,245,91,0.15)] rounded-xl p-6 md:p-8 transition-all duration-300 flex flex-col gap-6">
                    {/* Profile Card Header */}
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="bg-[var(--accent)] rounded-full p-4 flex items-center justify-center shadow-[0_0_20px_var(--accent-muted)] border border-white/10">
                        <UserIcon size={36} className="text-[#000000]" />
                      </div>
                      <div>
                        <h3 className="text-xl md:text-2xl font-bold tracking-tight text-white">{profile?.firstName} {profile?.lastName}</h3>
                        <span className="badge-active mt-2.5 inline-block">
                          Gym Member
                        </span>
                        {gymName && (
                          <div className="flex items-center gap-2 mt-2 text-xs md:text-sm text-[var(--text-secondary)]">
                            <Building2 size={14} style={{ color: 'var(--accent)' }} />
                            <span>{gymName}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Editable profile form */}
                    {isEditingStats ? (
                      <form onSubmit={handleUpdateProfileStats} className="border border-[var(--accent-border)] rounded-xl p-5 bg-black/10 flex flex-col gap-5">
                        <span className="text-xs font-bold text-[var(--accent)] uppercase tracking-wider">Edit Profile Details</span>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs text-[var(--text-secondary)] font-semibold">First Name</label>
                            <input type="text" required className="input-premium" value={editFirstName} onChange={e => setEditFirstName(e.target.value)} />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs text-[var(--text-secondary)] font-semibold">Last Name</label>
                            <input type="text" required className="input-premium" value={editLastName} onChange={e => setEditLastName(e.target.value)} />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs text-[var(--text-secondary)] font-semibold">Phone Number</label>
                            <input type="text" className="input-premium" value={editPhoneNumber} onChange={e => setEditPhoneNumber(e.target.value)} />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs text-[var(--text-secondary)] font-semibold">Date of Birth</label>
                            <input type="date" required className="input-premium" value={editDateOfBirth} onChange={e => setEditDateOfBirth(e.target.value)} />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs text-[var(--text-secondary)] font-semibold">Height (cm)</label>
                            <input type="number" step="0.1" required className="input-premium" value={editHeight} onChange={e => setEditHeight(e.target.value)} />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs text-[var(--text-secondary)] font-semibold">Weight (kg)</label>
                            <input type="number" step="0.1" required className="input-premium" value={editWeight} onChange={e => setEditWeight(e.target.value)} />
                          </div>
                        </div>

                        <div className="flex justify-end gap-3">
                          <button type="button" className="btn-secondary py-2 px-4 text-xs" onClick={() => setIsEditingStats(false)}>Cancel</button>
                          <button type="submit" className="btn-primary py-2 px-4 text-xs">Save Details</button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex justify-end">
                        <button onClick={() => setIsEditingStats(true)} className="btn-secondary flex items-center gap-2 py-2 px-4 text-xs">
                          <Edit2 size={14} /> Edit Profile Details
                        </button>
                      </div>
                    )}

                    {/* Profile Details List */}
                    <div className="flex flex-col gap-4 border-t border-[rgba(255,255,255,0.08)] pt-6">
                      {gymName && (
                        <div className="flex justify-between items-center border-b border-[rgba(255,255,255,0.03)] pb-3 last:border-b-0 last:pb-0">
                          <span className="text-xs md:text-sm text-[var(--text-secondary)]">Gym Name</span>
                          <strong className="text-xs md:text-sm font-bold text-[var(--accent)]">{gymName}</strong>
                        </div>
                      )}

                      <div className="flex justify-between items-center border-b border-[rgba(255,255,255,0.03)] pb-3 last:border-b-0 last:pb-0">
                        <span className="text-xs md:text-sm text-[var(--text-secondary)]">Email Address</span>
                        <strong className="text-xs md:text-sm font-bold text-white">{profile?.email}</strong>
                      </div>

                      <div className="flex justify-between items-center border-b border-[rgba(255,255,255,0.03)] pb-3 last:border-b-0 last:pb-0">
                        <span className="text-xs md:text-sm text-[var(--text-secondary)]">Phone Number</span>
                        <strong className="text-xs md:text-sm font-bold text-white">{profile?.phoneNumber || '-'}</strong>
                      </div>

                      <div className="flex justify-between items-center border-b border-[rgba(255,255,255,0.03)] pb-3 last:border-b-0 last:pb-0">
                        <span className="text-xs md:text-sm text-[var(--text-secondary)]">Calculated Age</span>
                        <strong className="text-xs md:text-sm font-bold text-white">{profile?.dateOfBirth ? `${calculateAge(profile.dateOfBirth)} years old` : '-'}</strong>
                      </div>

                      <div className="flex justify-between items-center border-b border-[rgba(255,255,255,0.03)] pb-3 last:border-b-0 last:pb-0">
                        <span className="text-xs md:text-sm text-[var(--text-secondary)]">Height / Weight</span>
                        <strong className="text-xs md:text-sm font-bold text-white">{profile?.height} cm / {profile?.weight} kg</strong>
                      </div>

                      <div className="flex justify-between items-center border-b border-[rgba(255,255,255,0.03)] pb-3 last:border-b-0 last:pb-0">
                        <span className="text-xs md:text-sm text-[var(--text-secondary)]">Body Mass Index (BMI)</span>
                        {calculateBmi() ? (
                          <strong className="text-xs md:text-sm font-bold text-[var(--accent)]">
                            {calculateBmi()} ({getBmiCategory(parseFloat(calculateBmi() || '0'))})
                          </strong>
                        ) : <strong className="text-xs md:text-sm font-bold text-white">-</strong>}
                      </div>

                      <div className="flex justify-between items-center pb-1">
                        <span className="text-xs md:text-sm text-[var(--text-secondary)]">Membership Onboarded</span>
                        <strong className="text-xs md:text-sm font-bold text-white">{profile ? new Date(profile.joinedDate).toLocaleDateString() : '-'}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Gym Social - Coming Soon */}
                  <div className="bg-[#121212]/70 backdrop-blur-md border border-[rgba(255,255,255,0.08)] hover:border-[rgba(235,245,91,0.15)] rounded-xl p-6 md:p-8 transition-all duration-300 flex flex-col gap-6">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Building2 size={18} style={{ color: 'var(--accent)' }} />
                      <span className="font-bold text-sm text-white">Gym Social Profile</span>
                      <span className="text-[9px] bg-[var(--accent-muted)] border border-[var(--accent-border)] text-[var(--accent)] px-2 py-0.5 rounded-full font-bold">Coming Soon</span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      Follow gym members, post updates, and interact with your gym community — like an Instagram for your gym!
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Account Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            onClick={() => setShowSettingsModal(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-md transition-opacity duration-300"
          />
          <div className="relative bg-[#121212]/95 border border-[var(--accent-border)] shadow-[0_12px_40px_rgba(0,0,0,0.8)] rounded-xl p-6 md:p-8 flex flex-col gap-6 w-full max-w-[480px] z-10 transition-all duration-300">
            <div className="flex justify-between items-center pb-3 border-b border-[rgba(255,255,255,0.08)]">
              <div className="flex items-center gap-2 text-white">
                <Settings size={20} className="text-[var(--accent)]" />
                <h3 className="text-lg font-bold">Account Settings</h3>
              </div>
              <X 
                size={18} 
                onClick={() => setShowSettingsModal(false)} 
                className="cursor-pointer text-[var(--text-secondary)] hover:text-white transition-colors duration-300" 
              />
            </div>
            
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-2 text-white pb-1 border-b border-[rgba(255,255,255,0.03)]">
                <Lock size={16} className="text-[var(--accent)]" />
                <h4 className="font-bold text-sm">Change Security Password</h4>
              </div>

              <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-[var(--text-secondary)] font-semibold">Current Password</label>
                  <div className="relative w-full">
                    <input 
                      type={showCurrentPassword ? "text" : "password"} 
                      required 
                      className="input-premium pr-10" 
                      value={currentPassword} 
                      onChange={e => setCurrentPassword(e.target.value)} 
                      placeholder="Enter current password" 
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-[var(--text-secondary)] hover:text-white transition-colors duration-200 cursor-pointer"
                    >
                      {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-[var(--text-secondary)] font-semibold">New Password</label>
                  <div className="relative w-full">
                    <input 
                      type={showNewPassword ? "text" : "password"} 
                      required 
                      className="input-premium pr-10" 
                      value={newPassword} 
                      onChange={e => setNewPassword(e.target.value)} 
                      placeholder="Enter new password" 
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-[var(--text-secondary)] hover:text-white transition-colors duration-200 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-[var(--text-secondary)] font-semibold">Confirm New Password</label>
                  <div className="relative w-full">
                    <input 
                      type={showConfirmPassword ? "text" : "password"} 
                      required 
                      className="input-premium pr-10" 
                      value={confirmPassword} 
                      onChange={e => setConfirmPassword(e.target.value)} 
                      placeholder="Confirm new password" 
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-[var(--text-secondary)] hover:text-white transition-colors duration-200 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn-primary mt-3 py-3 font-bold w-full" disabled={isChangingPassword}>
                  {isChangingPassword ? 'Updating Password...' : 'Change Password'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 md:px-0">
        {toasts.map(toast => (
          <div 
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-xl shadow-lg border flex items-center justify-between gap-3 transition-all duration-300 transform translate-y-0 opacity-100 ${
              toast.type === 'success' 
                ? 'bg-[#121212]/95 border-[var(--success)]/20 text-[var(--success)]' 
                : toast.type === 'error' 
                  ? 'bg-[#121212]/95 border-[var(--error)]/20 text-[var(--error)]' 
                  : 'bg-[#121212]/95 border-[var(--accent-border)] text-[var(--accent)]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === 'success' && <CheckCircle2 size={18} />}
              {toast.type === 'error' && <AlertCircle size={18} />}
              {toast.type === 'info' && <Info size={18} />}
              <span className="text-sm font-semibold text-white">{toast.message}</span>
            </div>
            <button 
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="bg-transparent border-none text-[var(--text-secondary)] hover:text-white cursor-pointer flex items-center"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
