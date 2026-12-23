// Las tijeras de Riyo, sobre la línea de corte del papel
export default function Tijeras({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.5 7.7L20 16M8.5 16.3L20 8" />
    </svg>
  );
}
