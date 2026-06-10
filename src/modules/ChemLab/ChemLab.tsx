import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Activity, AlertTriangle, ExternalLink } from 'lucide-react';
import { BeakerSVG } from './BeakerSVG';
import './ChemLab.css';

const ELEMENTS = [
  { id: 'Na', formula: 'Na', name: 'Sodium', color: '#fbbf24', type: 'Alkali Metal' },
  { id: 'K', formula: 'K', name: 'Potassium', color: '#f59e0b', type: 'Alkali Metal' },
  { id: 'Mg', formula: 'Mg', name: 'Magnesium', color: '#fcd34d', type: 'Alkaline Earth' },
  { id: 'Cu', formula: 'Cu', name: 'Copper', color: '#b45309', type: 'Transition Metal' },
  { id: 'Cl', formula: 'Cl₂', name: 'Chlorine', color: '#4ade80', type: 'Halogen gas' },
  { id: 'H2O', formula: 'H₂O', name: 'Water', color: '#60a5fa', type: 'Compound' },
  { id: 'H2O2', formula: 'H₂O₂', name: 'Hydrogen Peroxide', color: '#bae6fd', type: 'Compound' },
  { id: 'KI', formula: 'KI', name: 'Potassium Iodide', color: '#c084fc', type: 'Salt' },
  { id: 'AgNO3', formula: 'AgNO₃', name: 'Silver Nitrate', color: '#f8fafc', type: 'Salt Solution' },
  { id: 'HCl', formula: 'HCl', name: 'Hydrochloric Acid', color: '#fca5a5', type: 'Strong Acid' },
  { id: 'HNO3', formula: 'HNO₃', name: 'Nitric Acid', color: '#f87171', type: 'Strong Acid' },
  { id: 'Vinegar', formula: 'CH₃COOH', name: 'Vinegar', color: '#fcd34d', type: 'Weak Acid' },
  { id: 'Baking Soda', formula: 'NaHCO₃', name: 'Baking Soda', color: '#cbd5e1', type: 'Base' },
  { id: 'NaCl', formula: 'NaCl', name: 'Sodium Chloride', color: '#f8fafc', type: 'Salt' },
  { id: 'CuCl2', formula: 'CuCl₂', name: 'Copper Chloride', color: '#0ea5e9', type: 'Salt Solution' },
  { id: 'Heat', formula: 'Δ', name: 'Heat', color: '#ef4444', type: 'Energy' },
];

const SUGGESTED_REACTIONS = [
  { pair: ['Na', 'H2O'], name: 'Sodium & Water' },
  { pair: ['K', 'H2O'], name: 'Potassium & Water' },
  { pair: ['Mg', 'HCl'], name: 'Magnesium & Acid' },
  { pair: ['Cu', 'AgNO3'], name: 'Silver Tree' },
  { pair: ['Baking Soda', 'Vinegar'], name: 'Classic Volcano' },
  { pair: ['Na', 'HCl'], name: 'Violent Reaction' },
  { pair: ['AgNO3', 'HCl'], name: 'White Precipitate' },
  { pair: ['AgNO3', 'KI'], name: 'Yellow Precipitate' },
  { pair: ['H2O2', 'Heat'], name: 'Decomposition' },
  { pair: ['H2O2', 'KI'], name: 'Elephant Toothpaste' },
  { pair: ['Cu', 'Cl'], name: 'Copper in Chlorine' },
  { pair: ['Mg', 'Cl'], name: 'Magnesium Flash' },
  { pair: ['Cu', 'HNO3'], name: 'Toxic Fumes' },
  { pair: ['AgNO3', 'NaCl'], name: 'Curdy Precipitate' },
  { pair: ['Mg', 'CuCl2'], name: 'Copper Deposition' },
  { pair: ['Baking Soda', 'Heat'], name: 'Thermal Breakdown' },
];

export function ChemLab() {
  const [beakerContents, setBeakerContents] = useState<string[]>(() => {
    const saved = localStorage.getItem('chemai_beaker_contents');
    return saved ? JSON.parse(saved) : [];
  });
  const [aiAnalysis, setAiAnalysis] = useState<any>(() => {
    const saved = localStorage.getItem('chemai_ai_analysis');
    return saved ? JSON.parse(saved) : null;
  });
  const [isReacting, setIsReacting] = useState(false);

  const handleAddElement = (elementId: string) => {
    if (beakerContents.length >= 2) return;
    
    const newContents = [...beakerContents, elementId];
    setBeakerContents(newContents);
    localStorage.setItem('chemai_beaker_contents', JSON.stringify(newContents));

    if (newContents.length === 2) {
      triggerReaction(newContents);
    }
  };

  const handleViewIn3D = (productId: string) => {
    localStorage.setItem('chemai_active_mol_id', productId);
    localStorage.setItem('chemai_active_module', 'explorer');
    window.dispatchEvent(new Event('chemai_state_change'));
  };

  const triggerReaction = (contents: string[]) => {
    setIsReacting(true);
    setAiAnalysis(null);
    localStorage.removeItem('chemai_ai_analysis');

    // Simulate AI processing & chemical reaction delay
    setTimeout(() => {
      setIsReacting(false);
      
      const reactionKey = [...contents].sort().join('+');
      
      let analysis: {
        equation: string;
        explanation: string;
        type: string;
        isExothermic: boolean;
        effect?: string;
        effectColor?: string;
        danger?: string;
        resultColor?: string;
        productId?: string;
      } = {
        equation: '',
        explanation: '',
        type: '',
        isExothermic: false
      };

      if (reactionKey === 'H2O+Na') {
        analysis = {
          equation: '2Na + 2H₂O → 2NaOH + H₂↑',
          type: 'Single Replacement',
          explanation: 'Sodium floats and moves rapidly on water. Heat is produced immediately, hydrogen gas bubbles form, and sometimes a yellow/orange flame appears with popping sounds.',
          isExothermic: true,
          effect: 'fire',
          resultColor: 'rgba(255, 255, 255, 0.05)' // Colorless solution
        };
      } else if (reactionKey === 'H2O+K') {
        analysis = {
          equation: '2K + 2H₂O → 2KOH + H₂↑',
          type: 'Single Replacement',
          explanation: 'Much more violent than sodium! Potassium melts into a ball, instantly catching fire with a lilac/purple flame. Loud popping or a small explosion is possible.',
          isExothermic: true,
          effect: 'purple-flame',
          danger: 'Extremely dangerous: Potassium + Water',
          resultColor: 'rgba(255, 255, 255, 0.05)' // Colorless solution
        };
      } else if (reactionKey === 'HCl+Mg') {
        analysis = {
          equation: 'Mg + 2HCl → MgCl₂ + H₂↑',
          type: 'Single Replacement',
          explanation: 'Magnesium ribbon slowly dissolves in hydrochloric acid with continuous bubbling. The test tube becomes warm as colorless hydrogen gas is released.',
          isExothermic: true,
          effect: 'bubbles',
          resultColor: 'rgba(255, 255, 255, 0.05)' // Colorless solution
        };
      } else if (reactionKey === 'AgNO3+Cu') {
        analysis = {
          equation: 'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag↓',
          type: 'Single Replacement',
          explanation: 'Silver crystals start growing on the copper surface, and the previously colorless solution gradually changes to a blue color due to the formation of Copper(II) Nitrate.',
          isExothermic: false,
          effect: 'crystals',
          effectColor: '#e2e8f0', // Silver
          resultColor: 'rgba(59, 130, 246, 0.7)' // Blue
        };
      } else if (reactionKey === 'Baking Soda+Vinegar') {
        analysis = {
          equation: 'NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑',
          type: 'Acid-Base Reaction',
          explanation: 'Intense fizzing and bubbling occur as carbon dioxide gas is rapidly released. Foam formation is highly possible!',
          isExothermic: false,
          effect: 'foam',
          effectColor: '#f8fafc', // White foam
          resultColor: 'rgba(255, 255, 255, 0.05)', // Colorless solution
          productId: 'co2'
        };
      } else if (reactionKey === 'HCl+Na') {
        analysis = {
          equation: '2Na + 2HCl → 2NaCl + H₂↑',
          type: 'Single Replacement',
          explanation: 'An extremely violent reaction with rapid bubbling, intense heat, and a possible explosion. Hydrogen gas is released very quickly.',
          isExothermic: true,
          effect: 'explosion',
          danger: 'Extremely dangerous: Sodium + HCl',
          resultColor: 'rgba(255, 255, 255, 0.05)', // Colorless solution
          productId: 'nacl'
        };
      } else if (reactionKey === 'AgNO3+HCl') {
        analysis = {
          equation: 'AgNO₃ + HCl → AgCl↓ + HNO₃',
          type: 'Double Replacement',
          explanation: 'An instant white cloudy precipitate of Silver Chloride forms in the solution.',
          isExothermic: false,
          effect: 'precipitate',
          effectColor: '#ffffff', // White
          resultColor: 'rgba(255, 255, 255, 0.8)' // White precipitate
        };
      } else if (reactionKey === 'AgNO3+KI') {
        analysis = {
          equation: 'AgNO₃ + KI → AgI↓ + KNO₃',
          type: 'Double Replacement',
          explanation: 'A bright yellow solid precipitate (Silver Iodide) forms immediately upon mixing.',
          isExothermic: false,
          effect: 'precipitate',
          effectColor: '#fde047', // Yellow
          resultColor: 'rgba(253, 224, 71, 0.9)' // Bright yellow precipitate
        };
      } else if (reactionKey === 'H2O2+Heat') {
        analysis = {
          equation: '2H₂O₂ + Δ → 2H₂O + O₂↑',
          type: 'Decomposition',
          explanation: 'Heating hydrogen peroxide accelerates its decomposition. Bubbling occurs as oxygen gas is released, leaving behind water.',
          isExothermic: true,
          effect: 'bubbles',
          resultColor: 'rgba(255, 255, 255, 0.05)', // Colorless
          productId: 'oxygen'
        };
      } else if (reactionKey === 'H2O2+KI') {
        analysis = {
          equation: '2H₂O₂ (KI cat.) → 2H₂O + O₂↑',
          type: 'Catalytic Decomposition',
          explanation: 'A huge foam eruption! Potassium Iodide catalyzes the rapid breakdown of Hydrogen Peroxide into water and oxygen. Often called "Elephant Toothpaste". A brown iodine tint may appear.',
          isExothermic: true,
          effect: 'foam',
          effectColor: '#d97706', // Brownish-yellow foam
          resultColor: 'rgba(139, 69, 19, 0.7)', // Brown
          productId: 'oxygen'
        };
      } else if (reactionKey === 'Cl+Cu') {
        analysis = {
          equation: 'Cu + Cl₂ → CuCl₂',
          type: 'Synthesis Reaction',
          explanation: 'Copper burns in chlorine gas, producing a greenish-brown smoke of copper chloride.',
          isExothermic: true,
          effect: 'green-smoke',
          danger: 'Extremely dangerous: Chlorine reactions',
          resultColor: 'rgba(101, 163, 13, 0.7)' // Olive Green
        };
      } else if (reactionKey === 'Cl+Mg') {
        analysis = {
          equation: 'Mg + Cl₂ → MgCl₂',
          type: 'Synthesis Reaction',
          explanation: 'Magnesium burns with an extremely bright white flame in chlorine gas, producing white smoke.',
          isExothermic: true,
          effect: 'white-flame',
          danger: 'Extremely dangerous: Chlorine reactions',
          resultColor: 'rgba(255, 255, 255, 0.9)' // White solid
        };
      } else if (reactionKey === 'Cu+HNO3') {
        analysis = {
          equation: 'Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O',
          type: 'Redox Reaction',
          explanation: 'Copper dissolves and the solution becomes blue-green. Highly toxic brown fumes of Nitrogen Dioxide gas evolve rapidly.',
          isExothermic: true,
          effect: 'brown-smoke',
          danger: 'Extremely dangerous: Copper + Nitric Acid',
          resultColor: 'rgba(13, 148, 136, 0.7)', // Blue-Green
          productId: 'water'
        };
      } else if (reactionKey === 'AgNO3+NaCl') {
        analysis = {
          equation: 'AgNO₃ + NaCl → AgCl↓ + NaNO₃',
          type: 'Double Replacement',
          explanation: 'A white curdy precipitate of Silver Chloride appears immediately.',
          isExothermic: false,
          effect: 'precipitate-white',
          resultColor: 'rgba(255, 255, 255, 0.8)' // White precipitate
        };
      } else if (reactionKey === 'CuCl2+Mg') {
        analysis = {
          equation: 'Mg + CuCl₂ → MgCl₂ + Cu↓',
          type: 'Single Replacement',
          explanation: 'Brown copper deposits appear on the magnesium, the blue color of the solution fades, and the mixture warms up.',
          isExothermic: true,
          effect: 'crystals',
          effectColor: '#b45309', // Copper color
          resultColor: 'rgba(255, 255, 255, 0.1)' // Fades to colorless
        };
      } else if (reactionKey === 'Baking Soda+Heat') {
        analysis = {
          equation: '2NaHCO₃ + Δ → Na₂CO₃ + CO₂↑ + H₂O',
          type: 'Thermal Decomposition',
          explanation: 'Heating baking soda causes it to break down. Carbon dioxide gas and water vapor are released, leaving behind a white powder (sodium carbonate).',
          isExothermic: false,
          effect: 'bubbles',
          resultColor: 'rgba(255, 255, 255, 0.8)', // White powder
          productId: 'co2'
        };
      } else {
        analysis = {
          equation: 'No Reaction',
          type: 'Mixture / Solution',
          explanation: 'These substances do not violently react or undergo a rapid chemical change under standard conditions. They simply mix together or dissolve.',
          isExothermic: false
        };
      }

      setAiAnalysis(analysis);
      localStorage.setItem('chemai_ai_analysis', JSON.stringify(analysis));
    }, 2000);
  };

  const resetLab = () => {
    setBeakerContents([]);
    setAiAnalysis(null);
    setIsReacting(false);
    localStorage.removeItem('chemai_beaker_contents');
    localStorage.removeItem('chemai_ai_analysis');
  };

  const handleSuggestionClick = (pair: string[]) => {
    setAiAnalysis(null);
    setIsReacting(false);
    setBeakerContents([]);
    localStorage.removeItem('chemai_beaker_contents');
    localStorage.removeItem('chemai_ai_analysis');
    
    setTimeout(() => {
      setBeakerContents([pair[0]]);
      localStorage.setItem('chemai_beaker_contents', JSON.stringify([pair[0]]));
    }, 100);
    
    setTimeout(() => {
      setBeakerContents([pair[0], pair[1]]);
      localStorage.setItem('chemai_beaker_contents', JSON.stringify([pair[0], pair[1]]));
      triggerReaction([pair[0], pair[1]]);
    }, 500);
  };

  return (
    <div className="lab-container glass-panel">
      
      <div className="lab-header">
        <h2>Virtual AI Chem Lab</h2>
        <p>Select two substances to mix in the beaker and see the AI-predicted reaction.</p>
      </div>

      <div className="lab-workspace">
        <div className="elements-shelf">
          <h3>Reagents</h3>
          <div className="elements-grid custom-scrollbar">
            {ELEMENTS.map(el => (
              <button 
                key={el.id}
                className="element-card"
                disabled={beakerContents.length >= 2 || isReacting}
                onClick={() => handleAddElement(el.id)}
                style={{ '--el-color': el.color } as React.CSSProperties}
              >
                <div className="el-symbol">{el.formula}</div>
                <div className="el-name">{el.name}</div>
              </button>
            ))}
          </div>

          <div className="suggestions-area">
            <h4>💡 AI Suggestions</h4>
            <div className="suggestions-list custom-scrollbar">
              {SUGGESTED_REACTIONS.map((sug, idx) => (
                <button 
                  key={idx} 
                  className="suggestion-btn"
                  onClick={() => handleSuggestionClick(sug.pair)}
                  disabled={isReacting || beakerContents.length > 0}
                >
                  <Sparkles size={14} className="sug-icon" />
                  {sug.name}
                </button>
              ))}
            </div>
          </div>

          <button className="reset-btn" onClick={resetLab}>Empty Beaker</button>
        </div>

        <div className="beaker-area">
          <BeakerSVG 
            isReacting={isReacting}
            isFinished={!isReacting && !!aiAnalysis && beakerContents.length > 0}
            effectType={aiAnalysis?.effect}
            effectColor={aiAnalysis?.effectColor}
            resultColor={aiAnalysis?.resultColor}
            baseLiquidColor={beakerContents.length > 0 ? ELEMENTS.find(e => e.id === beakerContents[0])?.color : '#1a3a5a'}
          />
        </div>

        <div className="lab-analysis glass-panel">
          <h3>AI Analysis</h3>
          <AnimatePresence mode="wait">
            {isReacting && (
              <motion.div 
                key="reacting"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="analysis-loading"
              >
                <div className="loading-spinner"></div>
                <p>Simulating reaction & generating analysis...</p>
              </motion.div>
            )}

            {!isReacting && aiAnalysis && (
              <motion.div
                key="result"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="analysis-result"
              >
                <div className="equation-box">
                  <span className="eq-label">Equation:</span>
                  <div className="equation">{aiAnalysis.equation}</div>
                </div>
                
                <div className="badges">
                  <span className="type-badge">{aiAnalysis.type}</span>
                  {aiAnalysis.isExothermic && (
                    <span className="exo-badge">🔥 Exothermic</span>
                  )}
                  {aiAnalysis.danger && (
                    <span className="danger-badge">⚠️ {aiAnalysis.danger}</span>
                  )}
                </div>

                <div className="explanation-box">
                  <p>{aiAnalysis.explanation}</p>
                </div>

                {aiAnalysis.productId && (
                  <button 
                    className="view-3d-btn"
                    onClick={() => handleViewIn3D(aiAnalysis.productId!)}
                  >
                    View Product in 3D Explorer
                  </button>
                )}
              </motion.div>
            )}

            {!isReacting && !aiAnalysis && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="empty-state"
              >
                <p>Add 2 reagents to the beaker to begin.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
