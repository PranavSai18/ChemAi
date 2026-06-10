import { useState, useEffect, useRef } from 'react';
import { PeriodicTable } from './modules/PeriodicTable/PeriodicTable';
import { MoleculeExplorer } from './modules/MoleculeExplorer/MoleculeExplorer';
import { ChemLab } from './modules/ChemLab/ChemLab';
import { Quiz } from './modules/Quiz/Quiz';
import './styles/layout.css';
import { Beaker, Atom, BrainCircuit, Table2 } from 'lucide-react';

// ─── Starfield Canvas ────────────────────────────────────────────────────────
function StarfieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    let animId: number;
    let t = 0;

    const stars: { x: number; y: number; r: number; phase: number; speed: number }[] = [];

    const init = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
      stars.length  = 0;
      for (let i = 0; i < 850; i++) {
        stars.push({
          x:     Math.random() * canvas.width,
          y:     Math.random() * canvas.height,
          r:     Math.random() * 1.2 + 0.2,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.5 + 0.3,
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      t += 0.012;
      stars.forEach(s => {
        const opacity = 0.35 + 0.45 * Math.sin(t * s.speed + s.phase);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200, 220, 255, ${opacity})`;
        ctx.fill();
      });
      animId = requestAnimationFrame(draw);
    };

    init();
    draw();

    const onResize = () => init();
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="star-canvas"
      style={{
        position: 'fixed', inset: 0,
        width: '100vw', height: '100vh',
        zIndex: 0, pointerEvents: 'none',
      }}
    />
  );
}

// ─── App ─────────────────────────────────────────────────────────────────────
function App() {
  const [activeModule, setActiveModule] = useState<'periodic' | 'explorer' | 'lab' | 'quiz'>(() => {
    const saved = localStorage.getItem('chemai_active_module');
    return (saved as any) || 'periodic';
  });

  const handleTabChange = (module: 'periodic' | 'explorer' | 'lab' | 'quiz') => {
    setActiveModule(module);
    localStorage.setItem('chemai_active_module', module);
  };

  useEffect(() => {
    const handleStateChange = () => {
      const saved = localStorage.getItem('chemai_active_module');
      if (saved) setActiveModule(saved as any);
    };
    window.addEventListener('chemai_state_change', handleStateChange);
    return () => window.removeEventListener('chemai_state_change', handleStateChange);
  }, []);

  const tabs = [
    { id: 'periodic', label: 'Periodic Table', icon: <Table2 size={15} /> },
    { id: 'explorer', label: '3D Molecules',   icon: <Atom size={15} /> },
    { id: 'lab',      label: 'AI Lab',          icon: <Beaker size={15} /> },
    { id: 'quiz',     label: 'Knowledge Check', icon: <BrainCircuit size={15} /> },
  ] as const;

  return (
    <>
      <StarfieldCanvas />
      <div className="app-container">
        <header className="app-header">
          {/* Logo */}
          <div className="logo-container">
            <Atom className="logo-icon" size={30} />
            <h1>
              <span className="logo-chemAI">ChemAI</span>
              {' '}
              <span className="logo-interactive">Interactive</span>
            </h1>
          </div>

          {/* Nav */}
          <nav className="nav-tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`nav-btn ${activeModule === tab.id ? 'active' : ''}`}
                onClick={() => handleTabChange(tab.id)}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        <main className="main-content">
          {activeModule === 'periodic' && <PeriodicTable />}
          {activeModule === 'explorer' && <MoleculeExplorer />}
          {activeModule === 'lab'      && <ChemLab />}
          {activeModule === 'quiz'     && <Quiz />}
        </main>
      </div>
    </>
  );
}

export default App;
