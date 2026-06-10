import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, Environment } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Info } from 'lucide-react';
import { Atom3D } from './Atom3D';
import { ELEMENTS } from '../../data/elements';
import './PeriodicTable.css';

// Map element group → accent color
function getCategoryColor(group: string): string {
  const g = group.toLowerCase();
  if (g.includes('nonmetal'))        return '#39ff14';
  if (g.includes('noble'))           return '#00e5ff';
  if (g.includes('transition'))      return '#ff6b35';
  if (g.includes('metalloid'))       return '#a855f7';
  if (g.includes('alkali') && g.includes('earth')) return '#f5c842';
  if (g.includes('alkali'))          return '#f5c842';
  if (g.includes('metal'))           return '#f5c842';
  if (g.includes('halogen'))         return '#00e5ff';
  return '#ffffff';
}

function getGridPosition(atomic: number) {
  if (atomic === 1)  return { col: 1,  row: 1 };
  if (atomic === 2)  return { col: 18, row: 1 };
  if (atomic >= 3  && atomic <= 4)   return { col: atomic - 2,  row: 2 };
  if (atomic >= 5  && atomic <= 10)  return { col: atomic + 8,  row: 2 };
  if (atomic >= 11 && atomic <= 12)  return { col: atomic - 10, row: 3 };
  if (atomic >= 13 && atomic <= 18)  return { col: atomic,      row: 3 };
  if (atomic >= 19 && atomic <= 36)  return { col: atomic - 18, row: 4 };
  if (atomic >= 37 && atomic <= 54)  return { col: atomic - 36, row: 5 };
  if (atomic >= 55 && atomic <= 56)  return { col: atomic - 54, row: 6 };
  if (atomic >= 72 && atomic <= 86)  return { col: atomic - 68, row: 6 };
  if (atomic >= 87 && atomic <= 88)  return { col: atomic - 86, row: 7 };
  if (atomic >= 104 && atomic <= 118)return { col: atomic -100, row: 7 };
  if (atomic >= 57 && atomic <= 71)  return { col: atomic - 53, row: 9 };
  if (atomic >= 89 && atomic <= 103) return { col: atomic - 85, row: 10 };
  return { col: 1, row: 1 };
}

export function PeriodicTable() {
  const [selectedElement, setSelectedElement] = useState(() => {
    const saved = localStorage.getItem('chemai_selected_element_atomic');
    if (saved) {
      const el = ELEMENTS.find(e => e.atomic === parseInt(saved));
      if (el) return el;
    }
    return ELEMENTS[0];
  });
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleSelect = (element: any) => {
    if (selectedElement.atomic === element.atomic) return;
    setIsAiLoading(true);
    setSelectedElement(element);
    localStorage.setItem('chemai_selected_element_atomic', element.atomic.toString());
    setTimeout(() => setIsAiLoading(false), 750);
  };

  const catColor = getCategoryColor(selectedElement.group ?? '');

  return (
    <div className="periodic-container">

      {/* ── Left: Periodic Table Grid ────────────────────────────────────── */}
      <div className="table-section">
        <div className="table-header">
          <h2>Interactive Elements</h2>
          <p>Click on an element to visualize its 3D atomic structure.</p>
        </div>

        <div className="elements-grid-view">
          {ELEMENTS.map(el => {
            const pos   = getGridPosition(el.atomic);
            const elColor = el.color ?? '#ffffff';
            return (
              <button
                key={el.atomic}
                className={`pt-element-card ${selectedElement.atomic === el.atomic ? 'selected' : ''}`}
                onClick={() => handleSelect(el)}
                style={{
                  gridColumn: pos.col,
                  gridRow:    pos.row,
                  '--el-color': elColor,
                  backgroundColor: `${elColor}12`,
                  borderColor: selectedElement.atomic === el.atomic
                    ? 'var(--accent-gold)'
                    : `${elColor}28`,
                } as React.CSSProperties}
                onMouseEnter={e => {
                  const btn = e.currentTarget;
                  btn.style.borderColor = elColor;
                  btn.style.backgroundColor = `${elColor}22`;
                  btn.style.boxShadow = `0 0 20px ${elColor}66, 0 0 40px ${elColor}22`;
                }}
                onMouseLeave={e => {
                  const btn = e.currentTarget;
                  if (selectedElement.atomic !== el.atomic) {
                    btn.style.borderColor = `${elColor}28`;
                    btn.style.backgroundColor = `${elColor}12`;
                    btn.style.boxShadow = '';
                  }
                }}
              >
                <span className="pt-atomic-num">{el.atomic}</span>
                <span className="pt-symbol" style={{ color: elColor }}>{el.symbol}</span>
                <span className="pt-name">{el.name}</span>
              </button>
            );
          })}

          <div className="pt-placeholder" style={{ gridColumn: 3, gridRow: 6 }}>57–71</div>
          <div className="pt-placeholder" style={{ gridColumn: 3, gridRow: 7 }}>89–103</div>
          <div className="pt-spacer"     style={{ gridColumn: '1 / -1', gridRow: 8, height: '1.2rem' }} />

          <div style={{ gridColumn: '1 / 4', gridRow: 9,  display: 'flex', alignItems: 'center', justifySelf: 'end', paddingRight: '0.8rem', color: 'rgba(0,229,255,0.4)', fontSize: '0.65rem', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', fontFamily: 'Inter' }}>
            Lanthanides
          </div>
          <div style={{ gridColumn: '1 / 4', gridRow: 10, display: 'flex', alignItems: 'center', justifySelf: 'end', paddingRight: '0.8rem', color: 'rgba(0,229,255,0.4)', fontSize: '0.65rem', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', fontFamily: 'Inter' }}>
            Actinides
          </div>
        </div>
      </div>

      {/* ── Right: 3D Viewer + AI Card ───────────────────────────────────── */}
      <div className="detail-section">

        {/* 3D Atom Viewer */}
        <div className="atom-canvas-container">
          <Canvas camera={{ position: [0, 2, 6], fov: 45 }} dpr={[1, 2]}>
            <color attach="background" args={['#020818']} />
            <Stars radius={60} depth={30} count={800} factor={2} saturation={0} fade speed={0.8} />
            <ambientLight intensity={0.3} />
            <pointLight position={[10, 10, 10]} intensity={100} color="#4466ff" />
            <pointLight position={[-8, -4, -6]} intensity={60}  color="#ff00cc" />
            <pointLight position={[0, -8, 5]}   intensity={40}  color="#00e5ff" />
            <Environment preset="studio" />
            <Atom3D key={selectedElement.atomic} atomicNumber={selectedElement.atomic} colorHex={selectedElement.color} />
            <OrbitControls enablePan={false} minDistance={3} maxDistance={12} autoRotate autoRotateSpeed={1.5} />
          </Canvas>
          <div className="canvas-overlay-text">Interactive 3D Atom</div>
        </div>

        {/* AI Analysis Card */}
        <div className="element-ai-info">
          <div className="ai-header">
            <Bot className="ai-icon" size={16} />
            <h3>AI Element Analysis</h3>
          </div>

          <AnimatePresence mode="wait">
            {isAiLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="ai-loading"
              >
                <div className="typing-indicator">
                  <span/><span/><span/>
                </div>
                <p>Generating atomic profile for {selectedElement.name}…</p>
              </motion.div>
            ) : (
              <motion.div
                key={selectedElement.atomic}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="element-data"
              >
                {/* Symbol + Name + Badge */}
                <div className="el-data-header">
                  <div
                    className="el-big-symbol"
                    style={{
                      color:       selectedElement.color,
                      borderColor: selectedElement.color,
                      boxShadow:   `0 0 20px ${selectedElement.color}55`,
                      background:  `${selectedElement.color}15`,
                    }}
                  >
                    {selectedElement.symbol}
                  </div>
                  <div className="el-titles">
                    <h2>{selectedElement.name}</h2>
                    <span
                      className="el-group-badge"
                      style={{
                        color:           catColor,
                        backgroundColor: `${catColor}22`,
                        border:          `1px solid ${catColor}80`,
                      }}
                    >
                      {selectedElement.group}
                    </span>
                  </div>
                </div>

                {/* Stats */}
                <div className="el-stats">
                  <div className="stat-box">
                    <span className="stat-label">Atomic No.</span>
                    <span className="stat-value">{selectedElement.atomic}</span>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">Electrons</span>
                    <span className="stat-value">{selectedElement.atomic}</span>
                  </div>
                </div>

                {/* Description */}
                <div className="el-description">
                  <Info size={16} className="info-icon" />
                  <p>{selectedElement.description}</p>
                </div>

                {/* AI Note */}
                <div className="ai-suggestion">
                  <strong>AI Note:</strong> The 3D model above represents the Bohr model of {selectedElement.name}, showing {selectedElement.atomic} electron{selectedElement.atomic > 1 ? 's' : ''} orbiting the nucleus in distinct energy shells.
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
