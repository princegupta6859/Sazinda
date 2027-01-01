import { useEffect, useRef, useState } from 'react'
import { AudioLines, AudioWaveform, ChevronRight, Clock3, Grid2X2, Heart, Home, Library, Mic, Music2, Settings, Upload, X, Menu, Play, Square, Download, Save, Volume2, Trash2 } from 'lucide-react'

type Page = 'Home' | 'Live Studio' | 'Audio Studio' | 'Instrument Library' | 'My Music' | 'Settings'
type SavedProject = { id: string; name: string; createdAt: string; instruments: string[] }
const nav: { label: Page; icon: typeof Home }[] = [
  { label: 'Home', icon: Home }, { label: 'Live Studio', icon: AudioLines },
  { label: 'Audio Studio', icon: Music2 }, { label: 'Instrument Library', icon: Grid2X2 },
  { label: 'My Music', icon: Heart }, { label: 'Settings', icon: Settings }
]
const instruments = [
  { name: 'Tabla', symbol: '🥁', detail: 'Rhythm', frequency: 145 },
  { name: 'Harmonium', symbol: '🎹', detail: 'Melody', frequency: 261.63 },
  { name: 'Bansuri', symbol: '🪈', detail: 'Wind', frequency: 392 },
  { name: 'Sitar', symbol: '🪕', detail: 'Strings', frequency: 329.63 },
  { name: 'Sarangi', symbol: '🎻', detail: 'Strings', frequency: 293.66 },
  { name: 'Tanpura', symbol: '🪕', detail: 'Drone', frequency: 130.81 },
  { name: 'Piano', symbol: '🎹', detail: 'Keys', frequency: 523.25 },
  { name: 'Guitar', symbol: '🎸', detail: 'Strings', frequency: 196 },
]
const PROJECTS_KEY = 'sazinda-projects-v1'
const INSTRUMENTS_KEY = 'sazinda-instruments-v1'

function App() {
  const [page, setPage] = useState<Page>('Home')
  const [menuOpen, setMenuOpen] = useState(false)
  const [selected, setSelected] = useState<string[]>(() => {
    try { const saved = localStorage.getItem(INSTRUMENTS_KEY); return saved ? JSON.parse(saved) : ['Tabla', 'Harmonium', 'Bansuri'] } catch { return ['Tabla', 'Harmonium', 'Bansuri'] }
  })
  const [notice, setNotice] = useState('')
  const [micOn, setMicOn] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const [audioUrl, setAudioUrl] = useState('')
  const [audioName, setAudioName] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [projects, setProjects] = useState<SavedProject[]>(() => {
    try { return JSON.parse(localStorage.getItem(PROJECTS_KEY) || '[]') } catch { return [] }
  })
  const audioContext = useRef<AudioContext | null>(null)
  const micStream = useRef<MediaStream | null>(null)
  const analyser = useRef<AnalyserNode | null>(null)
  const raf = useRef<number>(0)
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const audioElement = useRef<HTMLAudioElement | null>(null)

  const go = (next: Page) => { setPage(next); setMenuOpen(false); setNotice('') }
  const toggle = (name: string) => setSelected(s => {
    const next = s.includes(name) ? s.filter(x => x !== name) : [...s, name]
    localStorage.setItem(INSTRUMENTS_KEY, JSON.stringify(next))
    return next
  })
  const getContext = () => {
    if (!audioContext.current) audioContext.current = new AudioContext()
    if (audioContext.current.state === 'suspended') void audioContext.current.resume()
    return audioContext.current
  }
  const playInstrument = (name: string) => {
    const item = instruments.find(x => x.name === name)
    if (!item) return
    const ctx = getContext()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    osc.type = name === 'Tabla' ? 'triangle' : name === 'Bansuri' ? 'sine' : name === 'Sitar' || name === 'Tanpura' ? 'sawtooth' : 'triangle'
    osc.frequency.setValueAtTime(item.frequency, now)
    if (name === 'Tabla') osc.frequency.exponentialRampToValueAtTime(75, now + 0.12)
    filter.type = 'lowpass'
    filter.frequency.value = name === 'Bansuri' ? 1500 : 2400
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(name === 'Tabla' ? 0.42 : 0.16, now + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (name === 'Tanpura' ? 1.8 : 0.75))
    osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination)
    osc.start(now); osc.stop(now + (name === 'Tanpura' ? 1.85 : 0.8))
  }
  const stopMic = () => {
    cancelAnimationFrame(raf.current)
    micStream.current?.getTracks().forEach(track => track.stop())
    micStream.current = null
    analyser.current = null
    setMicOn(false); setMicLevel(0)
  }
  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      micStream.current = stream
      const ctx = getContext()
      const source = ctx.createMediaStreamSource(stream)
      const meter = ctx.createAnalyser()
      meter.fftSize = 256
      source.connect(meter)
      analyser.current = meter
      setMicOn(true)
      const data = new Uint8Array(meter.frequencyBinCount)
      const tick = () => {
        if (!analyser.current) return
        analyser.current.getByteTimeDomainData(data)
        let sum = 0
        for (const value of data) sum += (value - 128) ** 2
        setMicLevel(Math.min(100, Math.round(Math.sqrt(sum / data.length) * 2.2)))
        raf.current = requestAnimationFrame(tick)
      }
      tick()
    } catch (error) {
      setNotice(error instanceof Error && error.name === 'NotAllowedError' ? 'Microphone permission was blocked. Allow microphone access in your browser settings and try again.' : 'Could not access the microphone. Check that a microphone is connected and try again.')
    }
  }
  const startRecording = () => {
    if (!micStream.current) { setNotice('Start the microphone first, then you can record your session.'); return }
    if (!('MediaRecorder' in window)) { setNotice('Audio recording is not supported by this browser.'); return }
    chunks.current = []
    const mediaRecorder = new MediaRecorder(micStream.current)
    recorder.current = mediaRecorder
    mediaRecorder.ondataavailable = event => { if (event.data.size) chunks.current.push(event.data) }
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks.current, { type: mediaRecorder.mimeType || 'audio/webm' })
      const url = URL.createObjectURL(blob)
      setAudioUrl(url); setAudioName('Live session recording')
      setPage('Audio Studio')
      setNotice('Your microphone recording is ready to play and download.')
    }
    mediaRecorder.start()
    setNotice('Recording your microphone. Select Stop recording when you are finished.')
  }
  const stopRecording = () => { if (recorder.current?.state === 'recording') recorder.current.stop() }
  const loadAudio = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('audio/')) { setNotice('Please choose a valid audio file.'); return }
    if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl)
    setAudioUrl(URL.createObjectURL(file)); setAudioName(file.name); setIsPlaying(false); setNotice('Audio loaded. Press play to listen.')
  }
  const saveProject = () => {
    const project: SavedProject = { id: crypto.randomUUID(), name: audioName || 'Untitled music session', createdAt: new Date().toLocaleString(), instruments: selected }
    const next = [project, ...projects]
    setProjects(next); localStorage.setItem(PROJECTS_KEY, JSON.stringify(next))
    setNotice('Project saved in this browser.')
  }
  const deleteProject = (id: string) => {
    const next = projects.filter(project => project.id !== id)
    setProjects(next); localStorage.setItem(PROJECTS_KEY, JSON.stringify(next))
  }
  useEffect(() => () => {
    cancelAnimationFrame(raf.current)
    micStream.current?.getTracks().forEach(track => track.stop())
    if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl)
    void audioContext.current?.close()
  }, [audioUrl])

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
      <button className="brand" onClick={() => go('Home')}><span className="brand-mark">𝄞</span><span>SAZINDA</span></button>
      <div className="nav-label">YOUR MUSIC SPACE</div>
      <nav>{nav.map(({label,icon:Icon}) => <button key={label} className={`nav-link ${page===label?'active':''}`} onClick={() => go(label)}><Icon size={19}/><span>{label}</span></button>)}</nav>
      <div className="sidebar-bottom"><div className="side-curve"/><p>Music. Together.</p></div>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
    <main className="main">
      <header className="topbar"><button className="menu-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu/></button><div className="crumb">SAZINDA <span>/</span> {page}</div><div className="top-right"><span className="ready"><i/> Audio workspace</span><button className="profile" aria-label="Profile">P</button></div></header>
      <div className="content">
        {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={16}/></button></div>}
        {page === 'Home' && <>
          <section className="welcome"><div className="welcome-copy"><div className="eyebrow">YOUR PERSONAL MUSICAL COMPANION</div><h1>Make music.<br/><em>Feel everything.</em></h1><p>Your voice, your ideas, your music — brought to life with an ensemble that listens and plays with you.</p><button className="gold-button" onClick={() => go('Live Studio')}>Start creating <ChevronRight size={18}/></button></div><div className="welcome-art"><div className="art-curve curve-a"/><div className="art-curve curve-b"/><div className="art-objects">🎶　🪕　🪈</div></div></section>
          <section className="section"><h2>Start creating</h2><div className="create-grid"><button className="create-card" onClick={() => go('Live Studio')}><Mic className="card-icon gold" size={29}/><strong>Live Studio</strong><p>Use your microphone and play along.</p><span className="card-action gold-text">Open live studio <ChevronRight size={18}/></span></button><button className="create-card" onClick={() => go('Audio Studio')}><AudioWaveform className="card-icon pink" size={30}/><strong>Audio Studio</strong><p>Upload, listen and save your audio.</p><span className="card-action pink-text">Open studio <ChevronRight size={18}/></span></button></div></section>
          <section className="section"><div className="section-head"><h2>Your musicians</h2><button className="view-link" onClick={() => go('Instrument Library')}>View all <ChevronRight size={17}/></button></div><div className="instrument-grid">{instruments.slice(0,6).map(item=><button className="instrument-card" key={item.name} onClick={() => { playInstrument(item.name); setNotice(item.name + ' sound played.') }}><span>{item.symbol}</span><strong>{item.name}</strong><small>Tap to hear</small></button>)}</div></section>
          <section className="recent-card"><div className="section-head"><h2>Your recent creations</h2><Clock3 size={23} className="recent-icon"/></div>{projects.length ? projects.slice(0,3).map(p=><p key={p.id}>{p.name} · {p.createdAt}</p>) : <p>Your saved sessions will appear here.</p>}</section>
        </>}
        {page === 'Live Studio' && <section className="subpage"><div className="eyebrow">SING • PLAY • CREATE</div><h1>Live <em>Studio</em></h1><p>Use your microphone, monitor your input and try sounds from your selected ensemble.</p><div className="feature-panel"><div className="feature-symbol"><Mic size={34}/></div><h2>{micOn ? 'Microphone is active' : 'Your stage is ready.'}</h2><p>{micOn ? 'Your browser microphone is connected. The level meter responds to your voice.' : 'Allow microphone access to start a live input session.'}</p><div className="level-track"><div className="level-fill" style={{width: micLevel + '%'}}/></div><div className="action-row">{!micOn ? <button className="gold-button" onClick={startMic}> <Mic size={17}/> Start microphone</button> : <button className="gold-button" onClick={stopMic}><Square size={15}/> Stop microphone</button>}<button className="soft-button" onClick={startRecording} disabled={!micOn || recorder.current?.state === 'recording'}><Mic size={16}/> Record</button><button className="soft-button" onClick={stopRecording} disabled={recorder.current?.state !== 'recording'}><Square size={15}/> Stop recording</button></div><p className="small-note">Live pitch-following AI accompaniment is not connected yet. These controls provide real microphone input and recording.</p></div><h2 className="subheading">Play your selected musicians</h2><div className="instrument-grid library-grid">{instruments.filter(item => selected.includes(item.name)).map(item=><button key={item.name} className="instrument-card chosen" onClick={() => playInstrument(item.name)}><span>{item.symbol}</span><strong>{item.name}</strong><small><Volume2 size={12}/> Tap to play sound</small></button>)}</div><button className="view-link" onClick={() => go('Instrument Library')}>Manage musicians <ChevronRight size={17}/></button></section>}
        {page === 'Audio Studio' && <section className="subpage"><div className="eyebrow">UPLOAD • LISTEN • SAVE</div><h1>Audio <em>Studio</em></h1><p>Load an audio file, listen to it and save a session with your chosen instruments.</p><label className="upload-card"><Upload size={30}/><strong>Choose an audio file</strong><span>MP3, WAV, M4A and browser-supported audio</span><input type="file" accept="audio/*" onChange={e => loadAudio(e.target.files?.[0])}/></label>{audioUrl && <div className="audio-player"><div><strong>{audioName}</strong><span>Loaded audio</span></div><audio ref={audioElement} src={audioUrl} controls onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onEnded={() => setIsPlaying(false)} /></div>}{audioUrl && <div className="action-row"><button className="gold-button" onClick={saveProject}><Save size={16}/> Save project</button><a className="soft-button" href={audioUrl} download={audioName || 'sazinda-audio'}><Download size={16}/> Download audio</a></div>}<h2 className="subheading">Add instrument sounds</h2><div className="instrument-grid library-grid">{instruments.filter(item => selected.includes(item.name)).map(item=><button key={item.name} className="instrument-card chosen" onClick={() => playInstrument(item.name)}><span>{item.symbol}</span><strong>{item.name}</strong><small>Tap to play sound</small></button>)}</div><p className="small-note">These are starter synthesized tones for interaction testing, not yet realistic sampled instruments or AI-generated accompaniment.</p></section>}
        {page === 'Instrument Library' && <section className="subpage"><div className="eyebrow">MEET YOUR MUSICIANS</div><h1>Your <em>musicians</em></h1><p>Choose instruments for your ensemble. Tap any instrument to hear its starter sound.</p><div className="instrument-grid library-grid">{instruments.map(item=><button key={item.name} className={`instrument-card ${selected.includes(item.name)?'chosen':''}`} onClick={() => toggle(item.name)}><span>{item.symbol}</span><strong>{item.name}</strong><small>{item.detail} · {selected.includes(item.name) ? 'Selected' : 'Tap to add'}</small></button>)}</div><p className="selection-count">{selected.length} musicians selected · Saved automatically in this browser</p><button className="gold-button" onClick={() => go('Live Studio')}>Continue to Live Studio <ChevronRight size={17}/></button></section>}
        {page === 'My Music' && <section className="subpage"><div className="eyebrow">YOUR CREATIVE SPACE</div><h1>Your <em>creations</em></h1><p>Projects saved on this browser appear here.</p>{projects.length ? <div className="project-list">{projects.map(project=><div className="project-row" key={project.id}><div><strong>{project.name}</strong><span>{project.createdAt} · {project.instruments.join(', ') || 'No instruments selected'}</span></div><button className="icon-button" onClick={() => deleteProject(project.id)} aria-label="Delete project"><Trash2 size={17}/></button></div>)}</div> : <div className="recent-card"><h2>No saved projects yet</h2><p>Load an audio file in Audio Studio and choose Save project.</p></div>}</section>}
        {page === 'Settings' && <section className="subpage"><div className="eyebrow">PERSONALISE YOUR SPACE</div><h1>Settings</h1><div className="settings-card"><strong>Appearance</strong><span>Deep plum and soft rose</span><strong>Audio input</strong><span>Microphone access is requested when you start Live Studio.</span><strong>Storage</strong><span>Projects and instrument choices are saved locally in this browser.</span><strong>About SAZINDA</strong><span>Your musical workspace. AI-powered accompaniment is a future engine milestone.</span></div></section>}
        <footer className="footer">SAZINDA <span>Music. Together.</span></footer>
      </div>
    </main>
  </div>
}
export default App
