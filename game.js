const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const resultsEl = document.getElementById('results');

// ============== CONFIG ==============
const GRAVITY = 600;
const BOUNCE = 0.6;
const MARBLE_RADIUS = 10;
const PIN_RADIUS = 5;
const TOTAL_MARBLES = 10;
const TARGET_SCORE = 500;

// ============== GAME STATE ==============
let marbles = [];
let pins = [];
let slots = [];
let score = 0;
let marblesLeft = TOTAL_MARBLES;
let marblesInPlay = 0;
let gameOver = false;
let dropTimer = 0;
let autoDrop = false;

// ============== SLOT VALUES ==============
const SLOT_VALUES = [100, 50, 20, 10, 5, 10, 20, 50, 100];
const SLOT_COLORS = ['#ffd700', '#ffa500', '#ff6347', '#ff4500', '#ff0000', '#ff4500', '#ff6347', '#ffa500', '#ffd700'];

// ============== SETUP ==============
function setupPins() {
    pins = [];
    const startY = 120;
    const endY = 550;
    const rows = 12;
    const rowHeight = (endY - startY) / rows;
    
    for (let row = 0; row < rows; row++) {
        const y = startY + row * rowHeight;
        const pinsInRow = row % 2 === 0 ? 9 : 8;
        const offsetX = row % 2 === 0 ? 0 : (canvas.width / 9) / 2;
        
        for (let i = 0; i < pinsInRow; i++) {
            const x = offsetX + 33 + i * (canvas.width / 9);
            pins.push({ x, y, radius: PIN_RADIUS });
        }
    }
}

function setupSlots() {
    slots = [];
    const slotWidth = canvas.width / SLOT_VALUES.length;
    
    SLOT_VALUES.forEach((value, i) => {
        slots.push({
            x: i * slotWidth,
            y: 600,
            width: slotWidth,
            height: 200,
            value: value,
            color: SLOT_COLORS[i],
            hitCount: 0,
            flashTimer: 0
        });
    });
}

function dropMarble() {
    if (marblesLeft <= 0 || gameOver) return;
    
    const x = canvas.width / 2 + (Math.random() - 0.5) * 60;
    
    marbles.push({
        x: x,
        y: 30,
        vx: (Math.random() - 0.5) * 20,
        vy: 0,
        radius: MARBLE_RADIUS,
        active: true
    });
    
    marblesLeft--;
    marblesInPlay++;
    updateUI();
}


// ============== PHYSICS ==============
function updatePhysics(dt) {
    marbles.forEach(marble => {
        if (!marble.active) return;
        
        marble.vy += GRAVITY * dt;
        marble.x += marble.vx * dt;
        marble.y += marble.vy * dt;
        
        // Wall collisions
        if (marble.x - marble.radius < 0) {
            marble.x = marble.radius;
            marble.vx = Math.abs(marble.vx) * BOUNCE;
        }
        if (marble.x + marble.radius > canvas.width) {
            marble.x = canvas.width - marble.radius;
            marble.vx = -Math.abs(marble.vx) * BOUNCE;
        }
        
        // Pin collisions
        pins.forEach(pin => {
            const dx = marble.x - pin.x;
            const dy = marble.y - pin.y;
            const dist = Math.hypot(dx, dy);
            const minDist = marble.radius + pin.radius;
            
            if (dist < minDist && dist > 0) {
                const overlap = minDist - dist;
                const nx = dx / dist;
                const ny = dy / dist;
                marble.x += nx * overlap;
                marble.y += ny * overlap;
                
                const speed = Math.hypot(marble.vx, marble.vy);
                const randomAngle = (Math.random() - 0.5) * 0.8;
                marble.vx = nx * speed * BOUNCE + randomAngle * 100;
                marble.vy = ny * speed * BOUNCE;
                
                if (marble.vy < 50) marble.vy = 50;
            }
        });
        
        // Check slot landing
        if (marble.y > 620) {
            slots.forEach(slot => {
                if (marble.x >= slot.x && marble.x < slot.x + slot.width) {
                    score += slot.value;
                    slot.hitCount++;
                    slot.flashTimer = 0.3;
                    marble.active = false;
                    marblesInPlay--;
                    updateUI();
                    checkWin();
                }
            });
        }
        
        if (marble.y > canvas.height + 50) {
            marble.active = false;
            marblesInPlay--;
        }
    });
    
    marbles = marbles.filter(m => m.active);
    
    slots.forEach(slot => {
        if (slot.flashTimer > 0) slot.flashTimer -= dt;
    });
    
    if (autoDrop && marblesLeft > 0) {
        dropTimer -= dt;
        if (dropTimer <= 0) {
            dropMarble();
            dropTimer = 0.5;
        }
    }
}

function checkWin() {
    if (score >= TARGET_SCORE) {
        gameOver = true;
        autoDrop = false;
        showResult('🎉 YOU WIN! 🎉', `Score: ${score}`);
    } else if (marblesLeft === 0 && marblesInPlay === 0) {
        gameOver = true;
        showResult('Game Over', `Score: ${score} / ${TARGET_SCORE}`);
    }
}


// ============== RENDERING ==============
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw slots
    slots.forEach(slot => {
        const flash = slot.flashTimer > 0 ? 0.5 : 0;
        ctx.fillStyle = slot.flashTimer > 0 ? '#fff' : slot.color;
        ctx.globalAlpha = 0.3 + flash;
        ctx.fillRect(slot.x, slot.y, slot.width, slot.height);
        ctx.globalAlpha = 1;
        
        ctx.strokeStyle = slot.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(slot.x, slot.y, slot.width, slot.height);
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(slot.value, slot.x + slot.width / 2, slot.y + 40);
        
        ctx.font = '12px Arial';
        ctx.fillStyle = '#aaa';
        ctx.fillText('x' + slot.hitCount, slot.x + slot.width / 2, slot.y + 60);
    });
    
    // Slot dividers
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 3;
    for (let i = 0; i <= slots.length; i++) {
        const x = i * (canvas.width / slots.length);
        ctx.beginPath();
        ctx.moveTo(x, 580);
        ctx.lineTo(x, 800);
        ctx.stroke();
    }
    
    // Draw pins
    pins.forEach(pin => {
        ctx.beginPath();
        ctx.arc(pin.x, pin.y, pin.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#888';
        ctx.fill();
        ctx.strokeStyle = '#aaa';
        ctx.lineWidth = 1;
        ctx.stroke();
    });
    
    // Draw marbles
    marbles.forEach(marble => {
        if (!marble.active) return;
        
        ctx.beginPath();
        ctx.arc(marble.x + 2, marble.y + 2, marble.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(marble.x, marble.y, marble.radius, 0, Math.PI * 2);
        const gradient = ctx.createRadialGradient(
            marble.x - 3, marble.y - 3, 0,
            marble.x, marble.y, marble.radius
        );
        gradient.addColorStop(0, '#88ccff');
        gradient.addColorStop(1, '#4488ff');
        ctx.fillStyle = gradient;
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(marble.x - 3, marble.y - 3, 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fill();
    });
    
    // Drop zone
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(canvas.width / 2 - 50, 0, 100, 60);
    ctx.strokeStyle = '#4a9';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(canvas.width / 2 - 50, 0, 100, 60);
    ctx.setLineDash([]);
    
    ctx.fillStyle = '#4a9';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('CLICK TO DROP', canvas.width / 2, 40);
    
    // Marble count
    for (let i = 0; i < TOTAL_MARBLES; i++) {
        ctx.beginPath();
        ctx.arc(20 + i * 22, 85, 8, 0, Math.PI * 2);
        ctx.fillStyle = i < marblesLeft ? '#4488ff' : '#333';
        ctx.fill();
        ctx.strokeStyle = '#666';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}


// ============== UI ==============
function updateUI() {
    resultsEl.innerHTML = 
        '<li style="font-size: 24px; color: ' + (score >= TARGET_SCORE ? '#4f4' : '#fff') + '">Score: ' + score + '</li>' +
        '<li style="color: #aaa">Target: ' + TARGET_SCORE + '</li>' +
        '<li style="color: #4af">Marbles: ' + marblesLeft + '</li>';
}

function showResult(title, subtitle) {
    resultsEl.innerHTML = 
        '<li style="font-size: 24px; color: #ffd700">' + title + '</li>' +
        '<li style="color: #fff">' + subtitle + '</li>';
}

// ============== CONTROLS ==============
startBtn.addEventListener('click', function() {
    if (gameOver) {
        resetGame();
    }
    autoDrop = !autoDrop;
    startBtn.textContent = autoDrop ? 'Stop' : 'Auto Drop';
});

resetBtn.addEventListener('click', resetGame);

canvas.addEventListener('click', function(e) {
    if (gameOver) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (y < 60 && x > canvas.width / 2 - 50 && x < canvas.width / 2 + 50) {
        dropMarble();
    }
});

function resetGame() {
    marbles = [];
    score = 0;
    marblesLeft = TOTAL_MARBLES;
    marblesInPlay = 0;
    gameOver = false;
    autoDrop = false;
    dropTimer = 0;
    
    slots.forEach(function(slot) {
        slot.hitCount = 0;
        slot.flashTimer = 0;
    });
    
    startBtn.textContent = 'Auto Drop';
    updateUI();
}

// ============== GAME LOOP ==============
let lastTime = 0;

function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;
    
    updatePhysics(dt);
    draw();
    
    requestAnimationFrame(gameLoop);
}

// ============== INIT ==============
setupPins();
setupSlots();
updateUI();
requestAnimationFrame(gameLoop);
