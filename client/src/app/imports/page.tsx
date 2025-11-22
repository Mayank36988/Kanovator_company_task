import Link from 'next/link';

type ImportLog = {
  _id: string;
  feedUrl: string;
  source: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt: string;
  finishedAt?: string;
  totalFetched: number;
  totalImported: number;
  newJobs: number;
  updatedJobs: number;
  failedJobs: number;
};

async function fetchImportLogs(): Promise<ImportLog[]> {
  const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:4000';
  const res = await fetch(`${baseUrl}/api/import-logs`);
  if (!res.ok) throw new Error('Failed to fetch import logs');
  const json = await res.json();
  return json.data as ImportLog[];
}

export default async function ImportsPage() {
  const logs = await fetchImportLogs();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Import History</h1>
      <p className="muted">
        Each row represents one import run for a specific feed URL. Click on a feed URL to see detailed statistics and
        failure reasons.
      </p>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Feed URL (File Name)</th>
              <th>Started At</th>
              <th>Status</th>
              <th>Total Imported</th>
              <th>New Jobs</th>
              <th>Updated Jobs</th>
              <th>Failed Jobs</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log._id}>
                <td data-label="Feed URL (File Name)">
                  <Link href={`/imports/${log._id}`}>{log.feedUrl}</Link>
                </td>
                <td data-label="Started At">{new Date(log.startedAt).toLocaleString()}</td>
                <td data-label="Status">{log.status}</td>
                <td data-label="Total Imported">{log.totalImported}</td>
                <td data-label="New Jobs">{log.newJobs}</td>
                <td data-label="Updated Jobs">{log.updatedJobs}</td>
                <td data-label="Failed Jobs">{log.failedJobs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
