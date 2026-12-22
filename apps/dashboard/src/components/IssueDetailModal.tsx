'use client';

// ─── Issue Detail Component (Design §7.3 & §7.4) ───
// Two-column layout:
// Left: Numbered stack trace with error line highlight, breadcrumbs, tags, contexts.
// Right: Grouping Explainer ("Why this grouped here"), 48px Glyph, affected users, actions.

import React, { useEffect, useState } from 'react';
import { Glyph } from './Glyph';
import { Heartbeat } from './Heartbeat';
import type { IssueItem } from './IssueRow';

interface IssueDetailModalProps {
  issue: IssueItem;
  onClose: () => void;
  onStatusChange?: (issueId: string, newStatus: 'unresolved' | 'resolved' | 'ignored') => void;
}

export function IssueDetailModal({
  issue,
  onClose,
  onStatusChange,
}: IssueDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'trace' | 'breadcrumbs' | 'tags'>('trace');
  const [showVendorFrames, setShowVendorFrames] = useState(false);

  // Parse grouping inputs
  const groupingInputs: any = (issue as any).grouping_inputs || {};

  // Everything below comes from the newest stored event of this issue
  const [event, setEvent] = useState<any>(null);
  useEffect(() => {
    fetch(`/api/issues/${issue.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setEvent(d?.event ?? null))
      .catch(() => setEvent(null));
  }, [issue.id]);

  const frames: any[] = (event?.frames ?? [])
    .map((f: any) => ({
      function: f.function ?? '(anonymous)',
      filename: f.filename ?? '(unknown file)',
      lineno: f.lineno ?? 0,
      colno: f.colno ?? 0,
      inApp: f.inApp ?? f.in_app ?? true,
      context: f.context?.map((c: any) => ({ line: c.lineno, code: c.line, isError: c.isCurrent })),
    }))
    .reverse();
  const vendorCount = frames.filter((f) => !f.inApp).length;

  const breadcrumbs: any[] = (event?.breadcrumbs ?? []).map((b: any) => ({
    timestamp: b.timestamp ?? b.ts ?? '',
    category: b.category ?? 'log',
    message: b.message ?? '',
    level: b.level ?? 'info',
  }));

  const tags: [string, string][] = event
    ? [
        ['environment', event.environment],
        ['release', event.release ?? 'none'],
        ...(event.request?.url ? [['url', event.request.url] as [string, string]] : []),
        ...Object.entries(event.tags ?? {}).map(([k, v]) => [k, String(v)] as [string, string]),
      ]
    : [];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(16, 12, 22, 0.85)',
        backdropFilter: 'blur(4px)',
        zIndex: 100,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '24px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '1200px',
          maxHeight: '90vh',
          backgroundColor: '#17121F', // --color-case
          border: '1px solid #453A5C',
          borderRadius: '8px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #2F2740',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '16px',
            backgroundColor: '#1F1929',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', minWidth: 0, overflowWrap: 'anywhere' }}>
            <Glyph hash={issue.fingerprint} level={issue.level} size={32} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    backgroundColor: '#100C16',
                    border: '1px solid #453A5C',
                    padding: '2px 6px',
                    borderRadius: '3px',
                    color: '#F3EFFA',
                  }}
                >
                  {issue.level}
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    color: issue.status === 'resolved' ? '#4FCB9E' : '#F3EFFA',
                  }}
                >
                  STATUS: {issue.status.toUpperCase()}
                </span>
              </div>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#F3EFFA' }}>
                {issue.title}
              </h2>
              <div
                style={{
                  fontSize: '12px',
                  fontFamily: 'var(--font-mono)',
                  color: '#B5ABC9',
                  marginTop: '4px',
                }}
              >
                {issue.culprit} · {issue.first_release || 'no release'} · first seen{' '}
                {new Date(issue.first_seen).toLocaleDateString()}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              padding: '6px 12px',
              backgroundColor: '#100C16',
              border: '1px solid #453A5C',
              borderRadius: '3px',
              color: '#B5ABC9',
              fontSize: '13px',
            }}
          >
            Esc Close
          </button>
        </div>

        {/* Modal Body: Two Column Layout */}
        <div className="detail-body" style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Left Column (Trace & Details) */}
          <div
            style={{
              flex: 1,
              padding: '20px',
              overflowY: 'auto',
              borderRight: '1px solid #2F2740',
            }}
          >
            {/* Tabs */}
            <div
              style={{
                display: 'flex',
                gap: '8px',
                borderBottom: '1px solid #2F2740',
                paddingBottom: '12px',
                marginBottom: '16px',
              }}
            >
              {(['trace', 'breadcrumbs', 'tags'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '3px',
                    fontSize: '13px',
                    fontWeight: activeTab === tab ? 600 : 400,
                    color: activeTab === tab ? '#F3EFFA' : '#B5ABC9',
                    backgroundColor: activeTab === tab ? '#2A2237' : 'transparent',
                    border: activeTab === tab ? '1px solid #453A5C' : '1px solid transparent',
                  }}
                >
                  {tab === 'trace' ? 'Stack Trace' : tab === 'breadcrumbs' ? 'Breadcrumbs' : 'Tags'}
                </button>
              ))}
            </div>

            {/* Tab: Stack Trace */}
            {activeTab === 'trace' && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <span style={{ fontSize: '13px', color: '#B5ABC9', fontWeight: 500 }}>
                    Exception Stack (innermost frame first)
                  </span>
                  <button
                    onClick={() => setShowVendorFrames(!showVendorFrames)}
                    style={{
                      fontSize: '11px',
                      color: '#A78BFA',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {vendorCount === 0 ? '' : showVendorFrames ? 'Hide vendor frames' : `Show ${vendorCount} vendor frame${vendorCount === 1 ? '' : 's'}`}
                  </button>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  {frames.length === 0 && <span style={{ fontSize: '13px', color: '#877D9E' }}>No stack trace stored for this event.</span>}
                  {frames
                    .filter((f) => f.inApp || showVendorFrames)
                    .map((frame, idx) => (
                      <div
                        key={idx}
                        style={{
                          backgroundColor: '#1F1929',
                          border: '1px solid #2F2740',
                          borderRadius: '4px',
                          overflow: 'hidden',
                        }}
                      >
                        {/* Frame Header */}
                        <div
                          style={{
                            padding: '8px 12px',
                            borderBottom: frame.context ? '1px solid #2F2740' : 'none',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              color: '#877D9E',
                              fontWeight: 600,
                            }}
                          >
                            #{idx + 1}
                          </span>
                          <span style={{ color: '#F3EFFA', fontWeight: 600 }}>
                            {frame.filename}
                          </span>
                          <span style={{ color: '#877D9E' }}>in</span>
                          <span
                            style={{
                              color: '#67C7E8',
                              fontFamily: 'var(--font-mono)',
                            }}
                          >
                            {frame.function}
                          </span>
                          <span style={{ color: '#877D9E', marginLeft: 'auto' }}>
                            line {frame.lineno}:{frame.colno}
                          </span>
                        </div>

                        {/* Code Context */}
                        {frame.context && (
                          <div
                            style={{
                              backgroundColor: '#100C16',
                              padding: '8px 0',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '12px',
                              lineHeight: 1.6,
                            }}
                          >
                            {frame.context.map((lineObj: any) => (
                              <div
                                key={lineObj.line}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  padding: '0 12px',
                                  backgroundColor: lineObj.isError ? '#1F1929' : 'transparent',
                                  borderLeft: lineObj.isError ? '2px solid #FF7A66' : '2px solid transparent',
                                }}
                              >
                                <span
                                  style={{
                                    width: '36px',
                                    color: lineObj.isError ? '#F3EFFA' : '#877D9E',
                                    textAlign: 'right',
                                    marginRight: '12px',
                                  }}
                                >
                                  {lineObj.line}
                                </span>
                                <span
                                  style={{
                                    color: lineObj.isError ? '#F3EFFA' : '#B5ABC9',
                                    fontWeight: lineObj.isError ? 600 : 400,
                                  }}
                                >
                                  {lineObj.code}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Tab: Breadcrumbs */}
            {activeTab === 'breadcrumbs' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {breadcrumbs.map((b, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '8px 12px',
                      backgroundColor: '#1F1929',
                      border: '1px solid #2F2740',
                      borderRadius: '3px',
                      fontSize: '12px',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    <span style={{ color: '#877D9E' }}>{b.timestamp}</span>
                    <span
                      style={{
                        backgroundColor: '#100C16',
                        color: '#67C7E8',
                        padding: '1px 6px',
                        borderRadius: '2px',
                        fontSize: '11px',
                      }}
                    >
                      {b.category}
                    </span>
                    <span style={{ color: b.level === 'error' ? '#FF7A66' : '#F3EFFA' }}>
                      {b.message}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Tab: Tags */}
            {activeTab === 'tags' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '8px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                }}
              >
                {tags.map(([k, v]) => (
                  <div
                    key={k}
                    style={{
                      padding: '8px 12px',
                      backgroundColor: '#1F1929',
                      border: '1px solid #2F2740',
                      borderRadius: '3px',
                    }}
                  >
                    <span style={{ color: '#877D9E', display: 'block', fontSize: '10px' }}>
                      {k?.toUpperCase()}
                    </span>
                    <span style={{ color: '#F3EFFA' }}>{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column (Grouping Explainer & Actions) */}
          <div
            className="detail-side"
            style={{
              width: '380px',
              padding: '20px',
              backgroundColor: '#100C16', // --color-well
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            }}
          >
            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => onStatusChange?.(issue.id, 'resolved')}
                style={{
                  flex: 1,
                  padding: '8px',
                  backgroundColor: '#4FCB9E',
                  color: '#17121F',
                  fontWeight: 600,
                  fontSize: '13px',
                  borderRadius: '3px',
                }}
              >
                Resolve
              </button>
              <button
                onClick={() => onStatusChange?.(issue.id, 'ignored')}
                style={{
                  flex: 1,
                  padding: '8px',
                  backgroundColor: '#2A2237',
                  border: '1px solid #453A5C',
                  color: '#F3EFFA',
                  fontSize: '13px',
                  borderRadius: '3px',
                }}
              >
                Ignore
              </button>
            </div>

            {/* Sparkline & Counts */}
            <div
              style={{
                padding: '12px',
                backgroundColor: '#1F1929',
                borderRadius: '4px',
                border: '1px solid #2F2740',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                  fontSize: '11px',
                  color: '#B5ABC9',
                }}
              >
                <span>24-HOUR ACTIVITY</span>
                <span>{issue.times_seen} total events</span>
              </div>
              <Heartbeat buckets={issue.hourly_buckets} level={issue.level} height={32} />
            </div>

            {/* Grouping Explainer Panel (Design §7.4) */}
            <div
              style={{
                padding: '16px',
                backgroundColor: '#1F1929',
                border: '1px solid #2F2740',
                borderRadius: '4px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <h3 style={{ fontSize: '12px', fontWeight: 600, color: '#B5ABC9', letterSpacing: '0.5px' }}>
                WHY THIS GROUPED HERE
              </h3>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#877D9E' }}>strategy</span>
                  <span style={{ color: '#F3EFFA' }}>
                    {groupingInputs.strategy || 'exception'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#877D9E' }}>type</span>
                  <span style={{ color: '#67C7E8' }}>
                    {groupingInputs.type || 'unknown'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#877D9E' }}>fingerprint</span>
                  <span style={{ color: '#F3EFFA' }}>
                    {issue.fingerprint.slice(0, 12)}…
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
                <Glyph hash={issue.fingerprint} level={issue.level} size={48} />
              </div>

              <p
                style={{
                  fontSize: '11px',
                  color: '#B5ABC9',
                  lineHeight: 1.5,
                  borderTop: '1px solid #2F2740',
                  paddingTop: '8px',
                }}
              >
                Line numbers are deliberately excluded from fingerprinting, so editing a file
                above the crash never splits this issue into two.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
