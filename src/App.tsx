import { useState } from 'react'
import { AudioLines, AudioWaveform, ChevronRight, Clock3, Grid2X2, Heart, Home, Library, Mic, Music2, Settings, Upload, X, Menu, Play } from 'lucide-react'

type Page = 'Home' | 'Live Studio' | 'Audio Studio' | 'Instrument Library' | 'My Music' | 'Settings'
const nav: { label: Page; icon: typeof Home }[] = [
  { label: 'Home', icon: Home }, { label: 'Live Studio', icon: AudioLines },
  { label: 'Audio Studio', icon: Music2 }, { label: 'Instrument Library', icon: Grid2X2 },
  { label: 'My Music', icon: Heart }, { label: 'Settings', icon: Settings }
]
const instruments = [
  { name: 'Tabla', symbol: '🥁', detail: 'Rhythm' },
  { name: 'Harmonium', symbol: '🎹', detail: 'Melody' },
  { name: 'Bansuri', symbol: '🪈', detail: 'Wind' },
  { name: 'Sitar', symbol: '🪕', detail: 'Strings' },
  { name: 'Sarangi', symbol: '🎻', detail: 'Strings' },
  { name: 'Tanpura', symbol: '🪕', detail: 'Drone' },
  { name: 'Piano', symbol: '🎹', detail: 'Keys' },
  { name: 'Guitar', symbol: '🎸', detail: 'Strings' },
]
function App() {
  const [page, setPage] = useState<Page>('Home')
  const [menuOpen, setMenuOpen] = useState(false)
  const [selected, setSelected] = useState<string[]>(['Tabla', 'Harmonium', 'Bansuri'])
  const [notice, setNotice] = useState('')
  const go = (next: Page) => { setPage(next); setMenuOpen(false); setNotice('') }
  const toggle = (name: string) => setSelected(s => s.includes(name) ? s.filter(x => x !== name) : [...s, name])
  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
      <button className="brand" onClick={() => go('Home')}><span className="brand-mark">𝄞</span><span>SAZINDA</span></button>
      <div className="nav-label">YOUR MUSIC SPACE</div>
      <nav>{nav.map(({label,icon:Icon}) => <button key={label} className={`nav-link ${page===label?'active':''}`} onClick={() => go(label)}><Icon size={19}/><span>{label}</span></button>)}</nav>
      <div className="sidebar-bottom"><div className="side-curve"/><p>Music. Together.</p></div>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
    <main className="main">
      <header className="topbar"><button className="menu-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu/></button><div className="crumb">SAZINDA <span>/</span> {page}</div><div className="top-right"><span className="ready"><i/> Ready to create</span><button className="profile" aria-label="Profile">P</button></div></header>
      <div className="content">
        {notice && <div className="notice">{notice}<button onClick={() => setNotice('')}><X size={16}/></button></div>}
        {page === 'Home' && <>
          <section className="welcome">
            <div className="welcome-copy"><div className="eyebrow">YOUR PERSONAL MUSICAL COMPANION</div><h1>Make music.<br/><em>Feel everything.</em></h1><p>Your voice, your ideas, your music — brought to life with an ensemble that listens and plays with you.</p><button className="gold-button" onClick={() => go('Live Studio')}>Start creating <ChevronRight size={18}/></button></div>
            <div className="welcome-art"><div className="art-curve curve-a"/><div className="art-curve curve-b"/><div className="art-objects">🎶　🪕　🪈</div></div>
          </section>
          <section className="section"><h2>Start creating</h2><div className="create-grid">
            <button className="create-card" onClick={() => go('Live Studio')}><Mic className="card-icon gold" size={29}/><strong>Live Studio</strong><p>Sing with your AI<br className="desktop-only"/> ensemble.</p><span className="card-action gold-text">Start live <ChevronRight size={18}/></span></button>
            <button className="create-card" onClick={() => go('Audio Studio')}><AudioWaveform className="card-icon pink" size={30}/><strong>Audio Studio</strong><p>Upload and create<br className="desktop-only"/> accompaniment.</p><span className="card-action pink-text">Open studio <ChevronRight size={18}/></span></button>
          </div></section>
          <section className="section"><div className="section-head"><h2>Your OL musicians</h2><button className="view-link" onClick={() => go('Instrument Library')}>View all <ChevronRight size={17}/></button></div><div className="instrument-grid">{instruments.slice(0,6).map(item=><button className="instrument-card" key={item.name} onClick={() => go('Instrument Library')}><span>{item.symbol}</span><strong>{item.name}</strong></button>)}</div></section>
          <section className="recent-card"><div className="section-head"><h2>Your recent creations</h2><Clock3 size={23} className="recent-icon"/></div><p>Your recordings and saved musical projects will appear here.</p></section>
        </>}
        {page === 'Live Studio' && <section className="subpage"><div className="eyebrow">SING • PLAY • CREATE</div><h1>Live <em>Studio</em></h1><p>Sing with your AI ensemble. Choose your musicians and prepare your session.</p><div className="feature-panel"><div className="feature-symbol"><Mic size={34}/></div><h2>Your stage is ready.</h2><p>Microphone capture and live accompaniment will be connected in the audio-engine milestone.</p><button className="gold-button" onClick={() => setNotice('Microphone and live accompaniment are not connected yet. They are coming in the audio-engine milestone.')}>Prepare microphone <ChevronRight size={17}/></button></div><h2 className="subheading">Your selected musicians</h2><div className="selected-list">{selected.map(n=><span key={n}>{n}</span>)}</div><button className="view-link" onClick={() => go('Instrument Library')}>Manage musicians <ChevronRight size={17}/></button></section>}
        {page === 'Audio Studio' && <section className="subpage"><div className="eyebrow">UPLOAD • EXPLORE • ARRANGE</div><h1>Audio <em>Studio</em></h1><p>Upload a recording and build an accompaniment around your music.</p><button className="upload-card" onClick={() => setNotice('Audio upload and analysis will be enabled when the processing engine is connected.')}><Upload size={30}/><strong>Choose an audio file</strong><span>MP3, WAV or M4A · Upload processing coming soon</span></button></section>}
        {page === 'Instrument Library' && <section className="subpage"><div className="eyebrow">MEET YOUR MUSICIANS</div><h1>Your OL <em>musicians</em></h1><p>Choose the instruments you want in your ensemble.</p><div className="instrument-grid library-grid">{instruments.map(item=><button key={item.name} className={`instrument-card ${selected.includes(item.name)?'chosen':''}`} onClick={() => toggle(item.name)}><span>{item.symbol}</span><strong>{item.name}</strong><small>{item.detail}</small></button>)}</div><p className="selection-count">{selected.length} musicians selected</p><button className="gold-button" onClick={() => go('Live Studio')}>Continue to Live Studio <ChevronRight size={17}/></button></section>}
        {page === 'My Music' && <section className="subpage"><div className="eyebrow">YOUR CREATIVE SPACE</div><h1>Your <em>creations</em></h1><div className="recent-card"><h2>Your recent creations</h2><p>Your recordings and saved musical projects will appear here once saving is connected.</p></div></section>}
        {page === 'Settings' && <section className="subpage"><div className="eyebrow">PERSONALISE YOUR SPACE</div><h1>Settings</h1><div className="settings-card"><strong>Appearance</strong><span>Original OL theme · Deep plum and soft rose</span><strong>Audio input</strong><span>Microphone setup will be available with Live Studio.</span><strong>About SAZINDA</strong><span>Your AI-powered musical ensemble.</span></div></section>}
        <footer className="footer">SAZINDA <span>Music. Together.</span></footer>
      </div>
    </main>
  </div>
}
export default App