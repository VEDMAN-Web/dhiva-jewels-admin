'use client'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ask, Modal, toast, toastError } from '@/components/feedback'
import { blankValues, FieldForm, type Values } from '@/components/FieldForm'
import { GoogleBox } from '@/components/GoogleBox'
import { Icon } from '@/components/Icon'
import { StoreAddresses } from '@/components/pickers'
import { Preview } from '@/components/Preview'
import { move, SortList, useRemove } from '@/components/SortList'
import { Empty, Help, Panel, Problem, Switch, Tabs, Text, Toggle, Top, Waiting } from '@/components/ui'
import { api, STORE } from '@/lib/api'
import { useEditor, useLoad } from '@/lib/hooks'
import type { Page, Section, SectionType } from '@/lib/types'

type Show = 'sections' | 'details' | 'preview'
const newId = () => crypto.randomUUID().slice(0, 8)

const summary = (props: Values): string => {
  const first = (v: Values) => ['title', 'heading', 'label', 'q', 'text'].map((k) => v[k]).find((v) => typeof v === 'string' && v) as string | undefined
  const list = Object.values(props).find((v) => Array.isArray(v) && typeof v[0] === 'object') as Values[] | undefined
  return first(props) ?? (list && first(list[0])) ?? ''
}

export default function PageEditor() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const edit = useEditor<Page>(`/pages/${id}`)
  const { data: types, error: typesError } = useLoad(() => api<SectionType[]>('/section-types'))
  const [show, setShow] = useState<Show>('sections')
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [version, setVersion] = useState(0)
  const sent = useRef<string[]>([])
  const listTop = useRef(0)
  const { draft: page, saved, set, setDraft, errors } = edit

  const setSections = (change: (s: Section[]) => Section[]) => setDraft((d) => ({ ...d!, sections: change(d!.sections) }))
  const change = (sid: string, patch: Partial<Section>) => setSections((all) => all.map((s) => (s.id === sid ? { ...s, ...patch } : s)))
  const remove = useRemove(page?.sections ?? [], (next) => setSections(() => next))

  // Opening a section starts at its top, closing it returns to the same place in the list.
  useEffect(() => {
    window.scrollTo(0, openId ? 0 : listTop.current)
  }, [openId])

  const back = { href: '/pages', label: 'Back to pages' }
  if (!page || !types) return <><Top title="Page" back={back} /><Waiting error={edit.loadError || typesError} /></>

  const typeOf = (s: Section) => types.find((t) => t.type === s.type)
  const nameOf = (s: Section) => typeOf(s)?.name ?? s.type
  const open = page.sections.find((s) => s.id === openId)
  const errorsOf = (sid: string) => {
    const start = `sections.${sent.current.indexOf(sid)}.props.`
    return Object.fromEntries(Object.entries(errors).filter(([k]) => k.startsWith(start)).map(([k, v]) => [k.slice(start.length), v]))
  }
  function changeProps(s: Section, props: Values) {
    change(s.id, { props })
    Object.keys(props).filter((k) => props[k] !== s.props[k]).forEach((k) => edit.clearErrors(`sections.${sent.current.indexOf(s.id)}.props.${k}`))
  }
  const openSection = (sid: string) => { listTop.current = window.scrollY; setOpenId(sid) }

  const top = page.sections.find((s) => s.live)?.props ?? {}

  async function save() {
    const fresh = await edit.save(async (d) => {
      sent.current = d.sections.map((s) => s.id)
      const same = (key: keyof Page) => JSON.stringify(d[key]) === JSON.stringify(saved![key])
      let latest = saved!
      if (!same('sections')) latest = await api<Page>(`/pages/${id}/sections`, 'PUT', { sections: d.sections })
      if (!(['name', 'path', 'status', 'seo'] as const).every(same)) latest = await api<Page>(`/pages/${id}`, 'PUT', d)
      return latest
    })
    if (fresh) setTimeout(() => setVersion((v) => v + 1), 1200)
  }
  function add(t: SectionType) {
    const section = { id: newId(), type: t.type, live: true, props: blankValues(t.fields) }
    setSections((all) => [...all, section])
    setAdding(false)
    if (t.fields.length) openSection(section.id)
    else toast('Added at the bottom of the page')
  }
  function copy(i: number) {
    const from = page!.sections[i]
    setSections((all) => [...all.slice(0, i + 1), { ...structuredClone(from), id: newId() }, ...all.slice(i + 1)])
    toast('Copied. The copy is right below.')
  }
  async function removePage() {
    if (!(await ask({ title: `Delete ${page!.name}?`, text: 'The page and all its sections go away for good. Its old link will lead to the home page.', yes: 'Delete for good', danger: true }))) return
    try {
      await api(`/pages/${id}`, 'DELETE')
      toast('Page deleted')
      router.replace('/pages')
    } catch (e) {
      toastError(e)
    }
  }

  return (
    <>
      <Top title={page.name} back={back} dirty={edit.dirty} busy={edit.busy} onSave={save} />
      <Problem text={errors._} />
      <StoreAddresses />
      <div className="row spread">
        <Tabs<Show> label="What to edit" value={show} onChange={(v) => { setShow(v); setOpenId(null) }}
          tabs={[{ value: 'sections', label: 'Sections' }, { value: 'details', label: 'Google and settings' }, { value: 'preview', label: 'Preview' }]} />
        {saved!.status === 'live' && <a className="link" href={STORE + saved!.path} target="_blank" rel="noreferrer">Open on the store</a>}
      </div>
      <div className="builder" data-show={show}>
        <div className="builder-main">
          {show === 'details' ? (
            <div className="stack">
              <Panel title="Page settings">
                <Text label="Page name" value={page.name} max={60} error={errors.name} onChange={(name) => set({ name })} hint="Only you see this name." />
                {page.system ? <p className="hint">Web address: {page.path}. This page is part of the store, so its address stays the same.</p>
                  : <Text label="Web address" value={page.path} max={200} error={errors.path} onChange={(path) => set({ path })} help="Starts with /. If you change it, the old link keeps working and leads to the new one." />}
                {page.key !== 'home' && <Toggle label="Shoppers can see it" on={page.status === 'live'} onChange={(on) => set({ status: on ? 'live' : 'draft' })} />}
              </Panel>
              <GoogleBox seo={page.seo} onChange={(seo) => set({ seo })} errors={errors} path={page.path}
                auto={{ title: `${(top.title as string) || page.name} | Dhiva`, description: (top.text as string) || '' }}
                checks={[{ ok: !!page.seo.description, text: 'You wrote a description in your own words' }, { ok: page.sections.some((s) => s.live), text: 'At least one section is showing' }]} />
              {!page.system && <button type="button" className="btn badline" onClick={removePage}><Icon name="bin" />Delete this page</button>}
            </div>
          ) : open ? (
            <section className="panel">
              <div className="panel-head">
                <button type="button" className="btn" onClick={() => setOpenId(null)}><Icon name="back" />All sections</button>
                <h2 className="grow">{nameOf(open)}</h2>
                <Switch on={open.live} label="Show this section" onChange={(live) => change(open.id, { live })} />
              </div>
              <p className="hint">{typeOf(open)?.help}</p>
              {typeOf(open)?.fields.length
                ? <FieldForm fields={typeOf(open)!.fields} values={open.props} errors={errorsOf(open.id)} onChange={(props) => changeProps(open, props)} />
                : <p>There is nothing to fill in here. It works by itself.</p>}
            </section>
          ) : (
            <div className="stack">
              <div className="row spread">
                <div className="count-line"><b>{page.sections.length} sections, top to bottom</b><Help about="moving sections">The first card is the top of the page. Press the arrows to move a section up or down, or drag it by the dots. Turn the switch off to hide a section without losing it. Nothing changes for shoppers until you press Save.</Help></div>
                <button type="button" className="btn wine" onClick={() => setAdding(true)}><Icon name="plus" />Add section</button>
              </div>
              {page.sections.length === 0 && <Empty icon="pages" title="This page is empty"><p>Add your first section to start.</p></Empty>}
              <SortList items={page.sections} keyOf={(s) => s.id} nameOf={nameOf} onMove={(from, to) => setSections((all) => move(all, from, to))}>
                {(s, i, controls) => {
                  const wrong = Object.keys(errorsOf(s.id)).length > 0
                  return (
                    <div className={`card section${s.live ? '' : ' off'}${wrong ? ' wrong' : ''}`}>
                      <button type="button" className="section-name" onClick={() => openSection(s.id)}>
                        <i>{i + 1}</i>
                        <span className="grow"><b>{nameOf(s)}</b><small className={wrong ? 'error' : ''}>{wrong ? 'Something is missing here. Tap to fix it.' : s.live ? summary(s.props) : 'Hidden from shoppers'}</small></span>
                      </button>
                      {controls}
                      <Switch on={s.live} label={`Show ${nameOf(s)}`} onChange={(live) => change(s.id, { live })} />
                      <div className="tools">
                        <button type="button" className="btn" onClick={() => openSection(s.id)}><Icon name="edit" />Edit</button>
                        <button type="button" className="btn icon" aria-label={`Copy ${nameOf(s)}`} title="Copy" onClick={() => copy(i)}><Icon name="copy" /></button>
                        <button type="button" className="btn icon" aria-label={`Delete ${nameOf(s)}`} title="Delete" onClick={() => remove(i, `${nameOf(s)} deleted`)}><Icon name="bin" /></button>
                      </div>
                    </div>
                  )
                }}
              </SortList>
            </div>
          )}
        </div>
        <Preview path={saved!.path} live={saved!.status === 'live'} version={version} dirty={edit.dirty} onRefresh={() => setVersion((v) => v + 1)} />
      </div>
      {adding && (
        <Modal wide title="Add a section" onClose={() => setAdding(false)}>
          <p className="hint">It is added at the bottom of the page. Move it up after that.</p>
          <ul className="type-grid">
            {types.map((t) => <li key={t.type}><button type="button" onClick={() => add(t)}><b>{t.name}</b><span>{t.help}</span></button></li>)}
          </ul>
        </Modal>
      )}
    </>
  )
}
