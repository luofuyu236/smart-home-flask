# 智能家居控制系统（Flask + Socket.IO）

基于 **Flask + Flask-SocketIO** 的本地智能家居模拟控制面板：后端维护设备状态、环境传感器数据与场景模式，
通过 WebSocket 实时推送到前端大屏页面；支持灯光、空调、窗帘、电视、门锁等设备的开关与参数调节。

## 功能

- **环境监测**：温度、湿度、光照、人体感应（3 秒模拟更新一次）；
- **设备控制**：客厅灯/卧室灯（亮度、颜色）、空调（温度、模式）、窗帘（开合位置）、电视、门锁；
- **场景模式**：回家、离家、睡眠、影院；
- **能耗统计**：今日/本月用电模拟累加；
- REST API：`/api/devices`、`/api/sensors`、`/api/energy`、`/api/device/<id>/toggle`、
  `/api/device/<id>/control`、`/api/scene/<name>`；
- Socket.IO 事件：`initial_data`、`sensor_update`、`energy_update`、`scene_activated`。

## 运行

```bash
pip install -r requirements.txt
python app.py
# 浏览器打开 http://localhost:5000
```

## 目录

```text
app.py                  Flask 路由 / Socket.IO 事件 / 模拟传感器线程
templates/index.html    控制面板页面
static/style.css        样式
static/script.js        前端逻辑（Socket.IO 客户端 + 设备控制）
```
