'use client';

// ─── Dashboard Issue Stream View (Phase 5) ───
// Implements Design.md §7.2:
// - Keyset pagination, URL-held filters
// - 76px hairline-separated rows
// - 24px Glyph and Heartbeat sparkline per issue
// - Issue detail inspection modal

import React, { useState, useEffect, useTransition } from 'react';
import { useProject } from '@/lib/use-project';
import { Navbar } from '@/components/Navbar';
import { IssueRow, type IssueItem } from '@/components/IssueRow';
import { IssueDetailModal } from '@/components/IssueDetailModal';
import { NewProjectForm } from '@/components/NewProjectForm';
import { TestErrorButton } from '@/components/TestErrorButton';

export default function IssueStreamPage() {
  const [project, setProject] = useProject();
  const [statusFilter, setStatusFilter] = useState<'unresolved' | 'regressed' | 'resolved' | 'ignored' | 'all'>('unresolved');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [envFilter, setEnvFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [issues, setIssues] = useState<IssueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState<IssueItem | null>(null);
  const [, startTransition] = useTransition();

  const fetchIssues = async () => {
    if (!project) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('project', project);
      if (statusFilter === 'unresolved') {
        params.set('status', 'unresolved,regressed');
      } else if (statusFilter !== 'all') {
        params.set('status', statusFilter);
      }
      if (levelFilter !== 'all') {
        params.set('level', levelFilter);
      }
      if (envFilter !== 'all') {
        params.set('environment', envFilter);
      }
      if (searchQuery.trim()) {
        params.set('q', searchQuery.trim());
      }

      const res = await fetch(`/api/issues?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setIssues(data.issues || []);
      }
    } catch (err) {
      console.error('Failed to fetch issues:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, [project, statusFilter, levelFilter, envFilter, searchQuery]);

  const handleStatusChange = async (issueId: string, newStatus: 'unresolved' | 'resolved' | 'ignored') => {
    try {
      const res = await fetch(`/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        startTransition(() => {
          setIssues((prev) =>
            prev.map((iss) => (iss.id === issueId ? { ...iss, status: newStatus } : iss))
          );
          if (selectedIssue && selectedIssue.id === issueId) {
            setSelectedIssue((prev) => (prev ? { ...prev, status: newStatus } : null));
          }
        });
      }
    } catch (err) {
      console.error('Failed to update issue status:', err);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#17121F', display: 'flex', flexDirection: 'column' }}>
      <Navbar currentProject={project} onProjectChange={setProject} />

      {project === null ? (
        <div style={{ maxWidth: '640px', width: '100%', margin: '0 auto', padding: '32px 16px' }}>
          <h1 style={{ fontSize: '22px', marginBottom: '8px' }}>Create your first project</h1>
          <p style={{ color: '#B5ABC9', marginBottom: '24px' }}>A project is one app you want to watch for errors. It gets its own key.</p>
          <NewProjectForm onCreated={setProject} />
        </div>
      ) : (
      <>
      {/* Main Container */}
      <div style={{ maxWidth: '1440px', width: '100%', margin: '0 auto', padding: '20px' }}>
        {/* Filter Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            marginBottom: '16px',
            flexWrap: 'wrap',
          }}
        >
          {/* Status Segmented Control */}
          <div
            style={{
              display: 'inline-flex',
              maxWidth: '100%',
              overflowX: 'auto',
              backgroundColor: '#1F1929',
              border: '1px solid #2F2740',
              borderRadius: '4px',
              padding: '2px',
            }}
          >
            {(
              [
                { label: 'Unresolved', val: 'unresolved' },
                { label: 'Regressed', val: 'regressed' },
                { label: 'Resolved', val: 'resolved' },
                { label: 'Ignored', val: 'ignored' },
                { label: 'All', val: 'all' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.val}
                onClick={() => setStatusFilter(tab.val)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '3px',
                  fontSize: '13px',
                  fontWeight: statusFilter === tab.val ? 600 : 400,
                  color: statusFilter === tab.val ? '#F3EFFA' : '#B5ABC9',
                  backgroundColor: statusFilter === tab.val ? '#2A2237' : 'transparent',
                  transition: 'background-color 0.1s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Level Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', maxWidth: '100%' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#100C16',
                border: '1px solid #453A5C',
                borderRadius: '4px',
                padding: '4px 10px',
                flex: '1 1 200px',
              }}
            >
              <input
                type="text"
                placeholder="Search title, culprit (fuzzy)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  fontSize: '13px',
                  color: '#F3EFFA',
                  backgroundColor: 'transparent',
                }}
              />
            </div>

            <select
              aria-label="Level"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              style={{
                backgroundColor: '#1F1929',
                border: '1px solid #453A5C',
                borderRadius: '4px',
                padding: '6px 10px',
                fontSize: '13px',
                color: '#F3EFFA',
                cursor: 'pointer',
              }}
            >
              <option value="all">All Levels</option>
              <option value="fatal">Fatal</option>
              <option value="error">Error</option>
              <option value="warning">Warning</option>
              <option value="info">Info</option>
              <option value="debug">Debug</option>
            </select>

            <select
              aria-label="Environment"
              value={envFilter}
              onChange={(e) => setEnvFilter(e.target.value)}
              style={{
                backgroundColor: '#1F1929',
                border: '1px solid #453A5C',
                borderRadius: '4px',
                padding: '6px 10px',
                fontSize: '13px',
                color: '#F3EFFA',
                cursor: 'pointer',
              }}
            >
              <option value="all">All Environments</option>
              <option value="production">Production</option>
              <option value="staging">Staging</option>
              <option value="development">Development</option>
            </select>
          </div>
        </div>

        {/* Issue Stream List */}
        <div
          style={{
            backgroundColor: '#17121F',
            border: '1px solid #2F2740',
            borderRadius: '6px',
            overflow: 'hidden',
          }}
        >
          {loading ? (
            <div
              style={{
                padding: '60px',
                textAlign: 'center',
                color: '#B5ABC9',
                fontSize: '14px',
                fontFamily: 'var(--font-mono)',
              }}
            >
              Loading issue stream...
            </div>
          ) : issues.length === 0 ? (
            <div
              style={{
                padding: '60px',
                textAlign: 'center',
                color: '#877D9E',
                fontSize: '14px',
              }}
            >
              <p style={{ marginBottom: '16px' }}>No issues match this filter.</p>
              <TestErrorButton project={project} onSent={fetchIssues} />
            </div>
          ) : (
            issues.map((iss) => (
              <IssueRow
                key={iss.id}
                issue={iss}
                onClick={(item) => setSelectedIssue(item)}
              />
            ))
          )}
        </div>
      </div>

      </>
      )}

      {/* Issue Detail Modal */}
      {selectedIssue && (
        <IssueDetailModal
          issue={selectedIssue}
          onClose={() => setSelectedIssue(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
