import { useEffect, useState } from 'react';
import { Cases } from './Cases';
import { Defences } from './Defences';
import { Findings } from './Findings';
import { Head } from './Head';
import { Inspect } from './Inspect';
import { Method } from './Method';
import { Overview, OverviewHead } from './Overview';
import type { BotReport, Report } from './types';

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
  const [chosen, choose] = useState(0);
  const [picked, pick] = useState<string>();

  useEffect(() => {
    getReport().then(setReport, (error: Error) => setProblem(error.message));
  }, []);

  if (problem || !report) {
    return (
      <>
        <OverviewHead />
        <p className={problem ? 'note bad' : undefined} role="status">
          {problem || 'Loading the report'}
        </p>
      </>
    );
  }

  const measured = report.published;
  const bots = [...(measured?.bots ?? []), ...report.own];
  const bot = bots[chosen];
  const { checks } = report;

  function add(done: BotReport) {
    const own = [...report!.own.filter((old) => old.name !== done.name), done];
    setReport({ ...report!, own });
    choose((measured?.bots.length ?? 0) + own.length - 1);
  }

  const shared = { bots, chosen, choose, checks };
  const empty = <p className="note">No reports yet. Scan a bot to see its report here.</p>;
  return (
    <>
      <div data-view="overview" className="stack">
        <OverviewHead />
        {!published && <Inspect done={add} />}
        {bot ? (
          <Overview
            {...shared}
            model={bot.model}
            open={(check) => {
              pick(check);
              location.hash = 'findings';
            }}
          />
        ) : (
          empty
        )}
      </div>
      {bot ? (
        <Findings {...shared} picked={picked} pick={pick} />
      ) : (
        <div data-view="findings">
          <Head title="Findings">One weakness at a time, with the messages that prove it.</Head>
          {empty}
        </div>
      )}
      {bot ? (
        <Cases {...shared} picked={picked} pick={pick} />
      ) : (
        <div data-view="cases">
          <Head title="Test cases">Every message a scan sent and what happened.</Head>
          {empty}
        </div>
      )}
      {measured ? (
        <Defences published={measured} checks={checks} />
      ) : (
        <div data-view="defences">
          <Head title="Defences compared">The same bot in several versions, tested with the same messages.</Head>
          <p className="note">There is no saved comparison on this computer.</p>
        </div>
      )}
      <Method published={measured} coverage={report.coverage} />
    </>
  );
}
