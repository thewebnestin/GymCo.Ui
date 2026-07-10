'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Dumbbell, Shield, Users, CreditCard, Activity, ArrowRight, Check } from 'lucide-react';

export default function LandingPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Dynamic GSAP scroll trigger entries
    if (typeof window !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);

      // Hero entry elements stagger
      gsap.fromTo('.hero-animate', 
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 1, stagger: 0.2, ease: 'power4.out' }
      );

      // Scroll trigger features header
      gsap.fromTo('.scroll-header',
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          scrollTrigger: {
            trigger: '.scroll-header',
            start: 'top 80%',
          }
        }
      );

      // Scroll trigger feature cards stagger
      gsap.fromTo('.feature-card-anim',
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.15,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.features-grid-trigger',
            start: 'top 75%',
          }
        }
      );
    }
  }, []);

  const features = [
    {
      icon: <Shield size={24} style={{ color: 'var(--accent)' }} />,
      title: 'Multi-Tenant Isolation',
      description: 'Each gym operates in complete data isolation with secure global query filtering at database level.'
    },
    {
      icon: <Users size={24} style={{ color: 'var(--accent)' }} />,
      title: 'Member & Staff Management',
      description: 'Onboard members, structure trainer shift plans, and manage roles (Owner, Trainer, Member).'
    },
    {
      icon: <CreditCard size={24} style={{ color: 'var(--accent)' }} />,
      title: 'Automated Payments & Ledgers',
      description: 'Process membership renewals, log ledger updates, track cash/card flows, and manage billing.'
    },
    {
      icon: <Activity size={24} style={{ color: 'var(--accent)' }} />,
      title: 'Attendance & Check-in Log',
      description: 'Natively check in/out members with scanning capabilities. Live logs track daily session statistics.'
    }
  ];

  const plans = [
    {
      name: 'Starter Plan',
      price: '$99',
      features: ['Up to 500 Active Members', '2 Trainer Accounts', 'Automated Ledger Logging', 'Attendance Check-in Log', 'Community Support'],
      cta: 'Get Started',
      accent: false
    },
    {
      name: 'Pro Plan',
      price: '$199',
      features: ['Unlimited Members', 'Unlimited Trainers', 'Advanced Multi-Tenant Isolation', 'Custom Billing Modules', 'Priority 24/7 Support', 'Platform Analytics API'],
      cta: 'Subscribe to Pro',
      accent: true
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      features: ['White-Labeled Branding', 'Dedicated Database Node', 'Custom API Integrations', 'SLA Uptime Guarantees', 'Dedicated Account Architect'],
      cta: 'Contact Sales',
      accent: false
    }
  ];

  return (
    <>
      <Navbar />
      
      {/* Hero Section */}
      <section ref={heroRef} style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        padding: '8rem 2rem 4rem 2rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Background Radial Glow */}
        <div style={{
          position: 'absolute',
          top: '-20%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '600px',
          height: '600px',
          background: 'radial-gradient(circle, var(--accent-muted) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0
        }} />

        <div className="section-container" style={{
          display: 'grid',
          gridTemplateColumns: '1.2fr 1fr',
          gap: '4rem',
          alignItems: 'center',
          position: 'relative',
          zIndex: 1
        }}>
          <div>
            <span className="hero-animate" style={{
              display: 'inline-block',
              background: 'var(--accent-muted)',
              border: '1px solid var(--accent-border)',
              color: 'var(--accent)',
              padding: '0.4rem 1rem',
              borderRadius: '30px',
              fontSize: '0.85rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '1.5rem'
            }}>
              Now Live in v1.0.0
            </span>
            
            <h1 className="hero-animate" style={{
              fontSize: '3.75rem',
              lineHeight: 1.1,
              marginBottom: '1.5rem'
            }}>
              Scale Your Gym.<br />
              <span className="text-gradient-accent">Empower Your Brand.</span>
            </h1>
            
            <p className="hero-animate" style={{
              fontSize: '1.1rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              marginBottom: '2.5rem',
              maxWidth: '520px'
            }}>
              GymCo is the ultimate multi-tenant SaaS management platform for high-performance fitness clubs. Streamline member databases, automate ledgers, and manage logs securely in one dashboard.
            </p>
            
            <div className="hero-animate" style={{ display: 'flex', gap: '1rem' }}>
              <Link href="/auth/tenant-signup" className="btn-primary" style={{ textDecoration: 'none', gap: '0.5rem' }}>
                Onboard Your Gym <ArrowRight size={18} />
              </Link>
              <a href="#features" className="btn-secondary" style={{ textDecoration: 'none' }}>
                See Features
              </a>
            </div>
          </div>

          <motion.div 
            className="hero-animate"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            style={{ position: 'relative' }}
          >
            {/* Image Border Glow Overlay */}
            <div style={{
              position: 'absolute',
              inset: 0,
              border: '1px solid var(--accent-border)',
              borderRadius: '20px',
              pointerEvents: 'none',
              zIndex: 2,
              boxShadow: 'inset 0 0 40px rgba(0, 0, 0, 0.8)'
            }} />
            
            <img 
              src="/hero-gym.png" 
              alt="Premium Gym Interior Mockup" 
              style={{
                width: '100%',
                borderRadius: '20px',
                objectFit: 'cover',
                boxShadow: '0 20px 80px rgba(0, 0, 0, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.05)'
              }}
            />
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" ref={featuresRef} style={{
        background: 'linear-gradient(to bottom, var(--bg-primary) 0%, var(--bg-secondary) 100%)',
        position: 'relative',
        zIndex: 2
      }}>
        <div className="section-container" style={{ paddingBottom: '8rem' }}>
          <div className="scroll-header" style={{ textAlign: 'center', marginBottom: '5rem' }}>
            <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
              Engineered For <span style={{ color: 'var(--accent)' }}>Modern Gym Operators</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto', fontSize: '1rem', lineHeight: 1.6 }}>
              A robust backend combined with a lightning-fast frontend. GymCo implements strict isolation layers so your gym runs cleanly, privately, and reliably.
            </p>
          </div>

          <div className="features-grid-trigger" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '2rem'
          }}>
            {features.map((feature, idx) => (
              <div key={idx} className="feature-card-anim card-glass" style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem',
                height: '100%'
              }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  borderRadius: '10px',
                  width: 'fit-content',
                  padding: '0.75rem',
                  border: '1px solid rgba(255, 255, 255, 0.05)'
                }}>
                  {feature.icon}
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{feature.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" ref={pricingRef} style={{
        background: 'var(--bg-secondary)',
        position: 'relative',
        zIndex: 2
      }}>
        <div className="section-container" style={{ paddingBottom: '8rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '5rem' }}>
            <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
              Transparent, <span style={{ color: 'var(--accent)' }}>Scale-Friendly Plans</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '600px', margin: '0 auto', fontSize: '1rem', lineHeight: 1.6 }}>
              Choose a tier that matches your active member base. Upgrade or cancel your subscription at any time.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2.5rem',
            alignItems: 'stretch'
          }}>
            {plans.map((plan, idx) => (
              <div 
                key={idx} 
                className="card-glass" 
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2rem',
                  border: plan.accent ? '1px solid var(--accent)' : '1px solid var(--border-color)',
                  position: 'relative',
                  overflow: 'hidden',
                  background: plan.accent ? 'rgba(18, 18, 18, 0.9)' : 'rgba(18, 18, 18, 0.6)'
                }}
              >
                {plan.accent && (
                  <span style={{
                    position: 'absolute',
                    top: '1.25rem',
                    right: '1.25rem',
                    background: 'var(--accent)',
                    color: '#000000',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    padding: '0.3rem 0.75rem',
                    borderRadius: '20px'
                  }}>
                    Popular
                  </span>
                )}

                <div>
                  <h3 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.5rem' }}>{plan.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', margin: '1rem 0' }}>
                    <span style={{ fontSize: '2.5rem', fontWeight: 800, color: plan.accent ? 'var(--accent)' : '#FFFFFF' }}>
                      {plan.price}
                    </span>
                    {plan.price !== 'Custom' && <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>/month</span>}
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  flexGrow: 1
                }}>
                  {plan.features.map((feat, fIdx) => (
                    <div key={fIdx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', fontSize: '0.9rem' }}>
                      <Check size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                      <span style={{ color: 'var(--text-secondary)' }}>{feat}</span>
                    </div>
                  ))}
                </div>

                <Link 
                  href="/auth/tenant-signup" 
                  className={plan.accent ? 'btn-primary' : 'btn-secondary'}
                  style={{ textDecoration: 'none', textAlign: 'center', width: '100%' }}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer Section */}
      <footer style={{
        background: 'var(--bg-primary)',
        borderTop: '1px solid var(--border-color)',
        padding: '3rem 2rem',
        zIndex: 2,
        position: 'relative'
      }}>
        <div className="section-container" style={{
          padding: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Dumbbell size={20} style={{ color: 'var(--accent)' }} />
            <span style={{ fontWeight: 700, fontSize: '1.1rem', letterSpacing: '-0.03em' }}>
              Gym<span style={{ color: 'var(--accent)' }}>Co</span>
            </span>
          </div>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            &copy; {new Date().getFullYear()} GymCo Software Inc. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  );
}
