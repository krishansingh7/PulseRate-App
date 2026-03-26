export default function StatusBadge({ status }) {
  const s = status || 'unknown';
  return (
    <span className={`badge badge-${s}`}>
      <span className="badge-dot" />
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
  );
}
