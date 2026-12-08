interface Props<T extends string> { categories: readonly T[]; counts: Record<string, number>; total: number; value: T | 'All'; onChange: (v: T | 'All') => void; label: string }

export default function CategoryFilter<T extends string>({ categories, counts, total, value, onChange, label }: Props<T>) {
  const chip = (id: T | 'All', text: string, n: number) => (
    <li key={id}>
      <button type="button" onClick={() => onChange(id)} aria-pressed={value === id}
        className={`border px-4 py-2 text-[10px] uppercase tracking-[0.2em] transition ${value === id ? 'border-crimson bg-crimson text-white' : n === 0 ? 'border-white/10 text-muted hover:border-white/30' : 'border-white/20 text-soft hover:border-crimson/60 hover:text-white'}`}>
        {text} <span className="ml-1 opacity-70">{n}</span>
      </button>
    </li>
  )
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap justify-center gap-2">
        {chip('All', 'All', total)}
        {categories.map((c) => chip(c, c, counts[c] ?? 0))}
      </ul>
    </nav>
  )
}
