# 雅思单词背诵 / IELTS Vocab Trainer

60 个 list × 100 词 = 6000 个雅思单词的网页背词工具。

## 功能

- **挑词**：60 个 list 可整选 / 单选 / 随机抽 N 个（从全部 6000 词或从已勾选的词里）
- **背词**：英文发音 + 4 选项中文释义 + 10 秒倒计时
- **答错/超时**：标红错的，绿色高亮正确答案，等学生手动点下一题
- **错词本**：自动记录答错的词，本地保存，可单独复习
- **学习记录**：每天背了多少 / 正确率，本地保存

## 文件

```
index.html    # 主页面
styles.css    # 样式
data.js       # 6000 词词库 (~270KB)
app.js        # 应用逻辑
```

## 本地预览

直接双击 `index.html` 用浏览器打开就行。**注意**：浏览器朗读 (Web Speech API) 需要先在页面上点一下才会出声（浏览器自动播放策略限制）。

## 部署到 GitHub Pages

1. 创建一个 GitHub 仓库（比如 `ielts-vocab`）
2. 把这 4 个文件直接传到仓库根目录
3. 进入仓库 **Settings → Pages**
4. **Source** 选 `Deploy from a branch`
5. **Branch** 选 `main`（或 `master`），文件夹选 `/ (root)`
6. 保存，等 1-2 分钟后访问 `https://你的用户名.github.io/ielts-vocab/`

## 浏览器兼容性

- ✅ Chrome / Edge / Safari（推荐）
- ✅ 手机浏览器
- ⚠️ 朗读功能需要浏览器支持 Web Speech API（基本现代浏览器都有）

## 数据存储

错词本和学习记录用 `localStorage` 存在浏览器本地，**不会上传任何数据到服务器**。换电脑/换浏览器/清缓存数据会丢。
