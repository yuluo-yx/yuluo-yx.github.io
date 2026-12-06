const n=`---
slug: mac-mini
title: Mac Mini 入手后续
date: 2025-08-22 23:34:54
authors: yuluo
tags: [Blog, Mac mini, macOS]
keywords: [Blog]
---

<!-- truncate -->

用了五年戴尔的电脑越来越卡顿，项目启动越来越慢。开机越来越慢，于是准备很下心来。换电脑！！！

## 选择动机

### Win 和 Mac

用了五年的 Windows 系统，期间实习，工作都用的是 Mac。虽然 Windows 也好，但是我觉得 Mac 对开发更友好一些。而且更符合全天候的使用习惯。

上班用 Windows 键盘，下班用 Mac。容易键位混乱，经常敲之前需要思考 ctrl 和 command, options??????

### 笔记本、台式 or Mac Mini

笔记本上班有了，也没有需要带出去的需求？不考虑~~~

台式机，一直用的是笔记本，台式过于笨重了，不考虑~~~

Mac mini **便宜，满足需求。**就它了！！！

### 配置

众所周知，Mac 的内存和硬盘存储堪比金子。最终选了微丐版配置，自己外置硬盘扩容，24 + 256。外置暂时 512，后面看需求扩 1T。

### 购买渠道

电子和大物件我还是倾向于京东，学生优惠 + 国补。

## 配件和系统配置

### 配件

绿联扩展坞：京东 399；

绿联扩展坞的硬盘是安装在下面的，可能会有发热，拼多多 40 块钱的银色增高散热垫一个；

绿联 USE 麦克风 70。

### 系统配置

外置系统安装参考链接 2，非常详细。👍

> But 安装外置系统时，有一个非常重要的注意事项：**扩展坞的连接口不要插在 Mac Mini 后面的雷雳口上！！！**
>
> 否则会安装系统失败，emm 试了好几次。最后 google 搜了下，是这个原因，但是也有人评论安装成功。
>
> 雷霹接口列举：https://support.apple.com/zh-cn/120694

## 软件安装

> 参考：https://github.com/yuluo-yx/use#%E5%BA%94%E7%94%A8%E6%95%B4%E7%90%86
>
> SDK 管理：https://yuluo-yx.github.io/blog/java-and-go-sdk-manager

Orbstack：Docker desktop 平替；

Raycast：非常好使的启动器

Monitorcontrol：控制外接显示屏亮度

Snipaste：截图软件

Rectangle：窗口管理

## 使用体验

先说第一点体验：桌面空间大了。性能方面的没得说，比我之前电脑好多了。

缺点：扩展坞下面的硬盘在大量读写操作时会发热。但是 Mac Mini 整体发热表现良好。

## 参考文章

1. https://jimmysong.io/blog/my-new-mac-mini-m4/
2. https://www.xiaohongshu.com/explore/685d9b040000000015020624
`;export{n as default};
