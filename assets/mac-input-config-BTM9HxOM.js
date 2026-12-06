const n=`---
slug: mac-input-config
title: 【鼠鬚管】输入法配置
date: 2026-12-06 12:22:39
authors: yuluo
tags: [Input, Rime, Squirrel, macOS]
keywords: [鼠鬚管, Input]
---

<!-- truncate -->

## 输入法

之前用 Windows 的时候一直用的是自带的微软拼音输入法。换了 Mac 之后，陆续在 Mac 上用过搜狗输入法，原生输入法，水杉输入法等等，但是都不太如意。

然后在 giithub 上搜了搜，看到了 Rime 输入法，从官网看可配置度极高。感觉非常不错，折腾了下，用了一段时间了，写篇文章记录下我的配置和折腾之路。



## Rime 介绍

Rime 一个开源的输入法引擎，Github 地址是 [https://github.com/rime/librime](https://github.com/rime/librime)。这款引擎在不同的 OS 平台有不同的名字：

Macos：【鼠鬚管】https://github.com/rime/squirrel

Windows：【小狼毫】https://github.com/rime/weasel

Linux：【中州韻】https://github.com/rime/ibus-rime

将引擎和输入法分开，完全解耦，用户可以自由配置。而且给每一个平台都取了名字。

Rime 的词库和大多数输入法一样，都是可扩展，可学习，可自定义的。你可以导入搜狗输入法的积累词库，还能根据不同语境，工作环境等自定义词库配置使用，极大程度满足不同用户需求。还能记录输入习惯，支持多设备同步。除此之外，Rime 还支持自定义短语，例如 wdyt -> \`What do you think\`。

### Rime 词库介绍

这里就要看不同用户需求，有些词库不支持特定音形。这里罗列下几个流行的词库：

雾凇拼音：[rime-ice](https://github.com/iDvel/rime-ice)，作者精心调教，支持所有的全拼和双拼；也是 Rime 最早的词库；

万象拼音：[https://github.com/amzxyz/rime-wanxiang](https://github.com/amzxyz/rime-wanxiang)，基于 AI 海量数据重新制作的词库；



白霜拼音：[rime-frost](https://github.com/gaboolic/rime-frost)，基于雾凇词库 fork 而来，优化了字频和词频问题，长句直出效果更好；

一个例外：薄荷拼音：[oh-my-rime](https://github.com/Mintimate/oh-my-rime)，全家桶集成模板，底层为万象词库，适合懒人用户。

### Rime 插件

Rime 提供了强大的拓展系统：\`librime-lua\` 。是上面几个拼音词库的核心实现机制，用户也可以自定义 Lua 插件来扩展 Rime。



## 自定义配置选项


上面介绍了下 Rime 输入法和词库配置等，下面开始折腾配置！下面是我用到的配置：

> 客户端：macOS 鼠鬚管（Squirrel）；
>
> 仓库：[https://github.com/gaboolic/rime-frost](https://github.com/gaboolic/rime-frost)，用白霜的方案、词库和配套脚本；
>
> 中文词库：rime_frost，启用官方默认的 30 份词库，包括 8105、41448、大字表、GB18030-2022、base、ext、纠音及各类专业词库；主词典编译后约 61 MiB，未启用腾讯大词库；
>
> 方案文件：rime_frost_double_pinyin_flypy.schema.yaml（白霜自带的小鹤双拼方案）；
>
> 辅助输入：radical_pinyin 部件拆字反查、白霜辅码筛选，以及 melt_eng 英文候选和前缀补全；未启用 cn_en_flypy  中英混合词汇。



### 1. \`default.custom.yaml\`：方案和全局按键


只启用白霜小鹤双拼，每页显示 6 个候选项。这里我的英文仍然用 Mac 自带的英文输入法了。

鼠鬚管内部保持中文模式，不通过单独按 Shift、Control 或 Caps Lock 切换英文。英文可以通过候选输入，也可以按回车提交原始字母；需要连续输入英文时，再切换系统 ABC 输入法。

\`\`\`yaml
patch:
  "menu/page_size": 6

  "schema_list":
    - schema: rime_frost_double_pinyin_flypy

  "ascii_composer/good_old_caps_lock": false
  "ascii_composer/switch_key":
    Caps_Lock: noop
    Shift_L: noop
    Shift_R: noop
    Control_L: noop
    Control_R: noop

  "switcher/hotkeys":
    - F4
    - Control+grave
    - Control+Shift+grave
    - Control+asciitilde
\`\`\`

这里使用白霜的方案 ID：\`rime_frost_double_pinyin_flypy\`。

### 2. \`rime_frost_double_pinyin_flypy.custom.yaml\`：输入行为


这个文件保存小鹤双拼的个人设置，主要包括：

- 使用白霜个人词库，保留已经积累的词频和自造词；
- 使用 \`custom_phrase_double.txt\` 作为自定义短语表；
- 关闭语法模型；
- 保留英文候选及前缀补全，关闭 \`cn_en\` 中英混合词汇翻译器；
- 空格确认候选，回车提交原始字母；
- 分号选第二候选，单引号选第三候选；
- 清空上游固定候选表，保留自定义短语的优先级。

完整配置如下：

\`\`\`yaml
patch:
  schema/description: |
    白霜拼音 - 小鹤双拼
    https://github.com/gaboolic/rime-frost

  translator/user_dict: rime_frost
  custom_phrase/user_dict: custom_phrase_double

  grammar: {}
  translator/contextual_suggestions: false
  translator/grammar_penalty: 0

  pin_cand_filter: []

  switches/@0:
    name: ascii_mode
    reset: 0

  editor/bindings/Return: commit_raw_input
  editor/bindings/Control+Return: commit_composition
  editor/bindings/Control+Shift+Return: commit_composition

  recognizer/patterns/email: ""
  recognizer/patterns/url: ""
  recognizer/patterns/underscore: ""

  melt_eng/enable_completion: true
  melt_eng/initial_quality: 0.8

  engine/translators:
    - punct_translator
    - table_translator@frost_aux
    - script_translator
    - lua_translator@*date_translator
    - lua_translator@*lunar
    - table_translator@custom_phrase
    - table_translator@melt_eng
    - table_translator@radical_lookup
    - lua_translator@*unicode
    - lua_translator@*number_translator
    - lua_translator@*calculator
    - lua_translator@*force_gc

  key_binder/bindings/+:
    - {accept: semicolon, send: 2, when: has_menu}
    - {accept: apostrophe, send: 3, when: has_menu}
\`\`\`

#### 英文候选和中英混合词汇的区别


当前配置保留了英文输入能力，不能简单的概括为“禁用英文混输”。

| 配置项 | 用途 | 当前状态 |
| --- | --- | --- |
| \`table_translator@melt_eng\` | 英文单词候选、前缀补全 | 保留 |
| \`table_translator@cn_en\` | \`cn_en_flypy\` 中英混合词汇 | 关闭 |
| \`table_translator@custom_phrase\` | 自定义短语和缩写扩写 | 保留 |

例如，输入 \`github\` 可以选择英文候选，也可以直接按回车提交 \`github\`。输入英文前缀时，还可以得到补全候选。

### 3. \`squirrel.custom.yaml\`：候选框外观


外观采用横排候选、内嵌预编辑、PingFang SC 16 pt 字体，并设置候选框和高亮区域的圆角。

浅色、深色模式分别使用两套配色：

- **\`light_blue\`**：白底、浅蓝色高亮背景、蓝色高亮文字。
- **\`dark_coral\`**：深色背景、珊瑚色高亮背景。

Rime 这里的颜色采用 \`0xBBGGRR\` 格式。例如，网页颜色 \`#DDEBFB\` 写成 \`0xFBEBDD\`。

\`\`\`yaml
patch:
  "style/color_scheme": light_blue
  "style/color_scheme_dark": dark_coral
  "style/candidate_list_layout": linear
  "style/inline_preedit": true
  "style/corner_radius": 12
  "style/hilited_corner_radius": 10
  "style/border_height": 5
  "style/border_width": 6
  "style/spacing": 12
  "style/line_spacing": 5
  "style/font_face": "PingFangSC-Regular"
  "style/font_point": 16
  "style/candidate_format": "[label]. [candidate][comment]"

  "preset_color_schemes/light_blue":
    name: "浅蓝／Light Blue"
    author: "Shown"
    back_color: 0xFFFFFF
    border_color: 0xE6E6E6
    text_color: 0x1A1A1A
    hilited_text_color: 0x1A1A1A
    candidate_text_color: 0x1A1A1A
    label_color: 0xB0B0B0
    comment_text_color: 0x999999
    hilited_candidate_back_color: 0xFBEBDD
    hilited_candidate_text_color: 0xE5881E
    hilited_candidate_label_color: 0xF0D8A8
    hilited_comment_text_color: 0xE5881E

  "preset_color_schemes/dark_coral":
    name: "暗黑珊瑚／Dark Coral"
    author: "Shown"
    back_color: 0x151515
    border_color: 0x2A2A2A
    text_color: 0x888888
    hilited_text_color: 0xFFFFFF
    candidate_text_color: 0xD0D0D0
    label_color: 0x7E7E7E
    comment_text_color: 0x7E7E7E
    hilited_candidate_back_color: 0x7A83DA
    hilited_candidate_text_color: 0xFFFFFF
    hilited_candidate_label_color: 0xFFFFFF
    hilited_comment_text_color: 0xF2F2F2
\`\`\`

鼠鬚管根据系统外观选择相应配色。如果希望浅色和深色模式使用同一套配色，将 \`style/color_scheme\` 与 \`style/color_scheme_dark\` 设置成相同名称即可。

### 4. 英文和拆字反查的小鹤适配


白霜将不同拼音方案的派生规则放在独立文件中，需要使用当前版本的引用路径。

#### \`melt_eng.custom.yaml\`

英文拼写派生适配小鹤双拼：

\`\`\`yaml
patch:
  speller/algebra:
    __include: melt_eng_algebra:/algebra_flypy
\`\`\`

#### \`radical_pinyin.custom.yaml\`

部件拆字反查适配小鹤双拼：

\`\`\`yaml
patch:
  speller/algebra:
    __include: radical_pinyin_algebra:/algebra_flypy
\`\`\`

这两份配置不能照搬旧雾凇版本中指向 \`algebra_double_pinyin_flypy\` 的引用。

当前拆字反查的引导前缀是 **\`uU\`**，后面输入部件读音对应的小鹤编码。白霜的辅码筛选是另一套配套功能，不要将它与 \`uU\`
拆字反查混为一谈。

### 5. \`rime_frost.dict.yaml\`：中文词库


当前使用白霜官方默认的词库组合，共启用 30 份词库。

主要组成如下：

| 词库 | 用途 |
| --- | --- |
| \`cn_dicts/8105\` | 规范汉字字表 |
| \`cn_dicts/41448\` | 大字表，覆盖更多汉字 |
| \`cn_dicts/GB18030-2022\` | GB18030-2022 字表 |
| \`cn_dicts/base\` | 基础词库 |
| \`cn_dicts/ext\` | 扩展词库 |
| \`cn_dicts/others\` | 杂项补充 |
| \`cn_dicts/corrections\` | 错音错字提示 |
| \`cn_dicts_cell/*\` | 医药、游戏、成语、饮食、文学等细胞词库 |

主词库入口的部分配置如下，其余细胞词库条目沿用上游文件。这段用于说明，不应单独覆盖完整的 \`import_tables\` 列表。

\`\`\`yaml
import_tables:
  - cn_dicts/8105
  - cn_dicts/41448
  - cn_dicts/GB18030-2022
  - cn_dicts/base
  - cn_dicts/ext
  # - cn_dicts/tencent
  - cn_dicts/others
  - cn_dicts/corrections
\`\`\`

####  \`custom_phrase_double.txt\`：自定义短语


我继续使用独立的双拼短语文件：

\`\`\`text
custom_phrase_double.txt
\`\`\`

通过方案补丁指定：

\`\`\`yaml
patch:
  custom_phrase/user_dict: custom_phrase_double
\`\`\`

白霜上游默认引用的是 \`custom_phrase.txt\`；这里显式改为自己的文件。当前自定义短语翻译器使用
\`stabledb\`，\`initial_quality\` 为 \`99\`，使这些短语具有较高的候选优先级。

文件中的字段用实际 **Tab** 分隔：

\`\`\`text
done    d       1
any idea        ai      1
what do you think       wdyt    1
\`\`\`

三列依次为：

\`\`\`text
词条<Tab>编码<Tab>权重
\`\`\`

这些短语由独立的自定义短语翻译器提供，不依赖 \`melt_eng\`。即使以后关闭英文词库，仍然可以使用这些缩写。

编码冲突：在小鹤双拼中，「爱」的完整编码是 \`ai\`。将 \`any idea\` 绑定到 \`ai\` 后，会占用靠前的候选位置；是否需要翻页取决于当时的候选排序。若不习惯，可以换成其他较少使用的编码。



修改后重新部署即可加载。

#### 常用快捷键和功能


下表对应当前配置。日期类使用的是明确配置的英文触发词，旧配置说明中的 \`rq\`、\`sj\`、\`xq\` 等别名没有同时启用。

| 操作 | 快捷键／输入 | 说明 |
| --- | --- | --- |
| 系统输入法切换 | 以 macOS 设置为准 | 切换 ABC 与鼠鬚管 |
| 方案／开关菜单 | \`F4\` 或 <code>Control + &#96;</code> | 查看方案及简繁、Emoji 等开关 |
| 确认候选 | 空格 | 提交当前选中的候选 |
| 第二候选 | \`;\` | 有候选菜单时生效 |
| 第三候选 | \`'\` | 有候选菜单时生效 |
| 原始字母上屏 | Return | 例如提交 \`github\` |
| 上一页 | \`-\` | 有候选菜单时生效 |
| 下一页 | \`=\` | 有候选菜单时生效 |
| 日期 | \`date\` | 提供多种日期格式 |
| 时间 | \`time\` | 提供时分、时分秒 |
| 星期 | \`week\` | 提供星期、礼拜等格式 |
| 日期与时间 | \`datetime\` | 提供多种日期时间格式 |
| 时间戳 | \`timestamp\` | 当前 Unix 时间戳 |
| 农历 | \`lunar\` | 农历日期、干支年和生肖等 |
| 公历转农历 | \`N\` + 日期 | 例如 \`N20261206\` |
| 部件拆字反查 | \`uU\` + 部件编码 | 使用小鹤双拼输入部件读音 |
| 以词定字 | \`[\`／\`]\` | 取当前候选词的首字／末字 |
| 计算器 | \`V\` + 算式 | 例如 \`V1+1\` |
| 数字／金额大写 | \`R\` + 数字 | 例如 \`R123\` |
| Unicode 输入 | \`U\` + 十六进制码点 | 例如 \`U4e2d\` |
| 符号输入 | \`/\` + 符号编码 | 按 \`symbols_v.yaml\` 中的编码查询 |

当前日期脚本的一种 ISO 风格输出将时区后缀固定写为
\`+08:00\`，不是动态计算的时区偏移。在其他时区使用这项输出时，需要留意。

原雾凇配置中的 UUID 功能，以及 \`rqzh\`、\`rqen\` 等中文／英文日期触发词，不在当前这套配置中。
`;export{n as default};
