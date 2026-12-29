export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`rounded-2xl bg-white border border-forest-900/8 shadow-soft ${
        hover ? 'transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated hover:border-emerald-600/20' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
