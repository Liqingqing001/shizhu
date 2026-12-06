# 拾珠

在浏览器里挑珠、串手串和项链的静态演示。匠人上传的珠子、顾客保存的设计和订单都写在这台浏览器的 IndexedDB 里，不需要数据库，也不需要后端。

换一台电脑、换一个浏览器，或者清空站点数据，这些内容就没了。演示账号同样只存在本地。

## 本地开发

需要 Node.js 20 或更新版本。

```bash
npm install
npm run dev
```

打开 [http://127.0.0.1:43123](http://127.0.0.1:43123)。

## 静态构建

```bash
npm run build
npm run preview
```

`npm run build` 会生成 `out/`。其中 `404.html` 和首页是同一份文件，给不支持重写的静态托管（包括 GitHub Pages）做前端路由回退。`out/.nojekyll` 用来避免 GitHub Pages 的 Jekyll 丢掉 `_next` 目录。

`npm run preview` 用静态服务器把 `out/` 以单页模式开在 43123 端口。任何静态文件服务器都可以，只要未知路径回退到 `index.html` 或 `404.html`。

直接双击 `index.html` 打不开，浏览器不允许以 `file://` 加载这些脚本。

演示账号密码都是 `shizhu123`：

| 身份 | 邮箱 |
| --- | --- |
| 顾客 苏小满 | xiaoman@shizhu.test |
| 匠人 林晚宁 · 晚宁青瓷 | wanning@shizhu.test |
| 匠人 陈拾光 · 拾光南红 | shiguang@shizhu.test |

第一次打开会自动放进 16 颗演示珠子、两条示例设计和一笔待确认订单。页面上的「清空本机数据」会删掉 IndexedDB 并重新放入这批演示内容。

## GitHub Pages

仓库里的 [`.github/workflows/pages.yml`](.github/workflows/pages.yml) 会在推到 `main` 时构建并部署。使用前，在 GitHub 仓库的 Settings → Pages 里把 Source 设为 **GitHub Actions**。

工作流按仓库名选择 base path：

- 项目站 `https://<user>.github.io/<repo>/`：构建时 `NEXT_PUBLIC_BASE_PATH=/<repo>`
- 用户站（仓库名是 `<user>.github.io`）：base path 为 `/`

本地默认 base path 是站点根目录。要自己预览项目站路径：

```bash
NEXT_PUBLIC_BASE_PATH=/shizhu npm run build
```

然后把 `out/` 放到一个叫 `shizhu` 的目录下再提供静态访问。

这个仓库目前在 Origin 上，工作流要等有一份 GitHub 副本、并且 Pages 使用 GitHub Actions 之后才会跑。不要把静态站当成多用户后端。

## 和原来的服务器版相比

原来的订单、登录和上传图片走 Next.js 服务端和 SQLite，照片在磁盘上，换一个浏览器也能看到别人的珠子。现在这些都在浏览器里：

- 账号、珠子、设计、订单：IndexedDB
- 登录状态：localStorage
- 演示珠子图片：打包在 `public/beads/`
- 自己上传的照片：IndexedDB 里的 Blob

没有支付和物流。一条设计仍然只能用同一位匠人的珠子。分享链接只在创建它的那台浏览器里打得开。
