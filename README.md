# Shown blogs

Vibe Coding 而来的 Blog V3。

## 搜索索引

站内搜索使用 Pagefind，在构建阶段从 `src/content/blogs` 和 `src/content/topics` 中的 Markdown 文件生成静态索引。

```bash
npm run build
```

构建完成后，搜索索引会写入 `dist/pagefind`，并随 GitHub Pages 静态产物一起发布。

## 好物雷达

顶部导航的 `Radar` 对应 `/radar`，收录数据维护在 `src/data/curated.json`。页面支持分类、体验状态、来源和关键词组合筛选，筛选条件保存在 URL 中。

新增条目时，填写唯一 `id`、`name`、`category`、`source_platform`、`collected_date`、`community_summary` 和 `keywords`，将 `status` 设为 `untested`、`tested` 设为 `false`。有原帖时填写 `source_url`；没有经过核实的图片或产品链接时省略 `image`、`product_url`，页面会提供复制名称入口。

分类使用 `electronics`、`living`、`food`、`style`、`books`。亲自体验后，将 `tested` 改为 `true`，填写 `my_review`，并选择对应状态：

| 状态 | 展示含义 |
| --- | --- |
| `untested` | 待体验，仅收录社区推荐 |
| `verified` | 亲测推荐 |
| `mixed` | 因人而异，有使用门槛或局限 |
| `debunked` | 亲测避坑 |

可通过 `used_duration`、`my_cons` 补充使用时长与局限，通过 `updated_date` 更新维护日期。日期使用 `YYYY-MM-DD`；外部链接使用 HTTPS，不添加返佣参数。首批内容均为社区收藏，不能将原帖作者的体验写为博主实测。

```bash
npm run test:radar
npm run lint
npm run build
```

## 知识图谱

博客和专题文章页右侧的 `Knowledge graph` 入口展示文章、标签、分类、专题及正文引用关系。图数据和布局在构建阶段生成，打开面板时才加载；文末的 `Linked from` 展示引用当前文章的内容。

修改 `src/content/blogs` 或 `src/content/topics` 下的 Markdown 后，开发服务会重新生成图谱。生产数据输出到 `dist/knowledge-graph`，通过 `npm run test:knowledge-graph` 验证内链解析、反向链接和构建一致性。

![Alt text](public/img/project/blogv3-1.png)
