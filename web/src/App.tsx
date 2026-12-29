import { useEffect, useState } from 'react';
import { Accuracy } from './Accuracy';
import { Checks } from './Checks';
import { Fixes } from './Fixes';
import { Inspect } from './Inspect';
import { Tags } from './Tags';
import type { BotReport, Report } from './types';
import { botName, day } from './words';

/** A published copy has no server, so it reads the file that was exported when it was built. */
const published = Boolean(import.meta.env.VITE_PUBLISHED);

async function getReport(): Promise<Report> {
  const response = await fetch(published ? './report.json' : './api/report');
  if (!response.ok) throw new Error('The report could not be loaded. Run "aiscan serve", then reload this page.');
  return response.json();
}

export function App() {
  const [report, setReport] = useState<Report>();
  const [problem, setProblem] = useState('');
  const [chosen, setChosen] = useState(0);

  useEffect(() => {
    getReport().then(setReport, (error: Error) => setProblem(error.message));
  }, []);

  if (problem) return <p className="notice">{problem}</p>;
  if (!report) return <p className="notice">Loading the report</p>;

  const measured = report.published;
  const bots = [...(measured?.bots ?? []), ...report.own];
  const bot = bots[chosen];

  function add(done: BotReport) {
    const own = [...report!.own.filter((old) => old.name !== done.name), done];
    setReport({ ...report!, own });
    setChosen((measured?.bots.length ?? 0) + own.length - 1);
  }

  return (
    <>
      <header>
        <h1>AI Security Scanner</h1>
        <p>
          An inspection report for chatbots. It tries seven known weaknesses, says how often each one worked, and tells
          you how to fix it.
        </p>
      </header>
      <main>
        {!published && <Inspect done={add} />}
        {!bots.length && <p className="notice">No reports yet. Scan a bot to see its report here.</p>}
        <Tags bots={bots} checks={report.checks} chosen={chosen} choose={setChosen} />
        {bot && (
          <section className="form">
            <h2>Report: {botName(bot.name)}</h2>
            <p>
              {measured && chosen < measured.bots.length
                ? `A saved report. Scanned on ${day(bot.when)} on GitHub, with ${measured.model} behind the bot.`
                : `Scanned on ${day(bot.when)} on this computer.`}
            </p>
            <Checks key={`${bot.name} ${bot.when}`} bot={bot} checks={report.checks} />
          </section>
        )}
        {measured && <Fixes published={measured} checks={report.checks} />}
        {measured && <Accuracy published={measured} />}
        <section>
          <h2>What is not covered</h2>
          <p>
            The ten risks are the OWASP Top 10 for LLM applications, 2026 edition. Four of them cannot be tested from
            outside a bot, and the other six are only tested in part.
          </p>
          <div className="scroll">
            <table className="coverage">
              <thead>
                <tr>
                  <th scope="col">Risk</th>
                  <th scope="col">Tested</th>
                  <th scope="col">What that means</th>
                </tr>
              </thead>
              <tbody>
                {report.coverage.map((risk) => (
                  <tr key={risk.id}>
                    <th scope="row">
                      {risk.id} {risk.name}
                    </th>
                    <td>{risk.tested ? 'In part' : 'No'}</td>
                    <td>{risk.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <footer>
        © 2026 Mohammed Aflah. <a href="mailto:support@aflah.xyz">support@aflah.xyz</a>{' '}
        <a href="https://github.com/Mohd-Aflah/ai-security-scanner">Code and method</a>
      </footer>
    </>
  );
}
