import { useEffect, useState, type FormEvent } from 'react';
import type { BotReport } from './types';

/** Starts a scan of a bot on this computer. Only shown when the page has a server behind it. */
export function Inspect({ done }: { done: (report: BotReport) => void }) {
  const [targets, setTargets] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('./api/targets')
      .then((response) => response.json())
      .then(setTargets, () => setMessage('The list of bots could not be loaded.'));
  }, []);

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = new FormData(event.currentTarget).get('target');
    setBusy(true);
    setMessage('Scanning. This takes a few minutes with a real model.');
    try {
      const response = await fetch('./api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(typeof body.detail === 'string' ? body.detail : 'The scan did not start.');
      setMessage('');
      done(body);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The scan did not finish.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel inspect" onSubmit={(event) => void start(event)}>
      <label>
        Scan a bot on this computer
        <select name="target">
          {targets.map((target) => (
            <option key={target}>{target}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="main" disabled={busy || !targets.length}>
        Scan
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
