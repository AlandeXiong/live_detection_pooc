# 测试指南 - Azure Liveness Detection

## 准备工作

### 1. 配置环境变量

在项目根目录创建 `.env` 文件：

```bash
cp ENV_SETUP.md .env
```

然后编辑 `.env` 文件，填入你的 Azure Face API 凭据：

```env
FACE_ENDPOINT=https://YOUR_RESOURCE_NAME.cognitiveservices.azure.com
FACE_APIKEY=your_azure_face_api_key_here
PORT=3001
NODE_ENV=development
```

### 2. 启动开发服务器

```bash
npm run dev
```

这会同时启动：
- 后端服务器（端口 3001）
- 前端开发服务器（Vite）

## 测试流程

### Step 1: 上传身份证件图片

1. 打开浏览器，访问 `http://localhost:5173`（或 Vite 显示的端口）
2. 点击 "Choose File" 按钮
3. 选择一张身份证件图片（支持 jpeg, png, gif, webp, bmp）
4. 文件会自动上传到服务器

**预期结果：**
- 图片会显示预览
- 显示绿色提示：`✓ File uploaded successfully (Session: session_xxxxx)`
- 浏览器控制台显示上传成功的日志

### Step 2: 确认信息

1. 点击 "Next" 按钮进入确认页面
2. 检查上传的图片是否正确
3. 点击 "Proceed to Liveness" 按钮

**预期结果：**
- 浏览器控制台会打印：

```
🚀 Creating Azure Liveness Session...
📋 Configuration: { timeoutSeconds: 180, maxRetries: 2, uploadedSessionId: "session_xxxxx" }
```

### Step 3: 创建 Liveness Session

点击 "Proceed to Liveness" 后：

**成功情况 - 浏览器控制台输出：**

```
✅ Session created successfully!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📝 Session Details:
  • Session ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  • Auth Token: eyJhbGciOiJIUzI1Ni...
  • Redirect URL: https://...
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**服务器控制台输出：**

```
Azure Liveness Session created
sessionId: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
authToken: eyJhbGciOiJIUzI1Ni...
```

**失败情况 - 如果未配置 API Key：**

```
❌ Session creation failed: { message: "Failed to create liveness session: ..." }
```

**页面显示：**
- 会自动跳转到 Step 3
- 显示 Session ID 和 Auth Token
- 显示当前状态
- 新标签页会打开 Azure 验证页面

### Step 4: 完成活体检测

在新打开的 Azure 验证页面：
1. 允许摄像头访问
2. 按照指示完成面部识别
3. 完成后关闭该窗口

### Step 5: 查看结果

回到原页面：
1. 系统每 3 秒自动轮询结果
2. 也可以手动点击 "Refresh Result" 按钮

**浏览器控制台输出（轮询）：**

```
🔄 Polling verification result for session: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
📊 Verification Status: Processing
📦 Full Result: { sessionId: "...", status: "Processing", ... }
```

**验证成功时：**

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎯 Final Verification Result:
  • Status: Succeeded
  • Score: 0.95
  • Reason: N/A
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**页面显示：**
- 绿色背景的成功提示：`✅ Verification Succeeded`
- 显示 Liveness Score
- 显示完整的 JSON 响应

## 文件存储验证

检查服务器端文件保存：

```bash
ls -la server/uploads/session_*/
```

每个 session 文件夹应包含：
- `document.[ext]` - 上传的身份证件图片
- `metadata.json` - 文件上传元数据
- `session.json` - Azure 会话信息
- `result.json` - 验证结果（验证完成后）

### 查看文件内容

```bash
# 查看元数据
cat server/uploads/session_*/metadata.json

# 查看会话信息
cat server/uploads/session_*/session.json

# 查看验证结果
cat server/uploads/session_*/result.json
```

## 常见问题

### 1. 上传文件失败

**错误：** `Failed to upload file`

**解决方案：**
- 检查文件格式（只支持图片）
- 检查文件大小（限制 10MB）
- 检查服务器是否正常运行

### 2. Session 创建失败

**错误：** `Failed to create verification session`

**解决方案：**
- 检查 `.env` 文件中的 `FACE_ENDPOINT` 和 `FACE_APIKEY`
- 确认 Azure Face API 资源已创建
- 检查 API Key 是否有效
- 查看服务器控制台的详细错误信息

### 3. 无法获取验证结果

**错误：** `Failed to fetch verification result`

**解决方案：**
- 确认已在 Azure 页面完成验证
- 手动点击 "Refresh Result" 重试
- 检查 Session ID 是否正确
- 查看服务器控制台错误

### 4. 网络错误

**错误：** `AggregateError [ECONNREFUSED]`

**解决方案：**
- 确认后端服务器正在运行
- 检查端口 3001 是否被占用
- 重启开发服务器

## 调试技巧

### 1. 打开浏览器开发者工具

```
Chrome/Edge: F12 或 Cmd+Option+I (Mac)
```

在 Console 标签页查看所有日志输出

### 2. 查看网络请求

在 Network 标签页：
- 查看 `/api/upload` 请求
- 查看 `/api/session` 请求
- 查看 `/api/result/:sessionId` 请求
- 检查请求和响应的详细信息

### 3. 服务器日志

服务器控制台会显示：
- 文件上传日志
- Session 创建日志
- API 请求日志
- 错误详情

## 测试清单

- [ ] 文件上传成功
- [ ] 图片预览正常
- [ ] Session 创建成功
- [ ] 控制台显示 Session ID 和 Auth Token
- [ ] 新窗口打开 Azure 验证页面
- [ ] 完成活体检测
- [ ] 自动轮询获取结果
- [ ] 显示最终验证结果
- [ ] 服务器保存了所有文件
- [ ] metadata.json 包含文件信息
- [ ] session.json 包含会话信息
- [ ] result.json 包含验证结果

## 成功标准

✅ **完整流程成功的标志：**

1. 浏览器控制台显示所有关键日志（带 emoji 图标）
2. 每个步骤都有清晰的状态反馈
3. 服务器 `uploads` 目录下创建了 session 文件夹
4. 文件夹包含 4 个文件（document, metadata.json, session.json, result.json）
5. 最终页面显示验证成功或失败的结果

