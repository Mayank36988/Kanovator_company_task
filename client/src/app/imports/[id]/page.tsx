type Failure = {
  jobExternalId?: string;
  reason: string;
};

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
  failures: Failure[];
};

async function fetchImportLog(id: string): Promise<ImportLog> {
  const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:4000';
  const res = await fetch(`${baseUrl}/api/import-logs/${id}`);
  if (!res.ok) throw new Error('Failed to fetch import log');
  const json = await res.json();
  return json as ImportLog;
}

export default async function ImportDetailPage({ params }: { params: { id: string } }) {
  const log = await fetchImportLog(params.id);

  const processed = log.newJobs + log.updatedJobs + log.failedJobs;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Import Details</h1>
      <div>
        <p><strong>Feed URL:</strong> {log.feedUrl}</p>
        <p><strong>Source:</strong> {log.source}</p>
        <p><strong>Status:</strong> {log.status}</p>
        <p><strong>Started:</strong> {new Date(log.startedAt).toLocaleString()}</p>
        {log.finishedAt && <p><strong>Finished:</strong> {new Date(log.finishedAt).toLocaleString()}</p>}
      </div>

      <div>
        <h2 className="text-xl font-semibold">Summary</h2>
        <ul>
          <li><strong>Total fetched:</strong> {log.totalFetched}</li>
          <li><strong>Total enqueued/imported:</strong> {log.totalImported}</li>
          <li><strong>New:</strong> {log.newJobs}</li>
          <li><strong>Updated:</strong> {log.updatedJobs}</li>
          <li><strong>Failed:</strong> {log.failedJobs}</li>
          <li><strong>Processed (derived):</strong> {processed}</li>
        </ul>
      </div>

      {log.failedJobs > 0 && (
        <div>
          <h2 className="text-xl font-semibold">Failed Jobs</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Job External ID</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {log.failures.map((f, idx) => (
                <tr key={idx}>
                  <td>{f.jobExternalId}</td>
                  <td>{f.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
