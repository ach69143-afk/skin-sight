/**
 * StatusBadge — small pill indicating prototype / API status.
 */
const VARIANTS = {
  prototype: {
    label: 'Research Prototype',
    color: 'text-[#fb923c] border-[#fb923c]/30 bg-[#fb923c]/8',
  },
  'api-ready': {
    label: 'API Ready',
    color: 'text-[#4ade80] border-[#4ade80]/30 bg-[#4ade80]/8',
  },
  loading: {
    label: 'Loading model…',
    color: 'text-[#94a3b8] border-[#94a3b8]/30 bg-[#94a3b8]/8',
  },
}

export default function StatusBadge({ status }) {
  const { label, color } = VARIANTS[status] ?? VARIANTS.prototype

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full
                  text-xs font-medium border ${color}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  )
}
