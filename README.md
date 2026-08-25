# 碑刻拓片标签协作与疑难字审校平台

这是一个专为碑刻整理团队设计的拓片标签协作与疑难字审校系统，支持团队协作进行拓片数字化、文字识别和审校工作。

## 功能特性

### 核心功能
- **用户认证系统**: 支持用户注册和登录
- **项目管理**: 创建和管理多个碑刻项目
- **拓片管理**: 上传拓片图片URL，管理项目内的所有拓片
- **字符框选**: 在拓片图片上拖拽框选单个字符区域
- **释文录入**: 为每个框选的字符录入释文
- **标签系统**: 为字符添加标签（异体字、古文字、楷书、隶书、篆书、行书、草书、残缺等）
- **疑难字状态管理**: 支持三种状态：待复核、已确认、存疑
- **审校协作**: 团队成员可以添加审校意见和讨论
- **版本历史**: 记录每次修改的版本历史，支持回溯

### 数据可视化
- **项目进度统计**: 显示总项目数、活跃项目数
- **字符状态统计**: 已确认、待复核、存疑字符数量
- **审校趋势**: 近7天审校工作量趋势图
- **标签分布**: 各类标签使用情况饼图
- **项目进度条**: 每个项目的完成进度可视化

## 技术栈

### 前端
- **React 18**: 用户界面库
- **TypeScript**: 类型安全
- **Ant Design 5**: UI组件库
- **ECharts**: 数据可视化图表库
- **React Router**: 路由管理
- **Axios**: HTTP客户端

### 后端
- **Node.js**: 运行环境
- **Express**: Web框架
- **SQLite**: 嵌入式数据库
- **JWT**: 身份认证
- **bcryptjs**: 密码加密

## 项目结构

```
zxy-1338-1/
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── database/        # 数据库相关
│   │   │   ├── db.js        # 数据库连接
│   │   │   └── init.js      # 数据库初始化脚本
│   │   ├── middleware/       # 中间件
│   │   │   └── auth.js      # 认证中间件
│   │   ├── routes/           # API路由
│   │   │   ├── auth.js      # 用户认证
│   │   │   ├── projects.js  # 项目管理
│   │   │   ├── rubbings.js  # 拓片管理
│   │   │   ├── characters.js # 字符管理
│   │   │   ├── tags.js      # 标签管理
│   │   │   ├── reviews.js   # 审校意见
│   │   │   └── dashboard.js # 仪表盘数据
│   │   └── server.js        # 服务器入口
│   ├── data/                # 数据库文件目录（自动创建）
│   └── package.json
├── frontend/                # 前端应用
│   ├── src/
│   │   ├── components/      # 公共组件
│   │   │   └── Layout.tsx  # 布局组件
│   │   ├── contexts/        # React Context
│   │   │   └── AuthContext.tsx # 认证上下文
│   │   ├── pages/           # 页面组件
│   │   │   ├── Login.tsx    # 登录页
│   │   │   ├── Dashboard.tsx # 仪表盘
│   │   │   ├── Projects.tsx # 项目管理页
│   │   │   └── RubbingEditor.tsx # 拓片编辑器
│   │   ├── services/        # API服务
│   │   │   └── api.ts       # API封装
│   │   ├── types/           # TypeScript类型定义
│   │   │   └── index.ts
│   │   ├── main.tsx         # 应用入口
│   │   ├── App.tsx          # 主应用组件
│   │   └── index.css        # 全局样式
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
└── package.json             # 根项目配置
```

## 快速开始

### 环境要求
- Node.js >= 16.0.0
- npm >= 8.0.0

### 安装步骤

1. **安装所有依赖**
```bash
npm run install:all
```

2. **初始化数据库**
```bash
npm run init:db
```

3. **启动后端服务** (端口: 3001)
```bash
npm run dev:backend
```

4. **启动前端开发服务** (端口: 3000)
```bash
npm run dev:frontend
```

### 默认账号

数据库初始化后会自动创建两个测试账号：

- **管理员账号**: admin / 123456
- **普通用户账号**: user1 / 123456

## 使用说明

### 1. 登录系统
访问 http://localhost:3000，使用默认账号登录或注册新账号。

### 2. 创建项目
- 进入"项目管理"页面
- 点击"新建项目"按钮
- 填写项目名称和描述

### 3. 添加拓片
- 在项目列表中点击选择一个项目
- 点击"添加拓片"按钮
- 填写拓片名称和图片URL

### 4. 字符框选和释文录入
- 点击拓片卡片进入编辑器
- 在左侧图片区域拖拽鼠标框选字符区域
- 点击已框选的字符区域进行编辑
- 在右侧面板录入释文
- 设置字符状态（待复核/已确认/存疑）
- 添加标签

### 5. 审校协作
- 选择字符后切换到"审校意见"标签
- 输入审校意见并提交
- 团队成员可以看到所有历史审校记录

### 6. 查看版本历史
- 选择字符后切换到"版本历史"标签
- 查看该字符的所有修改记录

### 7. 数据统计
- 进入"仪表盘"页面
- 查看项目进度、字符统计和审校趋势

## API接口文档

### 认证接口
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册

### 项目接口
- `GET /api/projects` - 获取项目列表
- `POST /api/projects` - 创建项目
- `GET /api/projects/:id` - 获取项目详情
- `PUT /api/projects/:id` - 更新项目
- `DELETE /api/projects/:id` - 删除项目

### 拓片接口
- `GET /api/rubbings` - 获取拓片列表
- `POST /api/rubbings` - 创建拓片
- `GET /api/rubbings/:id` - 获取拓片详情
- `PUT /api/rubbings/:id` - 更新拓片
- `DELETE /api/rubbings/:id` - 删除拓片

### 字符接口
- `GET /api/characters` - 获取字符列表
- `POST /api/characters` - 创建字符
- `GET /api/characters/:id` - 获取字符详情
- `PUT /api/characters/:id` - 更新字符
- `DELETE /api/characters/:id` - 删除字符
- `GET /api/characters/:id/versions` - 获取字符版本历史
- `POST /api/characters/:id/tags` - 添加标签
- `DELETE /api/characters/:id/tags/:tagId` - 移除标签

### 标签接口
- `GET /api/tags` - 获取标签列表
- `POST /api/tags` - 创建标签
- `PUT /api/tags/:id` - 更新标签
- `DELETE /api/tags/:id` - 删除标签

### 审校接口
- `GET /api/reviews/character/:characterId` - 获取字符的审校意见
- `POST /api/reviews` - 提交审校意见
- `DELETE /api/reviews/:id` - 删除审校意见

### 仪表盘接口
- `GET /api/dashboard` - 获取仪表盘统计数据

## 开发说明

### 后端开发
后端使用 Express + SQLite，代码位于 `backend/src/` 目录。

- 数据库文件会自动创建在 `backend/data/` 目录
- 修改数据库结构需要重新运行 `npm run init:db`

### 前端开发
前端使用 React + TypeScript + Vite，代码位于 `frontend/src/` 目录。

- 开发模式支持热更新
- 构建产物输出到 `frontend/dist/` 目录

## 注意事项

1. **图片URL**: 目前系统只支持通过URL方式引用拓片图片，暂不支持直接上传图片文件
2. **数据库备份**: 建议定期备份 `backend/data/rubbing.db` 数据库文件
3. **生产环境**: 生产部署时请修改JWT密钥并配置HTTPS

## 许可证

MIT License
