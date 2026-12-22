'use client';

import { useState } from 'react';

const INGEST = process.env['NEXT_PUBLIC_INGEST_URL'] ?? 'http://localhost:4200';

/** Sends one real event through the public ingest API with the project's own key. */
export function TestErrorButton({ project, onSent }: { project: string | null; onSent: () => void }) {
  const [state, setState] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!project) return;
    setBusy(true);
    setState('Sending. A sleeping free server can take a minute.');
    try {
      const keys = await (await fetch(`/api/projects/${project}/keys`)).json();
      const key = keys.keys?.find((k: { state: string }) => k.state === 'active')?.key;
      if (!key) throw new Error('This project has no active key. Create one in Settings.');
      const res = await fetch(`${INGEST}/ingest/${key}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sdk: { name: 'fingerprint.dashboard', version: '1.0.0' },
          events: [
            {
              eventId: crypto.randomUUID(),
              timestamp: new Date().toISOString(),
              level: 'error',
              environment: 'production',
              exception: {
                type: 'TypeError',
                value: "Cannot read properties of undefined (reading 'total')",
                frames: [{ filename: 'src/checkout.js', function: 'payOrder', lineno: 42, colno: 8, inApp: true }],
              },
              breadcrumbs: [{ timestamp: new Date().toISOString(), category: 'ui.click', message: 'Clicked "Send test error"' }],
              user: { id: 'test-user' },
              tags: { source: 'test button' },
            },
          ],
        }),
      });
      if (!res.ok) throw new Error(`The server refused the event (${res.status})`);
      setState('Sent. It appears here within a few seconds.');
      setTimeout(onSent, 3000);
      setTimeout(onSent, 8000);
    } catch (err) {
      setState(err instanceof TypeError ? 'Could not reach the server. Try again in a minute.' : (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn-primary" disabled={busy || !project} onClick={send}>
        Send a test error
      </button>
      {state && <p role="status" style={{ marginTop: '10px', fontSize: '13px' }}>{state}</p>}
    </div>
  );
}
