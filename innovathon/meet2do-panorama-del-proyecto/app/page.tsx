'use client'

import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowRight,
  Check,
  FileText,
  FolderKanban,
  ListChecks,
  MessageSquareText,
  Mic2,
  Sparkles,
  Users,
  Volume2,
  Waves,
} from 'lucide-react'

const features = [
  { icon: Mic2, title: 'Grabaciones', text: 'Captura la junta desde tu navegador y conserva cada detalle.' },
  { icon: FileText, title: 'Transcripción y resumen', text: 'Convierte las voces en contexto claro, listo para compartir.' },
  { icon: ListChecks, title: 'Tareas editables', text: 'Responsables, prioridades y fechas que sí se pueden seguir.' },
  { icon: FolderKanban, title: 'Tableros de proyectos', text: 'Lleva cada acuerdo del turno a su proyecto y columna.' },
  { icon: MessageSquareText, title: 'Chat de texto', text: 'Agrega contexto y conversa donde vive el trabajo.' },
]

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export default function Page() {
  const reduce = useReducedMotion()
  return (
    <main className="site-shell">
      <nav className="nav container"><a href="#inicio" className="brand" aria-label="Meet2do inicio"><img className="brand-logo" src="/logo.png?v=2" alt="Logo de Meet2do" /></a><div className="nav-links"><a href="#como-funciona">Cómo funciona</a><a href="#funcionalidades">Funcionalidades</a></div><a href="#entrar" className="nav-cta">Entrar <ArrowRight size={15} /></a></nav>
      <section className="hero container" id="inicio"><div className="hero-copy"><motion.div className="eyebrow" initial={reduce ? false : { opacity: 0, y: 12 }} animate={reduce ? undefined : { opacity: 1, y: 0 }} transition={{ duration: .5 }}><span className="eyebrow-line" /> De la junta a la acción</motion.div><motion.h1 initial={reduce ? false : { opacity: 0, y: 18 }} animate={reduce ? undefined : { opacity: 1, y: 0 }} transition={{ duration: .65, delay: .08 }}>Que ningún acuerdo se quede <em>en la conversación.</em></motion.h1><motion.p className="hero-text" initial={reduce ? false : { opacity: 0 }} animate={reduce ? undefined : { opacity: 1 }} transition={{ duration: .6, delay: .2 }}>Meet2do organiza lo que se habló y lo convierte en resúmenes y tareas con responsables, prioridades y fechas.</motion.p><motion.div className="hero-actions" initial={reduce ? false : { opacity: 0, y: 12 }} animate={reduce ? undefined : { opacity: 1, y: 0 }} transition={{ duration: .55, delay: .3 }}><a className="button button-primary" href="#app">Explorar Meet2do <ArrowRight size={17} /></a></motion.div><div className="hero-proof"><div className="proof-avatars"><span>MR</span><span>JL</span><span>AC</span><span>+</span></div><p>Hecho para equipos que<br /><strong>hacen que las cosas pasen.</strong></p></div></div><div className="hero-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="voice-card"><div className="voice-label"><span className="live-dot" /> Grabando junta</div><div className="waveform">{Array.from({ length: 30 }).map((_, i) => <i key={i} style={{ height: `${18 + ((i * 17) % 36)}%` }} />)}</div><div className="voice-time"><span>00:12:48</span><Volume2 size={15} /></div></div><div className="floating-task"><span className="floating-check"><Check size={12} /></span><div><small>Nueva tarea detectada</small><strong>Revisar Máquina 4</strong></div><Sparkles size={15} /></div><div className="hero-note">De voz <span>→</span> a acción</div></div></section>
      <section className="flow-section" id="como-funciona"><div className="container"><Reveal><div className="section-intro centered"><span className="section-number">01 / EL FLUJO</span><h2>Una junta más clara<br /><span>en tres pasos.</span></h2></div></Reveal><div className="flow-grid"><Reveal delay={.05}><div className="flow-step"><div className="step-top"><span>01</span><Waves size={22} /></div><h3>Graba la junta</h3><p>Habla como siempre. Meet2do escucha y guarda el contexto.</p><div className="step-line"><span /></div></div></Reveal><Reveal delay={.15}><div className="flow-step"><div className="step-top"><span>02</span><Sparkles size={21} /></div><h3>Revisa el resumen</h3><p>Obtén lo importante sin volver a escuchar los 45 minutos.</p><div className="step-line"><span /></div></div></Reveal><Reveal delay={.25}><div className="flow-step"><div className="step-top"><span>03</span><ListChecks size={21} /></div><h3>Da seguimiento</h3><p>Cada acuerdo se convierte en una tarea con dueño y fecha.</p><div className="step-line"><span /></div></div></Reveal></div></div></section>
      <section className="features-section" id="funcionalidades"><div className="container feature-layout"><Reveal><div className="section-intro"><span className="section-number">02 / TODO EN UN LUGAR</span><h2>Menos notas sueltas.<br /><span>Más movimiento.</span></h2><p>Desde la grabación hasta el tablero del proyecto, todo lo que tu equipo necesita para cerrar el ciclo de una junta.</p><a className="under-link" href="#como-funciona">Conoce el flujo <ArrowRight size={15} /></a></div></Reveal><div className="feature-list">{features.map((feature, index) => <Reveal key={feature.title} delay={index * .06}><div className="feature-row"><div className="feature-icon"><feature.icon size={19} /></div><div><h3>{feature.title}</h3><p>{feature.text}</p></div><ArrowRight size={17} className="feature-arrow" /></div></Reveal>)}</div></div></section>
      <section className="closing-section" id="entrar"><div className="closing-orb" /><div className="container closing-content"><span className="section-number">EMPIEZA HOY</span><h2>Haz que cada junta<br /><em>mueva algo adelante.</em></h2><p>Menos tiempo buscando acuerdos. Más tiempo cumpliéndolos.</p><a className="button button-dark" href="#inicio">Entrar a Meet2do <ArrowRight size={17} /></a></div></section>
      <footer className="footer container"><a href="#inicio" className="brand footer-brand"><img className="brand-logo" src="/logo.png?v=2" alt="Logo de Meet2do" /></a><span>Juntas que se convierten en acción.</span><span>© 2026 Meet2do</span></footer>
    </main>
  )
}


