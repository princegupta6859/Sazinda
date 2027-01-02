import * as Tone from 'tone'

const BASE_URL = 'https://tonejs.github.io/audio/salamander/'
const URLS: Record<string, string> = {
  A0: 'A0.mp3', C1: 'C1.mp3', 'D#1': 'Ds1.mp3', 'F#1': 'Fs1.mp3',
  A1: 'A1.mp3', C2: 'C2.mp3', 'D#2': 'Ds2.mp3', 'F#2': 'Fs2.mp3',
  A2: 'A2.mp3', C3: 'C3.mp3', 'D#3': 'Ds3.mp3', 'F#3': 'Fs3.mp3',
  A3: 'A3.mp3', C4: 'C4.mp3', 'D#4': 'Ds4.mp3', 'F#4': 'Fs4.mp3',
  A4: 'A4.mp3', C5: 'C5.mp3', 'D#5': 'Ds5.mp3', 'F#5': 'Fs5.mp3',
  A5: 'A5.mp3', C6: 'C6.mp3', 'D#6': 'Ds6.mp3', 'F#6': 'Fs6.mp3',
  A6: 'A6.mp3', C7: 'C7.mp3', 'D#7': 'Ds7.mp3', 'F#7': 'Fs7.mp3',
  C8: 'C8.mp3',
}
class SampledPiano {
  private sampler: Tone.Sampler | null = null
  private loading: Promise<void> | null = null
  private pedalDown = false
  private deferredReleases = new Set<string>()
  async load() {
    if (this.sampler?.loaded) return
    if (this.loading) return this.loading
    this.loading = (async () => {
      await Tone.start()
      const sampler = new Tone.Sampler({ urls: URLS, baseUrl: BASE_URL, attack: 0.004, release: 1.35 }).toDestination()
      this.sampler = sampler
      await sampler.loaded
    })()
    try { await this.loading } catch (error) {
      this.sampler?.dispose(); this.sampler = null; this.loading = null; throw error
    }
  }
  async noteOn(note: string, velocity = 0.82) {
    await this.load()
    this.deferredReleases.delete(note)
    this.sampler?.triggerAttack(note, Tone.now(), Math.max(0.05, Math.min(1, velocity)))
  }
  noteOff(note: string) {
    if (!this.sampler) return
    if (this.pedalDown) this.deferredReleases.add(note)
    else this.sampler.triggerRelease(note, Tone.now())
  }
  setSustain(down: boolean) {
    this.pedalDown = down
    if (!down && this.sampler) {
      for (const note of this.deferredReleases) this.sampler.triggerRelease(note, Tone.now())
      this.deferredReleases.clear()
    }
  }
  stopAll() { this.pedalDown = false; this.deferredReleases.clear(); this.sampler?.releaseAll() }
}
export const piano = new SampledPiano()
