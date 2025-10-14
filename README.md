# Azure Face Liveness Detection POC

基于 Azure Face API 的活体检测概念验证项目，包含身份证件上传和人脸活体检测功能。

## 功能特性

✅ **身份证件上传**
- 支持多种图片格式（JPEG, PNG, GIF, WebP, BMP）
- 自适应图片显示
- 文件大小限制（10MB）
- 实时预览

✅ **文件管理**
- 每个验证会话创建独立文件夹
- 自动保存上传文件
- 保存会话元数据
- 保存验证结果

✅ **Azure Face API 集成**
- 创建 Liveness Session
- PassiveActive 模式检测
- 获取活体检测结果
- 完整的错误处理

✅ **用户体验**
- 现代化深色 UI
- 进度条显示
- 详细的状态反馈
- 实时轮询结果
- 完整的日志输出

## 技术栈

### 前端
- React + TypeScript
- Vite
- 响应式设计

### 后端
- Node.js + Express
- Multer（文件上传）
- Axios（API 调用）
- ES Modules

### API
- Azure Face API v1.2
- DetectLiveness Sessions

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

创建 `.env` 文件：

```env
FACE_ENDPOINT=https://YOUR_RESOURCE_NAME.cognitiveservices.azure.com
FACE_APIKEY=your_azure_face_api_key_here
PORT=3001
NODE_ENV=development
```

📖 详细配置说明请查看 [ENV_SETUP.md](./ENV_SETUP.md)

### 3. 启动开发服务器

```bash
npm run dev
```

这会同时启动：
- 后端服务器（http://localhost:3001）
- 前端开发服务器（http://localhost:5173）

### 4. 构建生产版本

```bash
npm run build
npm start
```

## 项目结构

```
live_detection_poc/
├── client/                    # 前端代码
│   ├── src/
│   │   ├── components/
│   │   │   └── IdentityFlow.tsx  # 主要验证流程组件
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── styles.css        # 全局样式
│   ├── index.html
│   └── vite.config.ts
│
├── server/                    # 后端代码
│   ├── controllers/
│   │   ├── uploadController.js        # 文件上传控制器
│   │   └── verificationController.js  # 验证控制器
│   ├── middleware/
│   │   └── upload.js         # Multer 配置
│   ├── routes/
│   │   └── api.js            # API 路由
│   ├── services/
│   │   └── azureVerificationService.js  # Azure API 服务
│   ├── uploads/              # 上传文件存储目录
│   │   ├── temp/             # 临时文件
│   │   └── session_*/        # 会话文件夹
│   └── index.js              # 服务器入口
│
├── .env                       # 环境变量（需创建）
├── .gitignore
├── package.json
├── ENV_SETUP.md              # 环境配置指南
├── TESTING_GUIDE.md          # 测试指南
└── README.md
```

## API 端点

### 文件上传
- `POST /api/upload` - 上传身份证件图片
- `GET /api/upload/:sessionId` - 获取上传信息

### 验证会话
- `POST /api/session` - 创建 Azure Liveness Session
- `GET /api/result/:sessionId` - 获取验证结果

### 静态文件
- `GET /uploads/:sessionId/:filename` - 访问上传的文件

## 验证流程

### Step 1: 上传证件
用户上传身份证件图片，系统创建独立的 session 文件夹保存文件。

### Step 2: 确认信息
用户确认上传的图片信息。

### Step 3: 活体检测
系统调用 Azure Face API 创建 Liveness Session，并打开 Azure 验证页面。

**控制台输出示例：**
```
✅ Session created successfully!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📝 Session Details:
  • Session ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  • Auth Token: eyJhbGciOiJIUzI1Ni...
  • Redirect URL: https://...
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Step 4: 查看结果
系统自动轮询验证结果，并在完成后显示详细信息。

**成功输出示例：**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎯 Final Verification Result:
  • Status: Succeeded
  • Score: 0.95
  • Reason: N/A
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## 文件存储结构

每个验证会话在 `server/uploads/` 下创建独立文件夹：

```
server/uploads/session_1729000000000/
├── document.jpg           # 上传的身份证件
├── metadata.json          # 文件元数据
├── session.json           # Azure 会话信息
└── result.json            # 验证结果
```

## 开发指南

### 添加新功能

1. 前端组件：修改 `client/src/components/IdentityFlow.tsx`
2. API 路由：修改 `server/routes/api.js`
3. 业务逻辑：修改对应的 controller 或 service

### 调试

- 浏览器控制台：查看前端日志和网络请求
- 服务器控制台：查看后端日志和 API 调用
- 检查 `server/uploads/` 目录的文件保存情况

## 测试

📖 详细测试步骤请查看 [TESTING_GUIDE.md](./TESTING_GUIDE.md)

快速测试清单：
- [ ] 文件上传成功
- [ ] Session 创建成功并打印信息
- [ ] 控制台显示详细日志
- [ ] 验证结果正确显示
- [ ] 文件正确保存到 uploads 目录

## 注意事项

⚠️ **重要：**
- 不要将 `.env` 文件提交到版本控制
- 妥善保管 Azure API Key
- 注意 Azure API 的调用限制和费用
- `server/uploads/` 目录已在 `.gitignore` 中排除

## 故障排除

常见问题及解决方案请查看 [TESTING_GUIDE.md](./TESTING_GUIDE.md) 的"常见问题"部分。

## 许可证

MIT

## 联系方式

如有问题，请提交 Issue。
