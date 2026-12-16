'use client'
import { useEffect, useState } from 'react'
import { Empty, Panel, Tabs, Top, Waiting } from '@/components/ui'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import type { Traffic } from '@/lib/types'

type Period = '7' | '30' | '90'
const short = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const weekday = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })
const number = (n: number) => n.toLocaleString('en-IN')

export default function Visitors() {
  const [period, setPeriod] = useState<Period>('7')
  const { data, error, reload } = useLoad(() => api<Traffic>(`/traffic?days=${period}`), [period])
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) reload() }, 60_000)
    return () => clearInterval(t)
  }, [reload])

  return (
    <>
      <Top title="Visitors" />
      <Tabs<Period> label="Period" value={period} onChange={setPeriod} tabs={[{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }]} />
      {!data ? <Waiting error={error} /> : <Report data={data} period={period} />}
    </>
  )
}

function Report({ data, period }: { data: Traffic; period: Period }) {
  // 90 days are easier to read as weeks
  const bars = period === '90'
    ? Array.from({ length: Math.ceil(data.days.length / 7) }, (_, i) => data.days.slice(i * 7, i * 7 + 7)).map((w) => ({ name: short(w[0].date), people: w.reduce((n, d) => n + d.people, 0) }))
    : data.days.map((d, i) => ({ name: i === data.days.length - 1 ? 'Today' : period === '7' ? weekday(d.date) : short(d.date), people: d.people }))
  const best = Math.max(...bars.map((b) => b.people), 1)
  const each = period === '7' ? 1 : period === '30' ? 7 : 3
  const rate = data.people ? `${((data.orders / data.people) * 100).toFixed(1)}%` : '0%'
  return (
    <>
      <div className="tiles four">
        <div className="tile"><span>On the store right now</span><b>{number(data.online)}</b></div>
        <div className="tile"><span>Visitors</span><b>{number(data.people)}</b></div>
        <div className="tile"><span>Pages opened</span><b>{number(data.views)}</b></div>
        <div className="tile"><span>Visitors who ordered</span><b>{rate}</b></div>
      </div>
      <Panel title={period === '90' ? 'Visitors each week' : 'Visitors each day'} help="One person counts once a day, however many pages they open. Search robots and the preview inside admin are left out. Your own visits are counted too.">
        <ul className={period === '7' ? 'bars' : 'bars many'} style={{ '--n': bars.length } as React.CSSProperties}>
          {bars.map((b, i) => (
            <li key={i} title={`${b.name}: ${b.people}`}>
              <span className="bar-value">{period === '30' ? (b.people === best && b.people > 0 && bars.findIndex((x) => x.people === best) === i ? b.people : '\u00a0') : number(b.people)}</span>
              <span className="bar-track"><i style={{ height: `${(b.people / best) * 100}%` }} /></span>
              <span>{(bars.length - 1 - i) % each === 0 ? b.name : ''}</span>
            </li>
          ))}
        </ul>
      </Panel>
      {!data.people ? <Empty icon="visitors" title="No visitors in this time"><p>They show up here within a minute of opening the store.</p></Empty> : (
        <div className="two">
          <Panel title="Most opened pages" help="How many people opened each page."><Share rows={data.pages.slice(0, 12)} name={(p) => (p === '/' ? 'Home' : p)} /></Panel>
          <div className="stack">
            <Panel title="Where they came from" help="The app or website they came from. For ads and Instagram links, add ?utm_source=instagram at the end of the link to see it by name."><Share rows={data.sources} /></Panel>
            <Panel title="What they use"><Share rows={data.devices} /></Panel>
          </div>
        </div>
      )}
    </>
  )
}

function Share({ rows, name = (n) => n }: { rows: Traffic['pages']; name?: (n: string) => string }) {
  const most = Math.max(...rows.map((r) => r.people), 1)
  return <ul className="share">{rows.map((r) => <li key={r.name}><i style={{ width: `${(r.people / most) * 100}%` }} /><span className="grow break">{name(r.name)}</span><b>{number(r.people)}</b></li>)}</ul>
}
