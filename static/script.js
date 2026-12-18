// WebSocket连接
const socket = io();

// 设备图标映射
const deviceIcons = {
    'living_room_light': '💡',
    'bedroom_light': '💡',
    'air_conditioner': '❄️',
    'curtain': '🪟',
    'tv': '📺',
    'door_lock': '🔒'
};

// 初始化时间显示
function updateTime() {
    const now = new Date();
    const timeString = now.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    document.getElementById('currentTime').textContent = timeString;
}
setInterval(updateTime, 1000);
updateTime();

// WebSocket事件处理
socket.on('connect', () => {
    console.log('Connected to server');
    showNotification('已连接到智能家居系统');
});

socket.on('initial_data', (data) => {
    renderDevices(data.devices);
    updateSensors(data.sensors);
    updateEnergy(data.energy);
});

socket.on('device_update', (data) => {
    updateDeviceCard(data);
});

socket.on('sensor_update', (data) => {
    updateSensors(data);
});

socket.on('energy_update', (data) => {
    updateEnergy(data);
});

socket.on('scene_activated', (data) => {
    renderDevices(data.devices);
    showNotification(`已激活场景: ${getSceneName(data.scene)}`);
});

// 渲染设备列表
function renderDevices(devices) {
    const deviceGrid = document.getElementById('deviceGrid');
    deviceGrid.innerHTML = '';
    
    for (const [id, device] of Object.entries(devices)) {
        const deviceCard = createDeviceCard(id, device);
        deviceGrid.appendChild(deviceCard);
    }
}

// 创建设备卡片
function createDeviceCard(id, device) {
    const card = document.createElement('div');
    card.className = `device-card ${device.status ? 'active' : ''}`;
    card.id = `device-${id}`;
    
    const icon = deviceIcons[id] || '📱';
    
    card.innerHTML = `
        <div class="device-header">
            <span class="device-icon">${icon}</span>
            <label class="toggle-switch">
                <input type="checkbox" ${device.status ? 'checked' : ''} 
                       onchange="toggleDevice('${id}')">
                <span class="slider"></span>
            </label>
        </div>
        <h3>${device.name}</h3>
        <div class="device-info">
            <span class="device-status">${getDeviceStatus(id, device)}</span>
        </div>
        <div class="device-controls">
            ${getDeviceControls(id, device)}
        </div>
    `;
    
    // 点击卡片查看详情
    card.addEventListener('click', (e) => {
        if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'BUTTON') {
            showDeviceDetail(id, device);
        }
    });
    
    return card;
}

// 获取设备状态文本
function getDeviceStatus(id, device) {
    if (!device.status) return '已关闭';
    
    switch(id) {
        case 'air_conditioner':
            return `${device.mode === 'cool' ? '❄️' : '🔥'} ${device.temperature}°C`;
        case 'living_room_light':
        case 'bedroom_light':
            return `亮度: ${device.brightness}%`;
        case 'tv':
            return `频道: ${device.channel} | 音量: ${device.volume}`;
        case 'curtain':
            return `打开: ${device.position}%`;
        case 'door_lock':
            return device.locked ? '🔒 已锁' : '🔓 未锁';
        default:
            return '已开启';
    }
}

// 获取设备控制按钮
function getDeviceControls(id, device) {
    if (!device.status) return '';
    
    let controls = '';
    
    if (id === 'air_conditioner') {
        controls = `
            <div>
                <input type="range" class="range-control" min="16" max="30" 
                       value="${device.temperature}" 
                       onchange="controlDevice('${id}', {temperature: parseInt(this.value)})">
                <span>温度: ${device.temperature}°C</span>
            </div>
            <button class="control-btn" onclick="controlDevice('${id}', {mode: '${device.mode === 'cool' ? 'heat' : 'cool'}'})">
                切换模式
            </button>
        `;
    } else if (id.includes('light')) {
        controls = `
            <div>
                <input type="range" class="range-control" min="0" max="100" 
                       value="${device.brightness}" 
                       onchange="controlDevice('${id}', {brightness: parseInt(this.value)})">
                <span>亮度: ${device.brightness}%</span>
            </div>
            <input type="color" value="${device.color}" 
                   onchange="controlDevice('${id}', {color: this.value})">
        `;
    } else if (id === 'tv') {
        controls = `
            <div>
                <button class="control-btn" onclick="controlDevice('${id}', {channel: ${device.channel + 1}})">频道+</button>
                <button class="control-btn" onclick="controlDevice('${id}', {volume: ${Math.max(0, device.volume - 5)}})">音量-</button>
                <button class="control-btn" onclick="controlDevice('${id}', {volume: ${Math.min(100, device.volume + 5)}})">音量+</button>
            </div>
        `;
    } else if (id === 'curtain') {
        controls = `
            <div>
                <input type="range" class="range-control" min="0" max="100" 
                       value="${device.position}" 
                       onchange="controlDevice('${id}', {position: parseInt(this.value)})">
                <span>位置: ${device.position}%</span>
            </div>
        `;
    }
    
    return controls;
}

// 切换设备开关
async function toggleDevice(deviceId) {
    try {
        const response = await fetch(`/api/device/${deviceId}/toggle`, {
            method: 'POST'
        });
        const data = await response.json();
        if (data.success) {
            showNotification(`设备已${data.status ? '开启' : '关闭'}`);
        }
    } catch (error) {
        console.error('Toggle device failed:', error);
        showNotification('操作失败', 'error');
    }
}

// 控制设备参数
async function controlDevice(deviceId, params) {
    try {
        const response = await fetch(`/api/device/${deviceId}/control`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(params)
        });
        const data = await response.json();
        if (data.success) {
            showNotification('设备已更新');
        }
    } catch (error) {
        console.error('Control device failed:', error);
        showNotification('操作失败', 'error');
    }
}

// 激活场景
async function activateScene(sceneName) {
    try {
        const response = await fetch(`/api/scene/${sceneName}`, {
            method: 'POST'
        });
        const data = await response.json();
        if (data.success) {
            showNotification(`场景已激活: ${getSceneName(sceneName)}`);
        }
    } catch (error) {
        console.error('Activate scene failed:', error);
        showNotification('场景激活失败', 'error');
    }
}

// 更新传感器显示
function updateSensors(sensors) {
    document.getElementById('temperature').textContent = `${sensors.temperature}°C`;
    document.getElementById('humidity').textContent = `${sensors.humidity}%`;
    document.getElementById('light_intensity').textContent = `${sensors.light_intensity} lux`;
    document.getElementById('motion_detected').textContent = sensors.motion_detected ? '检测到移动' : '未检测';
    
    // 改变人体感应的颜色
    const motionElement = document.getElementById('motion_detected');
    motionElement.style.color = sensors.motion_detected ? '#f5576c' : '#667eea';
}

// 更新能耗显示
function updateEnergy(energy) {
    document.getElementById('todayEnergy').textContent = `${energy.today.toFixed(1)} kWh`;
    document.getElementById('monthEnergy').textContent = `${energy.this_month.toFixed(1)} kWh`;
}

// 更新设备卡片
function updateDeviceCard(data) {
    const card = document.getElementById(`device-${data.device_id}`);
    if (card && data.device) {
        const newCard = createDeviceCard(data.device_id, data.device);
        card.parentNode.replaceChild(newCard, card);
    }
}

// 显示设备详情
function showDeviceDetail(id, device) {
    const modal = document.getElementById('deviceModal');
    const title = document.getElementById('modalTitle');
    const body = document.getElementById('modalBody');
    
    title.textContent = device.name;
    body.innerHTML = `
        <div style="text-align: center; font-size: 3em; margin: 20px 0;">
            ${deviceIcons[id] || '📱'}
        </div>
        <div style="margin: 20px 0;">
            <h3>状态: ${device.status ? '已开启' : '已关闭'}</h3>
            <p>详细状态: ${getDeviceStatus(id, device)}</p>
        </div>
        <div>
            ${getDeviceControls(id, device)}
        </div>
    `;
    
    modal.style.display = 'block';
}

// 关闭模态框
function closeModal() {
    document.getElementById('deviceModal').style.display = 'none';
}

// 获取场景名称
function getSceneName(sceneId) {
    const names = {
        'home': '回家模式',
        'away': '离家模式',
        'sleep': '睡眠模式',
        'movie': '影院模式'
    };
    return names[sceneId] || sceneId;
}

// 显示通知
function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.style.background = type === 'error' ? '#f5576c' : '#4CAF50';
    notification.style.display = 'block';
    
    setTimeout(() => {
        notification.style.display = 'none';
    }, 3000);
}

// 点击模态框外部关闭
window.onclick = function(event) {
    const modal = document.getElementById('deviceModal');
    if (event.target === modal) {
        modal.style.display = 'none';
    }
}

// 键盘快捷键
document.addEventListener('keydown', (e) => {
    switch(e.key.toLowerCase()) {
        case 'h':
            activateScene('home');
            break;
        case 'a':
            activateScene('away');
            break;
        case 's':
            activateScene('sleep');
            break;
        case 'm':
            activateScene('movie');
            break;
    }
});