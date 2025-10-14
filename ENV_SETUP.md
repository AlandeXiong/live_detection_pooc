# 环境变量配置说明

## 配置步骤

1. 在项目根目录创建 `.env` 文件（已在 .gitignore 中排除）

2. 添加以下配置：

```env
# Azure Face API Configuration
FACE_ENDPOINT=https://YOUR_RESOURCE_NAME.cognitiveservices.azure.com
FACE_APIKEY=your_azure_face_api_key_here

# Server Configuration
PORT=3001
NODE_ENV=development
```

## 获取 Azure Face API 凭据

### 1. 创建 Azure Face API 资源

1. 登录 [Azure Portal](https://portal.azure.com)
2. 点击"创建资源"
3. 搜索"Face"并选择"Face"服务
4. 点击"创建"
5. 填写以下信息：
   - **订阅**：选择你的 Azure 订阅
   - **资源组**：创建新的或选择现有的资源组
   - **区域**：选择离你最近的区域
   - **名称**：为你的 Face API 资源命名
   - **定价层**：选择合适的定价层（开发测试可选择 Free F0）
6. 点击"查看 + 创建"，然后点击"创建"

### 2. 获取端点和密钥

1. 资源创建完成后，进入资源页面
2. 在左侧菜单中点击"密钥和终结点"
3. 复制以下信息：
   - **终结点**：复制到 `FACE_ENDPOINT`
   - **密钥 1** 或 **密钥 2**：复制任意一个到 `FACE_APIKEY`

### 3. 示例配置

```env
FACE_ENDPOINT=https://myface-resource.cognitiveservices.azure.com
FACE_APIKEY=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6
PORT=3001
NODE_ENV=development
```

## API 说明

### 创建 Liveness Session

- **端点**: `POST ${FACE_ENDPOINT}/face/v1.2/detectLiveness-sessions`
- **返回**:
  - `sessionId`: 会话 ID
  - `authToken`: 认证令牌
  - `deviceCorrelationId`: 设备关联 ID

### 获取 Liveness 结果

- **端点**: `GET ${FACE_ENDPOINT}/face/v1.2/detectLiveness-sessions/{sessionId}`
- **返回**:
  - `status`: NotStarted | Processing | Succeeded | Failed
  - `result.livenessScore`: 活体检测分数
  - `result.failureReason`: 失败原因（如果有）

## 验证配置

启动服务器后，查看控制台输出，如果配置正确，创建 session 时会看到：

```
Azure Liveness Session created
sessionId: xxxxx-xxxxx-xxxxx-xxxxx
authToken: xxxxx...
```

## 注意事项

- ⚠️ **不要将 `.env` 文件提交到 Git 仓库**
- 🔑 **保护好你的 API 密钥**
- 💰 **注意 Azure 的使用费用**
- 📍 **选择合适的区域以降低延迟**

## 故障排除

### 错误：401 Unauthorized
- 检查 `FACE_APIKEY` 是否正确
- 确认密钥未过期

### 错误：404 Not Found
- 检查 `FACE_ENDPOINT` 格式是否正确
- 确认资源未被删除

### 错误：429 Too Many Requests
- 达到了定价层的请求限制
- 考虑升级定价层或等待限制重置

