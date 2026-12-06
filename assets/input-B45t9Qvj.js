const n=`---
slug: input
title: 学习双拼输入
date: 2025-10-19 12:51:37
authors: yuluo
tags: [Blog, Input, Shuangpin, macOS]
keywords: [Blog]
image: /img/input/5.png
---

<!-- truncate -->

# 双拼输入

放在前面：参考帖子。

- https://www.v2ex.com/t/1062757
- https://sspai.com/post/42667
- https://sspai.com/post/56134
- 双拼输入练习网站：https://api.ihint.me/shuang/

## 原因

不同体验而已，懒人主义，想少敲几次键盘。目前看下来唯一的好处是双拼敲击键盘次数变少了。

> （五笔太难了，懒得记字根。）

现状是：

- 中文手机输入用九宫格；

- 中文电脑输入用全拼（学习双拼中...）；

- 英文输入 26 键。

## 双拼输入方案

双拼和全拼一样，仍然是转录发音。不像五笔这种形码输入法，需要拆字+记忆字根。双拼只需要记忆韵母的位置即可。

\`\`\`markdown
举个例子：
输入 “黄” 
  全拼：huang
  双拼（小鹤双拼）：hl
\`\`\`

双拼的缺点也比较明显，不会读就没办法输。但是这个缺点对形码输入没有阻碍，看到会写 = 能输。

### 小鹤双拼 & 自然码双拼

这是双拼中使用最多的两个输入方案。和自然码双拼的区别是编码规则不同。

> 无脑选小鹤双拼！

## Mac 原生输入法设置双拼

> 嫌麻烦直接安装搜狗输入法，但是有广告...... 
>
> 所以折腾自带的原生输入法。
>
> Tips：
>
> - ctrl + command + 空格：在输入法菜单中切换输入法，\`ABC - 拼音\`

- 设置双拼：https://support.apple.com/zh-cn/guide/chinese-input-method/cim119a8d473/104/mac/26

- 查看支持的双拼方案：https://support.apple.com/zh-cn/guide/chinese-input-method/cimc29a772a9/mac

![step 1](/img/input/1.png)

打开设置，点击左下角的添加：

![step 2](/img/input/2.png)

选择 \`双拼-中文简体\`，我已经加过了，所以是置灰的：

![step 3](/img/input/3.png)

设置编码类型为小鹤双拼方案（默认为微软双拼方案）：

![step 4](/img/input/4.png)

## 开始

1. 打开 https://api.ihint.me/shuang/；
2. 选择小鹤双拼；
3. 开始打字 ！！！

小鹤双拼健位：

![小鹤双拼健位](/img/input/5.png)
`;export{n as default};
