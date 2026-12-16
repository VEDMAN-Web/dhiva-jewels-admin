export function Pager({ page, total, size, onPage }: { page: number; total: number; size: number; onPage: (p: number) => void }) {
  const pages = Math.ceil(total / size)
  if (pages < 2) return null
  return (
    <div className="row center">
      <button type="button" className="btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>Newer</button>
      <span>Page {page} of {pages}</span>
      <button type="button" className="btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>Older</button>
    </div>
  )
}
