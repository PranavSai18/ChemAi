import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Trophy, RefreshCcw, LogOut } from 'lucide-react';
import { ELEMENTS } from '../../data/elements';
import './Quiz.css';

const QUESTION_TYPES = [
  {
    generate: (el: any, allEls: any[]) => {
      const incorrect: number[] = [];
      while(incorrect.length < 3) {
        const rand = allEls[Math.floor(Math.random() * allEls.length)].atomic;
        if (rand !== el.atomic && !incorrect.includes(rand)) incorrect.push(rand);
      }
      const options = [el.atomic, ...incorrect].sort(() => 0.5 - Math.random());
      return {
        id: `atomic-${el.atomic}`,
        question: `What is the atomic number of ${el.name}?`,
        options: options.map(String),
        correctAnswer: options.indexOf(el.atomic),
        aiExplanation: `${el.name} has the atomic number ${el.atomic}. This means every atom of ${el.name} contains exactly ${el.atomic} protons in its nucleus.`
      };
    }
  },
  {
    generate: (el: any, allEls: any[]) => {
      const incorrect: string[] = [];
      while(incorrect.length < 3) {
        const rand = allEls[Math.floor(Math.random() * allEls.length)].name;
        if (rand !== el.name && !incorrect.includes(rand)) incorrect.push(rand);
      }
      const options = [el.name, ...incorrect].sort(() => 0.5 - Math.random());
      return {
        id: `symbol-${el.atomic}`,
        question: `Which element is represented by the chemical symbol '${el.symbol}'?`,
        options: options,
        correctAnswer: options.indexOf(el.name),
        aiExplanation: `The symbol '${el.symbol}' stands for ${el.name}. Chemical symbols are usually derived from the element's English or Latin name.`
      };
    }
  },
  {
    filter: (el: any) => el.group !== 'Unknown',
    generate: (el: any, allEls: any[]) => {
      const groups = Array.from(new Set(allEls.map(e => e.group).filter(g => g !== 'Unknown')));
      const incorrect: string[] = [];
      while(incorrect.length < 3) {
        const rand = groups[Math.floor(Math.random() * groups.length)] as string;
        if (rand !== el.group && !incorrect.includes(rand)) incorrect.push(rand);
      }
      const options = [el.group, ...incorrect].sort(() => 0.5 - Math.random());
      return {
        id: `group-${el.atomic}`,
        question: `Which chemical group does ${el.name} belong to?`,
        options: options,
        correctAnswer: options.indexOf(el.group),
        aiExplanation: `${el.name} belongs to the ${el.group} group. Elements in the same group often share similar chemical properties and valency.`
      };
    }
  }
];

const QUESTIONS_PER_QUIZ = 5;

export function Quiz() {
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>([]);
  const [currentQuizData, setCurrentQuizData] = useState<any[]>([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [isSessionEnded, setIsSessionEnded] = useState(false);

  useEffect(() => {
    if (currentQuizData.length === 0) {
      startNewQuiz();
    }
  }, []);

  const generateQuizSet = (usedPool: string[]) => {
    const newQuestions: any[] = [];
    let attempts = 0;
    
    while(newQuestions.length < QUESTIONS_PER_QUIZ && attempts < 2000) {
       attempts++;
       const el = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];
       const typeObj = QUESTION_TYPES[Math.floor(Math.random() * QUESTION_TYPES.length)];
       
       if (typeObj.filter && !typeObj.filter(el)) continue;
       
       const q = typeObj.generate(el, ELEMENTS);
       
       // Ensure not asked before and not already in current set
       if (!usedPool.includes(q.id) && !newQuestions.find(existing => existing.id === q.id)) {
           newQuestions.push(q);
       }
    }
    return newQuestions;
  };

  const startNewQuiz = () => {
    let generated = generateQuizSet(usedQuestionIds);
    
    // If we literally run out of the hundreds of possible questions, reset pool
    if (generated.length < QUESTIONS_PER_QUIZ) {
      setUsedQuestionIds([]);
      generated = generateQuizSet([]);
    }

    setCurrentQuizData(generated);
    setUsedQuestionIds(prev => [...prev, ...generated.map(q => q.id)]);

    setCurrentQuestionIdx(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setIsFinished(false);
    setIsSessionEnded(false);
  };

  const handleSelect = (idx: number) => {
    if (isAnswered) return;
    
    setSelectedOption(idx);
    setIsAnswered(true);
    
    if (idx === currentQuizData[currentQuestionIdx].correctAnswer) {
      setScore(s => s + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestionIdx < currentQuizData.length - 1) {
      setCurrentQuestionIdx(idx => idx + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setIsFinished(true);
    }
  };

  const endSession = () => {
    setIsFinished(false);
    setIsSessionEnded(true);
  };

  if (isSessionEnded) {
    return (
      <div className="quiz-container">
        <div className="quiz-card result-card glass-panel" style={{ margin: 'auto' }}>
          <Trophy size={64} className="trophy-icon" style={{ color: '#4ade80', filter: 'drop-shadow(0 0 20px rgba(74, 222, 128, 0.4))' }} />
          <h2>Session Complete!</h2>
          <p className="score-message">
            Great job exploring the Interactive Chemistry Labs and testing your knowledge.
          </p>
          <button className="restart-btn" onClick={startNewQuiz} style={{ marginTop: '2rem' }}>
            <RefreshCcw size={18} /> Start a Fresh Quiz
          </button>
        </div>
      </div>
    );
  }

  if (isFinished) {
    return (
      <div className="quiz-container">
        <div className="quiz-card result-card glass-panel">
          <Trophy size={64} className="trophy-icon" />
          <h2>Quiz Complete!</h2>
          <div className="score-display">
            <span className="score-value">{score}</span>
            <span className="score-total">/ {currentQuizData.length}</span>
          </div>
          <p className="score-message">
            {score === currentQuizData.length ? 'Perfect score! AI is impressed.' : 'Good effort. Review the AI explanations and try again!'}
          </p>
          <div className="quiz-actions" style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button className="restart-btn" onClick={startNewQuiz} style={{ margin: 0 }}>
              <RefreshCcw size={18} /> Write a New Quiz
            </button>
            <button className="restart-btn" onClick={endSession} style={{ margin: 0, background: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)', color: '#fca5a5' }}>
              <LogOut size={18} /> End
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (currentQuizData.length === 0) return null; // Loading state

  const currentQ = currentQuizData[currentQuestionIdx];

  return (
    <div className="quiz-container">
      <div className="quiz-header">
        <div className="progress-bar-container">
          <div 
            className="progress-bar-fill"
            style={{ width: `${((currentQuestionIdx) / currentQuizData.length) * 100}%` }}
          ></div>
        </div>
        <span className="question-counter">Question {currentQuestionIdx + 1} of {currentQuizData.length}</span>
      </div>

      <div className="quiz-workspace">
        <div className="quiz-card glass-panel">
          <h2 className="question-text">{currentQ.question}</h2>
          
          <div className="options-grid">
            {currentQ.options.map((opt: string, idx: number) => {
              let btnClass = "option-btn";
              if (isAnswered) {
                if (idx === currentQ.correctAnswer) btnClass += " correct";
                else if (idx === selectedOption) btnClass += " incorrect";
                else btnClass += " disabled";
              }

              return (
                <button 
                  key={idx} 
                  className={btnClass}
                  onClick={() => handleSelect(idx)}
                  disabled={isAnswered}
                >
                  <span className="opt-letter">{String.fromCharCode(65 + idx)}</span>
                  {opt}
                  {isAnswered && idx === currentQ.correctAnswer && <CheckCircle2 size={18} className="result-icon correct-icon" />}
                  {isAnswered && idx === selectedOption && idx !== currentQ.correctAnswer && <XCircle size={18} className="result-icon incorrect-icon" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="ai-feedback-container">
          <AnimatePresence mode="wait">
            {isAnswered && (
              <motion.div
                key="feedback"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`feedback-panel glass-panel ${selectedOption === currentQ.correctAnswer ? 'success' : 'error'}`}
              >
                <h3>AI Explanation</h3>
                <p>{currentQ.aiExplanation}</p>
                <button className="next-btn" onClick={handleNext}>
                  {currentQuestionIdx === currentQuizData.length - 1 ? 'Finish Quiz' : 'Next Question'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
