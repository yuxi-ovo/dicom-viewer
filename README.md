<div align="center">

# DICOM Viewer

一款面向本地 DICOM 序列的纯前端医学影像浏览器，支持 MPR 多平面重建、360° 空间定位、3D 体渲染与常用测量工具。[![React](https://img.shields.io/badge/React-19.1-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cornerstone3D](https://img.shields.io/badge/Cornerstone3D-4.3.4-20C997)](https://www.cornerstonejs.org/)
[![VTK.js](https://img.shields.io/badge/VTK.js-34.11-F37626)](https://kitware.github.io/vtk-js/)
[![Local Processing](https://img.shields.io/badge/DICOM-Local%20Processing-2DD4BF)](#隐私与数据安全)
[![GitHub Pages](https://img.shields.io/badge/在线体验-GitHub%20Pages-2EA44F?logo=github)](https://yuxi-ovo.github.io/dicom-viewer/)

</div>

![DICOM Viewer 项目界面](marketing/dicom-promo-01.png)

## 项目简介

DICOM Viewer 是一个可独立部署的 Web 医学影像浏览器。用户从本机选择包含同一序列的 DICOM 文件夹后，应用会直接在浏览器中完成文件读取、序列校验、体数据构建和可视化，不依赖账号系统、数据库或业务后端。

项目聚焦于 DICOM 浏览与交互本身，适合用于医学影像 Web 可视化学习、功能原型、科研辅助工具和二次开发基础工程。

> [!IMPORTANT]
> 本项目目前仅用于技术研究、教学演示和非诊断场景，不属于经过认证的医疗器械软件，不应直接用于临床诊断或治疗决策。

## 目录

- [核心功能](#核心功能)
- [界面预览](#界面预览)
- [技术栈](#技术栈)
- [工作原理](#工作原理)
- [快速开始](#快速开始)
- [使用说明](#使用说明)
- [项目结构](#项目结构)
- [可用命令](#可用命令)
- [生产构建与部署](#生产构建与部署)
- [隐私与数据安全](#隐私与数据安全)
- [浏览器兼容性](#浏览器兼容性)
- [常见问题](#常见问题)
- [参与开发](#参与开发)
- [后续规划](#后续规划)
- [免责声明](#免责声明)
- [许可说明](#许可说明)

## 核心功能

| 模块 | 能力 | 说明 |
| --- | --- | --- |
| 本地文件夹读取 | DICOM 文件夹选择 | 通过浏览器文件夹选择能力批量读取本地 `.dcm` 文件 |
| 序列校验 | Series UID 一致性检查 | 检测到多个不同序列时停止加载，避免错误地混合重建 |
| 影像视图 | MPR 多平面重建 | 同时显示轴位、冠状位和矢状位视图，并支持切片联动 |
| 360° 视图 | 多视图空间定位 | 组合三平面切片与空间定位视图，提供片厚及显示区间控制 |
| 3D 视图 | GPU 体渲染 | 支持体数据重建、轨迹球旋转和渲染参数调节 |
| 图像操作 | 缩放、旋转与翻转 | 支持放大、缩小、平移、平面旋转、水平翻转和垂直翻转 |
| 测量标注 | 长度、角度与自由描边 | 在影像视图中创建测量结果，并在侧栏集中查看或删除 |
| 显示调节 | 窗位、窗宽与区间 | 调整 VOI 显示范围，适配不同组织与灰度区间 |
| 3D 参数 | 裁剪、色彩与透明度 | 提供 X/Y/Z 裁剪、传递函数、采样距离、环境光和漫反射调节 |
| 响应式界面 | 桌面与窄屏布局 | 工具栏和侧边控制区会根据可用空间调整布局 |

### 视图模式

- **影像视图**：用于轴位、冠状位和矢状位浏览，也是测量、标注、翻转、旋转和缩放工具的主要工作区。
- **360° 视图**：以三平面加空间定位视图展示序列，可调节各轴片厚、窗位/窗宽和显示区间。
- **3D 视图**：对序列进行体渲染，支持裁剪、颜色/透明度传递函数、光照、采样距离和清晰度控制。

## 界面预览

<table>
  <tr>
    <td width="50%" align="center">
      <img src="marketing/dicom-promo-02.png" alt="MPR 多平面重建与 360 度视图" />
      <br />
      <sub>MPR 多平面重建与 360° 空间定位</sub>
    </td>
    <td width="50%" align="center">
      <img src="marketing/dicom-promo-03.png" alt="DICOM 三维体渲染" />
      <br />
      <sub>3D 体渲染、裁剪及色彩/透明度控制</sub>
    </td>
  </tr>
</table>

> 仓库不附带患者 DICOM 数据。请使用已完成匿名化处理、且有权使用的测试序列进行体验。

## 技术栈

| 分类 | 技术 | 用途 |
| --- | --- | --- |
| 前端框架 | React 19、TypeScript 5 | 组件开发、类型约束与应用运行时 |
| UI | Ant Design 5、Sass Modules | 界面组件、主题和响应式样式 |
| DICOM 核心 | Cornerstone3D Core / Tools | 影像加载、视口渲染、相机控制和测量工具 |
| DICOM 解析 | Cornerstone DICOM Image Loader、dicom-parser、dcmjs | 本地文件解析与元数据读取 |
| 三维渲染 | VTK.js | 体渲染、裁剪和传递函数相关能力 |
| 影像处理 | ITK/WASM | 浏览器端 DICOM 处理流水线 |
| 状态管理 | MobX | 文件、工具、测量和控件状态管理 |
| 国际化 | i18next、react-i18next | 中英文界面文案支持 |
| 工程化 | Webpack 5、Jest、ESLint | 开发服务器、生产构建和质量检查 |

## 工作原理

```mermaid
flowchart LR
    A["选择本地 DICOM 文件夹"] --> B["浏览器 File API 读取文件"]
    B --> C["解析 Series Instance UID"]
    C --> D{"是否属于同一序列"}
    D -- 否 --> E["停止加载并提示重新选择"]
    D -- 是 --> F["Cornerstone 注册 Image ID"]
    F --> G["构建并缓存体数据"]
    G --> H["MPR 影像视图"]
    G --> I["360° 空间定位视图"]
    G --> J["3D 体渲染视图"]
    H --> K["测量、窗宽窗位及视图操作"]
    I --> L["片厚、区间及空间定位"]
    J --> M["裁剪、传递函数及光照调节"]
```

DICOM 文件以浏览器 `File` 对象进入应用。Cornerstone DICOM Image Loader 负责注册和解码切片，Cornerstone3D 根据切片构建体数据并管理各视口；VTK.js 与 Cornerstone 的三维渲染能力共同完成体渲染和显示参数控制。更换文件夹或刷新页面时，当前浏览器会话中的缓存与测量状态会被重新建立。

## 快速开始

### 环境要求

| 环境 | 建议版本 |
| --- | --- |
| Node.js | 18 或更高版本 |
| Yarn | 1.22.x（项目包含 `yarn.lock`） |
| 浏览器 | 最新稳定版 Chrome 或 Edge |
| 图形能力 | 支持 WebGL 2 的独立或集成显卡 |
| 内存 | 建议 8 GB 以上；大体积序列建议 16 GB 以上 |

### 安装依赖

```bash
cd dicom-viewer
yarn install
```

### 启动开发服务器

```bash
yarn start
```

启动成功后访问：

```text
http://localhost:3000
```

如果 `3000` 端口已被占用，可以临时指定其他端口：

```bash
PORT=3001 yarn start
```

## 使用说明

1. 使用 Chrome 或 Edge 打开应用。
2. 点击左上角的 **选择 DICOM 文件夹**。
3. 选择一个包含同一 DICOM Series 的本地目录。
4. 等待文件解析、体数据构建和三个视图完成渲染。
5. 点击目标视口后，通过顶部工具栏执行测量、翻转、旋转或缩放。
6. 使用右上角的模式按钮切换影像视图、360° 视图和 3D 视图。
7. 在右侧 **控件** 面板调整显示参数，在 **测量** 面板查看测量记录。

### 输入数据要求

| 项目 | 当前要求 |
| --- | --- |
| 文件格式 | 文件扩展名为 `.dcm` |
| 文件数量 | 当前加载逻辑要求多于 10 个文件 |
| 序列范围 | 一次选择的有效文件应属于同一 Series Instance UID |
| 文件来源 | 本机文件夹，不支持远程 URL 或在线影像库 |
| 数据保存 | 不持久化；刷新页面后需要重新选择文件夹 |

> [!TIP]
> 如果一个检查目录中包含多个序列，请先按序列拆分目录，再逐个打开。这样可以避免将不同层厚、方向或扫描范围的切片混合到同一体数据中。

## 项目结构

```text
dicom-viewer/
├── config/                         # Webpack、开发服务器、Jest 等工程配置
├── marketing/                      # GitHub README 与产品宣传配图
│   ├── dicom-promo-01.png
│   ├── dicom-promo-02.png
│   ├── dicom-promo-03.png
│   └── render_promos.py            # 宣传图合成脚本
├── public/
│   ├── pipelines/                  # ITK/WASM DICOM 处理流水线及压缩 WASM 文件
│   └── index.html                  # HTML 模板
├── scripts/                        # start、build、test 命令入口
├── src/
│   ├── assets/imgs/dicom/          # 工具栏与视图模式图标
│   ├── components/                 # 通用滚动等基础组件
│   ├── config/                     # 主题、语言、设备及界面常量
│   ├── locales/                    # 中英文翻译资源
│   ├── pages/Dicom/                # DICOM 浏览器主页面
│   │   └── components/             # 视口、工具栏、测量和参数控制组件
│   ├── stores/                     # MobX 状态模型
│   ├── types/                      # TypeScript 类型定义
│   ├── utils/                      # DICOM、传递函数和通用工具
│   ├── App.tsx                     # 应用根组件
│   └── index.tsx                   # 浏览器入口
├── package.json
├── tsconfig.json
└── yarn.lock
```

### 主要模块职责

| 路径 | 职责 |
| --- | --- |
| `src/pages/Dicom/index.tsx` | Cornerstone 初始化、文件加载、视口创建、模式切换和渲染生命周期 |
| `src/pages/Dicom/components/HeaderContent/` | 顶部工具栏与三种视图模式入口 |
| `src/pages/Dicom/components/InterView/` | 多平面交互视图与空间定位 |
| `src/pages/Dicom/components/Widget/` | 根据当前模式分发影像、360° 和 3D 控件 |
| `src/pages/Dicom/components/Widget3D/` | 裁剪、传递函数、光照、采样和清晰度控制 |
| `src/stores/` | DICOM 文件、测量记录、工具选择和控件参数状态 |
| `src/utils/dicom.ts` | 色彩/透明度传递函数及 DICOM 辅助逻辑 |
| `public/pipelines/` | 浏览器运行时需要加载的 ITK/WASM 资源 |

## 可用命令

| 命令 | 作用 |
| --- | --- |
| `yarn start` | 启动开发服务器并监听源码变更 |
| `yarn build` | 生成优化后的生产文件到 `build/` |
| `yarn test` | 启动 Jest 交互式测试运行器 |
| `yarn test --watchAll=false --passWithNoTests` | 单次执行测试；当前尚无测试文件时也可正常结束 |
| `yarn tsc --noEmit` | 执行 TypeScript 类型检查，不生成文件 |

## 生产构建与部署

### GitHub Pages

仓库已经通过 GitHub Actions 自动部署到：

**<https://yuxi-ovo.github.io/dicom-viewer/>**

每次向 `main` 分支推送代码时，`.github/workflows/deploy-pages.yml` 会自动完成依赖安装、类型检查、测试、生产构建和 Pages 发布，也可以在 GitHub Actions 页面手动触发部署。

### 构建静态资源

```bash
yarn build
```

构建结果位于 `build/`。本项目运行时不要求业务后端，可以部署到 Nginx、Apache、对象存储静态站点或其他能够提供 HTTPS 静态文件服务的平台。

部署时必须完整保留 `build/` 内的目录结构，尤其是由 `public/pipelines/` 复制生成的 JavaScript 与 WASM 资源。推荐部署在域名根路径；如果部署到子路径，请同步配置 Webpack 公共路径和静态服务器基础路径。

### Nginx 示例

下面是纯静态部署的最小示例。请将 `/var/www/dicom-viewer/build` 替换为实际构建目录：

```nginx
server {
    listen 80;
    server_name example.com;

    root /var/www/dicom-viewer/build;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /pipelines/ {
        try_files $uri =404;
        expires 7d;
        add_header Cache-Control "public";
    }
}
```

生产环境建议启用 HTTPS。虽然本地开发地址可以在 HTTP 下使用，但浏览器的部分文件与安全能力在安全上下文中表现更稳定。

## 隐私与数据安全

- DICOM 文件通过浏览器文件选择器读取，不会由本项目主动上传到服务器。
- 当前独立版本不包含登录、用户、角色、数据库、远程文件库或 PACS 接口。
- 影像数据和测量记录仅存在于当前页面运行时内存及 Cornerstone 缓存中。
- 刷新或关闭页面会结束当前查看会话；本项目不提供影像持久化。
- 主题和语言偏好可能写入浏览器 `localStorage`，但其中不包含 DICOM 像素数据。

浏览器端处理并不等同于自动满足隐私法规。若在真实业务中处理健康信息，部署方仍需完成访问控制、终端安全、日志策略、数据脱敏、合规评估和用户授权等工作。

## 浏览器兼容性

| 浏览器 | 支持情况 | 说明 |
| --- | --- | --- |
| Chrome 最新版 | 推荐 | 支持 `webkitdirectory`、WebGL 2 和所需文件 API |
| Edge 最新版 | 推荐 | Chromium 内核，与 Chrome 能力接近 |
| Firefox | 有限 | 文件夹选择行为可能与 Chromium 不一致 |
| Safari | 有限 | 不同版本对文件夹选择、WASM 和 WebGL 的支持存在差异 |
| 移动浏览器 | 不推荐 | 内存、GPU 性能和本地文件夹选择能力通常不足 |

### 性能提示

- DICOM 序列越大，首次解析、体数据构建和 3D 渲染耗时越长。
- 浏览器可用内存会限制可加载序列的尺寸；遇到页面崩溃时应先尝试较小序列。
- 3D 视图依赖 GPU 和 WebGL。集成显卡设备可优先选择较低清晰度与较大采样距离。
- 首次进入 3D 或 360° 模式可能需要额外时间建立对应体数据与渲染引擎。

## 常见问题

### 点击按钮后无法选择文件夹

请使用最新版 Chrome 或 Edge，并确认浏览器允许页面访问本地文件。该功能依赖非标准但广泛实现的 `webkitdirectory` 属性。

### 选择文件夹后提示数据量太少

当前加载逻辑要求目录中包含多于 10 个文件。请确认切片文件扩展名为 `.dcm`，并选择完整序列目录。

### 提示包含多个不同序列

所选目录内存在不同的 Series Instance UID。请将不同序列拆分到独立目录后重新选择。

### 页面打开但影像区域为空

依次检查以下项目：

1. 浏览器开发者工具中是否存在 DICOM 解码、WebGL 或内存错误。
2. 文件是否为应用当前支持的 DICOM 图像切片，而不是报告、压缩包或其他附件。
3. 序列是否拥有足够且连续的切片，以及必要的方向和空间元数据。
4. 浏览器是否启用了硬件加速，显卡是否支持 WebGL 2。

### 3D 视图卡顿或浏览器内存不足

先关闭其他高内存页面，使用较小的 DICOM 序列，并在 3D 控件中降低清晰度或调整采样距离。浏览器端体渲染会同时消耗系统内存与显存。

### 部署后出现 `pipelines/*.js` 或 WASM 资源 404

确认部署的是完整 `build/` 目录，而不只是 `index.html` 和主 JavaScript 文件；同时检查静态服务器没有拦截 `.wasm.zst` 等资源。

### 刷新部署后的页面出现 404

将静态服务器配置为 SPA 回退模式，使未命中的页面请求返回 `index.html`。Nginx 可使用上文示例中的 `try_files` 配置。

### `3000` 端口已被占用

```bash
PORT=3001 yarn start
```

## 参与开发

欢迎通过 Issue 报告可复现的问题，也欢迎提交 Pull Request。建议在提交代码前完成以下检查：

```bash
yarn tsc --noEmit
yarn test --watchAll=false --passWithNoTests
yarn build
```

提交功能变更时，请尽量同时说明：

- 使用的浏览器、操作系统和显卡环境；
- DICOM 数据的模态、切片数量及是否经过匿名化；
- 问题复现步骤、预期结果和实际结果；
- 涉及界面调整时提供修改前后的截图；
- 不要将包含患者隐私或无权公开的 DICOM 文件提交到仓库。

## 后续规划

以下内容是可选的未来方向，不代表当前版本已经实现：

- 完善自动化测试与跨浏览器回归测试；
- 增加可配置的窗宽窗位预设；
- 优化大序列的渐进加载、缓存和内存回收；
- 提供测量结果的本地导入与导出；
- 评估匿名化、本地索引和多序列管理能力；
- 以可选扩展方式接入 DICOMweb / PACS，而不影响纯本地使用模式。

## 免责声明

本项目按现状提供，不对医学准确性、诊断结论、数据完整性、特定设备兼容性或任何临床用途作出保证。测量结果会受到 DICOM 元数据、像素间距、重建参数、浏览器实现和用户操作的影响。在任何医疗、科研或生产场景中使用前，应由具备相应资质的专业人员独立验证，并遵守适用的法律法规和组织安全制度。

## 许可说明

当前仓库尚未附带 `LICENSE` 文件，因此默认不授予复制、修改、分发或商业使用本项目代码的开源许可。准备公开发布前，请由项目所有者选择并添加与发布目标及第三方依赖兼容的许可证。

项目引用的第三方库分别遵循其各自的许可证，发布或再分发前请一并核对依赖许可要求。

---

<div align="center">
  <sub>Built with Cornerstone3D, VTK.js, ITK/WASM, React and TypeScript.</sub>
</div>
