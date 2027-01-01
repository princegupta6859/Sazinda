export type AnalysisMode = 'voice' | 'song'

export type AudioAnalysisFrame = {
  mode: AnalysisMode
  level: number
  pitchHz: number | null
  onset: boolean
  tempoBpm: number | null
  beatConfidence: number
  spectralCentroidHz: number
  estimatedKey: string | null
}

type Listener = (frame: AudioAnalysisFrame) => void

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

function estimatePitch(samples: Float32Array, sampleRate: number): number | null {
  let energy = 0
  for (let i = 0; i < samples.length; i++) energy += samples[i] * samples[i]
  const rms = Math.sqrt(energy / samples.length)
  if (rms < 0.012) return null

  const minLag = Math.floor(sampleRate / 1000)
  const maxLag = Math.min(Math.floor(sampleRate / 70), samples.length - 1)
  let bestLag = -1
  let bestScore = 0

  for (let lag = minLag; lag <= maxLag; lag++) {
    let difference = 0
    for (let i = 0; i < samples.length - lag; i++) {
      const delta = samples[i] - samples[i + lag]
      difference += delta * delta
    }
    const score = 1 / (difference / (samples.length - lag) + 0.000001)
    if (score > bestScore) {
      bestScore = score
      bestLag = lag
    }
  }
  if (bestLag < 0) return null
  const frequency = sampleRate / bestLag
  return frequency >= 70 && frequency <= 1000 ? frequency : null
}

function estimateCentroid(spectrum: Uint8Array, sampleRate: number): number {
  let weighted = 0
  let total = 0
  const binHz = sampleRate / (spectrum.length * 2)
  for (let i = 1; i < spectrum.length; i++) {
    const magnitude = spectrum[i]
    weighted += i * binHz * magnitude
    total += magnitude
  }
  return total ? weighted / total : 0
}

function estimateKey(spectrum: Uint8Array, sampleRate: number): string | null {
  const chroma = new Float64Array(12)
  const binHz = sampleRate / (spectrum.length * 2)
  for (let i = 2; i < spectrum.length; i++) {
    const hz = i * binHz
    if (hz < 55 || hz > 2000) continue
    const midi = Math.round(69 + 12 * Math.log2(hz / 440))
    chroma[(midi % 12 + 12) % 12] += spectrum[i]
  }
  let best = 0
  for (let i = 1; i < chroma.length; i++) if (chroma[i] > chroma[best]) best = i
  const total = chroma.reduce((sum, value) => sum + value, 0)
  return total > 0 ? NOTE_NAMES[best] : null
}

/**
 * Browser-side analysis for microphone or music playback.
 * Voice mode estimates monophonic pitch; song mode deliberately avoids
 * presenting a polyphonic mix's strongest frequency as a sung note.
 */
export class AudioAnalysisEngine {
  private analyser: AnalyserNode
  private timeData: Float32Array<ArrayBuffer>
  private frequencyData: Uint8Array<ArrayBuffer>
  private previousSpectrum: Float32Array<ArrayBuffer>
  private animationId = 0
  private lastFrameAt = 0
  private lastOnsetAt = 0
  private onsetStrengths: number[] = []
  private beatIntervals: number[] = []
  private running = false

  constructor(
    private context: AudioContext,
    source: AudioNode,
    private mode: AnalysisMode,
    private listener: Listener,
    routeToOutput = false,
  ) {
    this.analyser = context.createAnalyser()
    this.analyser.fftSize = 4096
    this.analyser.smoothingTimeConstant = 0.35
    source.connect(this.analyser)
    if (routeToOutput) this.analyser.connect(context.destination)
    this.timeData = new Float32Array(this.analyser.fftSize)
    this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount)
    this.previousSpectrum = new Float32Array(this.analyser.frequencyBinCount)
  }

  start() {
    if (this.running) return
    this.running = true
    const tick = (time: number) => {
      if (!this.running) return
      if (time - this.lastFrameAt >= 50) {
        this.lastFrameAt = time
        this.analyser.getFloatTimeDomainData(this.timeData)
        this.analyser.getByteFrequencyData(this.frequencyData)

        let energy = 0
        for (let i = 0; i < this.timeData.length; i++) energy += this.timeData[i] * this.timeData[i]
        const level = Math.min(100, Math.round(Math.sqrt(energy / this.timeData.length) * 220))
        const flux = this.calculateFlux()
        const averageFlux = this.onsetStrengths.length
          ? this.onsetStrengths.reduce((sum, value) => sum + value, 0) / this.onsetStrengths.length
          : 0
        const onset = flux > Math.max(2.2, averageFlux * 1.65) && time - this.lastOnsetAt > 170

        this.onsetStrengths.push(flux)
        if (this.onsetStrengths.length > 24) this.onsetStrengths.shift()

        if (onset) {
          if (this.lastOnsetAt) {
            const interval = time - this.lastOnsetAt
            if (interval >= 280 && interval <= 1500) {
              this.beatIntervals.push(interval)
              if (this.beatIntervals.length > 8) this.beatIntervals.shift()
            }
          }
          this.lastOnsetAt = time
        }

        const averageInterval = this.beatIntervals.length
          ? this.beatIntervals.reduce((sum, value) => sum + value, 0) / this.beatIntervals.length
          : 0
        const tempo = averageInterval ? Math.round(60000 / averageInterval) : null
        const beatConfidence = Math.min(1, this.beatIntervals.length / 6)
        this.listener({
          mode: this.mode,
          level,
          pitchHz: this.mode === 'voice' ? estimatePitch(this.timeData, this.context.sampleRate) : null,
          onset,
          tempoBpm: tempo,
          beatConfidence,
          spectralCentroidHz: Math.round(estimateCentroid(this.frequencyData, this.context.sampleRate)),
          estimatedKey: estimateKey(this.frequencyData, this.context.sampleRate),
        })
      }
      this.animationId = requestAnimationFrame(tick)
    }
    this.animationId = requestAnimationFrame(tick)
  }

  private calculateFlux() {
    let flux = 0
    for (let i = 0; i < this.frequencyData.length; i++) {
      const current = this.frequencyData[i] / 255
      const previous = this.previousSpectrum[i]
      if (current > previous) flux += current - previous
      this.previousSpectrum[i] = current
    }
    return flux * 100
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.animationId)
    try { this.analyser.disconnect() } catch { /* already disconnected */ }
  }
}
