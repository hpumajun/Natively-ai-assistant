# Meeting Lite

Meeting Lite 是基于 Natively 改造的 macOS 内部会议助手。当前优先面向 Microsoft Teams、飞书和腾讯会议桌面客户端，使用本地 Whisper/ONNX 模型转写会议音频，再把经过确认的问题发送给 DeepSeek 或其他兼容的云端大模型，最后在浮层中显示回答。

当前仓库的目标是先把最小可用链路做稳定：

```text
会议软件系统音频 ─┐
                  ├─> macOS 音频采集 ─> 本地 Whisper 转写 ─> 问题候选
可选麦克风音频 ───┘                                      │
                                                         └─> 用户确认
                                                              │
                                      DeepSeek / 云端 LLM <───┘
                                                              │
                                                        浮层显示答案
```

## 当前能力

- 仅针对 macOS 进行构建和验证，支持 Apple Silicon 和 Intel 的 Electron 构建目标。
- 采集 macOS 当前系统输出音频，并将其作为对方/面试官语音处理；Teams、飞书和腾讯会议是当前优先验证的桌面客户端。
- 系统音频是全局输出采集，不是按应用进程隔离的录音。通知声、音乐或其他系统播放内容可能进入 `interviewer` 通道，耳机使用和关闭无关通知音频可以降低干扰。
- 可选采集麦克风音频，用于识别用户自己的语音输入；麦克风内容不会自动触发会议问题回答。
- 默认使用本地 Whisper/ONNX 转写，音频不上传到 STT 云服务。
- 支持下载和管理多个本地模型，包括多语言 Whisper、Whisper Large v3 Turbo、Parakeet CTC 0.6B 等。
- 中英文混合会议应选择多语言模型，例如 `Xenova/whisper-small` 或 `onnx-community/whisper-large-v3-turbo-ONNX`。
- Parakeet CTC 0.6B、Moonshine 和带 `.en` 后缀的 Distil-Whisper/Whisper 模型当前是英文模型，不适合中文转写。
- 对系统音频中的最终转写片段进行中英文问题检测和去重。
- 检测到系统音频问题后先显示候选问题，用户点击 `Send to AI` 后才调用回答模型，不会把每个系统音频片段直接发送给模型；手动输入仍可直接用于对话。
- 回答模型支持 DeepSeek 等云端 provider；API key 通过应用设置保存到 macOS 凭据存储。
- 本地保存应用设置、模型缓存和会议数据；是否把问题及上下文发送到云端取决于所选回答 provider。

## 非目标与当前限制

- 当前不是 macOS 系统听写输入法替代品。应用不会抢占 Fn 语音输入，也不保证会议运行期间系统听写始终可用。
- 本地 STT 需要用户先安装至少一个模型；首次使用模型会下载较大的 ONNX 文件。Whisper Large v3 Turbo 的当前混合精度缓存约占 2.8 GB，实际占用取决于模型和精度配置。
- Parakeet CTC 0.6B 不能解决中文识别需求，它是英文 CTC 模型。
- 系统音频捕获依赖 macOS 的 Screen Recording / System Audio 权限；麦克风输入依赖 Microphone 权限。
- 如果会议开始后 interviewer STT 一直处于连接中或没有恢复，可在会议浮层状态区域点击 `Start global system audio...`，只重建系统音频采集和 interviewer STT，不会重启麦克风通道。
- 自动回答目前依赖“最终片段 + 置信度 + 疑问句特征”这一保守规则，不承诺识别所有隐含问题。
- 本项目是内部使用改造版。上游源码中仍可能保留未纳入当前交付路径的 provider 或兼容代码，不代表这些功能已作为 Meeting Lite 的核心能力验证。

## 环境要求

- macOS 12 或更高版本。
- Node.js 20 或更高版本，npm 10 或更高版本。
- 完整 Xcode，或能够满足原生模块编译的 Xcode Command Line Tools。
- Apple Silicon 推荐 16 GB 以上内存；较大的本地模型会明显增加内存和磁盘占用。
- 一个可用的回答模型 API key，例如 DeepSeek API key。

确认 Xcode 命令行工具路径：

```bash
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
xcodebuild -version
```

## 安装与启动

```bash
cd /Users/workspace/01-Learnskillls/06_softwaredevelopment/natively-meeting-lite
npm install
npm run build:native
npm run app:dev
```

`npm run app:dev` 会同时启动 Vite renderer 和 Electron。只需要构建 renderer 或 Electron 时可以分别运行：

```bash
npm run build
npm run build:electron
npm run typecheck:electron
```

如果本机已经有其他 Vite 服务，请不要复用 `5180` 端口；`app:dev` 的脚本要求该端口可用。

## 首次配置

1. 启动 Meeting Lite，在 `AI Providers` 中保存 DeepSeek API key，并选择可用模型。
2. 在音频设置中选择 `Local Models`。
3. 在 `Speech Engine` 的模型库安装一个本地模型。
4. 中英文会议选择多语言模型，并将其设置为 `Mic` 和/或 `System` 的转写模型。
5. 在 macOS `System Settings > Privacy & Security` 中允许 Meeting Lite 使用：
   - `Screen Recording`：采集 Teams、飞书和腾讯会议等桌面客户端播放的系统音频。
   - `Microphone`：启用麦克风通道时需要。
   - `Accessibility`：如果使用应用快捷键或全局键盘监听，需要允许。
6. 修改权限后完全退出并重新启动应用，再开始会议。

详细操作和故障排查见 [`docs/MEETING_LITE_USAGE.md`](docs/MEETING_LITE_USAGE.md)。

## 本地模型

模型通过设置页下载，缓存目录由 Electron 的 `userData` 决定，通常位于：

```text
~/Library/Application Support/natively-meeting-lite/whisper-models
```

推荐选择：

| 场景 | 模型 | 说明 |
| --- | --- | --- |
| 英文实时会议、低资源 | `onnx-community/moonshine-tiny-ONNX` | 英文，速度快，准确率适中 |
| 英文质量优先 | `onnx-community/parakeet-ctc-0.6b-ONNX` | 英文，约 583 MB，单 ONNX session |
| 中英文混合、资源有限 | `Xenova/whisper-small` | 多语言，约 466 MB |
| 中英文混合、准确率优先 | `onnx-community/whisper-large-v3-turbo-ONNX` | 多语言，当前混合精度缓存约 2.8 GB，资源占用较高 |

不要为中文会议选择 `*.en`、Moonshine 或 Parakeet；这些模型的语言能力不是中英双语。

## 会议使用流程

1. 先启动 Meeting Lite，再进入 Teams、飞书或腾讯会议桌面客户端。
2. 点击开始会议，等待系统音频和本地 STT 状态进入可用状态。
3. 对方说话后，系统输出音频会被转写为 `interviewer` 片段并显示在界面中。
4. 如果系统音频没有恢复，在浮层顶部点击 `Start global system audio...`；该操作只重建系统音频通道，完成后以 interviewer STT 状态为准。
5. 只有最终片段、置信度达到阈值且文本符合中英文疑问句特征时，才会生成 `Detected Meeting Question` 候选。
6. 检查候选内容，点击 `Send to AI` 才会发送给 DeepSeek 或当前选定的回答模型；不需要回答时点击 `Ignore`。
7. 回答会在会议浮层中流式显示。

系统音频和麦克风是两条独立通道：前者用于识别对方问题，后者主要用于识别用户自己的语音。两条通道可以使用不同的本地模型。系统音频手动恢复不会抢占或重建麦克风通道，因此不会改变 Fn 系统听写使用的麦克风路径。

## 数据边界

- 系统音频、麦克风 PCM 和本地 Whisper 推理在设备侧处理。
- 自动会议问答路径只有用户确认的候选问题，以及回答所需的上下文，才会发送到选定的云端回答模型；用户在对话框中主动提交的文本按手动问答处理。
- DeepSeek、OpenAI 兼容接口等云端 provider 的数据处理遵循对应服务商的策略；不要在内部会议中发送不应离开设备的敏感内容。
- API key 不应提交到 Git。`.env.example` 仅提供变量名示例，真实 key 应在应用设置中保存。

## 受影响代码的最小验证

本次会议链路相关改动可以优先运行以下用例：

```bash
npm run build:electron
node --test \
  electron/audio/__tests__/MeetingQuestionTrigger.test.mjs \
  electron/audio/__tests__/AutomaticMeetingAnswerConfirmation.test.mjs \
  electron/audio/__tests__/AutomaticMeetingAnswerWiring.test.mjs \
  electron/audio/__tests__/LocalWhisperPendingAudio.test.mjs \
  electron/audio/__tests__/ParakeetSingleSessionLayout2026_08_06.test.mjs \
  electron/services/__tests__/ManualSystemAudioFallback.test.mjs
```

常用完整检查：

```bash
npm run typecheck:electron
npm run build
npm run test:lib
```

## 目录说明

- `src/components/`：会议浮层、设置页和本地模型管理 UI。
- `electron/audio/`：系统音频、麦克风和本地 Whisper STT 管线。
- `electron/audio/whisper/`：模型目录、下载、硬件探测、worker 和推理配置。
- `electron/main.ts`：会议生命周期、音频事件和确认后回答流程。
- `electron/ipcHandlers.ts`、`electron/preload.ts`：renderer 与主进程之间的 IPC 边界。
- `native-module/`：Rust 音频采集、重采样和音频处理模块。
- `docs/MEETING_LITE_USAGE.md`：内部用户操作和故障排查说明。

## License

请先阅读仓库中的 [`LICENSE`](LICENSE)。本仓库沿用上游个人使用 source license；内部使用不等于获得商业分发或商业服务授权。
