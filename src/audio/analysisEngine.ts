export type AnalysisMode = 'voice' | 'song'

export type AudioAnalysisFrame = {
  mode: AnalysisMode
  level: number
  voiceActive: boolean
  pitchHz: number | null
  pitchConfidence: number
  onset: boolean
  tempoBpm: number | null
  beatConfidence: number
  spectralCentroidHz: number
  estimatedKey: string | null
}

type Listener = (frame: AudioAnalysisFrame) => void
const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

/**
 * YIN-style pitch estimation. The cumulative-mean-normalised difference
 * function is more robust to harmonics than selecting the largest
 * autocorrelation peak. Returns no pitch when confidence is insufficient.
 */
function estimatePitch(samples: Float32Array, sampleRate: number): { frequency: number | null; confidence: number } {
  const factor = 2
  const size = Math.floor(samples.length / factor)
  const down = new Float32Array(size)
  let energy = 0
  for (let i = 0; i < size; i++) {
    const value = (samples[i * factor] + samples[i * factor + 1]) * 0.5
    down[i] = value
    energy += value * value
  }
  const rms = Math.sqrt(energy / size)
  if (rms < 0.014) return { frequency: null, confidence: 0 }

  const rate = sampleRate / factor
  const minLag = Math.max(2, Math.floor(rate / 1000))
  const maxLag = Math.min(Math.floor(rate / 70), Math.floor(size / 2))
  const difference = new Float32Array(maxLag + 1)

  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0
    const limit = size - maxLag
    for (let i = 0; i < limit; i++) {
      const delta = down[i] - down[i + lag]
      sum += delta * delta
    }
    difference[lag] = sum
  }

  const normalized = new Float32Array(maxLag + 1)
  let running = 0
  for (let lag = 1; lag <= maxLag; lag++) {
    running += difference[lag]
    normalized[lag] = running > 0 ? (difference[lag] * lag) / running : 1
  }

  let selected = -1
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (normalized[lag] < 0.16) {
      while (lag + 1 <= maxLag && normalized[lag + 1] < normalized[lag]) lag++
      selected = lag
      break
    }
  }

  if (selected < 0) {
    let bestValue = 1
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (normalized[lag] < bestValue) {
        bestValue = normalized[lag]
        selected = lag
      }
    }
    if (selected < 0 || bestValue > 0.28) return { frequency: null, confidence: 0 }
  }

  const left = normalized[Math.max(minLag, selected - 1)]
  const center = normalized[selected]
  const right = normalized[Math.min(maxLag, selected + 1)]
  const denominator = left - 2 * center + right
  const correction = Math.abs(denominator) > 0.000001 ? 0.5 * (left - right) / denominator : 0
  const refinedLag = selected + Math.max(-0.5, Math.min(0.5, correction))
  const frequency = rate / refinedLag
  const confidence = Math.max(0, Math.min(1, 1 - center))

  return frequency >= 70 && frequency <= 1000 && confidence >= 0.72
    ? { frequency, confidence }
    : { frequency: null, confidence }
}

function estimateCentroid(spectrum: Uint8Array, sampleRate: number): number {
  let weighted = 0
  let total = 0
  const binHz = sampleRate / (spectrum.length * 2)
  for (let i = 1; i < spectrum.length; i++) {
    weighted += i * binHz * spectrum[i]
    total += spectrum[i]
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
  for (let i = 1; i < chroma.length; i++) {
    if (chroma[i] > chroma[best]) best = i
  }
  return chroma.reduce((sum, value) => sum + value, 0) > 0 ? NOTE_NAMES[best] : null
}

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
  private smoothedPitch: number | null = null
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
    this.analyser.smoothingTimeConstant = 0.2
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

      if (time - this.lastFrameAt >= 40) {
        this.lastFrameAt = time
        this.analyser.getFloatTimeDomainData(this.timeData)
        this.analyser.getByteFrequencyData(this.frequencyData)

        let energy = 0
        for (let i = 0; i < this.timeData.length; i++) {
          energy += this.timeData[i] * this.timeData[i]
        }
        const rms = Math.sqrt(energy / this.timeData.length)
        const voiceActive = this.mode === 'voice' && rms >= 0.014
        const level = Math.min(100, Math.round(rms * 220))

        if (this.lastOnsetAt && time - this.lastOnsetAt > 2500) this.beatIntervals = []
        const flux = this.calculateFlux()
        const baseline = this.onsetStrengths.length
          ? this.onsetStrengths.reduce((sum, value) => sum + value, 0) / this.onsetStrengths.length
          : 0
        const onset = flux > Math.max(1.8, baseline * 1.8) && time - this.lastOnsetAt > 140

        this.onsetStrengths.push(flux)
        if (this.onsetStrengths.length > 32) this.onsetStrengths.shift()

        if (onset) {
          if (this.lastOnsetAt) {
            const interval = time - this.lastOnsetAt
            if (interval >= 250 && interval <= 2000) {
              this.beatIntervals.push(interval)
              if (this.beatIntervals.length > 10) this.beatIntervals.shift()
            }
          }
          this.lastOnsetAt = time
        }

        const orderedIntervals = [...this.beatIntervals].sort((a, b) => a - b)
        const medianInterval = orderedIntervals.length
          ? orderedIntervals[Math.floor(orderedIntervals.length / 2)]
          : 0
        let tempo = medianInterval ? 60000 / medianInterval : null
        if (tempo && tempo < 55) tempo *= 2
        if (tempo && tempo > 180) tempo /= 2

        const pitch = this.mode === 'voice' && voiceActive
          ? estimatePitch(this.timeData, this.context.sampleRate)
          : { frequency: null, confidence: 0 }

        if (pitch.frequency !== null && pitch.confidence >= 0.72) {
          if (this.smoothedPitch === null) {
            this.smoothedPitch = pitch.frequency
          } else {
            const semitoneChange = Math.abs(12 * Math.log2(pitch.frequency / this.smoothedPitch))
            // Snap to clear note changes; smooth only small within-note fluctuations.
            this.smoothedPitch = semitoneChange >= 0.65
              ? pitch.frequency
              : this.smoothedPitch * 0.45 + pitch.frequency * 0.55
          }
        } else if (!voiceActive) {
          this.smoothedPitch = null
        }

        this.listener({
          mode: this.mode,
          level,
          voiceActive: this.mode === 'voice' ? voiceActive : rms >= 0.014,
          pitchHz: pitch.frequency !== null ? this.smoothedPitch : null,
          pitchConfidence: pitch.confidence,
          onset,
          tempoBpm: tempo ? Math.round(tempo) : null,
          beatConfidence: Math.min(1, this.beatIntervals.length / 6),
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
    try {
      this.analyser.disconnect()
    } catch {
      // Already disconnected.
    }
  }
}
