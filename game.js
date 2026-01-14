// Game Variables
let game;
let balloon;
let isInflated = false;
let isPumping = false;
let fillAmount = 0;
let maxFill = 100;
let score = 0;
let pumpInterval;
let currentBalloonColor = 0xFF5252; // Default red

// Balloon colors array (hex colors for Phaser)
const balloonColors = [
    0xFF5252, // Red
    0xFF4081, // Pink
    0xE040FB, // Purple
    0x7C4DFF, // Deep Purple
    0x536DFE, // Indigo
    0x448AFF, // Blue
    0x40C4FF, // Light Blue
    0x18FFFF, // Cyan
    0x64FFDA, // Teal
    0x69F0AE, // Green
    0xB2FF59, // Light Green
    0xEEFF41, // Lime
    0xFFFF00, // Yellow
    0xFFD740, // Amber
    0xFFAB40, // Orange
    0xFF6E40  // Deep Orange
];

// DOM Elements
const pumpBtn = document.getElementById('pumpBtn');
const fillBar = document.getElementById('fillBar');
const scoreElement = document.getElementById('score');
const instructionElement = document.getElementById('instruction');

// Game Configuration
const config = {
    type: Phaser.AUTO,
    parent: 'game',
    width: 800,
    height: 600,
    backgroundColor: '#cce7ff',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

// Initialize Game
game = new Phaser.Game(config);

function preload() {
    console.log("Preloading game assets...");
    
    // Create multiple balloon textures with different colors
    createBalloonTextures(this);
}

function createBalloonTextures(scene) {
    // Create a base balloon texture for each color
    balloonColors.forEach((color, index) => {
        const canvas = scene.textures.createCanvas(`balloon_${index}`, 100, 120);
        const ctx = canvas.getContext();
        
        // Convert hex color to RGB
        const r = (color >> 16) & 0xFF;
        const g = (color >> 8) & 0xFF;
        const b = color & 0xFF;
        
        // Create gradient for balloon
        const gradient = ctx.createRadialGradient(50, 50, 0, 50, 50, 50);
        gradient.addColorStop(0, `rgb(${Math.min(r + 50, 255)}, ${Math.min(g + 50, 255)}, ${Math.min(b + 50, 255)})`);
        gradient.addColorStop(1, `rgb(${r}, ${g}, ${b})`);
        
        // Draw balloon body with gradient
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(50, 50, 40, 50, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Add highlight (lighter version of the color)
        ctx.fillStyle = `rgba(${Math.min(r + 100, 255)}, ${Math.min(g + 100, 255)}, ${Math.min(b + 100, 255)}, 0.4)`;
        ctx.beginPath();
        ctx.ellipse(35, 35, 15, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Add secondary highlight
        ctx.fillStyle = `rgba(255, 255, 255, 0.2)`;
        ctx.beginPath();
        ctx.ellipse(30, 30, 8, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw string
        ctx.strokeStyle = '#666';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(50, 90);
        ctx.lineTo(50, 120);
        ctx.stroke();
        
        // Add string knot
        ctx.fillStyle = '#999';
        ctx.beginPath();
        ctx.arc(50, 90, 3, 0, Math.PI * 2);
        ctx.fill();
        
        canvas.refresh();
    });
    
    // Also create a default balloon for fallback
    const defaultCanvas = scene.textures.createCanvas('balloon', 100, 120);
    const defaultCtx = defaultCanvas.getContext();
    
    defaultCtx.fillStyle = '#FF5252';
    defaultCtx.beginPath();
    defaultCtx.ellipse(50, 50, 40, 50, 0, 0, Math.PI * 2);
    defaultCtx.fill();
    
    defaultCtx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    defaultCtx.beginPath();
    defaultCtx.ellipse(35, 35, 15, 20, 0, 0, Math.PI * 2);
    defaultCtx.fill();
    
    defaultCtx.strokeStyle = '#666';
    defaultCtx.lineWidth = 3;
    defaultCtx.beginPath();
    defaultCtx.moveTo(50, 90);
    defaultCtx.lineTo(50, 120);
    defaultCtx.stroke();
    
    defaultCanvas.refresh();
}

function create() {
    console.log("Creating game scene...");
    
    // Get random color for new balloon
    const randomColorIndex = Math.floor(Math.random() * balloonColors.length);
    currentBalloonColor = balloonColors[randomColorIndex];
    const balloonTexture = `balloon_${randomColorIndex}`;
    
    // Check if texture exists, otherwise use default
    const textureKey = this.textures.exists(balloonTexture) ? balloonTexture : 'balloon';
    
    // Create balloon with random color
    balloon = this.physics.add.sprite(400, 300, textureKey);
    balloon.setScale(0.6);
    balloon.setInteractive({ cursor: 'pointer' });
    balloon.setCollideWorldBounds(true);
    balloon.setBounce(1, 1);
    balloon.body.setVelocity(0, 0);
    
    // Add string graphics
    const string = this.add.graphics();
    string.lineStyle(3, 0x666666, 1);
    string.beginPath();
    string.moveTo(balloon.x, balloon.y + 40);
    string.lineTo(balloon.x, balloon.y + 70);
    string.strokePath();
    
    // Store reference to string
    this.balloonString = string;
    
    // Add glow effect to balloon
    this.tweens.add({
        targets: balloon,
        scale: 0.62,
        duration: 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
    });
    
    // Balloon click event
    balloon.on('pointerdown', () => {
        console.log("Balloon clicked, isInflated:", isInflated);
        if (isInflated) {
            burstBalloon(this);
        } else if (fillAmount > 0) {
            instructionElement.textContent = 'Keep pumping! Balloon is not full yet!';
            instructionElement.style.color = '#ff0000';
            
            // Pulse animation for feedback
            this.tweens.add({
                targets: balloon,
                scale: balloon.scale * 1.1,
                duration: 100,
                yoyo: true,
                repeat: 2
            });
            
            setTimeout(() => {
                instructionElement.textContent = 'Hold the pump button to inflate balloon!';
                instructionElement.style.color = '#333';
            }, 1500);
        } else {
            instructionElement.textContent = 'Press and hold the pump button first!';
            instructionElement.style.color = '#ff0000';
            
            // Shake balloon for feedback
            this.tweens.add({
                targets: balloon,
                x: balloon.x + 5,
                duration: 50,
                yoyo: true,
                repeat: 3
            });
            
            setTimeout(() => {
                instructionElement.textContent = 'Hold the pump button to inflate balloon!';
                instructionElement.style.color = '#333';
            }, 1500);
        }
    });
    
    // Setup pump button events
    setupPumpButton();
    
    // Add some decorative floating balloons in background
    createBackgroundBalloons(this);
    
    console.log("Game created! Balloon color:", currentBalloonColor.toString(16));
}

function createBackgroundBalloons(scene) {
    // Create 5 decorative balloons in background
    for (let i = 0; i < 5; i++) {
        const bgColorIndex = Math.floor(Math.random() * balloonColors.length);
        const bgTexture = `balloon_${bgColorIndex}`;
        const textureKey = scene.textures.exists(bgTexture) ? bgTexture : 'balloon';
        
        const bgBalloon = scene.add.sprite(
            Math.random() * 800,
            Math.random() * 600,
            textureKey
        );
        
        bgBalloon.setScale(0.2 + Math.random() * 0.2);
        bgBalloon.setAlpha(0.3);
        bgBalloon.setDepth(-1); // Behind main balloon
        
        // Float animation
        scene.tweens.add({
            targets: bgBalloon,
            y: bgBalloon.y - 50,
            duration: 3000 + Math.random() * 4000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
}

function update() {
    // Update balloon physics if inflated
    if (isInflated && balloon.body) {
        // Add random movement
        if (Math.random() < 0.02) {
            const force = 100;
            balloon.body.setVelocity(
                balloon.body.velocity.x + (Math.random() - 0.5) * force,
                balloon.body.velocity.y + (Math.random() - 0.5) * force
            );
            
            // Limit maximum speed
            const speed = Math.sqrt(balloon.body.velocity.x ** 2 + balloon.body.velocity.y ** 2);
            const maxSpeed = 200;
            if (speed > maxSpeed) {
                balloon.body.velocity.x = (balloon.body.velocity.x / speed) * maxSpeed;
                balloon.body.velocity.y = (balloon.body.velocity.y / speed) * maxSpeed;
            }
        }
        
        // Update string position
        if (this.balloonString) {
            this.balloonString.clear();
            this.balloonString.lineStyle(3, 0x666666, 1);
            this.balloonString.beginPath();
            this.balloonString.moveTo(balloon.x, balloon.y + 40);
            this.balloonString.lineTo(balloon.x, balloon.y + 70);
            this.balloonString.strokePath();
        }
    }
}

function setupPumpButton() {
    console.log("Setting up pump button events...");
    
    // Make sure pump button exists
    if (!pumpBtn) {
        console.error("Pump button not found!");
        return;
    }
    
    // Mouse events
    pumpBtn.addEventListener('mousedown', function(e) {
        console.log("Mouse DOWN on pump button");
        e.preventDefault();
        startPumping();
    });
    
    pumpBtn.addEventListener('mouseup', function(e) {
        console.log("Mouse UP on pump button");
        e.preventDefault();
        stopPumping();
    });
    
    pumpBtn.addEventListener('mouseleave', function(e) {
        console.log("Mouse LEAVE pump button");
        stopPumping();
    });
    
    // Touch events
    pumpBtn.addEventListener('touchstart', function(e) {
        console.log("Touch START on pump button");
        e.preventDefault();
        startPumping();
    });
    
    pumpBtn.addEventListener('touchend', function(e) {
        console.log("Touch END on pump button");
        e.preventDefault();
        stopPumping();
    });
    
    // Keyboard support (Space bar)
    document.addEventListener('keydown', function(e) {
        if (e.code === 'Space' && !isInflated) {
            e.preventDefault();
            startPumping();
        }
    });
    
    document.addEventListener('keyup', function(e) {
        if (e.code === 'Space') {
            e.preventDefault();
            stopPumping();
        }
    });
    
    console.log("Pump button events set up");
}

function startPumping() {
    console.log("START pumping function called, isInflated:", isInflated);
    if (!isInflated) {
        isPumping = true;
        pumpBtn.style.background = '#388E3C'; // Darker green
        pumpBtn.style.transform = 'scale(0.95)';
        pumpBtn.style.boxShadow = 'inset 0 4px 8px rgba(0,0,0,0.3)';
        
        instructionElement.textContent = 'Pumping air into balloon... Keep holding!';
        instructionElement.style.color = '#4CAF50';
        
        // Add pumping animation to balloon
        game.scene.scenes[0].tweens.add({
            targets: balloon,
            scale: balloon.scale * 1.05,
            duration: 200,
            yoyo: true,
            repeat: -1
        });
        
        // Clear any existing interval
        if (pumpInterval) {
            clearInterval(pumpInterval);
        }
        
        // Start pumping interval
        pumpInterval = setInterval(() => {
            if (isPumping && !isInflated) {
                fillAmount = Math.min(maxFill, fillAmount + 2);
                fillBar.style.width = `${fillAmount}%`;
                
                // Change fill bar color based on fill level
                if (fillAmount > 80) {
                    fillBar.style.background = '#FF4081'; // Pink
                } else if (fillAmount > 60) {
                    fillBar.style.background = '#FF9800'; // Orange
                } else if (fillAmount > 40) {
                    fillBar.style.background = '#FFEB3B'; // Yellow
                } else {
                    fillBar.style.background = '#4CAF50'; // Green
                }
                
                // Grow balloon
                const scale = 0.6 + (fillAmount / maxFill) * 0.8;
                balloon.setScale(scale);
                
                // Make balloon more transparent as it inflates (thinner rubber)
                const alpha = 1 - (fillAmount / maxFill) * 0.3;
                balloon.setAlpha(alpha);
                
                // Balloon shake when nearly full
                if (fillAmount > 90) {
                    balloon.x = 400 + Math.sin(Date.now() * 0.03) * 8;
                }
                
                // Check if fully inflated
                if (fillAmount >= maxFill) {
                    console.log('Balloon is fully inflated!');
                    releaseBalloon();
                }
            }
        }, 50);
    }
}

function stopPumping() {
    console.log("STOP pumping function called");
    isPumping = false;
    pumpBtn.style.background = '#4CAF50';
    pumpBtn.style.transform = 'scale(1)';
    pumpBtn.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
    
    // Stop pumping animation
    game.scene.scenes[0].tweens.killTweensOf(balloon);
    
    if (pumpInterval) {
        clearInterval(pumpInterval);
        pumpInterval = null;
    }
    
    if (!isInflated) {
        instructionElement.textContent = 'Hold the pump button to inflate balloon!';
        instructionElement.style.color = '#333';
        
        // Reset balloon alpha
        balloon.setAlpha(1);
    }
}

function releaseBalloon() {
    console.log("RELEASE balloon function called");
    isInflated = true;
    stopPumping();
    
    instructionElement.textContent = 'Balloon is flying! Click to burst!';
    instructionElement.style.color = '#FF5252';
    
    // Remove string when balloon flies
    if (game.scene.scenes[0].balloonString) {
        game.scene.scenes[0].balloonString.clear();
    }
    
    // Reset balloon alpha
    balloon.setAlpha(1);
    
    // Give balloon initial velocity
    const initialSpeed = 150;
    balloon.body.setVelocity(
        (Math.random() - 0.5) * initialSpeed,
        (Math.random() - 0.5) * initialSpeed - 50
    );
    
    // Make balloon more bouncy
    balloon.setBounce(1.2, 1.2);
    
    // Make balloon spin and float
    game.scene.scenes[0].tweens.add({
        targets: balloon,
        angle: 360,
        duration: 4000,
        repeat: -1,
        ease: 'Linear'
    });
    
    // Add floating up and down motion
    game.scene.scenes[0].tweens.add({
        targets: balloon,
        y: balloon.y - 20,
        duration: 2000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
    });
}

function burstBalloon(scene) {
    console.log("BURST balloon function called");
    
    // Update score
    score += 10;
    scoreElement.textContent = score;
    
    // Create colorful burst effect using the balloon's color
    createColorfulBurst(scene, balloon.x, balloon.y, currentBalloonColor);
    
    // Create burst text with score
    const burstText = scene.add.text(
        balloon.x,
        balloon.y - 50,
        `POP! +10`,
        {
            fontSize: '36px',
            fill: '#FFFFFF',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 6,
            backgroundColor: `#${currentBalloonColor.toString(16).padStart(6, '0')}`,
            padding: { x: 10, y: 5 }
        }
    ).setOrigin(0.5).setDepth(10);
    
    // Create burst circle effect
    const burstCircle = scene.add.graphics();
    burstCircle.fillStyle(currentBalloonColor, 0.6);
    burstCircle.fillCircle(balloon.x, balloon.y, 60);
    burstCircle.setDepth(5);
    
    // Animate burst circle
    scene.tweens.add({
        targets: burstCircle,
        scale: 2,
        alpha: 0,
        duration: 600,
        onComplete: () => burstCircle.destroy()
    });
    
    // Animate burst text
    scene.tweens.add({
        targets: burstText,
        y: burstText.y - 100,
        alpha: 0,
        duration: 1000,
        onComplete: () => burstText.destroy()
    });
    
    // Hide balloon
    balloon.setVisible(false);
    balloon.body.enable = false;
    
    // Reset after delay
    setTimeout(() => {
        resetBalloon();
    }, 1500);
}

function createColorfulBurst(scene, x, y, baseColor) {
    // Convert base color to RGB
    const r = (baseColor >> 16) & 0xFF;
    const g = (baseColor >> 8) & 0xFF;
    const b = baseColor & 0xFF;
    
    // Create variations of the base color
    const colorVariations = [
        baseColor, // Original
        Phaser.Display.Color.GetColor(Math.min(r + 50, 255), g, b), // Lighter red
        Phaser.Display.Color.GetColor(r, Math.min(g + 50, 255), b), // Lighter green
        Phaser.Display.Color.GetColor(r, g, Math.min(b + 50, 255)), // Lighter blue
        Phaser.Display.Color.GetColor(Math.min(r + 30, 255), Math.min(g + 30, 255), b) // Yellow-ish
    ];
    
    // Create 25 particles
    for (let i = 0; i < 25; i++) {
        const particle = scene.add.graphics();
        const color = colorVariations[Math.floor(Math.random() * colorVariations.length)];
        const size = 5 + Math.random() * 12;
        
        particle.fillStyle(color, 1);
        particle.fillCircle(0, 0, size);
        particle.x = x;
        particle.y = y;
        
        // Random velocity
        const speed = 80 + Math.random() * 120;
        const angle = Math.random() * Math.PI * 2;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        
        // Random rotation
        const rotation = Math.random() * Math.PI * 2;
        
        // Animate particle
        scene.tweens.add({
            targets: particle,
            x: particle.x + vx,
            y: particle.y + vy,
            rotation: rotation,
            scale: 0,
            alpha: 0,
            duration: 600 + Math.random() * 600,
            ease: 'Power2',
            onComplete: () => particle.destroy()
        });
    }
    
    // Create some star-shaped particles
    for (let i = 0; i < 10; i++) {
        const star = scene.add.graphics();
        star.fillStyle(0xFFFFFF, 1);
        star.fillCircle(0, 0, 3 + Math.random() * 5);
        star.x = x;
        star.y = y;
        
        const speed = 150 + Math.random() * 100;
        const angle = Math.random() * Math.PI * 2;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        
        scene.tweens.add({
            targets: star,
            x: star.x + vx,
            y: star.y + vy,
            alpha: 0,
            scale: 0,
            duration: 400 + Math.random() * 400,
            ease: 'Power2',
            onComplete: () => star.destroy()
        });
    }
}

function resetBalloon() {
    console.log("RESET balloon function called");
    
    const scene = game.scene.scenes[0];
    
    // Get new random color for next balloon
    const randomColorIndex = Math.floor(Math.random() * balloonColors.length);
    currentBalloonColor = balloonColors[randomColorIndex];
    const balloonTexture = `balloon_${randomColorIndex}`;
    const textureKey = scene.textures.exists(balloonTexture) ? balloonTexture : 'balloon';
    
    // Change balloon texture to new color
    balloon.setTexture(textureKey);
    balloon.setVisible(true);
    balloon.body.enable = true;
    balloon.setScale(0.6);
    balloon.setAlpha(1);
    balloon.x = 400;
    balloon.y = 300;
    balloon.setVelocity(0, 0);
    balloon.angle = 0;
    
    // Stop all tweens on balloon
    scene.tweens.killTweensOf(balloon);
    
    // Restart glow animation
    scene.tweens.add({
        targets: balloon,
        scale: 0.62,
        duration: 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
    });
    
    // Reset inflation state
    isInflated = false;
    isPumping = false;
    fillAmount = 0;
    fillBar.style.width = '0%';
    fillBar.style.background = '#4CAF50'; // Reset to green
    
    // Update instruction
    instructionElement.textContent = 'Hold the pump button to inflate balloon!';
    instructionElement.style.color = '#333';
    
    // Reset pump button
    pumpBtn.style.background = '#4CAF50';
    pumpBtn.style.transform = 'scale(1)';
    pumpBtn.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
    
    // Clear interval
    if (pumpInterval) {
        clearInterval(pumpInterval);
        pumpInterval = null;
    }
    
    // Re-add string
    if (scene.balloonString) {
        scene.balloonString.clear();
        scene.balloonString.lineStyle(3, 0x666666, 1);
        scene.balloonString.beginPath();
        scene.balloonString.moveTo(balloon.x, balloon.y + 40);
        scene.balloonString.lineTo(balloon.x, balloon.y + 70);
        scene.balloonString.strokePath();
    }
    
    console.log("New balloon color:", currentBalloonColor.toString(16));
}

console.log("Game script loaded successfully!");