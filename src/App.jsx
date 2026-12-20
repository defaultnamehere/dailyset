// src/App.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { generateBoard, checkSet } from './utils/game';
import Card from './components/Card';
import Confetti from 'react-confetti';
import FoundSetsSidebar from './components/FoundSetsSidebar';
import FoundSetsCounter from './components/FoundSetsCounter';
import './components/FoundSetsCounter.css';
import HelpIcon from './components/HelpIcon';
import { formatInTimeZone } from 'date-fns-tz';
import seedrandom from 'seedrandom';

function App() {
  const [board, setBoard] = useState([]);
  const [allSets, setAllSets] = useState([]);
  const [selectedCards, setSelectedCards] = useState([]);
  const [selectionResult, setSelectionResult] = useState(null);
  const [foundSets, setFoundSets] = useState([]);
  const [isGameWon, setIsGameWon] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [partyMode, setPartyMode] = useState(() => {
    const saved = localStorage.getItem('partyMode');
    return saved !== null ? JSON.parse(saved) : false;
  });
  const [explosions, setExplosions] = useState([]);
  const [copyButtonText, setCopyButtonText] = useState('Copy');
  const [shareButtonText, setShareButtonText] = useState('Share Result');
  const [seedDate, setSeedDate] = useState('');
  const [showPuzzleTime, setShowPuzzleTime] = useState(false);
  const cardRefs = useRef(new Map());
  const puzzleTimeTimeoutRef = useRef(null);

  useEffect(() => {
    // Cleanup timeout on component unmount
    return () => {
      if (puzzleTimeTimeoutRef.current) {
        clearTimeout(puzzleTimeTimeoutRef.current);
      }
    };
  }, []);

  const handleShowPuzzleTime = () => {
    if (puzzleTimeTimeoutRef.current) {
      clearTimeout(puzzleTimeTimeoutRef.current);
    }
    setShowPuzzleTime(true);
    puzzleTimeTimeoutRef.current = setTimeout(() => {
      setShowPuzzleTime(false);
    }, 1000);
  };

  const startNewGame = useCallback((customSeed = null) => {
    const timeZone = 'Australia/Sydney';
    const today = new Date();
    const puzzleDate = formatInTimeZone(today, timeZone, 'yyyy-MM-dd');
    const seed = customSeed ?? puzzleDate;
    setSeedDate(seed);
    const rng = seedrandom(seed);

    const { board: newBoard, sets: newSets } = generateBoard(rng, puzzleDate);
    setBoard(newBoard);
    setAllSets(newSets.map(s => s.sort().join('')));
    setSelectedCards([]);
    setSelectionResult(null);
    setFoundSets([]);
    setIsGameWon(false);
    setStartTime(Date.now());
    setElapsedTime(0);
    setExplosions([]);
    setCopyButtonText('Copy');
    setShareButtonText('Share Result');
    cardRefs.current.clear();
  }, []);

  const winGame = () => {
    setFoundSets(allSets);
    setIsGameWon(true);
  };

  const handleShuffle = () => {
    const randomSeed = Math.random().toString(36).slice(2, 10); // short alphanumeric seed
    startNewGame(randomSeed);
  };

  const triggerExplosion = () => {
    if (selectedCards.length !== 3) return;

    const sources = selectedCards
      .map(cardValue => {
        const rect = cardRefs.current.get(cardValue)?.current?.getBoundingClientRect();
        if (!rect) return null;
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          w: 0,
          h: 0,
        };
      })
      .filter(Boolean);

    if (sources.length === 3) {
      const explosionId = Date.now(); // Unique ID for this explosion
      const newExplosion = {
        id: explosionId,
        sources: sources
      };
      
      // Add new explosion to existing ones
      setExplosions(prev => [...prev, newExplosion]);
      
      // Remove this specific explosion after animation completes
      setTimeout(() => {
        setExplosions(prev => prev.filter(explosion => explosion.id !== explosionId));
      }, 7000);
    }
  };

  useEffect(() => {
    localStorage.setItem('partyMode', JSON.stringify(partyMode));
  }, [partyMode]);

  useEffect(() => {
    startNewGame();

    // The page can load long before anyone sees it: Chrome prerenders a URL
    // while you're still typing it in the address bar, Safari preloads its
    // "Top Hit", and a link opened in a background tab loads hidden. Start the
    // clock the first time the page is actually visible, not when it loaded.
    if (document.visibilityState === 'visible') return;
    const startClockWhenVisible = () => {
      if (document.visibilityState !== 'visible') return;
      setStartTime(Date.now());
      document.removeEventListener('visibilitychange', startClockWhenVisible);
    };
    document.addEventListener('visibilitychange', startClockWhenVisible);
    return () => document.removeEventListener('visibilitychange', startClockWhenVisible);
  }, [startNewGame]);

  useEffect(() => {
    const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    const handleKeydown = (e) => e.key === 'd' && winGame();
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeydown);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeydown);
    };
  }, [allSets]);

  useEffect(() => {
    if (selectedCards.length === 3 && selectionResult === null) {
      const isSet = checkSet(...selectedCards);
      if (isSet) {
        const setString = [...selectedCards].sort().join('');
        if (foundSets.includes(setString)) {
          setSelectionResult('already-found');
        } else if (allSets.includes(setString)) {
          if (partyMode) triggerExplosion();
          setFoundSets(prev => [...prev, setString]);
          setSelectionResult('correct');
          if (foundSets.length + 1 === allSets.length) {
            setIsGameWon(true);
          }
        } else {
          setSelectionResult('incorrect');
        }
      } else {
        setSelectionResult('incorrect');
      }

      setTimeout(() => {
        setSelectedCards([]);
        setSelectionResult(null);
      }, 500);
    }
  }, [selectedCards, allSets, foundSets, selectionResult, partyMode]);

  useEffect(() => {
    if (isGameWon && startTime) {
      setElapsedTime(Date.now() - startTime);
    }
  }, [isGameWon, startTime]);

  const handleCardClick = (cardValue) => {
    if (isGameWon || selectedCards.length === 3) return;
    setSelectedCards(current =>
      current.includes(cardValue)
        ? current.filter(c => c !== cardValue)
        : [...current, cardValue]
    );
  };

  const formatTime = (ms) => {
    return `${Math.round(ms / 1000)}s`;
  };

  const handleCopyTime = () => {
    const timeInSeconds = Math.round(elapsedTime / 1000);
    navigator.clipboard.writeText(timeInSeconds);
    setCopyButtonText('Copied!');
    setTimeout(() => setCopyButtonText('Copy'), 2000);
  };

  const handleShareResult = () => {
    const timeInSeconds = Math.round(elapsedTime / 1000);
    const text = `Daily SET\n${seedDate}\n${timeInSeconds} seconds\nPlay it yourself at: https://defaultnamehere.github.io/dailyset/`;
    navigator.clipboard.writeText(text);
    setShareButtonText('Copied!');
    setTimeout(() => setShareButtonText('Share Result'), 2000);
  };

  return (
    <div className="">
      {isGameWon && <Confetti width={windowSize.width} height={windowSize.height} />}
      {explosions.length > 0 && explosions.map((explosion) => 
        explosion.sources.map((source, sourceIndex) => (
          <Confetti
            key={`${explosion.id}-${sourceIndex}`}
            width={windowSize.width}
            height={windowSize.height}
            recycle={false}
            numberOfPieces={100}
            initialVelocityX={{ min: -30, max: 30}}
            initialVelocityY={{ min: -50, max: -20}}
            gravity={0.4}
            friction={0.95}
            tweenDuration={50}
            confettiSource={source}
          />
        ))
      ).flat()}
      <header>
        <div className="header-top">
          <h1>Daily SET Puzzle <HelpIcon /></h1>
          <div
            className="date-container"
            onMouseEnter={handleShowPuzzleTime}
            onTouchStart={(e) => {
              e.preventDefault();
              handleShowPuzzleTime();
            }}
          >
            {showPuzzleTime ? (
              <p className="puzzle-time">New puzzle at 00:00 Australia/Sydney</p>
            ) : (
              <p className="seed-date">{seedDate}</p>
            )}
          </div>
        </div>
      </header>
      
      <div className="game-layout">
        <div className="game-main">
          <main className="game-content">
            {/* <FoundSetsCounter found={foundSets.length} total={allSets.length} /> */}
            <div className="board">
              {board.map((cardValue) => {
                if (!cardRefs.current.has(cardValue)) {
                  cardRefs.current.set(cardValue, React.createRef());
                }
                return (
                  <Card
                    ref={cardRefs.current.get(cardValue)}
                    key={cardValue}
                    value={cardValue}
                    isSelected={selectedCards.includes(cardValue)}
                    onClick={() => handleCardClick(cardValue)}
                    animation={selectedCards.includes(cardValue) ? selectionResult : null}
                  />
                );
              })}
            </div>
            <div className="game-actions">
            {isGameWon ? (
              <div className="victory-message">
                <p className="congrats">Puzzle clear!</p>
                <div className="time-display">
                  <p className="timer">You solved today's puzzle in:</p>
                  <p style={{ margin: 0 }}>{formatTime(elapsedTime)}</p>
                  <button onClick={handleCopyTime} className={`copy-button ${copyButtonText === 'Copied!' ? 'copied' : ''}`} style={{ fontSize: '0.75em', padding: '2px 8px', minWidth: 'unset', alignSelf: 'center' }}>
                    {copyButtonText}
                  </button>
                  <button onClick={handleShareResult} className={`copy-button ${shareButtonText === 'Copied!' ? 'copied' : ''}`}>
                    {shareButtonText}
                  </button>
                  <button onClick={handleShuffle} className="secondary-button" style={{ marginTop: '0.5rem' }}>New Puzzle</button>
                </div>
              </div>
            ) : (
              <>
                <button onClick={winGame} className="secondary-button icon-action" aria-label="Show Solution">
                  <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  <span className="btn-label">Show Solution</span>
                </button>
                <div className="actions-right">
                  <button onClick={handleShuffle} className="secondary-button icon-action" aria-label="New Puzzle">
                    <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="3" />
                      <circle cx="8" cy="8" r="1.3" fill="currentColor" stroke="none" />
                      <circle cx="16" cy="8" r="1.3" fill="currentColor" stroke="none" />
                      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
                      <circle cx="8" cy="16" r="1.3" fill="currentColor" stroke="none" />
                      <circle cx="16" cy="16" r="1.3" fill="currentColor" stroke="none" />
                    </svg>
                    <span className="btn-label">New Puzzle</span>
                  </button>
                  <label htmlFor="party-mode" className="toggle-switch party-mode-toggle">
                    <input
                      type="checkbox"
                      id="party-mode"
                      checked={partyMode}
                      onChange={() => setPartyMode(!partyMode)}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </>
            )}
          </div>
          </main>
          <FoundSetsSidebar foundSets={foundSets} />
        </div>
      </div>
    </div>
  );
}

export default App;
      