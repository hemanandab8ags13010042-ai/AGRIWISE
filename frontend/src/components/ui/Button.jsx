import { motion } from 'framer-motion';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  type = 'button',
  ...props
}) {
  const variants = {
    primary:
      'bg-forest-800 text-white hover:bg-forest-700 shadow-sm hover:shadow-glow border border-forest-700/60',
    emerald:
      'bg-emerald-600 text-white hover:bg-emerald-500 shadow-sm hover:shadow-glow border border-emerald-500/40',
    lime:
      'bg-lime-400 text-forest-950 hover:bg-lime-300 font-semibold shadow-sm border border-lime-300',
    secondary:
      'bg-white text-forest-900 hover:bg-forest-50 border border-forest-900/15 shadow-xs',
    ghost:
      'bg-transparent text-forest-800 hover:bg-forest-900/5 border border-transparent',
    danger:
      'bg-rose-600 text-white hover:bg-rose-500 border border-rose-500/40',
  };

  const sizes = {
    sm: 'px-3.5 py-2 text-xs rounded-lg gap-1.5',
    md: 'px-5 py-2.5 text-sm rounded-xl gap-2',
    lg: 'px-6 py-3.5 text-base rounded-xl gap-2.5',
  };

  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      whileTap={disabled || loading ? undefined : { scale: 0.98 }}
      whileHover={disabled || loading ? undefined : { y: -1 }}
      transition={{ duration: 0.16 }}
      className={`inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-55 disabled:cursor-not-allowed ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </motion.button>
  );
}
