import { useState } from 'react'
import {
  AudioLines, AudioWaveform, ChevronRight, CircleHelp, Disc3, Headphones,
  Home, Library, Menu, Mic2, Music2, Play, Settings2, SlidersHorizontal,
  Sparkles, Upload, Volume2, X
} from 'lucide-react'

type Page = 'Home' | 'Live Studio' | 'Audio Studio' | 'Instrument Library' | 'My Music' | 'Settings'
const nav: { label: Page; icon: typeof Home }[] = [
  { label: 'Home', icon: Home }, { label: 'Live Studio', icon: Mic2 },
  { label: 'Audio Studio', icon: AudioWaveform }, { label: 'Instrument Library', icon: Library },
  { label: 'My Music', icon: Disc3 }, { label: 'Settings', icon: Settings2 }
]
const instruments = [
  { name: 'Tabla', family: 'Indian percussion', note: 'Rhythmic foundation', symbol: 'तबला' },
  { name: 'Harmonium', family: 'Indian classical', note: 'Warm melodic support', symbol: 'हार्मोनियम' },
  { name: 'Bansuri', family: 'Indian classical', note: 'Expressive flute melodies', symbol: 'बाँसुरी' },
  { name: 'Sitar', family: 'Indian strings', note: 'Rich melodic textures', symbol: 'सितार' },
  { name: 'Piano', family: 'Western keys', note: 'Harmony and colour', symbol: '♬' },
  { name: 'Acoustic Guitar', family: 'Western strings', note: 'Gentle rhythmic chords', symbol: '𝄞' },
]
function App() {
  const [page, setPage] = useState<Page>('Home')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [selected, setSelected] = useState<string[]>(['Tabla', 'Harmonium', 'Bansuri'])
  const [notice, setNotice] = useState('')
  const toggleInstrument = (name: string) => setSelected(current => current.includes(name) ? current.filter(x => x !== name) : [...current, name])
  const go = (next: Page) => { setPage(next); setMobileOpen(false); setNotice('') }
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><AudioLines size={23}/></div><span>SAZINDA</span></div>
      <div className="workspace-label">YOUR MUSIC SPACE</div>
      <nav>{nav.map(item => <button key={item.label} className={`nav-item ${page === item.label ? 'active' : ''}`} onClick={() => go(item.label)}><item.icon size={18}/><span>{item.label}</span>{item.label === 'Live Studio' && <i className="live-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><Sparkles size={16}/><p>Your voice is the melody.<br/><strong>We'll bring the ensemble.</strong></p></div><button className="help-link" onClick={() => setNotice('Help centre is coming soon.') }><CircleHelp size={17}/> Help & feedback</button><div className="profile"><div className="avatar">S</div><div><strong>Your workspace</strong><small>Personal edition</small></div><span className="online-dot"/></div></div>
    </aside>
    {mobileOpen && <button aria-label="Close menu" className="mobile-scrim" onClick={() => setMobileOpen(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu icon-button" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumb">Your music space <span>/</span> <strong>{page}</strong></div><div className="top-actions"><span className="status-pill"><i/> System ready</span><button className="icon-button" aria-label="Settings" onClick={() => go('Settings')}><Settings2 size={19}/></button><div className="top-avatar">S</div></div></header>
      <div className="page-content">
        {notice && <div className="notice">{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}
        {page === 'Home' && <><section className="hero">
          <div className="hero-copy"><div className="eyebrow"><span/> THE MUSICIAN'S COMPANION</div><h1>Every voice deserves<br/>an <em>ensemble.</em></h1><p>Your music, accompanied by an intelligent ensemble that listens, understands and plays with you.</p><div className="hero-actions"><button className="primary-button" onClick={() => go('Live Studio')}><Mic2 size={17}/> Start a live session <ChevronRight size={17}/></button><button className="text-button" onClick={() => go('Audio Studio')}>Explore audio studio <ChevronRight size={16}/></button></div><div className="hero-foot"><span><i/> LISTEN</span><span><i/> UNDERSTAND</span><span><i/> ACCOMPANY</span></div></div>
          <div className="hero-art"><div className="art-glow"/><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="sound-disc"><div className="disc-inner"><AudioWaveform size={66} strokeWidth={1}/><span>SAZINDA</span></div></div><div className="floating-note note-one">♪</div><div className="floating-note note-two">♫</div><div className="art-caption"><span>01 / THE ART OF LISTENING</span><small>Made for the music in you</small></div></div>
        </section>
        <div className="section-heading"><div><div className="eyebrow">MAKE MUSIC YOUR WAY</div><h2>Choose your studio</h2></div><span className="muted">Your next musical moment starts here.</span></div>
        <section className="studio-grid"><button className="studio-card live-card" onClick={() => go('Live Studio')}><div className="card-top"><span className="card-icon"><Mic2/></span><span className="card-tag">REAL-TIME</span></div><div><h3>Live Studio</h3><p>Sing or hum. Your ensemble listens and accompanies you as the music unfolds.</p></div><div className="card-bottom"><span>Open Live Studio</span><ChevronRight size={18}/></div><div className="card-watermark"><AudioWaveform/></div></button>
        <button className="studio-card audio-card" onClick={() => go('Audio Studio')}><div className="card-top"><span className="card-icon"><Upload/></span><span className="card-tag">CREATE & ARRANGE</span></div><div><h3>Audio Studio</h3><p>Bring a recording, explore its musical structure and create an accompaniment.</p></div><div className="card-bottom"><span>Open Audio Studio</span><ChevronRight size={18}/></div><div className="card-watermark"><Music2/></div></button></section>
        <section className="instrument-preview"><div className="section-heading"><div><div className="eyebrow">A WORLD OF SOUND</div><h2>Your ensemble, your choice</h2></div><button className="text-button" onClick={() => go('Instrument Library')}>Explore instruments <ChevronRight size={16}/></button></div><div className="instrument-row">{instruments.slice(0,4).map((item,i)=><button className="mini-instrument" key={item.name} onClick={() => go('Instrument Library')}><span className={`instrument-symbol tone-${i}`}>{item.symbol}</span><strong>{item.name}</strong><small>{item.family}</small></button>)}</div></section>
        <footer className="footer"><span>SAZINDA <i>•</i> YOUR AI-POWERED MUSICAL ENSEMBLE</span><span>Crafted for the love of music.</span></footer></>}
        {page === 'Live Studio' && <section className="workspace-page"><div className="eyebrow">REAL-TIME PERFORMANCE</div><h1>Live <em>Studio.</em></h1><p className="page-lead">Let your voice lead. Your selected instruments will be ready to accompany you.</p><div className="session-panel"><div className="session-orb"><Mic2 size={38}/></div><h2>Your stage is waiting.</h2><p>Microphone capture and live accompaniment are part of the next engine milestone. This preview is the interface foundation.</p><button className="primary-button" onClick={() => setNotice('Live audio capture is not connected yet. We are building the audio engine next.')}><Mic2 size={17}/> Prepare microphone</button><div className="panel-meta"><span><i/> Audio engine: not connected</span><span>Selected instruments: {selected.length}</span></div></div><div className="section-heading"><div><div className="eyebrow">YOUR ENSEMBLE</div><h2>Playing with you</h2></div><button className="text-button" onClick={() => go('Instrument Library')}>Manage instruments <ChevronRight size={16}/></button></div><div className="selected-chips">{selected.map(n=><span key={n}>{n}<i/></span>)}</div></section>}
        {page === 'Audio Studio' && <section className="workspace-page"><div className="eyebrow">ANALYSE & ARRANGE</div><h1>Audio <em>Studio.</em></h1><p className="page-lead">Upload a recording to explore the music and shape an accompaniment around it.</p><button className="upload-panel" onClick={() => setNotice('Audio upload and analysis will be connected when the processing engine is added.')}><span className="upload-icon"><Upload size={27}/></span><strong>Drop your audio here</strong><span>or choose a file from your device</span><small>MP3, WAV or M4A · Upload processing coming soon</small></button><div className="info-strip"><Sparkles size={18}/><span>Coming next: melody, tempo, rhythm and phrase analysis.</span></div></section>}
        {page === 'Instrument Library' && <section className="workspace-page"><div className="eyebrow">BUILD YOUR SOUND</div><h1>Instrument <em>Library.</em></h1><p className="page-lead">Choose the voices that make up your musical ensemble. Your selection is saved while this page stays open.</p><div className="library-grid">{instruments.map((item,i)=><button key={item.name} className={`library-card ${selected.includes(item.name) ? 'chosen' : ''}`} onClick={() => toggleInstrument(item.name)}><span className={`instrument-symbol tone-${i%4}`}>{item.symbol}</span><span className="library-info"><strong>{item.name}</strong><small>{item.family}</small><small>{item.note}</small></span><span className="select-indicator">{selected.includes(item.name) ? '✓' : '+'}</span></button>)}</div><div className="library-summary"><span>{selected.length} instruments selected</span><button className="primary-button small-button" onClick={() => go('Live Studio')}>Continue to Live Studio <ChevronRight size={16}/></button></div><p className="fine-print">Instrument choices are interface previews; playable instrument sounds will be added as the audio engine develops.</p></section>}
        {page === 'My Music' && <section className="workspace-page"><div className="eyebrow">YOUR CREATIVE SPACE</div><h1>My <em>Music.</em></h1><p className="page-lead">Your sessions and arrangements will live here.</p><div className="empty-state"><span><Headphones size={30}/></span><h2>Your music library starts here.</h2><p>Once session recording and project saving are connected, your creations will appear in this space.</p><button className="primary-button" onClick={() => go('Live Studio')}>Start creating <ChevronRight size={16}/></button></div></section>}
        {page === 'Settings' && <section className="workspace-page"><div className="eyebrow">MAKE IT YOURS</div><h1>Settings<span className="gold-dot">.</span></h1><p className="page-lead">Your SAZINDA workspace preferences.</p><div className="settings-list"><div><span><strong>Appearance</strong><small>Midnight plum · Champagne gold</small></span><span className="setting-value">Selected</span></div><div><span><strong>Audio input</strong><small>Microphone permissions will be requested when live audio is enabled.</small></span><span className="setting-value">Not connected</span></div><div><span><strong>About SAZINDA</strong><small>Your AI-powered musical ensemble.</small></span><span className="setting-value">Preview v0.1</span></div></div></section>}
      </div>
    </main>
  </div>
}
export default App