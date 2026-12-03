# 把这个站发布成公网可访问的网页

现在打开显示 `file:///Users/zy/Downloads/resume/site/index.html`,这只说明文件在你自己的硬盘上。
页面本身已经是完整网页,只是还没有放到一台公开的服务器上。做完下面任意一条路线,
面试官就能用 `https://你的用户名.github.io` 打开它。

两条路线选一条即可。**路线 A 不需要装任何东西。**

---

## 路线 A:网页上传(推荐,不碰命令行)

### 1. 建仓库

登录 GitHub,右上角 `+` → **New repository**。

仓库名有硬性要求:必须恰好是

```
<你的GitHub用户名>.github.io
```

比如用户名是 `zy`,仓库名就是 `zy.github.io`。这个名字决定了网址是
`https://zy.github.io` 而不是 `https://zy.github.io/zy.github.io`。

其他设置:选 **Public**(私有仓库要开 Pages 得买 Pro),不用勾 README / .gitignore / license,
直接 **Create repository**。

### 2. 上传文件

新仓库页面上有一行 "uploading an existing file" 的链接,点它。

把 `site` 文件夹**里面的内容**全选拖进去 —— 注意是里面的内容,不是 `site` 文件夹本身。
正确的结构是仓库根目录直接看到 `index.html`,而不是 `site/index.html`。

应该上传的是:

```
index.html
style.css
.nojekyll
lip-editing/index.html
super-resolution/index.html
distillation/index.html
face-swap/index.html
```

`.nojekyll` 是个空文件,作用是关掉 GitHub 自动的 Jekyll 处理。macOS 的 `.DS_Store`
和 `case.md` 不用传。

拖完在下面写一句提交说明,点 **Commit changes**。

### 3. 打开 Pages

仓库 **Settings** → 左侧 **Pages**。

Source 选 **Deploy from a branch**,
Branch 选 **main**、目录选 **/ (root)**,点 **Save**。

### 4. 等

一两分钟后刷新这个页面,顶部会出现 `Your site is live at https://....`,点进去就是线上版本。

之后每次在网页上改文件并提交,都会自动重新发布,同样等一两分钟。

---

## 路线 B:用 git 推送

前提:Mac 上装了 git(`git --version` 能出版本号)且配好了身份:

```
git config --global user.name  "你的名字"
git config --global user.email "你的邮箱"
```

然后在 `site` 文件夹里执行:

```
cd /Users/zy/Downloads/resume/site
git init
git add .
git commit -m "first version"
git branch -M main
git remote add origin https://github.com/你的用户名/你的用户名.github.io.git
git push -u origin main
```

第一次 push 会要求认证。GitHub 已经不接受账号密码,要用 **Personal Access Token**:
网页头像 → Settings → Developer settings → Personal access tokens → Tokens (classic) →
Generate new token,勾上 `repo` 权限,生成的字符串当密码用。

推完之后同样去 Settings → Pages 做第 3 步。

---

## 视频怎么放(这是真正的瓶颈)

GitHub 对单文件有 **100MB 硬上限**,整个仓库建议不超过 1GB,Pages 站点本身也限 1GB。
对比视频很容易超标,所以在放上去之前先决定用哪种方式。

**首选:嵌 B 站。** 国内访问最快,不占你仓库的容量和带宽,面试官点开就能播。
把 `<div class="slot slot--reel">...</div>` 整块换成:

```html
<iframe class="reel" src="https://player.bilibili.com/player.html?bvid=BV你的视频号&autoplay=0"
        scrolling="no" frameborder="0" allowfullscreen></iframe>
```

B 站视频可以设成"仅自己可见"以外的不公开状态,链接仍然能播。

**次选:压过的 mp4 放仓库。** 1080p、H.264、静音,一条对照视频压到 10–20MB 是够用的:

```html
<video class="reel" src="media/compare.mp4" controls muted loop playsinline></video>
```

把视频放进一个 `media/` 文件夹,子目录页面里路径要写 `../media/compare.mp4`。

**不要用 Git LFS。** GitHub Pages 不提供 LFS 文件,上传成功但网页上加载不出来。

也不要嵌 YouTube —— 国内打不开,而你的面试官很可能在国内。

---

## 常见故障

**点卡片跳到 404。** 检查链接里的大小写。线上是 Linux,`Lip-Editing/` 和 `lip-editing/`
是两个不同的目录;macOS 本地不区分大小写,所以本地看着正常、传上去就 404。

**案例页完全没有样式,一堆黑字。** 子目录页面的样式表链接必须是 `../style.css`,
少那个 `../` 就会这样。

**图片/视频裂了。** 同上,相对路径的层级错了;或者文件名里带了中文和空格。
文件名统一用英文小写加连字符。

**改了没生效。** Pages 有缓存,等两分钟再刷;或者按 Cmd+Shift+R 强制刷新。

**主页显示 404。** 确认仓库根目录就有 `index.html`,不是被套在 `site/` 里面一层。

---

## 发布之后

把 `https://你的用户名.github.io` 这个链接写进简历和邮件,面试官点开就能看。

建议面试前自己用手机流量（不用家里 WiFi）打开一遍,确认在国内网络下视频能播、
页面在手机上也正常 —— 面试官很可能是在手机上看你发过去的链接。
