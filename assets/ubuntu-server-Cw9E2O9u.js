const n=`---
slug: ubuntu-server 
title: Ubuntu Server 配置
date: 2026-12-26 21:49:54
authors: yuluo
tags: [Ubuntu]
keywords: [Ubuntu]
image: /img/other/ubuntu-26.04.jpeg
---

## 1. 基础配置

设置代理，很多东西下载安装不方便。

\`\`\`Shell
vim ~/.bashrc 

# 写入代理
proxy() {   
  export http_proxy="http://127.0.0.1:7890"   
  export https_proxy="http://127.0.0.1:7890"   
  export HTTP_PROXY="$http_proxy"   
  export HTTPS_PROXY="$https_proxy" 
}  

noproxy() {  
  unset http_proxy https_proxy HTTP_PROXY HTTPS_PROXY 
} 
\`\`\`

### 1.1 系统软件源

> 不推荐换源，第三方源质量难以保证。

\`\`\`Shell
sudo apt-get update
sudo apt-get upgrade

# 检查 upgrade 之后是否需要重启以适应 upgrade 升级变更
if [ -f /var/run/reboot-required ]; then
  echo "Reboot required"
else
  echo "No reboot required"
fi
\`\`\`

### 1.2 时间设置

设置时区：

\`\`\`YAML
sudo timedatectl set-timezone Asia/Shanghai

timedatectl

date
\`\`\`

时间同步：

\`\`\`shell
检查时间同步：

chronyc tracking

chronyc sources -v
\`\`\`

### 1.3 配置笔记本合盖不休眠

不建议直接修改系统自带的 /etc/systemd/logind.conf，通过独立配置文件覆盖即可，后面方便恢复。

\`\`\`YAML
sudo mkdir -p /etc/systemd/logind.conf.d

sudo ls -la /etc/systemd/logind.conf.d/

sudo vim /etc/systemd/logind.conf.d/90-server-lid.conf

# 写入以下内容
[Login]
# 使用电池时合盖不休眠
HandleLidSwitch=ignore
# 接入电源时合盖不休眠
HandleLidSwitchExternalPower=ignore
# 连接扩展坞或多显示器时合盖不休眠
HandleLidSwitchDocked=ignore

# 检查配置
systemd-analyze cat-config systemd/logind.conf | grep -E '^HandleLidSwitch'

# 重启生效
reboot
\`\`\`

## 2. 配置 SSH 密钥登录

\`\`\`Shell
ls -la ~/.ssh/

# 如果已经有下面两个文件，可以直接使用：

id_ed25519
id_ed25519.pub

# 如果没有现成的密钥，可以生成一个专门用于这台服务器的密钥：
ssh-keygen -t ed25519 \\
  -C "shown-ubuntu" \\
  -f ~/.ssh/id_ed25519_ubuntu
  
**# 将公钥传输到 Ubuntu**
ssh-copy-id -i ~/.ssh/id_ed25519_ubuntu.pub \\
      shown@10.111.13.96

# 添加到 macos 钥匙串
ssh-add --apple-use-keychain ~/.ssh/id_ed25519_ubuntu

# 添加免密登陆
ssh -i ~/.ssh/id_ed25519_ubuntu \\
  -o IdentitiesOnly=yes \\
  -o PreferredAuthentications=publickey \\
  shown@10.111.13.96
  
# ======== 可选 ===========
  
**# 配置 SSH 别名**
在 ~/.ssh/config 确认没有重复的 Host ubuntu 后，增加以下内容，建议放在通用的 Host * 
配置之前：

Host ubuntu
  HostName 10.111.13.96
  User shown
  Port 22
  IdentityFile ~/.ssh/id_ed25519_ubuntu
  IdentitiesOnly yes
  AddKeysToAgent yes
  UseKeychain yes
  ServerAliveInterval 30
  ServerAliveCountMax 3

# 设置权限：
chmod 600 ~/.ssh/config

# 验证
ssh ubuntu

# ======== 可选 ===========

**# 禁止 SSH 密码登录，务必先确认 SSH 密钥登录成功，并保留一个已经连接的 SSH 窗口。**
  
sudo vim /etc/ssh/sshd_config.d/00-local-auth.conf 

PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no

# 检查配置语法：

sudo sshd -t

# 确认结果正确后重新加载：
sudo systemctl reload ssh.service
\`\`\`

## 3. 工具安装

\`\`\`Shell
sudo apt install \\
  git \\
  curl \\
  wget \\
  vim \\
  nano \\
  htop \\
  btop \\
  tmux \\
  tree \\
  unzip \\
  zip \\
  jq \\
  ripgrep \\
  fd-find \\
  rsync \\
  lsof \\
  dnsutils \\
  traceroute \\
  net-tools \\
  build-essential \\
  pkg-config \\
  ca-certificates \\
  gnupg \\
  bash-completion \\
  ncdu \\
  smartmontools \\
  fastfetch \\
  nvme-cli

# 说明  
│ btop            │ 查看 CPU、内存、磁盘、网络使用情况 
│ tmux            │ SSH 断开以后继续运行任务         
│ ripgrep         │ 快速搜索代码                    
│ ncdu            │ 分析磁盘空间占用                 
│ jq              │ 处理 JSON                      
│ rsync           │ Mac 和 Ubuntu 文件同步          
│ build-essential │ 编译 C/C++ 及相关依赖            
│ smartmontools   │ 检查硬盘健康                     
│ nvme-cli        │ NVMe SSD 管理和检测  

# 查看硬盘状态
sudo nvme smart-log /dev/nvme0
sudo smartctl -a /dev/nvme0            
\`\`\`

## 4. 安装 docker

\`\`\`YAML
sudo apt remove $(dpkg --get-selections docker.io docker-compose docker-compose-v2 docker-doc docker-buildx podman-docker containerd runc | cut -f1)

# Add Docker's official GPG key:
sudo apt update
sudo apt install ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

# Add the repository to Apt sources:
sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "\${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt update

sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

sudo systemctl status docker

# 设置用户组，不需要 sudo 就能执行 docker ps，注销重新登陆生效
sudo usermod -aG docker "$USER"
\`\`\`

## 5. 配置 zsh 等

https://github\\.com/yuluo\\-yx/use/tree/master/zsh
`;export{n as default};
