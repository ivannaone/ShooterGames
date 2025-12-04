// Game Shooter 2D dengan HTML5 Canvas dan JavaScript
// Inisialisasi variabel global
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('scoreValue');
const enemiesDestroyedElement = document.getElementById('enemiesDestroyed');
const livesContainer = document.getElementById('livesContainer');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreElement = document.getElementById('finalScore');
const restartButton = document.getElementById('restartButton');

// Konfigurasi game
const config = {
    playerSpeed: 5,
    bulletSpeed: 10,
    enemySpeed: 1.5,
    enemySpawnRate: 60, // frame antara spawn musuh
    maxEnemies: 15,
    playerSize: 20,
    bulletSize: 5,
    enemySize: 25,
    particleCount: 15,
    maxLives: 5
};

// State game
let gameState = {
    score: 0,
    enemiesDestroyed: 0,
    lives: config.maxLives,
    gameOver: false,
    lastEnemySpawn: 0,
    keysPressed: {},
    audioContext: null,
    isAudioInitialized: false
};

// Objek game
const player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    width: config.playerSize,
    height: config.playerSize,
    color: '#4fc3f7'
};

let bullets = [];
let enemies = [];
let particles = [];

// Inisialisasi game
function init() {
    // Reset state game
    gameState.score = 0;
    gameState.enemiesDestroyed = 0;
    gameState.lives = config.maxLives;
    gameState.gameOver = false;
    gameState.lastEnemySpawn = 0;
    gameState.keysPressed = {};
    
    // Reset objek game
    bullets = [];
    enemies = [];
    particles = [];
    
    // Reset posisi pemain
    player.x = canvas.width / 2;
    player.y = canvas.height / 2;
    
    // Update UI
    updateUI();
    
    // Sembunyikan layar game over
    gameOverScreen.style.display = 'none';
    
    // Inisialisasi audio jika belum
    initAudio();
    
    // Mulai game loop
    requestAnimationFrame(gameLoop);
}

// Inisialisasi audio
function initAudio() {
    if (!gameState.audioContext) {
        gameState.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    gameState.isAudioInitialized = true;
}

// Fungsi untuk memainkan suara
function playSound(frequency, duration, type = 'sine') {
    if (!gameState.isAudioInitialized) return;
    
    try {
        const oscillator = gameState.audioContext.createOscillator();
        const gainNode = gameState.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(gameState.audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        // Atur volume (gain)
        gainNode.gain.setValueAtTime(0.1, gameState.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, gameState.audioContext.currentTime + duration);
        
        oscillator.start(gameState.audioContext.currentTime);
        oscillator.stop(gameState.audioContext.currentTime + duration);
    } catch (e) {
        console.log("Audio error:", e);
    }
}

// Buat nyawa di UI
function createLivesUI() {
    livesContainer.innerHTML = '';
    for (let i = 0; i < gameState.lives; i++) {
        const life = document.createElement('div');
        life.className = 'life';
        livesContainer.appendChild(life);
    }
}

// Update UI
function updateUI() {
    scoreElement.textContent = gameState.score;
    enemiesDestroyedElement.textContent = gameState.enemiesDestroyed;
    createLivesUI();
}

// Gambar pemain
function drawPlayer() {
    ctx.save();
    
    // Badan pesawat
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - player.height/2);
    ctx.lineTo(player.x - player.width/2, player.y + player.height/2);
    ctx.lineTo(player.x + player.width/2, player.y + player.height/2);
    ctx.closePath();
    ctx.fill();
    
    // Efek cahaya di belakang pesawat
    const gradient = ctx.createRadialGradient(
        player.x, player.y + player.height/2, 0,
        player.x, player.y + player.height/2, player.width
    );
    gradient.addColorStop(0, 'rgba(79, 195, 247, 0.8)');
    gradient.addColorStop(1, 'rgba(79, 195, 247, 0)');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + player.height/2 + 3, player.width/1.5, player.height/3, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Detail pesawat
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(player.x - 3, player.y - 3, 6, 6);
    
    ctx.restore();
}

// Gambar peluru
function drawBullets() {
    bullets.forEach(bullet => {
        ctx.save();
        
        // Bulat peluru dengan gradien
        const gradient = ctx.createRadialGradient(
            bullet.x, bullet.y, 0,
            bullet.x, bullet.y, bullet.radius
        );
        gradient.addColorStop(0, '#ffff00');
        gradient.addColorStop(1, '#ff9900');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Efek cahaya peluru
        ctx.fillStyle = 'rgba(255, 255, 100, 0.3)';
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius + 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    });
}

// Gambar musuh
function drawEnemies() {
    enemies.forEach(enemy => {
        ctx.save();
        
        // Gambar musuh (segitiga terbalik)
        ctx.fillStyle = enemy.color;
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y + enemy.size/2);
        ctx.lineTo(enemy.x - enemy.size/2, enemy.y - enemy.size/2);
        ctx.lineTo(enemy.x + enemy.size/2, enemy.y - enemy.size/2);
        ctx.closePath();
        ctx.fill();
        
        // Mata musuh
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(enemy.x - enemy.size/4, enemy.y - enemy.size/6, enemy.size/8, 0, Math.PI * 2);
        ctx.arc(enemy.x + enemy.size/4, enemy.y - enemy.size/6, enemy.size/8, 0, Math.PI * 2);
        ctx.fill();
        
        // Pupil
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(enemy.x - enemy.size/4, enemy.y - enemy.size/6, enemy.size/12, 0, Math.PI * 2);
        ctx.arc(enemy.x + enemy.size/4, enemy.y - enemy.size/6, enemy.size/12, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    });
}

// Gambar partikel ledakan
function drawParticles() {
    particles.forEach(particle => {
        ctx.save();
        
        const alpha = particle.life / particle.maxLife;
        const size = particle.size * alpha;
        
        // Partikel dengan gradien
        const gradient = ctx.createRadialGradient(
            particle.x, particle.y, 0,
            particle.x, particle.y, size
        );
        gradient.addColorStop(0, particle.color);
        gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, size, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    });
}

// Update posisi pemain berdasarkan input
function updatePlayer() {
    if (gameState.keysPressed['ArrowUp'] || gameState.keysPressed['w'] || gameState.keysPressed['W']) {
        player.y -= config.playerSpeed;
    }
    if (gameState.keysPressed['ArrowDown'] || gameState.keysPressed['s'] || gameState.keysPressed['S']) {
        player.y += config.playerSpeed;
    }
    if (gameState.keysPressed['ArrowLeft'] || gameState.keysPressed['a'] || gameState.keysPressed['A']) {
        player.x -= config.playerSpeed;
    }
    if (gameState.keysPressed['ArrowRight'] || gameState.keysPressed['d'] || gameState.keysPressed['D']) {
        player.x += config.playerSpeed;
    }
    
    // Batasi pemain dalam canvas
    player.x = Math.max(player.width/2, Math.min(canvas.width - player.width/2, player.x));
    player.y = Math.max(player.height/2, Math.min(canvas.height - player.height/2, player.y));
}

// Update peluru
function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y -= bullets[i].speed;
        
        // Hapus peluru jika keluar dari layar
        if (bullets[i].y + bullets[i].radius < 0) {
            bullets.splice(i, 1);
        }
    }
}

// Update musuh
function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        
        // Hitung arah ke pemain
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Bergerak ke arah pemain
        if (distance > 0) {
            enemy.x += (dx / distance) * enemy.speed;
            enemy.y += (dy / distance) * enemy.speed;
        }
        
        // Cek tabrakan dengan pemain
        const playerDistance = Math.sqrt(
            Math.pow(player.x - enemy.x, 2) + Math.pow(player.y - enemy.y, 2)
        );
        
        if (playerDistance < (player.width/2 + enemy.size/2)) {
            // Pemain kena musuh
            enemies.splice(i, 1);
            gameState.lives--;
            updateUI();
            
            // Buat efek partikel
            createExplosion(enemy.x, enemy.y, '#ff4444');
            
            // Mainkan suara tabrakan
            playSound(150, 0.3, 'sawtooth');
            
            // Cek game over
            if (gameState.lives <= 0) {
                gameOver();
            }
        }
    }
}

// Spawn musuh baru
function spawnEnemy() {
    if (enemies.length >= config.maxEnemies) return;
    
    // Posisi spawn acak di sekitar tepi layar
    const side = Math.floor(Math.random() * 4); // 0: atas, 1: kanan, 2: bawah, 3: kiri
    let x, y;
    
    switch (side) {
        case 0: // atas
            x = Math.random() * canvas.width;
            y = -config.enemySize;
            break;
        case 1: // kanan
            x = canvas.width + config.enemySize;
            y = Math.random() * canvas.height;
            break;
        case 2: // bawah
            x = Math.random() * canvas.width;
            y = canvas.height + config.enemySize;
            break;
        case 3: // kiri
            x = -config.enemySize;
            y = Math.random() * canvas.height;
            break;
    }
    
    // Warna musuh acak
    const colors = ['#ff4444', '#ff7744', '#ffaa44', '#ff44aa', '#aa44ff'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    enemies.push({
        x,
        y,
        size: config.enemySize,
        speed: config.enemySpeed + Math.random() * 1.5,
        color: color
    });
}

// Update partikel
function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].x += particles[i].vx;
        particles[i].y += particles[i].vy;
        particles[i].life--;
        
        // Hapus partikel jika sudah mati
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }
}

// Cek tabrakan peluru dengan musuh
function checkCollisions() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        
        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            
            // Hitung jarak antara peluru dan musuh
            const dx = bullet.x - enemy.x;
            const dy = bullet.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // Cek tabrakan
            if (distance < bullet.radius + enemy.size/2) {
                // Hapus peluru dan musuh
                bullets.splice(i, 1);
                enemies.splice(j, 1);
                
                // Tambah skor
                gameState.score += 10;
                gameState.enemiesDestroyed++;
                updateUI();
                
                // Buat efek ledakan
                createExplosion(enemy.x, enemy.y, enemy.color);
                
                // Mainkan suara ledakan
                playSound(300, 0.5, 'square');
                
                break;
            }
        }
    }
}

// Buat efek ledakan partikel
function createExplosion(x, y, color) {
    for (let i = 0; i < config.particleCount; i++) {
        particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            size: Math.random() * 8 + 4,
            color: color,
            life: Math.random() * 30 + 20,
            maxLife: 50
        });
    }
}

// Tembak peluru
function shoot() {
    bullets.push({
        x: player.x,
        y: player.y - player.height/2,
        radius: config.bulletSize,
        speed: config.bulletSpeed
    });
    
    // Mainkan suara tembakan
    playSound(800, 0.1, 'sine');
}

// Game over
function gameOver() {
    gameState.gameOver = true;
    finalScoreElement.textContent = gameState.score;
    gameOverScreen.style.display = 'flex';
    
    // Mainkan suara game over
    playSound(200, 1.5, 'sawtooth');
}

// Game loop
function gameLoop(timestamp) {
    if (gameState.gameOver) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Background dengan efek bintang
    drawBackground();
    
    // Update objek game
    updatePlayer();
    updateBullets();
    updateEnemies();
    updateParticles();
    
    // Spawn musuh baru
    if (timestamp - gameState.lastEnemySpawn > config.enemySpawnRate * 16) {
        spawnEnemy();
        gameState.lastEnemySpawn = timestamp;
    }
    
    // Cek tabrakan
    checkCollisions();
    
    // Gambar semua objek
    drawParticles();
    drawEnemies();
    drawBullets();
    drawPlayer();
    
    // Lanjutkan game loop
    requestAnimationFrame(gameLoop);
}

// Gambar background dengan bintang
function drawBackground() {
    // Warna background gelap
    ctx.fillStyle = '#111133';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Gambar bintang-bintang
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 100; i++) {
        // Gunakan nilai tetap untuk bintang agar tidak berkedip
        const x = (i * 7.3) % canvas.width;
        const y = (i * 5.7) % canvas.height;
        const size = (i % 3) * 0.5 + 0.5;
        
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Event listeners untuk keyboard
window.addEventListener('keydown', (e) => {
    gameState.keysPressed[e.key] = true;
    
    // Tombol space untuk menembak
    if (e.code === 'Space' && !gameState.gameOver) {
        e.preventDefault(); // Mencegah scroll halaman
        shoot();
    }
    
    // Tombol R untuk restart saat game over
    if (e.key === 'r' || e.key === 'R') {
        if (gameState.gameOver) {
            init();
        }
    }
});

window.addEventListener('keyup', (e) => {
    gameState.keysPressed[e.key] = false;
});

// Tombol restart
restartButton.addEventListener('click', () => {
    init();
});

// Inisialisasi game saat pertama kali dimuat
window.addEventListener('load', () => {
    init();
    
    // Tampilkan instruksi kontrol
    console.log('Game Shooter Dimuat!');
    console.log('Kontrol: Gunakan W A S D atau arrow keys untuk bergerak, SPACE untuk menembak');
});