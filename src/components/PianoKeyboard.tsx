import { useEffect, useRef, useState } from 'react'
import { piano } from '../audio/pianoEngine'

const FIRST_MIDI = 48
const KEY_COUNT = 36
const BLACK_PITCHES = new Set([1, 3, 6, 8, 10])
const noteName = (midi: number) => {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  return names[midi % 12] + (Math.floor(midi / 12) - 1)
}
const keys = Array.from({ length: KEY_COUNT }, (_, i) => {
  const midi = FIRST_MIDI + i
  return { midi, note: noteName(midi), black: BLACK_PITCHES.has(midi % 12) }
})
const whiteKeys = keys.filter(key => !key.black)
const blackKeys = keys.filter(key => key.black)
const whiteIndex = (midi: number) => keys.filter(key => !key.black && key.midi < midi).length

export default function PianoKeyboard() {
  const [status, setStatus] = useState('Tap a key to load samples')
  const [sustain, setSustain] = useState(false)
  const [, redraw] = useState(0)
  const active = useRef(new Set<string>())
  useEffect(() => () => piano.stopAll(), [])
  const press = async (note: string) => {
    if (active.current.has(note)) return
    active.current.add(note)
    redraw(value => value + 1)
    setStatus('Loading sampled grand piano…')
    try {
      await piano.noteOn(note, 0.84)
      if (!active.current.has(note)) piano.noteOff(note)
      setStatus('Grand piano samples ready')
    } catch {
      active.current.delete(note); redraw(value => value + 1)
      setStatus('Could not load samples — check your internet connection')
    }
  }
  const release = (note: string) => {
    if (!active.current.has(note)) return
    active.current.delete(note); redraw(value => value + 1); piano.noteOff(note)
  }
  const pedal = (down: boolean) => { setSustain(down); piano.setSustain(down) }
  return <section className="piano-station">
    <div className="piano-heading"><div><div className="eyebrow">SAMPLED GRAND PIANO</div><h2>Play the <em>piano</em></h2><p>Touch a key or hold it down. Use sustain to let notes ring.</p></div><span className="piano-status">{status}</span></div>
    <div className="piano-toolbar"><span>THREE OCTAVES · C3 TO B5</span><button className={'soft-button sustain-button ' + (sustain ? 'pressed' : '')} onPointerDown={e => { e.preventDefault(); pedal(true) }} onPointerUp={() => pedal(false)} onPointerLeave={() => pedal(false)} onPointerCancel={() => pedal(false)}>{sustain ? 'Sustain on' : 'Sustain pedal'}</button></div>
    <div className="piano-scroll"><div className="piano-keys" aria-label="Three-octave sampled piano keyboard">
      {whiteKeys.map(key => <button key={key.note} className="piano-key white" aria-label={key.note} onPointerDown={e => { e.preventDefault(); void press(key.note) }} onPointerUp={() => release(key.note)} onPointerLeave={() => release(key.note)} onPointerCancel={() => release(key.note)}><span>{key.midi % 12 === 0 ? key.note : ''}</span></button>)}
      {blackKeys.map(key => <button key={key.note} className="piano-key black" style={{ left: (whiteIndex(key.midi) / whiteKeys.length * 100) + '%' }} aria-label={key.note} onPointerDown={e => { e.preventDefault(); void press(key.note) }} onPointerUp={() => release(key.note)} onPointerLeave={() => release(key.note)} onPointerCancel={() => release(key.note)} />)}
    </div></div>
    <div className="piano-footnote">Salamander Grand Piano sample library · Samples download on first play.</div>
  </section>
