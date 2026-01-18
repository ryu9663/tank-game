// Canvas 설정
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// 게임 상태
const game = {
    running: true
};

// 구조물 (건물들)
const buildings = [];
function generateBuildings() {
    const buildingCount = 50;
    const spread = 2000;

    for (let i = 0; i < buildingCount; i++) {
        buildings.push({
            x: (Math.random() - 0.5) * spread,
            z: (Math.random() - 0.5) * spread,
            width: 30 + Math.random() * 50,
            depth: 30 + Math.random() * 50,
            height: 50 + Math.random() * 150,
            color: `hsl(${Math.random() * 30 + 200}, 30%, ${20 + Math.random() * 20}%)`
        });
    }
}
generateBuildings();

// 구름
const clouds = [];
function generateClouds() {
    const cloudCount = 20;

    for (let i = 0; i < cloudCount; i++) {
        clouds.push({
            x: (Math.random() - 0.5) * 4000,
            z: (Math.random() - 0.5) * 4000,
            y: 300 + Math.random() * 200,
            width: 100 + Math.random() * 200,
            height: 30 + Math.random() * 40,
            speed: 0.5 + Math.random() * 1,
            opacity: 0.3 + Math.random() * 0.4
        });
    }
}
generateClouds();

// 플레이어 (탱크)
const player = {
    x: 0,
    y: 0,
    z: 0,           // 높이 (탱크이므로 지면에 고정)
    angle: 0,       // 좌우 회전 (라디안)
    pitch: 0,       // 상하 시점 (라디안)
    speed: 5,
    turnSpeed: 0.003,
    pitchSpeed: 0.002
};

// 입력 상태
const keys = {
    KeyW: false,
    KeyA: false,
    KeyS: false,
    KeyD: false
};

// 마우스 상태
const mouse = {
    locked: false,
    sensitivity: 0.002
};

// 키보드 이벤트
document.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.code)) {
        keys[e.code] = true;
    }
});

document.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.code)) {
        keys[e.code] = false;
    }
});

// 마우스 잠금 (클릭 시)
canvas.addEventListener('click', () => {
    if (!mouse.locked) {
        canvas.requestPointerLock();
    }
});

document.addEventListener('pointerlockchange', () => {
    mouse.locked = document.pointerLockElement === canvas;
});

// 마우스 이동 (시점 회전)
document.addEventListener('mousemove', (e) => {
    if (mouse.locked) {
        player.angle -= e.movementX * mouse.sensitivity;
        player.pitch += e.movementY * mouse.sensitivity;

        // 상하 시점 제한
        player.pitch = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, player.pitch));
    }
});

// 플레이어 충돌 반경
const PLAYER_RADIUS = 20;

// 건물과 충돌 체크
function checkBuildingCollision(x, z) {
    for (const building of buildings) {
        const halfW = building.width / 2 + PLAYER_RADIUS;
        const halfD = building.depth / 2 + PLAYER_RADIUS;

        if (x > building.x - halfW && x < building.x + halfW &&
            z > building.z - halfD && z < building.z + halfD) {
            return true;
        }
    }
    return false;
}

// 플레이어 업데이트
function updatePlayer() {
    let moveX = 0;
    let moveZ = 0;

    // 카메라 방향 벡터 (렌더링과 일치: -player.angle 기준)
    const forwardX = -Math.sin(player.angle);
    const forwardZ = Math.cos(player.angle);
    const rightX = Math.cos(player.angle);
    const rightZ = Math.sin(player.angle);

    // W: 전진 (카메라가 보는 방향)
    if (keys.KeyW) {
        moveX += forwardX * player.speed;
        moveZ += forwardZ * player.speed;
    }
    // S: 후진 (카메라 반대 방향)
    if (keys.KeyS) {
        moveX -= forwardX * player.speed;
        moveZ -= forwardZ * player.speed;
    }
    // A: 좌측 이동
    if (keys.KeyA) {
        moveX -= rightX * player.speed;
        moveZ -= rightZ * player.speed;
    }
    // D: 우측 이동
    if (keys.KeyD) {
        moveX += rightX * player.speed;
        moveZ += rightZ * player.speed;
    }

    // 충돌 체크 후 이동 (X, Z 축 분리하여 슬라이딩 처리)
    const newX = player.x + moveX;
    const newZ = player.z + moveZ;

    // X축 이동 시도
    if (!checkBuildingCollision(newX, player.z)) {
        player.x = newX;
    }

    // Z축 이동 시도
    if (!checkBuildingCollision(player.x, newZ)) {
        player.z = newZ;
    }
}

// 3D 렌더링 (간단한 pseudo-3D)
function render() {
    const width = canvas.width;
    const height = canvas.height;
    const horizon = height / 2 - player.pitch * 200;

    // 하늘
    const skyGradient = ctx.createLinearGradient(0, 0, 0, horizon);
    skyGradient.addColorStop(0, '#1a1a2e');
    skyGradient.addColorStop(1, '#4a4a6a');
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, width, horizon);

    // 땅
    const groundGradient = ctx.createLinearGradient(0, horizon, 0, height);
    groundGradient.addColorStop(0, '#3d5c3d');
    groundGradient.addColorStop(1, '#2a3d2a');
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, horizon, width, height - horizon);

    // 격자 그리기 (거리감 표현)
    drawGrid(horizon);

    // 구름 그리기
    drawClouds(horizon);

    // 건물 그리기
    drawBuildings(horizon);

    // 탱크 그리기 (1인칭 뷰)
    drawTank();

    // UI 정보
    drawUI();
}

// 3D 점을 2D 화면 좌표로 변환
function project3D(worldX, worldZ, horizon) {
    // 플레이어 기준 상대 좌표
    const relX = worldX - player.x;
    const relZ = worldZ - player.z;

    // 카메라 회전 적용
    const cosA = Math.cos(-player.angle);
    const sinA = Math.sin(-player.angle);
    const camX = relX * cosA - relZ * sinA;
    const camZ = relX * sinA + relZ * cosA;

    // 카메라 뒤에 있으면 null
    if (camZ <= 0) return null;

    // 원근 투영
    const scale = 300 / camZ;
    const screenX = canvas.width / 2 + camX * scale;
    const screenY = horizon + scale * 10;

    return { x: screenX, y: screenY, scale: scale, depth: camZ };
}

// 높이를 포함한 3D 투영
function project3DWithHeight(worldX, worldY, worldZ, horizon) {
    const relX = worldX - player.x;
    const relZ = worldZ - player.z;

    const cosA = Math.cos(-player.angle);
    const sinA = Math.sin(-player.angle);
    const camX = relX * cosA - relZ * sinA;
    const camZ = relX * sinA + relZ * cosA;

    if (camZ <= 10) return null;

    const scale = 300 / camZ;
    const screenX = canvas.width / 2 + camX * scale;
    const screenY = horizon - worldY * scale + scale * 10;

    return { x: screenX, y: screenY, scale: scale, depth: camZ };
}

// 격자 그리기
function drawGrid(horizon) {
    const gridSize = 100;
    const gridRange = 20;

    ctx.strokeStyle = 'rgba(100, 150, 100, 0.5)';
    ctx.lineWidth = 1;

    // 플레이어 주변 격자 계산
    const baseX = Math.floor(player.x / gridSize) * gridSize;
    const baseZ = Math.floor(player.z / gridSize) * gridSize;

    // 격자선 그리기
    for (let i = -gridRange; i <= gridRange; i++) {
        // Z 방향 선 (X 고정)
        const x = baseX + i * gridSize;
        const points = [];
        for (let j = -gridRange; j <= gridRange; j++) {
            const z = baseZ + j * gridSize;
            const p = project3D(x, z, horizon);
            if (p && p.y < canvas.height && p.y > horizon - 50) {
                points.push(p);
            }
        }
        drawLine(points);

        // X 방향 선 (Z 고정)
        const z = baseZ + i * gridSize;
        const points2 = [];
        for (let j = -gridRange; j <= gridRange; j++) {
            const x2 = baseX + j * gridSize;
            const p = project3D(x2, z, horizon);
            if (p && p.y < canvas.height && p.y > horizon - 50) {
                points2.push(p);
            }
        }
        drawLine(points2);
    }
}

// 점들을 연결하여 선 그리기
function drawLine(points) {
    if (points.length < 2) return;

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
}

// 건물 그리기
function drawBuildings(horizon) {
    // 거리순 정렬 (먼 것부터)
    const sortedBuildings = buildings.map(b => {
        const dx = b.x - player.x;
        const dz = b.z - player.z;
        return { ...b, dist: dx * dx + dz * dz };
    }).sort((a, b) => b.dist - a.dist);

    for (const building of sortedBuildings) {
        const halfW = building.width / 2;
        const halfD = building.depth / 2;

        // 건물의 4개 하단 모서리
        const corners = [
            { x: building.x - halfW, z: building.z - halfD },
            { x: building.x + halfW, z: building.z - halfD },
            { x: building.x + halfW, z: building.z + halfD },
            { x: building.x - halfW, z: building.z + halfD }
        ];

        // 투영
        const bottomPoints = corners.map(c => project3DWithHeight(c.x, 0, c.z, horizon));
        const topPoints = corners.map(c => project3DWithHeight(c.x, building.height, c.z, horizon));

        // 모든 점이 유효한지 확인
        if (bottomPoints.some(p => p === null) || topPoints.some(p => p === null)) continue;

        // 앞면 그리기 (가장 가까운 면)
        const cosA = Math.cos(-player.angle);
        const sinA = Math.sin(-player.angle);
        const relX = building.x - player.x;
        const relZ = building.z - player.z;
        const camZ = relX * sinA + relZ * cosA;

        if (camZ < 20) continue; // 너무 가까우면 스킵

        // 정면 그리기
        ctx.fillStyle = building.color;
        ctx.beginPath();
        ctx.moveTo(bottomPoints[0].x, bottomPoints[0].y);
        ctx.lineTo(bottomPoints[1].x, bottomPoints[1].y);
        ctx.lineTo(topPoints[1].x, topPoints[1].y);
        ctx.lineTo(topPoints[0].x, topPoints[0].y);
        ctx.closePath();
        ctx.fill();

        // 왼쪽 면
        ctx.fillStyle = building.color.replace('30%', '20%');
        ctx.beginPath();
        ctx.moveTo(bottomPoints[0].x, bottomPoints[0].y);
        ctx.lineTo(bottomPoints[3].x, bottomPoints[3].y);
        ctx.lineTo(topPoints[3].x, topPoints[3].y);
        ctx.lineTo(topPoints[0].x, topPoints[0].y);
        ctx.closePath();
        ctx.fill();

        // 오른쪽 면
        ctx.beginPath();
        ctx.moveTo(bottomPoints[1].x, bottomPoints[1].y);
        ctx.lineTo(bottomPoints[2].x, bottomPoints[2].y);
        ctx.lineTo(topPoints[2].x, topPoints[2].y);
        ctx.lineTo(topPoints[1].x, topPoints[1].y);
        ctx.closePath();
        ctx.fill();

        // 지붕
        ctx.fillStyle = building.color.replace('30%', '35%');
        ctx.beginPath();
        ctx.moveTo(topPoints[0].x, topPoints[0].y);
        ctx.lineTo(topPoints[1].x, topPoints[1].y);
        ctx.lineTo(topPoints[2].x, topPoints[2].y);
        ctx.lineTo(topPoints[3].x, topPoints[3].y);
        ctx.closePath();
        ctx.fill();
    }
}

// 구름 그리기
function drawClouds(horizon) {
    for (const cloud of clouds) {
        const p = project3DWithHeight(cloud.x, cloud.y, cloud.z, horizon);
        if (!p || p.depth > 2000) continue;

        const screenWidth = cloud.width * p.scale;
        const screenHeight = cloud.height * p.scale;

        if (screenWidth < 2) continue;

        // 구름 그리기 (여러 원으로)
        ctx.fillStyle = `rgba(255, 255, 255, ${cloud.opacity * Math.min(1, 500 / p.depth)})`;

        const numCircles = 5;
        for (let i = 0; i < numCircles; i++) {
            const offsetX = (i - numCircles / 2) * screenWidth * 0.3;
            const offsetY = Math.sin(i * 1.5) * screenHeight * 0.3;
            const radius = screenWidth * 0.3 * (0.7 + Math.random() * 0.3);

            ctx.beginPath();
            ctx.arc(p.x + offsetX, p.y + offsetY, Math.max(radius, 1), 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// 구름 업데이트
function updateClouds() {
    for (const cloud of clouds) {
        cloud.x += cloud.speed;

        // 화면 밖으로 나가면 반대쪽으로
        if (cloud.x > player.x + 2000) {
            cloud.x = player.x - 2000;
        }
    }
}

// 탱크 (1인칭 뷰) 그리기
function drawTank() {
    const width = canvas.width;
    const height = canvas.height;

    // 탱크 몸체 (하단)
    ctx.fillStyle = '#2d4a2d';
    ctx.beginPath();
    ctx.moveTo(width * 0.3, height);
    ctx.lineTo(width * 0.7, height);
    ctx.lineTo(width * 0.65, height - 60);
    ctx.lineTo(width * 0.35, height - 60);
    ctx.closePath();
    ctx.fill();

    // 탱크 몸체 테두리
    ctx.strokeStyle = '#1a2d1a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 포탑 베이스
    ctx.fillStyle = '#3d5a3d';
    ctx.beginPath();
    ctx.moveTo(width * 0.4, height - 60);
    ctx.lineTo(width * 0.6, height - 60);
    ctx.lineTo(width * 0.55, height - 90);
    ctx.lineTo(width * 0.45, height - 90);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 포신
    const barrelLength = 120;
    const barrelWidth = 15;
    const barrelStartY = height - 90;
    const pitchOffset = player.pitch * 50; // 포신 상하 움직임

    ctx.fillStyle = '#4a6a4a';
    ctx.save();
    ctx.translate(width / 2, barrelStartY);
    ctx.rotate(-player.pitch * 0.3); // 포신 각도

    // 포신 그리기
    ctx.fillRect(-barrelWidth / 2, -barrelLength, barrelWidth, barrelLength);

    // 포신 끝 (총구)
    ctx.fillStyle = '#2d4a2d';
    ctx.fillRect(-barrelWidth / 2 - 3, -barrelLength - 10, barrelWidth + 6, 15);

    ctx.restore();

    // 조준선 (크로스헤어)
    const centerX = width / 2;
    const centerY = height / 2;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2;

    // 십자선
    ctx.beginPath();
    ctx.moveTo(centerX - 20, centerY);
    ctx.lineTo(centerX - 8, centerY);
    ctx.moveTo(centerX + 8, centerY);
    ctx.lineTo(centerX + 20, centerY);
    ctx.moveTo(centerX, centerY - 20);
    ctx.lineTo(centerX, centerY - 8);
    ctx.moveTo(centerX, centerY + 8);
    ctx.lineTo(centerX, centerY + 20);
    ctx.stroke();

    // 중앙 점
    ctx.fillStyle = 'rgba(255, 100, 100, 0.9)';
    ctx.beginPath();
    ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
    ctx.fill();
}

// UI 표시
function drawUI() {
    ctx.fillStyle = '#fff';
    ctx.font = '14px monospace';
    ctx.fillText(`Position: (${Math.round(player.x)}, ${Math.round(player.z)})`, 10, 30);
    ctx.fillText(`Angle: ${Math.round(player.angle * 180 / Math.PI)}°`, 10, 50);

    if (!mouse.locked) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = '20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('클릭하여 게임 시작', canvas.width / 2, canvas.height / 2 + 50);
        ctx.textAlign = 'left';
    }

    // 조작법
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '12px monospace';
    ctx.fillText('WASD: 이동 | 마우스: 시점 회전', 10, canvas.height - 20);
}

// 게임 루프
function gameLoop() {
    updatePlayer();
    updateClouds();
    render();
    requestAnimationFrame(gameLoop);
}

// 게임 시작
gameLoop();
