<!-- vibe-coding-declaration:begin -->

> [!IMPORTANT]
> 本仓库由 AI 开发与维护，所有代码变更均由 AI 执行。

<!-- vibe-coding-declaration:end -->

<!-- vibe-feature-registry:begin -->

## 本 Fork 功能清单

- **界面汉化** — 弹窗、设置页与提示文案全部改为简体中文
- **暗色主题** — 界面固定为暗色(Bootswatch darkly),含导航栏与表单控件配色修正
- **统计口径** — 所有页面心跳的项目统一记为 `Browser`（站点解析器与自定义项目名不再创建项目）；无解析器页面记为 `browsing` / `Browsing`,不再显示 Unknown
- **域名级排除规则** — 排除列表按域名生效,添加一次即覆盖该域名下的所有页面;输入框校验、归一并去重无效或等价条目,对重复或范围被覆盖的规则给出黄色提示
<!-- vibe-feature-registry:end -->

# browser-wakatime

Automatic time tracking for stats about your website debugging, research, documentation, etc.

Note: Activity from this browser extension will not display on leaderboards, so installing this extension may lower your rank.

## Installation

1. Install the extension:

[![Chrome](https://wakatime.com/static/img/chrome-web-store.png)](https://chrome.google.com/webstore/detail/wakatime/jnbbnacmeggbgdjgaoojpmhdlkkpblgi)

[![Firefox](https://wakatime.com/static/img/firefox-addon.png)](https://addons.mozilla.org/en-US/firefox/addon/wakatimes/)

[![Edge](https://wakatime.com/static/img/microsoft-extension.png)](https://microsoftedge.microsoft.com/addons/detail/wakatime/cdnpfnaadjmaplhghnlonephmabegadl)

2. Login to [WakaTime](https://wakatime.com/).

3. Use your browser like you normally do and your time will be tracked for you automatically.

4. Visit https://wakatime.com to see your logged time.

5. Use in conjunction with [other WakaTime plugins](https://wakatime.com/plugins).

## Screenshots

![SC open](./screenshots/sc_6-green.png)

![SC open](./screenshots/sc_6-open.png)

## Development instructions

```
npm i --include=dev
npm run dev
```

Run tests:

```
npm test
```

### Troubleshooting

Check for errors by inspecting the extension.

![inspecting extension](./screenshots/wakatime-chrome-debug.gif)

The extension is going through a refactor, the new build [instructions are here](./DEVELOPMENT.md)
