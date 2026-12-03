# Wan for Activepieces

<img src="https://raw.githubusercontent.com/AceDataCloud/WanDify/171c0e57fe44b129f4b948b19100c557d65f31c0/_assets/icon.png" alt="Wan" width="72">

[English](README.md)

使用 Wan 3.0 Video 或 Wan 2.6 Text to Video 执行文生视频，再按原始任务 ID 查询结果。默认使用 Wan 3.0 Video、5 秒、720P，并关闭音频。 [API 文档](https://platform.acedata.cloud/documents/wan-videos)

## 安装

在自托管 Activepieces 0.94.0 或更新版本中，打开 **Platform Admin → Catalogue → Pieces → Install Piece**。运行 `npm ci`、`npm test` 和 `npm pack` 生成安装包，通过 **Upload Archive** 上传。npm 包发布后，可通过 **NPM Registry** 输入 `@acedatacloud/piece-wan` 和版本 `0.1.1` 安装。

## 连接应用

在 **General Application（通用应用）** 卡片中，若尚无 Key，先选择 **Create API Key**。复制卡片上的 **API KEY**，或通过 **Manage Keys → Create** 创建单独的密钥。如果启用了 **Allowed APIs**，请允许 `/wan/videos` 和 `/wan/tasks`。将密钥填入 Activepieces 连接，无需添加 Bearer 前缀。运行前核对余额和当前 API 价格。 [应用](https://platform.acedata.cloud/console/applications?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen) · [API 价格](https://platform.acedata.cloud/models?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen)

## 运行示例

导入[示例流程](examples/wan-quickstart.json)，给两个步骤选择连接。创建步骤发起一次计费请求，返回 `task_id`。请保持创建步骤的 **Retry on Failure** 关闭。查询步骤沿用同一 ID。如果返回 `pending`，稍后仅重查该任务。任务状态为 `succeeded` 时，可从 `media_urls` 获取结果。

此集成由 Ace Data Cloud 独立维护。
