'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Dumbbell, ArrowRight, ArrowLeft, CheckCircle, ShieldAlert, User, Mail, Lock, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TenantSignupPage() {
  const [step, setStep] = useState(1);
  const [gymName, setGymName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  
  // Owner Credentials (Step 2)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  const [tenantId, setTenantId] = useState<string | null>(null);
  
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoadingState, setIsLoadingState] = useState(false);

  const { isAuthenticated, user, login, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // Redirect if already logged in
  useEffect(() => {
    if (!authLoading && isAuthenticated && user) {
      if (user.roles.includes('PlatformAdmin')) {
        router.push('/superadmin');
      } else if (user.roles.includes('TenantAdmin') || user.roles.includes('Trainer')) {
        router.push('/admin');
      } else {
        router.push('/member');
      }
    }
  }, [authLoading, isAuthenticated, user, router]);

  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoadingState(true);

    // Validate subdomain format (alphanumeric only)
    const cleanedSubdomain = subdomain.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!cleanedSubdomain) {
      setErrorMsg('Please specify a valid alphanumeric subdomain.');
      setIsLoadingState(false);
      return;
    }

    try {
      // Step 1 call: Provision Tenant
      const response = await api.post('/api/Tenants', {
        name: gymName,
        identifier: cleanedSubdomain,
        subscriptionPlanId: null
      });

      // API responses are wrapped in ApiResponse<T>
      const tenantData = response.data.data;
      setTenantId(tenantData.id);
      setStep(2);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to provision tenant. Subdomain might be taken.');
    } finally {
      setIsLoadingState(false);
    }
  };

  const handleStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoadingState(true);

    if (!tenantId) {
      setErrorMsg('Missing Tenant context. Please restart registration.');
      setIsLoadingState(false);
      return;
    }

    try {
      // Step 2 call: Register owner account linked to tenantId
      await api.post('/api/Auth/register', {
        email,
        password,
        firstName,
        lastName,
        phoneNumber,
        tenantId
      });

      // Automatically log the new Tenant Admin in
      await login(email, password);
    } catch (err: any) {
      setErrorMsg(err.toString());
      setIsLoadingState(false);
    }
  };

  if (authLoading || (isAuthenticated && user)) {
    return (
      <div style={{
        display: 'flex',
        height: '100vh',
        width: '100vw',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#080808'
      }}>
        <div style={{
          width: '35px',
          height: '35px',
          border: '3px solid rgba(235, 245, 91, 0.1)',
          borderTop: '3px solid #EBF55B',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      backgroundColor: 'var(--bg-primary)',
      position: 'relative'
    }}>
      <Link href="/" style={{
        position: 'absolute',
        top: '2.5rem',
        left: '2.5rem',
        color: 'var(--text-secondary)',
        textDecoration: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        fontSize: '0.9rem',
        fontWeight: 500,
        transition: 'var(--transition)'
      }} onMouseEnter={(e) => e.currentTarget.style.color = '#FFFFFF'} onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}>
        <ArrowLeft size={16} /> Back to Home
      </Link>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="card-glass" 
        style={{
          width: '100%',
          maxWidth: '460px',
          padding: '2.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '2rem'
        }}
      >
        {/* Step Indicator Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Dumbbell size={20} style={{ color: 'var(--accent)' }} />
            <span style={{ fontSize: '0.95rem', fontWeight: 700 }}>Gym Onboarding</span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            STEP {step} OF 2
          </span>
        </div>

        {errorMsg && (
          <div style={{
            background: 'rgba(255, 69, 58, 0.1)',
            border: '1px solid rgba(255, 69, 58, 0.2)',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            color: 'var(--error)',
            fontSize: '0.85rem'
          }}>
            <ShieldAlert size={18} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.3 }}
            >
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.5rem' }}>Register Your Gym Brand</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.4 }}>
                  Establish your tenant container. Choose a unique system subdomain for your branch.
                </p>
              </div>

              <form onSubmit={handleStep1} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Gym Brand Name
                  </label>
                  <input 
                    type="text" 
                    required
                    className="input-premium" 
                    placeholder="Power House Gym"
                    value={gymName}
                    onChange={(e) => setGymName(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    System Subdomain
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                    <input 
                      type="text" 
                      required
                      className="input-premium" 
                      placeholder="powerhouse"
                      value={subdomain}
                      onChange={(e) => setSubdomain(e.target.value)}
                      style={{ paddingRight: '7rem' }}
                    />
                    <span style={{
                      position: 'absolute',
                      right: '1rem',
                      fontSize: '0.9rem',
                      color: 'var(--text-muted)',
                      fontWeight: 500
                    }}>
                      .gymco.com
                    </span>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={isLoadingState}
                  className="btn-primary" 
                  style={{ width: '100%', marginTop: '0.75rem', gap: '0.5rem' }}
                >
                  {isLoadingState ? 'Provisioning...' : 'Provision Brand'} <ArrowRight size={16} />
                </button>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
            >
              <div style={{ marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)' }}>
                  <CheckCircle size={18} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Brand Registered Successfully!</span>
                </div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Owner Account Setup</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  Create the main administrative login credentials for your Gym brand.
                </p>
              </div>

              <form onSubmit={handleStep2} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>First Name</label>
                    <div style={{ position: 'relative' }}>
                      <User size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input 
                        type="text" 
                        required
                        className="input-premium" 
                        placeholder="John"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        style={{ paddingLeft: '2.5rem' }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Last Name</label>
                    <input 
                      type="text" 
                      required
                      className="input-premium" 
                      placeholder="Doe"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Email Address</label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input 
                      type="email" 
                      required
                      className="input-premium" 
                      placeholder="owner@powerhouse.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{ paddingLeft: '2.5rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Password</label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input 
                      type="password" 
                      required
                      className="input-premium" 
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{ paddingLeft: '2.5rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Phone Number</label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input 
                      type="text" 
                      required
                      className="input-premium" 
                      placeholder="7909147518"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      style={{ paddingLeft: '2.5rem' }}
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={isLoadingState}
                  className="btn-primary" 
                  style={{ width: '100%', marginTop: '0.75rem' }}
                >
                  {isLoadingState ? 'Registering...' : 'Register & Log In'}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <Link href="/auth/login" style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>
            Login
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
