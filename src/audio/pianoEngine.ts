import * as Tone from 'tone'
import { Piano as MultisampledPiano } from '@tonejs/piano'

/**
 * SAZINDA's acoustic piano voice.
 *
 * Uses the Salamander Grand Piano multisample engine rather than a sparse
 * Tone.Sampler map. The library provides sampled notes across the keyboard,
 * velocity layers, note release and sustain-pedal handling.
 *
 * Audio must be unlocked by a user gesture before load() is called.
 */
class AcousticPianoEngine {
  private instrument: MultisampledPiano | null = null
  private loading: Promise<void> | null = null
  private pressedNotes = new Set<string>()
  private sustainIsDown = false

  async load(): Promise<void> {
    if (this.instrument) return
    if (this.loading) return this.loading

    this.loading = (async () => {
      await Tone.start()
      const piano = new MultisampledPiano({ velocities: 5 })
      piano.toDestination()
      await piano.load()
      this.instrument = piano
    })()

    try {
      await this.loading
    } catch (error) {
      this.instrument = null
      this.loading = null
      throw error
    }
  }

  async noteOn(note: string, velocity = 0.72, time?: number): Promise<void> {
    await this.load()
    const piano = this.instrument
    if (!piano) throw new Error('The piano engine did not finish loading.')

    const safeVelocity = Math.max(0.01, Math.min(1, velocity))
    piano.keyDown({
      note,
      velocity: safeVelocity,
      ...(time === undefined ? {} : { time }),
    })
    this.pressedNotes.add(note)
  }

  noteOff(note: string, time?: number): void {
    const piano = this.instrument
    if (!piano || !this.pressedNotes.has(note)) return

    piano.keyUp({
      note,
      ...(time === undefined ? {} : { time }),
    })
    this.pressedNotes.delete(note)
  }

  setSustain(down: boolean, time?: number): void {
    const piano = this.instrument
    if (!piano || this.sustainIsDown === down) return

    if (down) {
      piano.pedalDown(time === undefined ? {} : { time })
    } else {
      piano.pedalUp(time === undefined ? {} : { time })
    }
    this.sustainIsDown = down
  }

  stopAll(time?: number): void {
    const piano = this.instrument
    if (!piano) return

    for (const note of this.pressedNotes) {
      piano.keyUp({
        note,
        ...(time === undefined ? {} : { time }),
      })
    }
    this.pressedNotes.clear()

    if (this.sustainIsDown) {
      piano.pedalUp(time === undefined ? {} : { time })
      this.sustainIsDown = false
    }
  }

  get isLoaded(): boolean {
    return this.instrument !== null
  }
}

export const piano = new AcousticPianoEngine()
