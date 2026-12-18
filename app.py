from flask import Flask, render_template, request, jsonify
from flask_socketio import SocketIO, emit
import threading
import time
import random
from datetime import datetime

app = Flask(__name__)
app.config['SECRET_KEY'] = 'smart-home-secret-key'
socketio = SocketIO(app, cors_allowed_origins="*")

# 设备状态存储
devices = {
    'living_room_light': {'name': '客厅灯', 'status': False, 'brightness': 100, 'color': '#FFFFFF'},
    'bedroom_light': {'name': '卧室灯', 'status': False, 'brightness': 80, 'color': '#FFE4B5'},
    'air_conditioner': {'name': '空调', 'status': False, 'temperature': 26, 'mode': 'cool'},
    'curtain': {'name': '窗帘', 'status': False, 'position': 0},
    'tv': {'name': '电视', 'status': False, 'channel': 1, 'volume': 30},
    'door_lock': {'name': '门锁', 'status': True, 'locked': True},
}

# 传感器数据
sensors = {
    'temperature': 25.5,
    'humidity': 60,
    'light_intensity': 500,
    'motion_detected': False,
}

# 场景模式
scenes = {
    'home': {'客厅灯': True, '卧室灯': False, '空调': {'status': True, 'temperature': 26}, '窗帘': True},
    'away': {'客厅灯': False, '卧室灯': False, '空调': False, '窗帘': False, '门锁': True},
    'sleep': {'客厅灯': False, '卧室灯': False, '空调': {'status': True, 'temperature': 28}, '窗帘': False},
    'movie': {'客厅灯': True, '卧室灯': False, '空调': True, '窗帘': False, '电视': True},
}

# 能耗统计
energy_data = {
    'today': 12.5,  # kWh
    'this_month': 150.8,
    'last_month': 145.2,
}


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/devices', methods=['GET'])
def get_devices():
    return jsonify(devices)


@app.route('/api/sensors', methods=['GET'])
def get_sensors():
    return jsonify(sensors)


@app.route('/api/energy', methods=['GET'])
def get_energy():
    return jsonify(energy_data)


@app.route('/api/device/<device_id>/toggle', methods=['POST'])
def toggle_device(device_id):
    if device_id in devices:
        devices[device_id]['status'] = not devices[device_id]['status']
        # 触发实时更新
        socketio.emit('device_update', {'device_id': device_id, 'status': devices[device_id]['status']})
        return jsonify({'success': True, 'status': devices[device_id]['status']})
    return jsonify({'success': False, 'error': 'Device not found'})


@app.route('/api/device/<device_id>/control', methods=['POST'])
def control_device(device_id):
    if device_id in devices:
        data = request.json

        if device_id == 'air_conditioner':
            if 'temperature' in data:
                devices[device_id]['temperature'] = data['temperature']
            if 'mode' in data:
                devices[device_id]['mode'] = data['mode']

        elif device_id in ['living_room_light', 'bedroom_light']:
            if 'brightness' in data:
                devices[device_id]['brightness'] = data['brightness']
            if 'color' in data:
                devices[device_id]['color'] = data['color']

        elif device_id == 'tv':
            if 'channel' in data:
                devices[device_id]['channel'] = data['channel']
            if 'volume' in data:
                devices[device_id]['volume'] = data['volume']

        elif device_id == 'curtain':
            if 'position' in data:
                devices[device_id]['position'] = data['position']
                devices[device_id]['status'] = data['position'] > 0

        elif device_id == 'door_lock':
            if 'locked' in data:
                devices[device_id]['locked'] = data['locked']
                devices[device_id]['status'] = data['locked']

        # 发送实时更新
        socketio.emit('device_update', {
            'device_id': device_id,
            'device': devices[device_id]
        })

        return jsonify({'success': True, 'device': devices[device_id]})
    return jsonify({'success': False, 'error': 'Device not found'})


@app.route('/api/scene/<scene_name>', methods=['POST'])
def activate_scene(scene_name):
    if scene_name in scenes:
        scene = scenes[scene_name]

        # 执行场景设置
        if '客厅灯' in scene:
            devices['living_room_light']['status'] = scene['客厅灯']
        if '卧室灯' in scene:
            devices['bedroom_light']['status'] = scene['卧室灯']
        if '空调' in scene:
            if isinstance(scene['空调'], dict):
                devices['air_conditioner']['status'] = scene['空调'].get('status', False)
                if 'temperature' in scene['空调']:
                    devices['air_conditioner']['temperature'] = scene['空调']['temperature']
            else:
                devices['air_conditioner']['status'] = scene['空调']
        if '窗帘' in scene:
            devices['curtain']['status'] = scene['窗帘']
            devices['curtain']['position'] = 100 if scene['窗帘'] else 0
        if '电视' in scene:
            devices['tv']['status'] = scene['电视']
        if '门锁' in scene:
            devices['door_lock']['locked'] = scene['门锁']
            devices['door_lock']['status'] = scene['门锁']

        # 发送全局更新
        socketio.emit('scene_activated', {
            'scene': scene_name,
            'devices': devices
        })

        return jsonify({'success': True, 'devices': devices})
    return jsonify({'success': False, 'error': 'Scene not found'})


# 模拟传感器数据更新
def update_sensors():
    while True:
        # 模拟环境变化
        sensors['temperature'] = round(random.uniform(20, 30), 1)
        sensors['humidity'] = round(random.uniform(40, 80), 1)
        sensors['light_intensity'] = random.randint(100, 1000)
        sensors['motion_detected'] = random.choice([True, False])

        # 模拟能耗累加
        energy_data['today'] += round(random.uniform(0.1, 0.5), 1)

        # 发送传感器数据
        socketio.emit('sensor_update', sensors)
        socketio.emit('energy_update', energy_data)

        time.sleep(3)  # 每3秒更新一次


# WebSocket事件处理
@socketio.on('connect')
def handle_connect():
    print('Client connected')
    emit('initial_data', {
        'devices': devices,
        'sensors': sensors,
        'energy': energy_data
    })


@socketio.on('disconnect')
def handle_disconnect():
    print('Client disconnected')


if __name__ == '__main__':
    # 启动传感器模拟线程
    sensor_thread = threading.Thread(target=update_sensors, daemon=True)
    sensor_thread.start()

    socketio.run(app, debug=True, host='0.0.0.0', port=5000)