import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="error-fallback" role="alert">
      <p>ទំព័រនេះមិនមានទេ — this page does not exist.</p>
      <Link href="/" className="btn-primary" style={{ textDecoration: 'none' }}>
        Back to typing
      </Link>
    </div>
  );
}
