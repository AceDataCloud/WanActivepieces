# Wan for Activepieces

<img src="https://raw.githubusercontent.com/AceDataCloud/WanDify/171c0e57fe44b129f4b948b19100c557d65f31c0/_assets/icon.png" alt="Wan" width="72">

[简体中文](README.zh-CN.md)

Generate video from text with Wan 3.0 Video or Wan 2.6 Text to Video, then retrieve the original task. The defaults are Wan 3.0 Video, five seconds, 720P and audio off. [API documentation](https://platform.acedata.cloud/documents/wan-videos)

## Install

In a self-hosted Activepieces 0.94.0 or later instance, open **Platform Admin → Catalogue → Pieces → Install Piece**. Use **Upload Archive** with a local package built from this repository. Run `npm ci`, `npm test` and `npm pack` to produce the archive. Once the package is published, select **NPM Registry** and enter `@acedatacloud/piece-wan` and version `0.1.1`.

## Connect your application

On the **General Application** card, select **Create API Key** first if no key appears. Copy **API KEY** from that card or create a dedicated key under **Manage Keys → Create**. If your key uses **Allowed APIs**, allow `/wan/videos` and `/wan/tasks`. Enter the token in the Activepieces connection without a Bearer prefix. Check your application balance and current API pricing before running the flow. [Applications](https://platform.acedata.cloud/console/applications?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen) · [API pricing](https://platform.acedata.cloud/models?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen)

## Run the quickstart

Import [the example flow](examples/wan-quickstart.json) and select your connection on both steps. The creation step submits one billable request and returns `task_id`. Keep **Retry on Failure** off for creation. The lookup step retrieves that same ID. When it returns `pending`, repeat only the lookup step later. Use `media_urls` when `status` is `succeeded`.

Ace Data Cloud independently maintains this integration.
