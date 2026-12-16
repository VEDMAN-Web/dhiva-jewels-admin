'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

type Question = { title: string; text?: string; yes: string; no?: string; danger?: boolean; done: (ok: boolean) => void }
type Note = { text: string; bad?: boolean; action?: { label: string; run: () => void } }

let openQuestion: (q: Question) => void = () => {}
let openNote: (n: Note) => void = () => {}

export const ask = (q: Omit<Question, 'done'>) => new Promise<boolean>((done) => openQuestion({ ...q, done }))
export const toast = (text: string, action?: Note['action']) => openNote({ text, action })
export const toastError = (e: unknown) => openNote({ text: (e as Error).message, bad: true })

export function Modal({ title, onClose, wide, children, foot }: { title: string; onClose: () => void; wide?: boolean; children?: ReactNode; foot?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog ref={ref} className={wide ? 'modal wide' : 'modal'} aria-label={title} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose() }}>
      <div className="modal-head">
        <h2>{title}</h2>
        {foot}
        <button type="button" className="btn icon" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  )
}

export function Feedback() {
  const [question, setQuestion] = useState<Question | null>(null)
  const [note, setNote] = useState<Note | null>(null)
  const tray = useRef<HTMLDivElement>(null)

  useEffect(() => {
    openQuestion = setQuestion
    openNote = setNote
  }, [])
  useEffect(() => {
    if (!note) return
    if (tray.current!.matches(':popover-open')) tray.current!.hidePopover()
    tray.current!.showPopover()
    const timer = setTimeout(() => setNote(null), note.action || note.bad ? 9000 : 3000)
    return () => clearTimeout(timer)
  }, [note])

  const answer = (ok: boolean) => {
    question?.done(ok)
    setQuestion(null)
  }
  return (
    <>
      {question && (
        <Modal title={question.title} onClose={() => answer(false)}>
          {question.text && <p>{question.text}</p>}
          <div className="row end">
            <button type="button" className="btn" onClick={() => answer(false)}>{question.no ?? 'Cancel'}</button>
            <button type="button" className={question.danger ? 'btn bad' : 'btn wine'} onClick={() => answer(true)}>{question.yes}</button>
          </div>
        </Modal>
      )}
      <div ref={tray} className="tray" popover="manual" role="status" aria-live="polite">
        {note && (
          <div className={note.bad ? 'toast bad' : 'toast'}>
            <Icon name={note.bad ? 'warn' : 'check'} />
            <span>{note.text}</span>
            {note.action && <button type="button" onClick={() => { note.action!.run(); setNote(null) }}>{note.action.label}</button>}
            <button type="button" aria-label="Close message" onClick={() => setNote(null)}><Icon name="close" size={16} /></button>
          </div>
        )}
      </div>
    </>
  )
}
