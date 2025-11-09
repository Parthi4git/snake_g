import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';

const GRID_SIZE = 20;
const TILE_COUNT = 20;
const INITIAL_SPEED = 100;

interface Position {
  x: number;
  y: number;
}

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 15, y: 15 });
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [nextDirection, setNextDirection] = useState<Direction>('RIGHT');
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [highScore, setHighScore] = useState(0);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // Load high score from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('snakeHighScore');
    if (saved) setHighScore(parseInt(saved));
  }, []);

  // Generate random food position
  const generateFood = (currentSnake: Position[]): Position => {
    let newFood: Position = { x: 0, y: 0 };
    let isOnSnake = true;
    while (isOnSnake) {
      newFood = {
        x: Math.floor(Math.random() * TILE_COUNT),
        y: Math.floor(Math.random() * TILE_COUNT),
      };
      isOnSnake = currentSnake.some(
        (segment) => segment.x === newFood.x && segment.y === newFood.y
      );
    }
    return newFood;
  };

  // Handle keyboard input
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!gameStarted && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
        setGameStarted(true);
        setGameOver(false);
        setSnake([{ x: 10, y: 10 }]);
        setFood({ x: 15, y: 15 });
        setScore(0);
        setDirection('RIGHT');
        setNextDirection('RIGHT');
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (direction !== 'DOWN') setNextDirection('UP');
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (direction !== 'UP') setNextDirection('DOWN');
          e.preventDefault();
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (direction !== 'RIGHT') setNextDirection('LEFT');
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (direction !== 'LEFT') setNextDirection('RIGHT');
          e.preventDefault();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [direction, gameStarted]);

  // Game loop
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    gameLoopRef.current = setInterval(() => {
      setSnake((prevSnake) => {
        setDirection(nextDirection);
        const head = prevSnake[0];
        let newHead: Position;

        switch (nextDirection) {
          case 'UP':
            newHead = { x: head.x, y: (head.y - 1 + TILE_COUNT) % TILE_COUNT };
            break;
          case 'DOWN':
            newHead = { x: head.x, y: (head.y + 1) % TILE_COUNT };
            break;
          case 'LEFT':
            newHead = { x: (head.x - 1 + TILE_COUNT) % TILE_COUNT, y: head.y };
            break;
          case 'RIGHT':
            newHead = { x: (head.x + 1) % TILE_COUNT, y: head.y };
            break;
        }

        // Check self collision
        if (prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((prev) => {
            const newScore = prev + 10;
            if (newScore > highScore) {
              setHighScore(newScore);
              localStorage.setItem('snakeHighScore', newScore.toString());
            }
            return newScore;
          });
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    }, INITIAL_SPEED);

    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [gameStarted, gameOver, food, nextDirection, highScore]);

  // Draw game
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = '#16213e';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= TILE_COUNT; i++) {
      ctx.beginPath();
      ctx.moveTo(i * GRID_SIZE, 0);
      ctx.lineTo(i * GRID_SIZE, canvas.height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * GRID_SIZE);
      ctx.lineTo(canvas.width, i * GRID_SIZE);
      ctx.stroke();
    }

    // Draw snake
    snake.forEach((segment, index) => {
      if (index === 0) {
        // Head
        ctx.fillStyle = '#00ff00';
      } else {
        // Body
        ctx.fillStyle = '#00cc00';
      }
      ctx.fillRect(
        segment.x * GRID_SIZE + 1,
        segment.y * GRID_SIZE + 1,
        GRID_SIZE - 2,
        GRID_SIZE - 2
      );
    });

    // Draw food
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(
      food.x * GRID_SIZE + GRID_SIZE / 2,
      food.y * GRID_SIZE + GRID_SIZE / 2,
      GRID_SIZE / 2 - 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }, [snake, food]);

  const handleRestart = () => {
    setGameStarted(false);
    setGameOver(false);
    setSnake([{ x: 10, y: 10 }]);
    setFood({ x: 15, y: 15 });
    setScore(0);
    setDirection('RIGHT');
    setNextDirection('RIGHT');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-green-400 mb-2">🐍 Snake Game</h1>
          <p className="text-gray-300 text-sm">Use Arrow Keys or WASD to move</p>
        </div>

        <div className="flex justify-between items-center mb-4 px-4">
          <div className="text-white">
            <p className="text-sm text-gray-400">Score</p>
            <p className="text-2xl font-bold text-green-400">{score}</p>
          </div>
          <div className="text-white text-center">
            <p className="text-sm text-gray-400">High Score</p>
            <p className="text-2xl font-bold text-yellow-400">{highScore}</p>
          </div>
          <Button
            onClick={handleRestart}
            variant="outline"
            size="sm"
            className="border-green-400 text-green-400 hover:bg-green-400 hover:text-slate-900"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Restart
          </Button>
        </div>

        <div className="flex justify-center mb-6">
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            className="border-4 border-green-400 shadow-lg shadow-green-400/50 bg-slate-950"
          />
        </div>

        {!gameStarted && !gameOver && (
          <div className="text-center">
            <p className="text-white text-lg mb-2">Press any arrow key or WASD to start</p>
          </div>
        )}

        {gameOver && (
          <div className="bg-red-900/30 border-2 border-red-500 rounded-lg p-6 text-center">
            <h2 className="text-2xl font-bold text-red-400 mb-2">Game Over!</h2>
            <p className="text-white mb-2">Final Score: <span className="text-green-400 font-bold">{score}</span></p>
            {score === highScore && score > 0 && (
              <p className="text-yellow-400 mb-4">🎉 New High Score! 🎉</p>
            )}
            <Button
              onClick={handleRestart}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              Play Again
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
