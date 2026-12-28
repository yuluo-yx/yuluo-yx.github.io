const n=`---
slug: eg-deploy
title: Envoy Gateway 部署
date: 2026-12-26 11:46:00
authors: yuluo
tags: [Cloud Native, Kubernetes, Envoy-Gateway]
keywords: [Cloud Native, Envoy-Gateway]
image: /img/cloud-native/eg.png
---

<!-- truncate -->


# Envoy Gateway 部署

部署版本：\`1.10.1\`

## 1. 流量路径

\`\`\`Markdown
客户端 HTTPS 请求
    │
    ▼
NodeIP:NodePort（443 对应的 NodePort）
    │
    ▼
Envoy Proxy Pod
    │
    ▼
TLS Inspector → 读取 SNI，匹配 Listener: demo-https（port 443）
    │
    ▼
TLS Terminate → 用 Secret demo-tls 里的证书解密
    │
    ▼
明文 HTTP 请求进入 HTTP Filter Chain
    │
    ▼
根据 Host header 匹配 HTTPRoute
（HTTPRoute 必须声明 parentRefs.sectionName: demo-https）
    │
    ▼
根据 path / header 等规则匹配 backendRefs
    │
    ▼
转发到后端 Service（明文，除非配置了 BackendTLS）
\`\`\`

## 2. 安装

### 2.1 Envoy Proxy 

- 不能更改 namespace；

- envoyproxy/envoy:distroless eg 的数据面要在监听到 Gateway 对象实例时才会由 eg 控制面拉起。

- 依赖顺序：\`k apply install.yaml -> 创建 EnvoyProxy -> 创建 GatewayClass -> 创建 Gateway -> 触发 eg dp 部署\`

\`\`\`Shell
curl -L -o install.yaml https://github.com/envoyproxy/gateway/releases/download/v1.10.1/install.yaml
\`\`\`

如果需要变更 dp 面镜像地址时需要在 EnvoyProxy 里修改：

\`kp get envoyproxy envoy-proxy-nodeport -n envoy-gateway-system -o yaml\`

\`\`\`Shell
kubernetes:
  envoyDeployment:
    container:
      image: registry.cn-hangzhou.aliyuncs.com/aliyun_doker_hub/envoyproxy/envoy:distroless-v1.40.2
\`\`\`

如果需要变更 envoy-proxy 数据面 pod 名字：

\`\`\`yaml
kubernetes:
  envoyDeployment:
    # 指定 envoy-proxy 名字，默认是 envoy-envoy-gateway-system-envoy-proxy-d7a43525-6cbd9747548bs6d
    name: demo-envoy-proxy
\`\`\`

默认是：envoy-\${namescpace}-envoy-proxy-xxxxxxxxx-xxxxx

For example: \`envoy-envoy-gateway-system-envoy-proxy-d7a43525-6cbd9747548bs6d\`

启动之后：

\`\`\`Shell
kp get po -n envoy-gateway-system    

NAME                                                              READY   STATUS    RESTARTS   AGE
envoy-envoy-gateway-system-envoy-proxy-d7a43525-6b9d5bd96ffdzst   2/2     Running   0          150m
envoy-gateway-66b8cfcdc5-lkhdg                                    1/1     Running   0          166m
\`\`\`

### 2.2 监听端口说明

\`\`\`YAML
- nodePort: 30080
  port: 80
- nodePort: 30443
  port: 443 
\`\`\`

这里没有写全，写全应该是：

\`\`\`YAML
envoyService:
  type: NodePort
  patch:
    type: StrategicMerge
    value:
      spec:
        ports:
          - name: http
            port: 80
            targetPort: 10080    # ← 实际容器端口是 10080
            nodePort: 31686
          - name: https
            port: 443
            targetPort: 10443   # ← 实际容器端口是 10443
            nodePort: 31687
\`\`\`

Envoy Proxy 没有 \`CAP_NET_BIND_SERVICE\` 权限，无法直接绑定 80/443 这类特权端口。EG 会自动将**特权端口**（1\\-1023）做端口偏移（\\+10000）。

所以实际对应是：

流量路径是：

\`\`\`Markdown
客户端
    │
    ▼
NodeIP:30080 / NodeIP:30443   ← 集群外访问入口
    │
    ▼ kube-proxy DNAT
Service Port: 80 / 443
    │
    ▼ targetPort
Envoy Proxy Pod: 10080 / 10443  ← 容器实际监听端口
    │
    ▼
Listener 匹配（EG 内部用 ExternalPort 记录原始 80/443）
    │
    ▼
HTTPRoute 路由匹配 → 后端 Service
\`\`\`

## 3 配置

### 3.1 EnvoyProxy

\`\`\`YAML
apiVersion: gateway.envoyproxy.io/v1alpha1
kind: EnvoyProxy
metadata:
  name: envoy-proxy-nodeport
  namespace: envoy-gateway-system
spec:
  # 过滤 gitlab 的 204 日志，避免体积增大
  telemetry:
    accessLog:
      settings:
        - matches:
            - '!(has(response.code) && response.code == 204 &&
                has(response.flags) && response.flags == 0 &&
                has(response.code_details) && response.code_details == "via_upstream"
&&
                has(request.host) && request.host == "gitlab.demo1.cn" &&
                has(request.method) && request.method == "POST" &&
                has(request.path) && request.path == "/api/v4/jobs/request" &&
                has(request.duration) && request.duration < duration("1s"))'
          sinks:
            - type: File
              file:
                path: /dev/stdout
  provider:
    type: Kubernetes
    kubernetes:
      # 保持一个可用 pod
      envoyPDB:
        minAvailable: 1
      envoyDeployment:
        # 指定 envoy-proxy 名字，默认是 envoy-envoy-gateway-system-envoy-proxy-d7a43525-6cbd9747548bs6d
        name: demo-envoy-proxy
        # 调大 dp 面配置，保证可用性
        replicas: 2
        # 软亲和性调度
        pod:
          affinity:
            podAntiAffinity:
              preferredDuringSchedulingIgnoredDuringExecution:
                - weight: 100
                  podAffinityTerm:
                    topologyKey: kubernetes.io/hostname
                    labelSelector:
                      matchLabels:
                        gateway.envoyproxy.io/owning-gateway-name: envoy-proxy
                        gateway.envoyproxy.io/owning-gateway-namespace: envoy-gateway-system
        container:
          image: registry.cn-hangzhou.aliyuncs.com/aliyun_doker_hub/envoyproxy/envoy:distroless-v1.40.2
        patch:
          type: StrategicMerge
          value:
            spec:
              template:
                spec:
                  imagePullSecrets:
                    - name: aliyun-docker-registry
      envoyService:
        name: envoy-proxy
        type: NodePort
        externalTrafficPolicy: Cluster
        patch:
          type: StrategicMerge
          value:
            spec:
              ports:
                - port: 80
                  nodePort: 30080
                - port: 443
                  nodePort: 30443
---
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata:
  name: envoy-proxy
spec:
  controllerName: gateway.envoyproxy.io/gatewayclass-controller
---
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: envoy-proxy
  namespace: envoy-gateway-system
spec:
  gatewayClassName: envoy-proxy
  infrastructure:
    parametersRef:
      group: gateway.envoyproxy.io
      kind: EnvoyProxy
      name: envoy-proxy-nodeport
  listeners:
    - name: http
      protocol: HTTP
      port: 80
      allowedRoutes:
        namespaces:                  
          from: All                                 
    - name: demo1-https
      protocol: HTTPS
      port: 443
      hostname: "*.demo1.cn"
      tls:
        mode: Terminate
        certificateRefs:
          - kind: Secret
            name: demo1-tls
      allowedRoutes:
        namespaces:
          from: All
    - name: demo2-https
      protocol: HTTPS
      port: 443
      hostname: "*.demo2.cn"
      tls:
        mode: Terminate
        certificateRefs:
          - kind: Secret
            name: demo2-tls
      allowedRoutes:
        namespaces:
          from: All
\`\`\`

### 3.2 GatewayClass

\`\`\`YAML
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata:
  name: envoy-proxy
spec:
  controllerName: gateway.envoyproxy.io/gatewayclass-controller
\`\`\`

### 3.3 Gateway

\`\`\`YAML
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: envoy-proxy
  namespace: envoy-gateway-system
spec:
  # 引用 GatewayClass*
  gatewayClassName: envoy-proxy
  infrastructure:
    parametersRef:
      group: gateway.envoyproxy.io
      # 引用 NodePort 配置*
      kind: EnvoyProxy
      name: envoy-proxy-nodeport
  listeners:
  - allowedRoutes:
      namespaces:
        # 允许所有命名空间的 HTTPRoute 挂载*
        from: All
    name: http
    port: 80
    protocol: HTTP
  - allowedRoutes:
      namespaces:
        from: All
    name: demo-https
    port: 443
    protocol: HTTPS
    tls:
      certificateRefs:
      - group: ""
        # 证书从这个 Secret 读取*
        kind: Secret
        name: demo-tls
      # EG 在这里终止 TLS*
      mode: Terminate
\`\`\`

## 应用配置

### 4.1 HttpRoute

\`\`\`YAML
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: demo-api
  namespace: prod
spec:
  hostnames:
  - demo-api.demo.indi.cn
  parentRefs:
  - group: gateway.networking.k8s.io
    kind: Gateway
    name: envoy-proxy
    namespace: envoy-gateway-system
    # 对应 Listener name: demo-https*
    sectionName: demo-https
  rules:
  - backendRefs:
    - group: ""
      kind: Service
      name: demo-api
      port: 8888
      weight: 1
    matches:
    - path:
        type: PathPrefix
        value: /
\`\`\`

## 5. CRD

![EG CRDs](/img/cloud-native/eg-crd.png)

### 5.1 流量控制

#### 5.1.1 ClientTrafficPolicy

控制客户端 → Envoy 之间的连接行为，作用在 Gateway 监听器上。

#### 5.1.2 BackendTrafficPolicy

控制 Envoy → 后端服务 之间的流量行为，作用在路由或网关上。

### 5.2 安全控制

#### 5.2.1 SecurityPolicy

认证与授权，定义请求级别的认证和授权规则。

#### 5.2.2 BackendTLSPolicy

后端 TLS，配置 Envoy → 后端 之间的 TLS 加密连接。

### 5.3 扩展与定制 Envoy

#### 5.3.1 EnvoyExtensionPolicy 

插件扩展，配置 Wasm 插件和外部处理（ext_proc）。

#### 5.3.2 EnvoyPatchPolicy

xDS 底层补丁，通过 JSON Patch 直接修改 Envoy 生成的 xDS 配置。

#### 5.3.3 HTTPRouteFilter

路由级请求处理，对单条 HTTPRoute 规则进行额外的请求/响应处理。 

## 6. Envoy Proxy xDS

\`\`\`markdown
  ┌──────┬──────────────────────┬────────────────┬───────────────────────────────────────┐
  │ xDS  │         全称         │    中文含义    │              解决的问题               │
  ├──────┼──────────────────────┼────────────────┼───────────────────────────────────────┤
  │ LDS  │ Listener Discovery   │ 监听器发现     │ 流量从哪个端口进来？怎么处理？        │
  │      │ Service              │                │                                       │
  ├──────┼──────────────────────┼────────────────┼───────────────────────────────────────┤
  │ RDS  │ Route Discovery      │ 路由发现       │ 请求应该转发到哪个服务？              │
  │      │ Service              │                │                                       │
  ├──────┼──────────────────────┼────────────────┼───────────────────────────────────────┤
  │ CDS  │ Cluster Discovery    │ 集群发现       │ 上游服务如何连接、如何负载均衡？      │
  │      │ Service              │                │                                       │
  ├──────┼──────────────────────┼────────────────┼───────────────────────────────────────┤
  │ EDS  │ Endpoint Discovery   │ 端点发现       │ 上游服务具体有哪些 IP 和端口？        │
  │      │ Service              │                │                                       │
  ├──────┼──────────────────────┼────────────────┼───────────────────────────────────────┤
  │ SDS  │ Secret Discovery     │ 密钥发现       │ TLS 证书、私钥、CA 从哪里获取？       │
  │      │ Service              │                │                                       │
  ├──────┼──────────────────────┼────────────────┼───────────────────────────────────────┤
  │ ECDS │ Extension Config     │ 扩展配置发现   │ 如何动态加载或更新扩展配置？          │
  │      │ Discovery Service    │                │                                       │
  ├──────┼──────────────────────┼────────────────┼───────────────────────────────────────┤
  │ VHDS │ Virtual Host         │ 虚拟主机发现   │ 如何独立动态更新虚拟主机？            │
  │      │ Discovery Service    │                │                                       │
  ├──────┼──────────────────────┼────────────────┼───────────────────────────────────────┤
  │ RTDS │ Runtime Discovery    │ 运行时配置发现 │ 如何动态调整运行时参数？              │
  │      │ Service              │                │                                       │
  ├──────┼──────────────────────┼────────────────┼───────────────────────────────────────┤
  │ ADS  │ Aggregated Discovery │ 聚合发现服务   │ 如何通过一条 gRPC 流统一传输多种 xDS  │
  │      │  Service             │                │ 资源？                                │
  └──────┴──────────────────────┴────────────────┴───────────────────────────────────────┘
\`\`\`

### 6.1 流量路径

\`\`\`shell
Client
    |
    | https://api.example.com/users/123
    |
    v
  LDS (Listener)
    | Listen :443
    | TLS Termination  <---------- SDS (TLS Certificate)
    | HTTP Connection Manager
    |   |- JWT Filter   <-------- ECDS (Optional)
    |   |- Rate Limit Filter
    |   |- Router Filter
    |
    v
  RDS (Route)
    | Host: api.example.com
    | Path: /users/*
    | Target: user-service
    |
    v
  CDS (Cluster)
    | Name: user-service
    | Load Balancer: ROUND_ROBIN
    | Connect Timeout: 3s
    |
    v
  EDS (Endpoint)
    |
    |---- 10.0.1.11:8080
    |---- 10.0.1.12:8080
    |---- 10.0.1.13:8080
    |
    v
  Upstream Pod
\`\`\`

### 6.3 Envoy Gateway CRDs 与 xDS映射关系

\`\`\`markdown
  ┌────────────────────────┬───────────────────────────┐
  │ Kubernetes 资源或配置  │      主要对应的 xDS       │
  ├────────────────────────┼───────────────────────────┤
  │ Gateway.spec.listeners │ LDS                       │
  ├────────────────────────┼───────────────────────────┤
  │ Gateway HTTPS 配置     │ LDS + SDS                 │
  ├────────────────────────┼───────────────────────────┤
  │ HTTPRoute              │ RDS                       │
  ├────────────────────────┼───────────────────────────┤
  │ GRPCRoute              │ RDS                       │
  ├────────────────────────┼───────────────────────────┤
  │ TCPRoute               │ LDS + CDS                 │
  ├────────────────────────┼───────────────────────────┤
  │ TLSRoute               │ LDS + CDS                 │
  ├────────────────────────┼───────────────────────────┤
  │ Service                │ CDS                       │
  ├────────────────────────┼───────────────────────────┤
  │ EndpointSlice          │ EDS                       │
  ├────────────────────────┼───────────────────────────┤
  │ Secret（TLS）          │ SDS                       │
  ├────────────────────────┼───────────────────────────┤
  │ BackendTrafficPolicy   │ CDS / RDS / LDS           │
  ├────────────────────────┼───────────────────────────┤
  │ ClientTrafficPolicy    │ LDS 等                    │
  ├────────────────────────┼───────────────────────────┤
  │ SecurityPolicy         │ LDS / RDS / CDS 等        │
  ├────────────────────────┼───────────────────────────┤
  │ EnvoyExtensionPolicy   │ LDS / RDS / CDS / ECDS 等 │
  ├────────────────────────┼───────────────────────────┤
  │ BackendTLSPolicy       │ CDS + SDS 等              │
  └────────────────────────┴───────────────────────────┘
\`\`\`
`;export{n as default};
