import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Job Import Admin</h1>
      <p>Use the navigation below to inspect import history.</p>
      <ul>
        <li>
          <Link href="/imports">View Import History</Link>
        </li>
      </ul>
    </div>
  );
}
