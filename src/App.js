import React, { useState, useEffect } from 'react';
import './App.css';

const COLORS = ['red', 'blue', 'green', 'yellow'];
const ACTION_TYPES = ['skip', 'reverse', 'draw2'];
const AVATARS = ['😎', '👺', '👽', '🦁', '🤖', '💀', '🦊'];

function App() {
  const [gameMode, setGameMode] = useState(null);
  const [numPlayers, setNumPlayers] = useState(2);
  const [deck, setDeck] = useState([]);
  const [discardPile, setDiscardPile] = useState([]);
  const [hands, setHands] = useState([]);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [direction, setDirection] = useState(1);
  const [winner, setWinner] = useState(null);
  const [message, setMessage] = useState("");
  const [scaleFactor, setScaleFactor] = useState(1);
  
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [pendingCard, setPendingCard] = useState(null);

  const playSound = (type) => { };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 600) setScaleFactor(0.55);
      else if (window.innerWidth < 900) setScaleFactor(0.8);
      else setScaleFactor(1);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const createDeck = () => {
    let newDeck = [];
    COLORS.forEach(color => {
      newDeck.push({ id: Math.random(), color, value: '0', type: 'number' });
      for (let i = 1; i <= 9; i++) {
        newDeck.push({ id: Math.random(), color, value: i.toString(), type: 'number' });
        newDeck.push({ id: Math.random(), color, value: i.toString(), type: 'number' });
      }
      ACTION_TYPES.forEach(action => {
        newDeck.push({ id: Math.random(), color, value: action, type: 'action' });
        newDeck.push({ id: Math.random(), color, value: action, type: 'action' });
      });
    });
    for(let i=0; i<4; i++) {
      newDeck.push({ id: Math.random(), color: 'black', value: 'wild', type: 'wild' });
      newDeck.push({ id: Math.random(), color: 'black', value: 'wild4', type: 'wild' });
    }
    return shuffle(newDeck);
  };

  const shuffle = (array) => {
    return array.sort(() => Math.random() - 0.5);
  };

  const reshuffleDeck = (currentDiscard) => {
    if (currentDiscard.length <= 1) {
      showMessage("Kartu Habis!"); 
      return [];
    }
    const topCard = currentDiscard[currentDiscard.length - 1];
    const cardsToRecycle = currentDiscard.slice(0, currentDiscard.length - 1);
    const cleanedCards = cardsToRecycle.map(c => 
      (c.value === 'wild' || c.value === 'wild4') ? { ...c, color: 'black' } : c
    );
    const newDeck = shuffle(cleanedCards);
    setDiscardPile([topCard]); 
    setDeck(newDeck);
    showMessage("🔄 Mengocok Ulang!");
    return newDeck;
  };

  const startGame = (totalPlayers) => {
    setNumPlayers(totalPlayers);
    const d = createDeck();
    const newHands = Array(totalPlayers).fill().map(() => d.splice(0, 7));
    let firstCard = d.pop();
    while(firstCard.value === 'wild4') {
        d.unshift(firstCard); firstCard = d.pop(); 
    }
    setDeck(d);
    setHands(newHands);
    setDiscardPile([firstCard]);
    setCurrentPlayer(0);
    setDirection(1);
    setWinner(null);
    setGameMode('playing');
    showMessage("GAME START!");
  };

  const showMessage = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(""), 2000);
  };

  const nextTurn = (current, dir) => {
    let next = (current + dir) % numPlayers;
    if (next < 0) next += numPlayers;
    return next;
  };

  const handlePlayCard = (pIdx, cIdx) => {
    if (winner || (pIdx === 0 && isColorPickerOpen)) return; 
    const hand = [...hands[pIdx]];
    const card = hand[cIdx];
    const topCard = discardPile[discardPile.length - 1];

    const isColorMatch = card.color === topCard.color;
    const isValueMatch = card.value === topCard.value;
    const isWild = card.type === 'wild';

    if (isColorMatch || isValueMatch || isWild) {
      hand.splice(cIdx, 1);
      const newHands = [...hands];
      newHands[pIdx] = hand;
      setHands(newHands);

      if (isWild) {
        if (pIdx === 0) {
          setPendingCard(card); setIsColorPickerOpen(true); return; 
        } else {
          const colorsCount = { red:0, blue:0, green:0, yellow:0 };
          hand.forEach(c => { if(c.color !== 'black') colorsCount[c.color]++; });
          const bestColor = Object.keys(colorsCount).reduce((a, b) => colorsCount[a] > colorsCount[b] ? a : b);
          const playedCard = { ...card, color: bestColor, rotation: Math.random() * 90 - 45 };
          finishTurn(playedCard, pIdx, newHands);
          showMessage(`Bot ${pIdx} pilih ${bestColor}`);
          return;
        }
      }
      const playedCard = { ...card, rotation: Math.random() * 90 - 45 };
      finishTurn(playedCard, pIdx, newHands);
    } else {
      if (pIdx === 0) showMessage("❌ Kartu salah!");
    }
  };

  const handleColorSelect = (selectedColor) => {
    const playedCard = { ...pendingCard, color: selectedColor, rotation: Math.random() * 90 - 45 };
    setIsColorPickerOpen(false); setPendingCard(null);
    finishTurn(playedCard, 0, hands); 
  };

  const finishTurn = (card, pIdx, currentHands) => {
    setDiscardPile(prev => [...prev, card]);
    if (currentHands[pIdx].length === 0) {
      setWinner(pIdx === 0 ? "KAMU" : `BOT ${pIdx}`); return;
    }
    if (currentHands[pIdx].length === 1) {
      showMessage(pIdx === 0 ? "UNO!!" : `Bot ${pIdx}: UNO!!`);
      playSound('uno');
    }

    let next = nextTurn(pIdx, direction);
    let newDir = direction;

    if (card.value === 'skip') { showMessage("🚫 SKIP!"); next = nextTurn(next, direction); } 
    else if (card.value === 'reverse') {
      showMessage("⇄ REVERSE!"); newDir *= -1; setDirection(newDir);
      if (numPlayers === 2) next = nextTurn(pIdx, newDir); else next = nextTurn(pIdx, newDir);
    }
    else if (card.value === 'draw2') { showMessage("💥 +2 KARTU!"); executeDraw(next, 2, currentHands); next = nextTurn(next, direction); }
    else if (card.value === 'wild4') { showMessage("💣 WILD +4!"); executeDraw(next, 4, currentHands); next = nextTurn(next, direction); }

    setCurrentPlayer(next);
  };

  const executeDraw = (playerIndex, amount, currentHands) => {
    let currentDeck = [...deck];
    if (currentDeck.length < amount) currentDeck = reshuffleDeck([...discardPile]);
    
    const drawCount = Math.min(amount, currentDeck.length);
    if (drawCount === 0) return;

    const cardsToGive = currentDeck.slice(currentDeck.length - drawCount);
    const remainingDeck = currentDeck.slice(0, -drawCount);
    const newHands = [...currentHands];
    newHands[playerIndex] = [...newHands[playerIndex], ...cardsToGive];
    setDeck(remainingDeck);
    setHands(newHands);
  };

  const handleDrawClick = (pIdx) => {
    let currentDeck = [...deck];
    if (currentDeck.length === 0) {
      currentDeck = reshuffleDeck([...discardPile]);
      if (currentDeck.length === 0) return; 
    }
    const card = currentDeck.pop(); 
    const newHands = [...hands];
    newHands[pIdx].push(card);
    setDeck(currentDeck);
    setHands(newHands);
    setCurrentPlayer(nextTurn(pIdx, direction));
  };

  useEffect(() => {
    if (gameMode === 'playing' && !winner && currentPlayer !== 0) {
      const timer = setTimeout(() => {
        const hand = hands[currentPlayer];
        const topCard = discardPile[discardPile.length - 1];
        const idx = hand.findIndex(c => c.color === topCard.color || c.value === topCard.value || c.type === 'wild');
        if (idx !== -1) handlePlayCard(currentPlayer, idx); else handleDrawClick(currentPlayer);
      }, 1500 + Math.random() * 1000); 
      return () => clearTimeout(timer);
    }
  }, [currentPlayer, gameMode, winner]);

  const getPlayerPos = (index) => {
    if (index === 0) return {}; 
    let pos = { x: 0, y: 0 };
    switch (numPlayers) {
        case 2: if (index === 1) pos = { x: 0, y: -260 }; break;
        case 3: if (index===1) pos={x:-240, y:-180}; if(index===2) pos={x:240, y:-180}; break;
        case 4: if (index===1) pos={x:-320, y:-20}; if(index===2) pos={x:0, y:-260}; if(index===3) pos={x:320, y:-20}; break;
        case 5: if (index===1) pos={x:-320,y:0}; if(index===2) pos={x:-180,y:-240}; if(index===3) pos={x:180,y:-240}; if(index===4) pos={x:320,y:0}; break;
        case 6: if(index===1) pos={x:-340,y:40}; if(index===2) pos={x:-280,y:-180}; if(index===3) pos={x:0,y:-270}; if(index===4) pos={x:280,y:-180}; if(index===5) pos={x:340,y:40}; break;
        default: break;
    }
    return { transform: `translate(${pos.x * scaleFactor}px, ${pos.y * scaleFactor}px)` };
  };

  const getBotRotation = (pIdx) => {
    let r = 180;
    if (numPlayers===3 && pIdx===1) r=135; if (numPlayers===3 && pIdx===2) r=-135;
    if (numPlayers===4 && pIdx===1) r=90; if (numPlayers===4 && pIdx===3) r=-90;
    if (numPlayers===5 && pIdx===1) r=90; if (numPlayers===5 && pIdx===2) r=150; if (numPlayers===5 && pIdx===3) r=-150; if (numPlayers===5 && pIdx===4) r=-90;
    if (numPlayers===6 && pIdx===1) r=75; if (numPlayers===6 && pIdx===2) r=120; if (numPlayers===6 && pIdx===3) r=180; if (numPlayers===6 && pIdx===4) r=-120; if (numPlayers===6 && pIdx===5) r=-75;
    return r; 
  };

  const renderCard = (card, onClick=null, isThrown=false) => {
    let displayValue = card.value;
    if (card.value === 'wild') displayValue = '🌈';
    if (card.value === 'wild4') displayValue = '+4';
    if (card.value === 'skip') displayValue = '🚫';
    if (card.value === 'reverse') displayValue = '⇄';
    if (card.value === 'draw2') displayValue = '+2';
    const isWild = card.type === 'wild';
    return (
      <div key={card.id} className={`card ${isWild ? 'wild-gradient' : card.color} ${isThrown ? 'thrown-card' : ''}`} onClick={onClick} 
           style={{ '--rot': isThrown ? `${card.rotation}deg` : '0deg', border: isWild ? '3px solid white' : '' }}>
        <div className="card-inner" style={{ background: isWild ? 'rgba(255,255,255,0.2)' : 'white' }}><span className="card-value" style={{ color: isWild ? 'white' : '' }}>{displayValue}</span></div>
        <span style={{position:'absolute', top:4, left:4, fontSize:12, color:'white'}}>{displayValue}</span>
      </div>
    );
  };

  const renderBotHand = (hand, pIdx) => {
    const rotation = getBotRotation(pIdx);
    const displayHand = hand.slice(0, 7); 
    return (
      <div className="bot-cards-container" style={{ transform: `rotate(${rotation}deg) scale(${scaleFactor < 1 ? 0.7 : 1})` }}>
        {displayHand.map((_, i) => {
          const total = displayHand.length;
          const rot = (i - (total - 1) / 2) * 8; 
          const trX = (i - (total - 1) / 2) * 15; 
          return <div key={i} className="card-back" style={{ transform: `translateX(-50%) translateX(${trX}px) rotate(${rot}deg) translateY(${Math.abs(rot)*0.5}px)`, zIndex: i }}></div>
        })}
        {hand.length > 7 && <div style={{position:'absolute',bottom:'0',right:'-10px',background:'gold',borderRadius:'50%',width:20,height:20,zIndex:20, display:'flex',justifyContent:'center',alignItems:'center'}}>+{hand.length-7}</div>}
      </div>
    );
  };

  if (!gameMode) return (
    <div className="game-board">
      <div className="overlay">
        <h1 className="title">ISOH UNO MASTER</h1>
        <button className="btn btn-primary" onClick={() => startGame(2)}>⚔️ 1 vs 1</button>
        <div style={{marginTop:20, display:'flex', gap:10}}>
          {[3,4,5,6].map(n => <button key={n} className="btn btn-secondary" onClick={() => startGame(n)}>{n-1} Bot</button>)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="game-board">
      {message && <div className="message-toast">{message}</div>}
      {isColorPickerOpen && (
        <div className="color-picker-overlay">
          <h2 style={{color:'white', marginBottom:20}}>PILIH WARNA!</h2>
          <div className="color-options">
            <div className="color-btn c-red" onClick={() => handleColorSelect('red')}></div>
            <div className="color-btn c-blue" onClick={() => handleColorSelect('blue')}></div>
            <div className="color-btn c-green" onClick={() => handleColorSelect('green')}></div>
            <div className="color-btn c-yellow" onClick={() => handleColorSelect('yellow')}></div>
          </div>
        </div>
      )}
      {winner && (
        <div className="overlay">
          <h1 style={{fontSize: 60, color: winner==='KAMU'?'#2ecc71':'#ff4757'}}>{winner==='KAMU'?'🏆 MENANG!':'💀 KALAH!'}</h1>
          <button className="btn btn-primary" onClick={() => setGameMode(null)}>MAIN LAGI</button>
        </div>
      )}

      <div className="play-area">
        <div className="center-logo">UNO</div>
        
        {/* DECK 3D LOGIC (GESER KIRI JAUH) */}
        {deck.length > 0 ? (
          <div className="deck-pile" style={{transform: 'translate(-90px, -20px) rotate(-5deg)'}} onClick={() => currentPlayer===0 && handleDrawClick(0)}></div>
        ) : (
          <div style={{position:'absolute', width:60, height:90, border:'2px dashed rgba(255,255,255,0.3)', borderRadius:8, transform:'translate(-90px, -20px) rotate(-5deg)'}}></div>
        )}

        {/* DISCARD PILE (GESER KANAN JAUH) */}
        {discardPile.slice(-5).map((c, i) => (
           <div key={c.id} style={{position:'absolute', transform:'translate(90px, -20px)', zIndex:i}}>
             {renderCard(c, null, i === discardPile.slice(-5).length-1)}
           </div>
        ))}
        
        <div style={{position:'absolute', bottom: -40, background: discardPile[discardPile.length-1].color === 'black' ? 'white' : discardPile[discardPile.length-1].color, padding: '5px 20px', borderRadius: 20, color: discardPile[discardPile.length-1].color === 'yellow' ? 'black' : 'white', fontWeight: 'bold', boxShadow: '0 0 10px rgba(0,0,0,0.5)'}}>
            WARNA: {discardPile[discardPile.length-1].color.toUpperCase()}
        </div>
      </div>

      {hands.map((hand, i) => {
        if (i===0) return null;
        return (
          <div key={i} className={`player-seat ${currentPlayer===i?'active-turn':''}`} style={getPlayerPos(i)}>
            <div className="avatar">{AVATARS[i]}</div>
            <div className="player-name">{numPlayers===2?"LAWAN":`Bot ${i}`}</div>
            {renderBotHand(hand, i)}
          </div>
        )
      })}

      <div className={`my-hand-container ${currentPlayer===0?'active-turn':''}`}>
        {hands[0].map((card, i) => {
          const rot = (i - (hands[0].length-1)/2) * 5;
          return (
            <div key={card.id} className="my-card-wrapper" style={{transform: `rotate(${rot}deg) translateY(${Math.abs(rot)*2}px)`}} onClick={() => currentPlayer===0 && handlePlayCard(0, i)}>
               {renderCard(card)}
            </div>
          )
        })}
        <div style={{position:'absolute', bottom:'-50px', display:'flex', flexDirection:'column', alignItems:'center'}}>
           <div className="avatar">😎</div>
           <div className="player-name">KAMU</div>
        </div>
      </div>
    </div>
  );
}

export default App;