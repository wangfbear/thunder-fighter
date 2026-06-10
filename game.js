// 雷霆战机 - Thunder Fighter
// 游戏常量配置
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;

// 获取画布和上下文
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 游戏状态
let gameState = 'start'; // start, playing, gameover, levelCleared
let score = 0;
let lives = 3;
let level = 1;
let animationId = null;

// 玩家对象
const player = {
    x: CANVAS_WIDTH / 2 - 15,
    y: CANVAS_HEIGHT - 60,
    width: 30,
    height: 30,
    speed: 8,
    cooldown: 0,
    bulletCount: 2,      // 子弹数量
    hasMissile: false,   // 有没有导弹
    missileCooldown: 0,
    powerTimer: 0
};

// 数组存储所有子弹、敌机、爆炸效果、道具、粒子、导弹
let bullets = [];
let enemies = [];
let explosions = [];
let particles = [];
let powerUps = [];
let missiles = [];
let boss = null;

// 鼠标位置
let mouseX = player.x;
let mouseY = player.y;
let mouseMoving = false;

// 颜色定义
const COLORS = {
    player: '#00ffaa',
    playerBullet: '#00ffff',
    enemySmall: '#ff6666',
    enemyMedium: '#ffaa00',
    enemyLarge: '#ff00ff',
    boss: '#ff2222',
    powerBullet: '#ffdd00',
    powerMissile: '#00ff00',
    powerHealth: '#ff4444',
    background: '#000011',
    star: '#ffffff',
    levelText: '#00ff00'
};

// 道具类型
const POWER_TYPES = {
    BULLET: 0,    // 增加子弹数量
    MISSILE: 1,   // 获得导弹
    HEALTH: 2     // 恢复生命
};

// 生成背景星星
let stars = [];
function initStars() {
    stars = [];
    for (let i = 0; i < 100; i++) {
        stars.push({
            x: Math.random() * CANVAS_WIDTH,
            y: Math.random() * CANVAS_HEIGHT,
            size: Math.random() * 2,
            speed: Math.random() * 1 + 0.5 + (level * 0.1)
        });
    }
}

// 获取当前关卡 → 每 200 分升一级
function getCurrentLevel() {
    return Math.floor(score / 200) + 1;
}

// 是否是 Boss 关卡 → 每 3 关一个 Boss
function isBossLevel() {
    return level % 3 === 0;
}

// 碰撞检测
function collide(a, b) {
    return a.x < b.x + b.width &&
           a.x + a.width > b.x &&
           a.y < b.y + b.height &&
           a.y + a.height > b.y;
}

// 绘制玩家飞机（像素风格）
function drawPlayer() {
    ctx.fillStyle = COLORS.player;

    // 机身
    ctx.fillRect(player.x + 10, player.y, 10, 20);

    // 机翼
    ctx.fillRect(player.x + 5, player.y + 10, 5, 8);
    ctx.fillRect(player.x + 20, player.y + 10, 5, 8);

    // 机头
    ctx.fillRect(player.x + 12, player.y - 5, 6, 8);

    // 尾部引擎
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(player.x + 8, player.y + 20, 4, 5);
    ctx.fillRect(player.x + 18, player.y + 20, 4, 5);

    // 引擎发光效果
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(player.x + 9, player.y + 25, 2, 3);
    ctx.fillRect(player.x + 19, player.y + 25, 2, 3);

    // 子弹数量指示器
    for (let i = 0; i < Math.min(3, Math.floor((player.bulletCount - 2) / 2)); i++) {
        ctx.fillStyle = COLORS.powerBullet;
        ctx.fillRect(player.x + 5 + i * 5, player.y - 10, 3, 3);
    }

    // 导弹指示器
    if (player.hasMissile) {
        ctx.fillStyle = COLORS.powerMissile;
        ctx.fillRect(player.x + 20, player.y - 10, 3, 3);
    }
}

// 绘制子弹
function drawBullet(bullet) {
    if (bullet.type === 'wide') {
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(bullet.x, bullet.y, 6, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bullet.x + 2, bullet.y, 2, 6);
    } else if (bullet.type === 'laser') {
        ctx.fillStyle = '#ff00ff';
        ctx.fillRect(bullet.x, bullet.y, 8, 20);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bullet.x + 3, bullet.y, 2, 15);
    } else {
        ctx.fillStyle = COLORS.playerBullet;
        ctx.fillRect(bullet.x, bullet.y, 3, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bullet.x + 1, bullet.y, 1, 4);
    }
}

// 绘制导弹
function drawMissile(missile) {
    ctx.fillStyle = '#00cc00';
    ctx.fillRect(missile.x, missile.y, 6, 12);
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(missile.x + 1, missile.y + 8, 4, 4);
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(missile.x + 2, missile.y + 12, 2, 3);
}

// 绘制敌机（不同类型）
function drawEnemy(enemy) {
    if (enemy.isBoss) {
        drawBoss(enemy);
        return;
    }

    const { x, y, type } = enemy;

    switch(type) {
        case 1: // 小型敌机
            ctx.fillStyle = COLORS.enemySmall;
            ctx.fillRect(x + 5, y, 10, 15);
            ctx.fillRect(x, y + 5, 20, 8);
            break;
        case 2: // 中型敌机
            ctx.fillStyle = COLORS.enemyMedium;
            ctx.fillRect(x + 3, y, 24, 12);
            ctx.fillRect(x + 8, y + 12, 14, 10);
            ctx.fillRect(x, y + 8, 5, 8);
            ctx.fillRect(x + 25, y + 8, 5, 8);
            break;
        case 3: // 大型敌机
            ctx.fillStyle = COLORS.enemyLarge;
            ctx.fillRect(x, y, 40, 15);
            ctx.fillRect(x + 5, y + 15, 30, 12);
            ctx.fillRect(x + 10, y + 27, 20, 8);
            break;
    }

    // 血条
    if (enemy.hp > 1) {
        ctx.fillStyle = '#333333';
        ctx.fillRect(x, y - 8, enemy.width, 4);
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(x, y - 8, enemy.width * (enemy.hp / enemy.maxHp), 4);
    }
}

// 绘制 Boss
function drawBoss(boss) {
    const { x, y, hp, maxHp } = boss;

    // Boss 身体
    ctx.fillStyle = COLORS.boss;
    ctx.fillRect(x + 20, y, 60, 25);
    ctx.fillRect(x + 5, y + 20, 90, 25);
    ctx.fillRect(x + 25, y + 45, 50, 20);

    // 机翼
    ctx.fillRect(x, y + 15, 100, 8);

    // 炮台
    ctx.fillStyle = '#880000';
    ctx.fillRect(x + 15, y + 35, 15, 15);
    ctx.fillRect(x + 70, y + 35, 15, 15);

    // 血条背景
    ctx.fillStyle = '#333333';
    ctx.fillRect(x + 10, y - 15, 80, 8);
    // 血条
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(x + 10, y - 15, 80 * (hp / maxHp), 8);

    // Boss 血条文字
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px monospace';
    ctx.fillText(`BOSS HP: ${hp}/${maxHp}`, x + 10, y - 20);
}

// 绘制掉落道具
function drawPowerUp(powerUp) {
    switch(powerUp.type) {
        case POWER_TYPES.BULLET:
            ctx.fillStyle = COLORS.powerBullet;
            break;
        case POWER_TYPES.MISSILE:
            ctx.fillStyle = COLORS.powerMissile;
            break;
        case POWER_TYPES.HEALTH:
            ctx.fillStyle = COLORS.powerHealth;
            break;
    }
    ctx.fillRect(powerUp.x, powerUp.y, 15, 15);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(powerUp.x + 3, powerUp.y + 3, 9, 9);

    // 图标
    switch(powerUp.type) {
        case POWER_TYPES.BULLET:
            ctx.fillStyle = '#000000';
            ctx.fillRect(powerUp.x + 5, powerUp.y + 5, 2, 5);
            ctx.fillRect(powerUp.x + 8, powerUp.y + 5, 2, 5);
            break;
        case POWER_TYPES.MISSILE:
            ctx.fillStyle = '#000000';
            ctx.fillRect(powerUp.x + 6, powerUp.y + 4, 3, 7);
            break;
        case POWER_TYPES.HEALTH:
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(powerUp.x + 5, powerUp.y + 6, 5, 3);
            ctx.fillRect(powerUp.x + 6, powerUp.y + 4, 3, 7);
            break;
    }
}

// 绘制爆炸效果
function drawExplosion(explosion) {
    ctx.save();
    ctx.globalAlpha = explosion.life / 20;

    for (let i = 0; i < explosion.pieces.length; i++) {
        const p = explosion.pieces[i];
        ctx.fillStyle = `hsl(${p.hue}, 100%, 50%)`;
        ctx.fillRect(
            explosion.x + p.x,
            explosion.y + p.y,
            p.size,
            p.size
        );
    }

    ctx.restore();
}

// 绘制背景星星
function drawStars() {
    ctx.fillStyle = COLORS.star;
    stars.forEach(star => {
        ctx.fillRect(star.x, star.y, star.size, star.size);
    });
}

// 绘制粒子效果（子弹尾迹）
function drawParticles() {
    particles.forEach(particle => {
        ctx.globalAlpha = particle.life / particle.maxLife;
        ctx.fillStyle = particle.color;
        ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
        ctx.globalAlpha = 1;
    });
}

// 绘制关卡提示
function drawLevelText() {
    if (gameState === 'levelCleared') {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = COLORS.levelText;
        ctx.font = 'bold 36px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`第 ${level} 关`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
        if (isBossLevel()) {
            ctx.fillStyle = '#ff0000';
            ctx.font = 'bold 24px monospace';
            ctx.fillText('BOSS 关卡', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);
        }
        ctx.fillStyle = '#ffffff';
        ctx.font = '16px monospace';
        ctx.fillText('点击任意位置继续', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);
        ctx.restore();
    }
}

// 创建爆炸
function createExplosion(x, y, size, hueStart = 10) {
    const pieces = [];
    const count = size * 3;

    for (let i = 0; i < count; i++) {
        pieces.push({
            x: (Math.random() - 0.5) * size,
            y: (Math.random() - 0.5) * size,
            size: Math.random() * 4 + 2,
            hue: Math.random() * 60 + hueStart
        });
    }

    explosions.push({
        x,
        y,
        size,
        life: 20,
        pieces
    });
}

// 创建粒子
function createParticle(x, y, color) {
    particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 2,
        vy: Math.random() * 2 + 1,
        size: Math.random() * 2 + 1,
        color: color || '#ffffff',
        life: 10,
        maxLife: 10
    });
}

// 生成敌机
function spawnEnemy() {
    const weightedTypes = [];
    // 根据关卡调整敌人生成权重
    for (let i = 0; i < 4 + level; i++) weightedTypes.push(1);
    for (let i = 0; i < 2 + Math.floor(level / 2); i++) weightedTypes.push(2);
    for (let i = 0; i < Math.floor(level / 3); i++) weightedTypes.push(3);

    const type = weightedTypes[Math.floor(Math.random() * weightedTypes.length)];

    let width, height, hp;
    switch(type) {
        case 1:
            width = 20;
            height = 20;
            hp = 1;
            break;
        case 2:
            width = 30;
            height = 30;
            hp = 3 + Math.floor(level / 2);
            break;
        case 3:
            width = 40;
            height = 40;
            hp = 5 + level;
            break;
    }

    const x = Math.random() * (CANVAS_WIDTH - width);
    const y = -height;

    enemies.push({
        x,
        y,
        width,
        height,
        type,
        hp,
        maxHp: hp,
        speed: (Math.random() * 2 + (type * 0.5) + 1) * (1 + level * 0.05)
    });
}

// 生成 Boss
function spawnBoss() {
    boss = {
        x: CANVAS_WIDTH / 2 - 50,
        y: 30,
        width: 100,
        height: 65,
        hp: 20 + level * 8,
        maxHp: 20 + level * 8,
        speedX: 2 + level * 0.3,
        direction: 1,
        isBoss: true
    };
}

// 生成道具
function spawnPowerUp(x, y) {
    // 15% 概率掉落道具
    if (Math.random() < 0.15) {
        // 三种道具类型概率
        const roll = Math.random();
        let type;
        if (roll < 0.5) {
            type = POWER_TYPES.BULLET;   // 50% 子弹增加
        } else if (roll < 0.8) {
            type = POWER_TYPES.MISSILE;  // 30% 导弹
        } else {
            type = POWER_TYPES.HEALTH;   // 20% 生命恢复
        }

        powerUps.push({
            x: x - 7,
            y: y - 7,
            width: 15,
            height: 15,
            type: type,
            speed: 2
        });
    }
}

// 发射子弹 - 根据子弹数量发射
function shoot() {
    const baseSpeed = -10;

    if (player.bulletCount >= 2) {
        // 基础双发
        bullets.push({ x: player.x + 7, y: player.y, width: 3, height: 8, speed: baseSpeed, vx: -0.5, type: 'normal' });
        bullets.push({ x: player.x + 20, y: player.y, width: 3, height: 8, speed: baseSpeed, vx: 0.5, type: 'normal' });
        createParticle(player.x + 7, player.y + 10, COLORS.playerBullet);
        createParticle(player.x + 20, player.y + 10, COLORS.playerBullet);
    }

    if (player.bulletCount >= 4) {
        // 四发增加两侧
        bullets.push({ x: player.x + 2, y: player.y + 3, width: 3, height: 8, speed: baseSpeed, vx: -1.2, type: 'normal' });
        bullets.push({ x: player.x + 25, y: player.y + 3, width: 3, height: 8, speed: baseSpeed, vx: 1.2, type: 'normal' });
        createParticle(player.x + 2, player.y + 13, '#ffaa00');
        createParticle(player.x + 25, player.y + 13, '#ffaa00');
    }

    if (player.bulletCount >= 6) {
        // 六发增加更多散弹
        [-5, -2, 0, 2, 5].forEach(offset => {
            bullets.push({ x: player.x + 12 + offset, y: player.y - 2, width: 4, height: 10, speed: baseSpeed - 1, vx: offset * 0.15, type: 'wide' });
            createParticle(player.x + 12 + offset, player.y, '#ffaa00');
        });
    }

    // 发射导弹
    if (player.hasMissile && player.missileCooldown <= 0) {
        missiles.push({ x: player.x + 10, y: player.y, speed: -8 });
        missiles.push({ x: player.x + 14, y: player.y, speed: -8 });
        player.missileCooldown = 30; // 导弹冷却
        createParticle(player.x + 10, player.y + 5, '#00ff00');
        createParticle(player.x + 14, player.y + 5, '#00ff00');
    }

    if (player.hasMissile) {
        player.missileCooldown--;
    }
}

// 更新游戏逻辑
function update() {
    const prevLevel = level;
    level = getCurrentLevel();

    // 关卡升级检测
    if (level > prevLevel && gameState === 'playing') {
        gameState = 'levelCleared';
        // 如果是 Boss 关卡，停止刷小怪，生成 Boss
        if (isBossLevel()) {
            spawnBoss();
        }
        return;
    }

    if (gameState !== 'playing') return;

    // 更新背景星星滚动
    stars.forEach(star => {
        star.y += star.speed;
        if (star.y > CANVAS_HEIGHT) {
            star.y = 0;
            star.x = Math.random() * CANVAS_WIDTH;
        }
    });

    // 玩家移动（跟随鼠标）
    if (mouseMoving) {
        const targetX = mouseX - player.width / 2;
        const dx = targetX - player.x;
        player.x += dx * 0.2;

        // 边界限制
        if (player.x < 0) player.x = 0;
        if (player.x + player.width > CANVAS_WIDTH) player.x = CANVAS_WIDTH - player.width;
    }

    // 威力衰减计时
    if (player.powerTimer > 0) {
        player.powerTimer--;
        if (player.powerTimer <= 0 && player.bulletCount > 2) {
            player.bulletCount = Math.max(2, player.bulletCount - 2);
            player.powerTimer = 0;
        }
    }

    // 玩家射击冷却
    player.cooldown--;
    if (player.cooldown <= 0) {
        shoot();
        // 射速随子弹数量略微降低冷却
        player.cooldown = 12 - Math.min(6, player.bulletCount);
    }

    // 更新子弹
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        bullet.y += bullet.speed;
        if (bullet.vx) {
            bullet.x += bullet.vx;
        }
        if (bullet.y < -20) {
            bullets.splice(i, 1);
        }
    }

    // 更新导弹
    for (let i = missiles.length - 1; i >= 0; i--) {
        const missile = missiles[i];
        missile.y += missile.speed;
        if (missile.y < -20) {
            missiles.splice(i, 1);
        }
    }

    // 更新道具
    for (let i = powerUps.length - 1; i >= 0; i--) {
        powerUps[i].y += powerUps[i].speed;
        // 碰撞检测：玩家拾取
        if (collide(player, powerUps[i])) {
            switch(powerUps[i].type) {
                case POWER_TYPES.BULLET:
                    if (player.bulletCount < 6) {
                        player.bulletCount += 2;
                        player.powerTimer = 1200; // 20秒
                    } else {
                        // 满了加分数
                        score += 10;
                    }
                    break;
                case POWER_TYPES.MISSILE:
                    player.hasMissile = true;
                    break;
                case POWER_TYPES.HEALTH:
                    if (lives < 5) {
                        lives++;
                        document.getElementById('lives').textContent = '❤️ '.repeat(lives);
                    } else {
                        // 满了加分数
                        score += 20;
                    }
                    break;
            }
            // 拾取特效
            createExplosion(player.x + 15, player.y, 15, 60);
            powerUps.splice(i, 1);
            continue;
        }
        if (powerUps[i].y > CANVAS_HEIGHT) {
            powerUps.splice(i, 1);
        }
    }

    // 更新 Boss（Boss 关卡）
    if (boss) {
        boss.x += boss.speedX * boss.direction;
        if (boss.x <= 0 || boss.x + boss.width >= CANVAS_WIDTH) {
            boss.direction *= -1;
        }

        // Boss 和玩家碰撞
        if (collide(player, boss)) {
            createExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2, boss.width / 3);
            lives--;
            document.getElementById('lives').textContent = '❤️ '.repeat(lives);
            boss = null;
            if (lives <= 0) {
                gameOver();
                return;
            }
        }
    }

    // 生成普通敌怪（非 Boss 关卡才刷）
    if (!boss) {
        const baseSpawnRate = 60;
        const minSpawnRate = 15;
        const spawnRate = Math.max(minSpawnRate, baseSpawnRate - level * 2);
        if (Math.random() * spawnRate < 1) {
            spawnEnemy();
        }
    }

    // 更新普通敌机
    for (let i = enemies.length - 1; i >= 0; i--) {
        enemies[i].y += enemies[i].speed;

        // 飞出屏幕
        if (enemies[i].y > CANVAS_HEIGHT) {
            enemies.splice(i, 1);
            continue;
        }

        // 检测和玩家碰撞
        if (collide(player, enemies[i])) {
            createExplosion(
                enemies[i].x + enemies[i].width / 2,
                enemies[i].y + enemies[i].height / 2,
                enemies[i].width / 2
            );
            enemies.splice(i, 1);
            lives--;
            document.getElementById('lives').textContent = '❤️ '.repeat(lives);

            if (lives <= 0) {
                gameOver();
                return;
            }
            continue;
        }
    }

    // 检测导弹击中敌机
    let missileKilled = false;
    if (missiles.length > 0 && enemies.length > 0) {
        for (let mi = missiles.length - 1; mi >= 0; mi--) {
            const missile = missiles[mi];
            for (let ei = enemies.length - 1; ei >= 0; ei--) {
                const enemy = enemies[ei];
                if (collide(missile, enemy)) {
                    enemy.hp -= 2; // 导弹伤害更高
                    missiles.splice(mi, 1);
                    createParticle(missile.x, missile.y, '#00ff00');
                    createExplosion(missile.x, missile.y, 10, 60);

                    if (enemy.hp <= 0) {
                        // 计算得分
                        let points = 0;
                        switch(enemy.type) {
                            case 1: points = 10; break;
                            case 2: points = 20; break;
                            case 3: points = 50; break;
                        }
                        score += points * level;
                        spawnPowerUp(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
                        createExplosion(
                            enemy.x + enemy.width / 2,
                            enemy.y + enemy.height / 2,
                            enemy.width / 2
                        );
                        enemies.splice(ei, 1);
                        missileKilled = true;
                    }
                    break;
                }
            }
        }
    }

    // Boss 导弹检测
    if (boss && missiles.length > 0) {
        for (let mi = missiles.length - 1; mi >= 0; mi--) {
            const missile = missiles[mi];
            if (collide(missile, boss)) {
                boss.hp -= 3;
                missiles.splice(mi, 1);
                createParticle(missile.x, missile.y, '#00ff00');
                createExplosion(missile.x, missile.y, 10, 60);

                if (boss.hp <= 0) {
                    // Boss 被击败
                    score += 150;
                    createExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2, 50, 0);
                    // 高概率掉道具
                    for (let i = 0; i < 2; i++) {
                        if (Math.random() < 0.7) {
                            spawnPowerUp(boss.x + boss.width / 2 + (Math.random()-0.5)*30, boss.y + boss.height / 2);
                        }
                    }
                    boss = null;
                    gameState = 'levelCleared';
                    break;
                }
            }
        }
    }

    // 检测子弹击中敌机
    let bossKilled = false;
    if (boss) {
        for (let bi = bullets.length - 1; bi >= 0; bi--) {
            const bullet = bullets[bi];
            if (collide(bullet, boss)) {
                boss.hp--;
                bullets.splice(bi, 1);
                createParticle(bullet.x, bullet.y, '#ffaa00');

                if (boss.hp <= 0) {
                    // Boss 被击败
                    score += 150;
                    createExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2, 50, 0);
                    // 高概率掉道具
                    for (let i = 0; i < 2; i++) {
                        if (Math.random() < 0.7) {
                            spawnPowerUp(boss.x + boss.width / 2 + (Math.random()-0.5)*30, boss.y + boss.height / 2);
                        }
                    }
                    boss = null;
                    bossKilled = true;
                    break;
                }
            }
        }
    }

    // Boss 被击杀，关卡结束
    if (bossKilled) {
        gameState = 'levelCleared';
    }

    // 普通敌怪被击中检测
    for (let ei = enemies.length - 1; ei >= 0; ei--) {
        const enemy = enemies[ei];
        for (let bi = bullets.length - 1; bi >= 0; bi--) {
            const bullet = bullets[bi];
            if (collide(bullet, enemy)) {
                enemy.hp--;
                bullets.splice(bi, 1);

                // 创建爆炸粒子
                createParticle(bullet.x, bullet.y, '#ffaa00');

                if (enemy.hp <= 0) {
                    // 敌机被击毁 → 得分！固定分数
                    let points = 0;
                    switch(enemy.type) {
                        case 1: points = 10; break;   // 小怪 10分
                        case 2: points = 20; break;   // 中型 20分
                        case 3: points = 50; break;   // 大型 50分
                    }
                    score += points;
                    // 概率掉落道具
                    spawnPowerUp(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
                    createExplosion(
                        enemy.x + enemy.width / 2,
                        enemy.y + enemy.height / 2,
                        enemy.width / 2
                    );
                    enemies.splice(ei, 1);
                    break;
                }
            }
        }
    }

    // 更新爆炸效果
    for (let i = explosions.length - 1; i >= 0; i--) {
        explosions[i].life--;
        if (explosions[i].life <= 0) {
            explosions.splice(i, 1);
        }
    }

    // 更新粒子
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }

    // 更新 UI
    document.getElementById('score').textContent = `得分: ${Math.floor(score)}  关卡: ${level}`;
}

// 渲染所有元素
function render() {
    // 清空画布
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 绘制背景星星
    drawStars();

    if (gameState === 'playing' || gameState === 'gameover' || gameState === 'levelCleared') {
        // 绘制粒子
        drawParticles();

        // 绘制爆炸
        explosions.forEach(drawExplosion);

        // 绘制道具
        powerUps.forEach(drawPowerUp);

        // 绘制 Boss
        if (boss) {
            drawEnemy(boss);
        }

        // 绘制敌机
        enemies.forEach(drawEnemy);

        // 绘制导弹
        missiles.forEach(drawMissile);

        // 绘制子弹
        bullets.forEach(drawBullet);

        // 绘制玩家
        drawPlayer();

        // 绘制关卡提示
        drawLevelText();
    }
}

// 游戏循环
function gameLoop() {
    update();
    render();
    animationId = requestAnimationFrame(gameLoop);
}

// 继续下一关
function continueToNextLevel() {
    gameState = 'playing';
    enemies = [];
    bullets = [];
    missiles = [];
    initStars();
}

// 开始游戏
function startGame() {
    gameState = 'playing';
    score = 0;
    lives = 3;
    level = 1;
    boss = null;
    bullets = [];
    enemies = [];
    explosions = [];
    particles = [];
    powerUps = [];
    missiles = [];
    player.bulletCount = 2;
    player.hasMissile = false;
    player.missileCooldown = 0;
    player.powerTimer = 0;
    player.x = CANVAS_WIDTH / 2 - 15;
    player.y = CANVAS_HEIGHT - 60;

    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('gameOverScreen').style.display = 'none';
    document.getElementById('score').textContent = `得分: ${Math.floor(score)}  关卡: ${level}`;
    document.getElementById('lives').textContent = '❤️ '.repeat(lives);

    initStars();
}

// 游戏结束
function gameOver() {
    gameState = 'gameover';
    document.getElementById('finalScore').textContent = `最终得分: ${Math.floor(score)}  通关: ${level - 1} 关`;
    document.getElementById('gameOverScreen').style.display = 'flex';
}

// 鼠标点击继续下一关
canvas.addEventListener('click', () => {
    if (gameState === 'levelCleared') {
        continueToNextLevel();
    }
});

// 鼠标移动事件
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
    mouseMoving = true;
});

// 触摸支持（移动设备）
canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    mouseX = touch.clientX - rect.left;
    mouseY = touch.clientY - rect.top;
    mouseMoving = true;
}, { passive: false });

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    mouseX = touch.clientX - rect.left;
    mouseY = touch.clientY - rect.top;
    mouseMoving = true;

    if (gameState === 'levelCleared') {
        continueToNextLevel();
    }
}, { passive: false });

// 按钮事件
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

// 更新 UI 显示
document.getElementById('score').textContent = `得分: ${Math.floor(score)}  关卡: ${level}`;

// 初始化并开始循环
initStars();
gameLoop();

console.log('🎮 雷霆战机 已就绪');
console.log('✨ 特性：');
console.log('• 固定分数: 小怪=10分, 中型=20分, 大型=50分');
console.log('• 三种道具: 子弹增加/导弹/生命恢复');
console.log('• 每 200 分进入新关卡');
console.log('• 每 3 关一个 Boss');
