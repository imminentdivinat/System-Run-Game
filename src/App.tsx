import { useEffect, useMemo, useRef, useState } from 'react';
import { GameManager } from './game/GameManager';

type Screen = 'menu' | 'play' | 'options' | 'gameover';

function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [message, setMessage] = useState('Ready to run?');
  const gameManagerRef = useRef<GameManager | null>(null);

  const callbacks = useMemo(
    () => ({
      onScore: (newScore: number) => setScore(newScore),
      onGameOver: (finalScore: number) => {
        setScore(finalScore);
        setBestScore((current) => Math.max(current, finalScore));
        setMessage('The run is over. Try again!');
        setScreen('gameover');
      },
    }),
    []
  );

  useEffect(() => {
    gameManagerRef.current = new GameManager('game-container', callbacks);
    return () => {
      gameManagerRef.current?.destroy();
    };
  }, [callbacks]);

  const openPlay = () => {
    setScore(0);
    setScreen('play');
    gameManagerRef.current?.startGame();
  };

  const openOptions = () => setScreen('options');
  const exitGame = () => setScreen('menu');
  const resetGame = () => {
    setScore(0);
    setScreen('play');
    setMessage('Back in the race!');
    gameManagerRef.current?.startGame();
  };

  return (
    <div className="app-shell">
      <div id="game-container" className="game-container" />
      <div className="ui-overlay">
        <div className="hud">
          <div className="scoreboard">
            <span>Score: {score}</span>
            <span>Best: {bestScore}</span>
          </div>
        </div>

        {screen === 'menu' && (
          <div className="menu card">
            <h1>System Run</h1>
            <p>Cartoon politics meets an endless chase.</p>
            <button onClick={openPlay}>Play</button>
            <button onClick={openOptions}>Options</button>
            <button onClick={exitGame}>Exit</button>
          </div>
        )}

        {screen === 'options' && (
          <div className="menu card">
            <h1>Options</h1>
            <p>Adjust speed, volume, and satire level.</p>
            <div className="option-row">
              <label>Difficulty</label>
              <select>
                <option>Casual</option>
                <option selected>Medium</option>
                <option>Chaotic</option>
              </select>
            </div>
            <div className="option-row">
              <label>Sound</label>
              <select>
                <option>On</option>
                <option>Off</option>
              </select>
            </div>
            <button onClick={openPlay}>Start Run</button>
            <button onClick={() => setScreen('menu')}>Back</button>
          </div>
        )}

        {screen === 'gameover' && (
          <div className="menu card">
            <h1>Game Over</h1>
            <p>{message}</p>
            <button onClick={resetGame}>Play Again</button>
            <button onClick={() => setScreen('menu')}>Main Menu</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
