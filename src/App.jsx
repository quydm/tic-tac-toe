import { useState, useEffect, useCallback } from "react";
import "./index.css";

const SIZE_OPTIONS = [19, 20, 30, 40, 50];
const MIN_SIZE = 19;
const WIN_COUNT = 5;

// ─── Win checker: exactly 5 in a row (no 6+) ───────────────────────────────
function checkWinner(board, size, lastRow, lastCol, player) {
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (const [dr, dc] of directions) {
    let cells = [[lastRow, lastCol]];
    // extend forward
    let r = lastRow + dr,
      c = lastCol + dc;
    while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === player) {
      cells.push([r, c]);
      r += dr;
      c += dc;
    }
    // extend backward
    r = lastRow - dr;
    c = lastCol - dc;
    while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === player) {
      cells.unshift([r, c]);
      r -= dr;
      c -= dc;
    }
    if (cells.length === WIN_COUNT) {
      // ensure exactly 5: check that neighbors beyond are NOT the same player
      const [fr, fc] = cells[0];
      const [lr, lc] = cells[cells.length - 1];
      const beforeR = fr - dr,
        beforeC = fc - dc;
      const afterR = lr + dr,
        afterC = lc + dc;
      const noBefore =
        beforeR < 0 ||
        beforeR >= size ||
        beforeC < 0 ||
        beforeC >= size ||
        board[beforeR][beforeC] !== player;
      const noAfter =
        afterR < 0 ||
        afterR >= size ||
        afterC < 0 ||
        afterC >= size ||
        board[afterR][afterC] !== player;
      if (noBefore && noAfter) return cells;
    }
  }
  return null;
}

// ─── Board component ────────────────────────────────────────────────────────
function Board({ size, board, winCells, onCellClick, gameOver }) {
  const cellPx = Math.max(
    24,
    Math.floor(
      Math.min(window.innerWidth - 20, window.innerHeight - 120) / size,
    ),
  );

  const winSet = new Set((winCells || []).map(([r, c]) => `${r},${c}`));

  return (
    <div className="board-wrapper">
      <div
        className="board"
        style={{
          gridTemplateColumns: `repeat(${size}, ${cellPx}px)`,
          gridTemplateRows: `repeat(${size}, ${cellPx}px)`,
        }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const key = `${r},${c}`;
            const isWin = winSet.has(key);
            return (
              <div
                key={key}
                className={`cell${cell ? " filled" : ""}${isWin ? " win-cell" : ""}${gameOver ? " game-over" : ""}`}
                style={{ width: cellPx, height: cellPx }}
                onClick={() => onCellClick(r, c)}
              >
                {cell && (
                  <span
                    className={`mark mark-${cell.toLowerCase()}`}
                    style={{ fontSize: Math.floor(cellPx * 0.72) }}
                  >
                    {cell}
                  </span>
                )}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}

// ─── App ────────────────────────────────────────────────────────────────────
export default function App() {
  // Lưu lựa chọn size ở state (không dùng localStorage vì sandbox; reset khi refresh là đúng hành vi)
  const [selectedSize, setSelectedSize] = useState(MIN_SIZE);
  const [gameSize, setGameSize] = useState(null); // null = start screen
  const [board, setBoard] = useState([]);
  const [currentPlayer, setCurrentPlayer] = useState("O"); // O đi đầu
  const [winCells, setWinCells] = useState(null);
  const [isDraw, setIsDraw] = useState(false);
  const [moveCount, setMoveCount] = useState(0);
  const [lastSize, setLastSize] = useState(MIN_SIZE); // nhớ lựa chọn trước

  const initBoard = useCallback((size) => {
    return Array.from({ length: size }, () => Array(size).fill(null));
  }, []);

  const startGame = () => {
    setGameSize(selectedSize);
    setLastSize(selectedSize);
    setBoard(initBoard(selectedSize));
    setCurrentPlayer("O");
    setWinCells(null);
    setIsDraw(false);
    setMoveCount(0);
  };

  const replayGame = () => {
    // quay về start screen, đặt lại size về lựa chọn lần trước
    setSelectedSize(lastSize);
    setGameSize(null);
  };

  const handleCellClick = (r, c) => {
    if (board[r][c] || winCells || isDraw) return;

    const newBoard = board.map((row) => [...row]);
    newBoard[r][c] = currentPlayer;
    const newMoveCount = moveCount + 1;

    const winResult = checkWinner(newBoard, gameSize, r, c, currentPlayer);
    if (winResult) {
      setBoard(newBoard);
      setWinCells(winResult);
      setMoveCount(newMoveCount);
      return;
    }

    if (newMoveCount === gameSize * gameSize) {
      setBoard(newBoard);
      setIsDraw(true);
      setMoveCount(newMoveCount);
      return;
    }

    setBoard(newBoard);
    setCurrentPlayer(currentPlayer === "O" ? "X" : "O");
    setMoveCount(newMoveCount);
  };

  // ── Render start screen ──
  if (gameSize === null) {
    return (
      <div className="start-screen">
        <h1>Tic-Tac-Toe</h1>
        <div className="start-card">
          <label htmlFor="size-select">Chọn kích thước bàn cờ</label>
          <select
            id="size-select"
            className="size-select"
            value={selectedSize}
            onChange={(e) => setSelectedSize(Number(e.target.value))}
          >
            {SIZE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s} × {s}
              </option>
            ))}
          </select>
          <button className="btn-start" onClick={startGame}>
            Bắt đầu
          </button>
        </div>
      </div>
    );
  }

  // ── Status text ──
  let statusText = "";
  let statusClass = "";
  if (winCells) {
    const winner = board[winCells[0][0]][winCells[0][1]];
    statusText = `🎉 ${winner} đã thắng!`;
    statusClass = winner === "X" ? "winner-x" : "winner-o";
  } else if (isDraw) {
    statusText = "🤝 Ván đấu hòa";
    statusClass = "draw";
  } else {
    statusText = `Lượt đi tiếp theo: ${currentPlayer}`;
    statusClass = currentPlayer === "X" ? "next-x" : "next-o";
  }

  // ── Render game screen ──
  return (
    <div className="game-screen">
      <div className="game-header">
        <h2>Tic-Tac-Toe</h2>
        <button className="btn-replay" onClick={replayGame}>
          Chơi lại
        </button>
      </div>
      <div className={`status-bar ${statusClass}`}>{statusText}</div>
      <Board
        size={gameSize}
        board={board}
        winCells={winCells}
        onCellClick={handleCellClick}
        gameOver={!!(winCells || isDraw)}
      />
    </div>
  );
}
