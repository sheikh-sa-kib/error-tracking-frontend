'use client';

// ─── System Status View (Design §8 & AppFlow §9) ───
// Three horizontal length gauges for queue backpressure, worker rates, and sampling tiers.
// Polled every 2s. Worker heartbeats rendered as filled/hollow dots.

import React, { useState, useEffect } from 'react';
import { useProject } from '@/lib/use-project';
import { Navbar } from '@/components/Navbar';

interface QueueStatus {
  name: string;
  waiting: number;
  active: number;
  completed: number;
  capacity: number;
  rate: string;
  lag: string;
  lagSeconds: number;
  statusWord: string;
  color: string;
  percentage: number;
}

interface StatusData {
  queues: QueueStatus[];
  sampling: {
    tier: number;
    label: string;
    statusWord: string;
  };
  workers: {
    alive: number;
    total: number;
    dots: string[];
    lastHeartbeat: string;
  };
  deadLetter: number;
  overflow: {
    count: number;
    hasAlarm: boolean;
  };
  timestamp: string;
}

export default function StatusPage() {
  const [project, setProject] = useProject();
  const [data, setData] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchStatus() {
      try {
        const res = await fetch('/api/status', { cache: 'no-store' });
        if (!res.ok) throw new Error(`Status fetch failed: ${res.statusText}`);
        const json = await res.json();
        if (active) {
          setData(json);
          setLoading(false);
          setError(null);
        }
      } catch (err: any) {
        if (active) {
          setError(err.message);
        }
      }
    }

    fetchStatus();
    const interval = setInterval(fetchStatus, 2000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const queues = data?.queues ?? [
    {
      name: 'events queue',
      waiting: 0,
      active: 0,
      completed: 0,
      capacity: 10000,
      rate: '0/s',
      lag: '0s',
      lagSeconds: 0,
      statusWord: 'Keeping up',
      color: '#4FCB9E',
      percentage: 0,
    },
    {
      name: 'symbolicate queue',
      waiting: 0,
      active: 0,
      completed: 0,
      capacity: 5000,
      rate: '0/s',
      lag: '0s',
      lagSeconds: 0,
      statusWord: 'Keeping up',
      color: '#4FCB9E',
      percentage: 0,
    },
    {
      name: 'alerts queue',
      waiting: 0,
      active: 0,
      completed: 0,
      capacity: 5000,
      rate: '0/s',
      lag: '0s',
      lagSeconds: 0,
      statusWord: 'Keeping up',
      color: '#4FCB9E',
      percentage: 0,
    },
  ];

  const currentTier = data?.sampling?.tier ?? 0;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#17121F' }}>
      <Navbar currentProject={project} onProjectChange={setProject} />

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <h1 style={{ fontSize: '20px', fontWeight: 600, color: '#F3EFFA', margin: 0 }}>
            System Health & Queue Gauges
          </h1>
          <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: '#877D9E' }}>
            Auto-refresh 2s {loading ? '· sync...' : '· live'}
          </span>
        </div>
        <p style={{ color: '#B5ABC9', fontSize: '14px', marginBottom: '24px' }}>
          Real-time queue depth and worker load. A queue is a length, measured via horizontal gauges.
        </p>

        {error && (
          <div
            style={{
              backgroundColor: '#44141E',
              border: '1px solid #FF7A66',
              borderRadius: '6px',
              padding: '10px 14px',
              marginBottom: '16px',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              color: '#FFB4AB',
            }}
          >
            Failed to sync status: {error}
          </div>
        )}

        {/* Overflow Partition Alarm Banner */}
        {data?.overflow?.hasAlarm && (
          <div
            style={{
              backgroundColor: '#44141E',
              border: '1px solid #FF7A66',
              borderRadius: '6px',
              padding: '12px 16px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontFamily: 'var(--font-mono)',
              fontSize: '13px',
              color: '#FFB4AB',
            }}
          >
            <span>
              <strong>CRITICAL OVERFLOW ALARM:</strong> {data.overflow.count} event(s) landed in{' '}
              <code>events_overflow</code>. A monthly partition is missing!
            </span>
          </div>
        )}

        {/* Queues Length Gauges Section */}
        <div
          style={{
            backgroundColor: '#1F1929',
            border: '1px solid #2F2740',
            borderRadius: '6px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            marginBottom: '32px',
          }}
        >
          {queues.map((q) => (
            <div key={q.name} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                }}
              >
                <span style={{ color: '#F3EFFA', fontWeight: 500 }}>{q.name}</span>
                <span style={{ color: '#B5ABC9' }}>
                  <strong style={{ color: '#F3EFFA' }}>{q.waiting.toLocaleString()}</strong> waiting ·{' '}
                  {q.rate} · lag {q.lag} ·{' '}
                  <span style={{ color: q.color, fontWeight: 600 }}>{q.statusWord}</span>
                </span>
              </div>

              {/* Length Gauge Bar */}
              <div
                style={{
                  height: '16px',
                  backgroundColor: '#100C16',
                  borderRadius: '3px',
                  border: '1px solid #2F2740',
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${Math.max(q.percentage, q.waiting > 0 ? 1 : 0)}%`,
                    backgroundColor: q.color,
                    borderRadius: '2px',
                    transition: 'width 0.3s ease, background-color 0.3s ease',
                  }}
                />
              </div>
            </div>
          ))}

          {/* Operational Metrics Sub-strip */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid #2F2740',
              paddingTop: '16px',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              color: '#B5ABC9',
            }}
          >
            <div>
              <span style={{ color: '#877D9E' }}>sampling: </span>
              <strong style={{ color: '#F3EFFA' }}>{data?.sampling?.label ?? 'tier 0'}</strong>
            </div>
            <div>
              <span style={{ color: '#877D9E' }}>workers: </span>
              <span style={{ letterSpacing: '3px', color: '#4FCB9E', marginRight: '6px' }}>
                {data?.workers?.dots?.join(' ') ?? '● ● ● ● ● ● ● ● ● ●'}
              </span>
              <span style={{ color: '#F3EFFA' }}>
                {data?.workers?.alive ?? 0} alive, last heartbeat {data?.workers?.lastHeartbeat ?? '1s ago'}
              </span>
            </div>
            <div>
              <span style={{ color: '#877D9E' }}>dead letter: </span>
              <strong style={{ color: (data?.deadLetter ?? 0) > 0 ? '#FF7A66' : '#F3EFFA' }}>
                {data?.deadLetter ?? 0}
              </strong>
            </div>
          </div>
        </div>

        {/* Backpressure Tiers Reference */}
        <h2 style={{ fontSize: '15px', fontWeight: 600, color: '#F3EFFA', marginBottom: '12px' }}>
          Load Shedding & Sampling Tiers
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '12px',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
          }}
        >
          {[
            { tierIndex: 0, tier: 'Tier 0 (<5,000)', desc: '100% accepted', color: '#4FCB9E' },
            { tierIndex: 1, tier: 'Tier 1 (5k–20k)', desc: 'Drop 50% non-fatal', color: '#EDB54A' },
            { tierIndex: 2, tier: 'Tier 2 (20k–50k)', desc: 'Drop 90% non-fatal', color: '#FF7A66' },
            { tierIndex: 3, tier: 'Tier 3 (50k+)', desc: 'Fatal errors only', color: '#F0579B' },
          ].map((t) => {
            const isActive = currentTier === t.tierIndex;
            return (
              <div
                key={t.tier}
                style={{
                  backgroundColor: '#1F1929',
                  border: isActive ? `1px solid ${t.color}` : '1px solid #2F2740',
                  borderRadius: '4px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  transition: 'border 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#F3EFFA', fontWeight: 600 }}>{t.tier}</span>
                  <span
                    style={{
                      fontSize: '10px',
                      padding: '1px 4px',
                      borderRadius: '2px',
                      backgroundColor: isActive ? t.color : '#2F2740',
                      color: isActive ? '#17121F' : '#B5ABC9',
                      fontWeight: 700,
                    }}
                  >
                    {isActive ? 'ACTIVE' : 'STANDBY'}
                  </span>
                </div>
                <span style={{ color: '#B5ABC9', fontSize: '11px' }}>{t.desc}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
