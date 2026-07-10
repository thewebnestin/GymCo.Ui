'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { 
  Dumbbell, LogOut, Calendar as CalendarIcon, DollarSign, Activity, CreditCard, Clock, Plus, Trash2, CheckCircle2, Circle, X, User as UserIcon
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

interface WorkoutExercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight: number;
  completed: boolean;
}

interface WorkoutPlan {
  id: string;
  name: string;
  date: string;
  exercises: WorkoutExercise[];
}

export default function MemberDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'workouts' | 'profile'>('overview');
  
  // Profile & Logs States
  const [profile, setProfile] = useState<MemberProfileDto | null>(null);
  const [attendance, setAttendance] = useState<AttendanceDto[]>([]);
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  
  // Workouts State
  const [workouts, setWorkouts] = useState<WorkoutPlan[]>([]);
  
  // UI & Loading States
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeSession, setActiveSession] = useState<AttendanceDto | null>(null);
  const [sessionDuration, setSessionDuration] = useState('00:00:00');

  // Form States for Workout
  const [showWorkoutForm, setShowWorkoutForm] = useState(false);
  const [workoutName, setWorkoutName] = useState('');
  const [exercisesList, setExercisesList] = useState<WorkoutExercise[]>([]);
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('12');
  const [exWeight, setExWeight] = useState('60');

  // Fetch Member Profile and isolated logs
  const fetchMemberDetails = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      // 1. Fetch member profile
      const profileResponse = await api.get('/api/Members/profile');
      const memberProfile: MemberProfileDto = profileResponse.data.data;
      setProfile(memberProfile);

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

      // 3. Resolve active check-in session (where checkOutTime is null)
      const active = memberAttendance.find(a => !a.checkOutTime);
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
    }
  }, [user]);

  // Load Workouts from Local Storage on mount
  useEffect(() => {
    if (user) {
      const storedWorkouts = localStorage.getItem(`workouts_${user.id}`);
      if (storedWorkouts) {
        setWorkouts(JSON.parse(storedWorkouts));
      }
    }
  }, [user]);

  // Save Workouts to Local Storage helper
  const saveWorkouts = (updatedWorkouts: WorkoutPlan[]) => {
    setWorkouts(updatedWorkouts);
    if (user) {
      localStorage.setItem(`workouts_${user.id}`, JSON.stringify(updatedWorkouts));
    }
  };

  // Session Duration Counter
  useEffect(() => {
    let interval: any;
    if (activeSession) {
      const checkInDate = new Date(activeSession.checkInTime).getTime();
      
      const updateDuration = () => {
        const diff = Date.now() - checkInDate;
        const hrs = Math.floor(diff / 3600000).toString().padStart(2, '0');
        const mins = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
        const secs = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
        setSessionDuration(`${hrs}:${mins}:${secs}`);
      };

      updateDuration();
      interval = setInterval(updateDuration, 1000);
    }
    return () => clearInterval(interval);
  }, [activeSession]);

  // Action: Check-in member directly
  const handleCheckIn = async () => {
    if (!profile) return;
    setErrorMsg('');
    try {
      const response = await api.post('/api/Attendance/checkin', {
        memberId: profile.id,
        checkInTime: new Date().toISOString()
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
      fetchMemberDetails();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Check-out failed.');
    }
  };

  // Action: Add exercise to current workout creation builder
  const handleAddExerciseToBuilder = () => {
    if (!exName.trim()) return;
    const newEx: WorkoutExercise = {
      id: Math.random().toString(36).substr(2, 9),
      name: exName,
      sets: parseInt(exSets) || 3,
      reps: parseInt(exReps) || 12,
      weight: parseFloat(exWeight) || 0,
      completed: false
    };
    setExercisesList([...exercisesList, newEx]);
    setExName('');
  };

  // Action: Create full Workout Plan
  const handleCreateWorkoutPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workoutName.trim() || exercisesList.length === 0) return;
    
    const newPlan: WorkoutPlan = {
      id: Math.random().toString(36).substr(2, 9),
      name: workoutName,
      date: new Date().toLocaleDateString(),
      exercises: exercisesList
    };

    saveWorkouts([newPlan, ...workouts]);
    setWorkoutName('');
    setExercisesList([]);
    setShowWorkoutForm(false);
  };

  // Action: Delete Workout Plan
  const handleDeleteWorkout = (id: string) => {
    saveWorkouts(workouts.filter(w => w.id !== id));
  };

  // Action: Toggle exercise completion
  const handleToggleExercise = (planId: string, exId: string) => {
    const updated = workouts.map(w => {
      if (w.id === planId) {
        return {
          ...w,
          exercises: w.exercises.map(ex => 
            ex.id === exId ? { ...ex, completed: !ex.completed } : ex
          )
        };
      }
      return w;
    });
    saveWorkouts(updated);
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
  const checkedInDates = attendance.map(a => new Date(a.checkInTime).toDateString());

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
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }} className="desktop-nav">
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

      {/* Main Workspace */}
      <main className="section-container" style={{ flexGrow: 1, padding: '2rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* Navigation Tabs (Mobile optimized) */}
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

        {/* Workspace Panels depending on activeTab */}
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
              {/* Profile Card & Terminal Check-in */}
              <div className="dashboard-grid">
                {/* Short Profile Welcome Card */}
                <div className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gym Member Status</span>
                  <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Hello, {user?.firstName}!</h2>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5 }}>
                    Your membership is active. Keep track of your daily workouts and verify check-ins below.
                  </div>
                  <div>
                    Joined Date: <strong style={{ color: '#FFFFFF' }}>{profile ? new Date(profile.joinedDate).toLocaleDateString() : '-'}</strong>
                  </div>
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
                        Checked in at: {new Date(activeSession.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Your Workout Planner</h3>
                <button onClick={() => setShowWorkoutForm(true)} className="btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Plus size={16} /> Plan Workout
                </button>
              </div>

              {/* Workout Form builder */}
              {showWorkoutForm && (
                <div className="card-glass" style={{ border: '1px solid var(--accent-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h4 style={{ fontWeight: 700 }}>Plan Workout Routine</h4>
                    <X size={18} onClick={() => { setShowWorkoutForm(false); setExercisesList([]); }} style={{ cursor: 'pointer' }} />
                  </div>

                  <form onSubmit={handleCreateWorkoutPlan} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <input 
                      type="text" 
                      required 
                      placeholder="Workout Name (e.g., Push Day, Leg Day)" 
                      className="input-premium" 
                      value={workoutName} 
                      onChange={e => setWorkoutName(e.target.value)} 
                    />

                    {/* Add Exercise Builder Row */}
                    <div style={{ border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem', background: 'rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--accent)' }}>Add Exercises</span>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        <input type="text" placeholder="Exercise Name" className="input-premium" value={exName} onChange={e => setExName(e.target.value)} />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                          <input type="number" placeholder="Sets" className="input-premium" value={exSets} onChange={e => setExSets(e.target.value)} />
                          <input type="number" placeholder="Reps" className="input-premium" value={exReps} onChange={e => setExReps(e.target.value)} />
                          <input type="number" placeholder="Wt (kg)" className="input-premium" value={exWeight} onChange={e => setExWeight(e.target.value)} />
                        </div>
                      </div>

                      <button type="button" className="btn-secondary" onClick={handleAddExerciseToBuilder} style={{ padding: '0.5rem', fontSize: '0.85rem' }}>
                        Add Exercise
                      </button>

                      {/* Exercises list preview */}
                      {exercisesList.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                          {exercisesList.map((ex, i) => (
                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.25rem' }}>
                              <span>{ex.name}</span>
                              <span>{ex.sets}x{ex.reps} ({ex.weight}kg)</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                      <button type="button" className="btn-secondary" onClick={() => { setShowWorkoutForm(false); setExercisesList([]); }}>Cancel</button>
                      <button type="submit" className="btn-primary" disabled={exercisesList.length === 0}>Save Routine</button>
                    </div>
                  </form>
                </div>
              )}

              {/* Workout List */}
              {workouts.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem' }}>No workout routines planned yet.</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                  {workouts.map((plan) => (
                    <div key={plan.id} className="card-glass" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h4 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{plan.name}</h4>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Date: {plan.date}</span>
                        </div>
                        <Trash2 
                          size={18} 
                          onClick={() => handleDeleteWorkout(plan.id)} 
                          style={{ cursor: 'pointer', color: 'var(--text-muted)' }}
                          onMouseEnter={e => e.currentTarget.style.color = 'var(--error)'}
                          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {plan.exercises.map((ex) => (
                          <div 
                            key={ex.id} 
                            onClick={() => handleToggleExercise(plan.id, ex.id)}
                            style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'space-between',
                              padding: '0.5rem',
                              background: ex.completed ? 'rgba(48, 209, 88, 0.04)' : 'rgba(255, 255, 255, 0.01)',
                              border: ex.completed ? '1px solid rgba(48, 209, 88, 0.1)' : '1px solid var(--border-color)',
                              borderRadius: '6px',
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              {ex.completed ? (
                                <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                              ) : (
                                <Circle size={16} style={{ color: 'var(--text-muted)' }} />
                              )}
                              <span style={{ 
                                fontSize: '0.85rem', 
                                textDecoration: ex.completed ? 'line-through' : 'none', 
                                color: ex.completed ? 'var(--text-secondary)' : '#FFFFFF' 
                              }}>
                                {ex.name}
                              </span>
                            </div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              {ex.sets}x{ex.reps} ({ex.weight}kg)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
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
              {/* Profile Card Header */}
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
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{profile?.firstName} {profile?.lastName}</h3>
                  <span className="badge-active" style={{ fontSize: '0.75rem', marginTop: '0.4rem', display: 'inline-block' }}>
                    Gym Member
                  </span>
                </div>
              </div>

              {/* Profile Details List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Email Address</span>
                  <strong style={{ fontSize: '0.95rem' }}>{profile?.email}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Phone Number</span>
                  <strong style={{ fontSize: '0.95rem' }}>{profile?.phoneNumber || '-'}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Membership Onboarded</span>
                  <strong style={{ fontSize: '0.95rem' }}>{profile ? new Date(profile.joinedDate).toLocaleDateString() : '-'}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.75rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Tenant TenantId</span>
                  <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--accent)' }}>{user?.tenantId}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>System User Id</span>
                  <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{user?.id}</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
