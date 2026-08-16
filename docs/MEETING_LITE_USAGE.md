# Meeting Lite 使用说明

本文档站在用户角度描述 Meeting Lite 提供的能力：**你想做什么 → 你操作什么 → 产品输出什么**。当前优先验证 Microsoft Teams、飞书和腾讯会议桌面客户端；Zoom、Google Meet 等上游兼容代码不代表本版本已完成同等验证。

> 面向内部使用的完整文档体系（需求 → 架构 → 模块 → 详细设计）沉淀在 AI-wiki：`/Users/workspace/AI-wiki/Meeting-Lite/00-索引/INDEX-MeetingLite.md`。

## 1. 这个产品帮你做什么

Meeting Lite 是一个会议问答助手。你在开会时（面试、答疑、技术讨论），它从旁监听对方说的话，帮你做两件事：

| 你想做什么 | 你怎么做 | 产品输出什么 |
|---|---|---|
| 对方提了一个问题，希望拿到可直接念出来的回答 | 什么都不用做，正常开会 | 浮层出现 `Detected Meeting Question`，点击 `Send to AI` 得到回答 |
| 对方的问题没被自动识别，或你想用自己的话重新提问 | 点击浮层的 `Answer` 按钮，对着麦克风说出问题，再点一次停止 | 你说的话被转成文字发给 AI，得到回答 |
| 手动输入问题 | 在浮层输入框直接打字 | 回答直接显示 |
| 确认系统音频是否工作 | 点击 `Start global system audio...` | 系统音频重新连接，恢复对方声音的监听 |

---

## 2. 三种"麦克风使用者"的说明

开会有三种东西可能占用麦克风，它们互不干扰的关系如下：

| 使用者 | 干什么 | 与其它使用者冲突吗 |
|---|---|---|
| **会议软件（Teams / 飞书 / 腾讯会议）的 mic 按钮** | 把你说话的声音传给对方 | 与 Meeting Lite 的 Answer 录音**不冲突**。macOS 以共享模式打开麦克风，两者可同时工作 |
| **Meeting Lite 的 `Answer` 按钮** | 复用 Meeting Lite 自己的麦克风通道，把你复述/说的问题录下来发给 AI | 与会议软件 mic **不冲突**。开会说话对方能听到，按 Answer 也能录到你说话的内容 |
| **macOS 系统 Fn 听写** | 系统级语音输入 | **会与上面两者争用**。Meeting Lite 不使用 Fn 听写，如果要用 Fn，先停止 Meeting Lite 的麦克风通道 |

> **重要**：Meeting Lite 的 `Answer` 按钮不是系统听写，它走的是应用自己的麦克风转写通道。所以你**不需要**为了用 Answer 而先关掉任何东西——开着会议 mic 的同时按 Answer 录音，两边都能听到你说话。

---

## 3. 配置顺序

### 3.1 配置回答模型（云端）

打开设置页的 `AI Providers`：

1. 选择 `DeepSeek` 或其他可用的回答 provider。
2. 输入 API key 并保存。
3. 选择一个可用的文本模型。
4. 关闭设置页后重新打开，确认 provider 和模型仍然存在。

回答模型是云端服务。API key 不参与本地语音转写，也不会替代本地 STT 模型。用户在对话框中主动提交的文本仍可直接发送给回答模型。

### 3.2 配置本地语音转写（本机）

打开音频设置，选择 `Local Models`：

1. 在 `Model Library` 中安装模型。
2. 在 `Speech Engine` 中选择 `Mic` 和 `System` 模型。
3. 中英文会议使用没有 `.en` 后缀的 Whisper 模型。
4. 保存后等待状态变为可用，再开始会议。

模型语言选择：

| 模型 | 中文 | 英文 | 适用场景 |
| --- | --- | --- | --- |
| `Xenova/whisper-tiny` | 支持 | 支持 | 低资源、快速验证 |
| `Xenova/whisper-small` | 支持 | 支持 | 中英文会议的默认选择 |
| `onnx-community/whisper-large-v3-turbo-ONNX` | 支持 | 支持 | 质量优先，内存占用更高 |
| `onnx-community/parakeet-ctc-0.6b-ONNX` | 不支持 | 支持 | 英文会议 |
| `onnx-community/moonshine-tiny-ONNX` | 不支持 | 支持 | 英文实时低延迟 |

---

## 4. macOS 权限

在 `System Settings > Privacy & Security` 中检查 Meeting Lite：

- `Screen Recording`：系统音频通道所需。Teams、飞书或腾讯会议的音频没有进入转写时，首先检查这里。
- `Microphone`：麦克风通道所需。启用麦克风时，应用会请求该权限。
- `Accessibility`：全局快捷键或键盘监听所需。

**会议软件也需要自己的麦克风权限**。Meeting Lite 和会议软件是互相独立的授权，缺失任何一个都会导致对应那侧的"听不到"。

权限刚刚变更时，退出应用进程并重新启动。仅关闭浮层或设置窗口不一定会重新初始化 macOS TCC 权限状态。

---

## 5. 正常会议流程

1. 启动 Meeting Lite。
2. 确认本地模型和回答 provider 已配置。
3. 点击开始会议。
4. 进入 Teams、飞书或腾讯会议桌面客户端。
5. 等待系统音频状态从连接中变为可用。
6. 如果 interviewer 状态持续连接中、失败或没有转写，在浮层状态区域点击 `Start global system audio...`。
7. 等待系统音频重新建立，并以 interviewer STT 状态和转写结果判断是否恢复。
8. 对方提出问题后，等待最终转写片段。
9. 在 `Detected Meeting Question` 中检查识别结果。
10. 点击 `Send to AI` 后等待回答；点击 `Ignore` 可丢弃本次候选。

应用不会把每一段系统音频直接发送给回答模型。自动问答路径需要经过以下门槛：

```text
系统音频
  -> 本地 STT
  -> interviewer 最终片段
  -> 置信度和中英文疑问句检测
  -> 去重
  -> 用户确认
  -> 云端回答模型
```

麦克风通道与系统音频通道分离。麦克风转写用于用户自己的语音输入，不会因为用户说了一句疑问句就自动触发对方问题回答。

### 5.1 Answer 手动录音（你的主路径）

当对方的问题没有被自动识别成候选，或你想用自己的话重新表述问题：

1. 点击浮层上的 `Answer` 按钮（开始录音）。
2. 对着麦克风说出问题，例如把对方的问题复述一遍。
3. 再次点击 `Answer`（此时显示为 `Stop`）停止录音。
4. 你说的话被转成文字，作为问题发给 AI，回答直接显示在浮层。

要点：

- **与会议软件 mic 共存**：你开着会议 mic 说话对方能听到，同时 Answer 录音也能录到你说的内容，两者互不冲突。
- Answer 录音只发送给你自己的 AI，不会进入 interviewer 自动问答管道，也不会触发 `Detected Meeting Question`。
- 如果说的内容为空，会提示"未检测到语音"。

### 5.2 系统音频手动恢复

自动采集失败时，浮层会在会议进行中显示 `Start global system audio...`。点击后执行以下操作：

- 检查系统音频权限；
- 销毁并重建 `SystemAudioCapture`；
- 重新连接系统音频到 interviewer 本地 Whisper STT；
- 复用既有状态、权限和错误事件。

该操作不会重启 `MicrophoneCapture`，不会启动新的麦克风 STT，也不会直接触发 AI 回答。按钮在恢复期间会禁用，失败后可以再次点击。会议结束后按钮不会继续创建音频资源。

系统音频捕获是 macOS 全局输出采集，不是按 Teams、飞书或腾讯会议进程做硬隔离。因此系统通知、音乐、浏览器视频或其他播放内容也可能进入 `interviewer` 通道。建议使用耳机、关闭无关通知和媒体播放，并在发送问题前检查候选文本。

---

## 6. 中文识别检查清单

如果只能识别英文：

1. 检查当前 `Mic` 和 `System` 是否选中了 `*.en` 模型、Moonshine 或 Parakeet。
2. 换成 `Xenova/whisper-small` 做基线验证。
3. 在语言设置中选择中文或自动检测，不要把识别语言固定为英文。
4. 重新启动会议，使新的 worker 和模型配置生效。
5. 先用短句验证，例如"TCP 的三次握手是怎么样的"。

如果 `whisper-small` 仍然无法识别中文，应优先检查系统音频是否有有效音量、Screen Recording 权限和会议软件输出设备，而不是继续更换英文模型。

---

## 7. 音频状态排查

### 状态一直是"连接中"或没有 interviewer 转写

- 确认应用已获得 `Screen Recording` 权限。
- 确认会议软件正在输出声音，而不是只连接了耳机但没有播放内容。
- 在会议软件和 macOS 声音设置中检查当前输出设备。
- 完全退出 Meeting Lite 后重启，再重新开始会议。
- 在会议浮层点击 `Start global system audio...`，观察系统音频和 interviewer STT 是否重新连接。
- 查看终端日志中的 `SystemAudioCapture`、`LocalWhisperSTT` 和 `native-audio` 关键词。

### 麦克风无法使用

- 确认已授予 `Microphone` 权限。
- 确认没有其它应用（如 macOS 系统 Fn 听写）正在独占麦克风。
- 不要把 Fn 系统听写作为 Meeting Lite 的 STT 依赖；当前产品链路使用本地 Whisper。

### 识别结果重复或问题重复出现

应用对最终片段做指纹去重，默认去重窗口为 10 秒。重叠音频窗口仍可能产生不同文本，因此需要在候选问题中人工确认后再发送。

### 没有弹出候选问题

候选问题不是每个句子都会触发。当前规则要求：

- 片段来自系统音频，即 `interviewer`；
- STT 片段已经是最终片段；
- 置信度不低于默认阈值；
- 文本包含中英文疑问特征或问号。

对于"请谈一下你的项目经验"这类没有问号的中文问题，规则支持常见疑问表达，但并不覆盖所有语义隐含问题。可以先手动把问题输入对话框验证回答 provider 是否正常。

---

## 8. 本地模型缓存与清理

模型默认保存在 Electron `userData` 下的 `whisper-models` 目录。开发环境通常类似：

```text
~/Library/Application Support/natively-meeting-lite/whisper-models
```

优先使用设置页删除模型。不要在模型正在被 `Mic` 或 `System` 使用时直接删除缓存目录；应先切换模型或停止会议。

Whisper Large v3 Turbo 当前采用 FP32 encoder + quantized decoder 的混合配置，运行所需的最小 ONNX 文件是：

```text
onnx/encoder_model.onnx
onnx/encoder_model.onnx_data
onnx/decoder_model_merged_quantized.onnx
```

还需要仓库中的 tokenizer/config 元数据。不要把 `model.safetensors` 直接放入该目录；当前 Electron 推理链加载的是 ONNX 文件。该组合在本机约占 2.8 GB，文件大小会随精度配置变化。

---

## 9. 开发验证

源码修改后建议按影响范围执行：

```bash
npm run build:electron
npm run typecheck:electron
node --test \
  electron/audio/__tests__/MeetingQuestionTrigger.test.mjs \
  electron/audio/__tests__/AutomaticMeetingAnswerConfirmation.test.mjs \
  electron/audio/__tests__/AutomaticMeetingAnswerWiring.test.mjs \
  electron/audio/__tests__/LocalWhisperPendingAudio.test.mjs \
  electron/audio/__tests__/ParakeetSingleSessionLayout2026_08_06.test.mjs \
  electron/services/__tests__/ManualSystemAudioFallback.test.mjs
```

原生音频模块或打包配置发生变化时，再补充：

```bash
npm run build:native
npm run build
```

---

## 10. 当前明确不承诺的能力

- macOS 系统 Fn 听写与 Meeting Lite 麦克风通道同时占用麦克风（Fn 与 Answer 不同，Answer 走应用自己的通道）。
- 任何语言都能被同一个本地模型稳定识别。
- 自动识别所有隐含问题并自动回答。
- 云端 provider 对发送出去的会议问题提供本地隐私保证。
- 未在本仓库当前 macOS 构建中验证的 Windows、Linux、订阅、Premium、日历和上游增值功能。
