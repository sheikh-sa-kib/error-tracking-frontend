'use client';

// ─── Settings, Keys, Artifacts, and DLQ Management (T5.6, T5.7) ───
// - Ingest keys with 24h rotation overlap display
// - Source map artifacts management
// - Dead letter queue viewer with Replay action

import React, { useState, useEffect } from 'react';
import { KeysPanel } from '@/components/KeysPanel';
import { NewProjectForm } from '@/components/NewProjectForm';
import { useProject } from '@/lib/use-project';
import { Navbar } from '@/components/Navbar';

export default function SettingsPage() {
  const [project, setProject] = useProject();
  const [dlqRows, setDlqRows] = useState<any[]>([]);
  const [replayingId, setReplayingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/dlq')
      .then((r) => r.json())
      .then((data) => setDlqRows(data.deadLetters || []))
      .catch(console.error);
  }, []);

  const handleReplay = async (id: string) => {
    setReplayingId(id);
    try {
      const res = await fetch('/api/dlq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setDlqRows((prev) =>
          prev.map((r) => (r.id === id ? { ...r, replayed_at: new Date().toISOString() } : r))
        );
      }
    } catch (err) {
      console.error('Replay failed:', err);
    } finally {
      setReplayingId(null);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#17121F' }}>
      <Navbar currentProject={project} onProjectChange={setProject} />

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 20px' }}>
        <h1 style={{ fontSize: '20px', fontWeight: 600, color: '#F3EFFA', marginBottom: '8px' }}>
          Settings{project ? `: ${project}` : ''}
        </h1>
        <p style={{ color: '#B5ABC9', fontSize: '14px', marginBottom: '32px' }}>
          Manage client ingest keys with rotation windows, source map artifacts, and dead letter replays.
        </p>

        {project && <KeysPanel project={project} />}

        <NewProjectForm onCreated={setProject} />

        {/* Section 2: Source Map Artifacts (T5.6) */}
        <div
          style={{
            backgroundColor: '#1F1929',
            border: '1px solid #2F2740',
            borderRadius: '6px',
            padding: '20px',
            marginBottom: '32px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: 600, color: '#F3EFFA' }}>
                Release Artifacts & Source Maps
              </h2>
              <p style={{ fontSize: '12px', color: '#B5ABC9', marginTop: '2px' }}>
                Uploaded source maps for resolving minified production bundle stack traces.
              </p>
            </div>
          </div>

          <pre style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: '#B5ABC9', overflowX: 'auto' }}>{`curl -X POST -H "Authorization: Bearer YOUR_INGEST_KEY" \\\n  -F file=@app.js.map https://THIS_SITE/api/releases/web@1.0.0/artifacts`}</pre>
        </div>

        {/* Section 3: Dead Letter Queue (T4.6, T5.7) */}
        <div
          style={{
            backgroundColor: '#1F1929',
            border: '1px solid #2F2740',
            borderRadius: '6px',
            padding: '20px',
          }}
        >
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: '#F3EFFA', marginBottom: '4px' }}>
            Dead Letter Queue (DLQ)
          </h2>
          <p style={{ fontSize: '12px', color: '#B5ABC9', marginBottom: '16px' }}>
            Poison pills and unrecoverable events stored for inspection and manual replay.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {dlqRows.length === 0 && <span style={{ fontSize: '12px', color: '#877D9E' }}>Nothing has failed.</span>}
            {dlqRows.map((dlq) => (
              <div
                key={dlq.id}
                style={{
                  padding: '12px',
                  backgroundColor: '#17121F',
                  border: '1px solid #2F2740',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                }}
              >
                <div>
                  <div style={{ color: '#FF7A66', fontWeight: 600, marginBottom: '2px' }}>
                    {dlq.error_message}
                  </div>
                  <div style={{ color: '#877D9E', fontSize: '11px' }}>
                    job: {dlq.job_id} · attempts: {dlq.attempts}
                  </div>
                </div>

                <div>
                  {dlq.replayed_at ? (
                    <span style={{ color: '#4FCB9E', fontSize: '11px' }}>REPLAYED</span>
                  ) : (
                    <button
                      disabled={replayingId === dlq.id}
                      onClick={() => handleReplay(dlq.id)}
                      style={{
                        padding: '4px 10px',
                        backgroundColor: '#2A2237',
                        border: '1px solid #453A5C',
                        borderRadius: '3px',
                        color: '#F3EFFA',
                        fontSize: '11px',
                        fontWeight: 600,
                      }}
                    >
                      {replayingId === dlq.id ? 'Replaying...' : 'Replay Job'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
