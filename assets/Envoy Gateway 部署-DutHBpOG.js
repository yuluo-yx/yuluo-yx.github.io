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

## 流量路径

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

## 安装

### 2.1 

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

启动之后：

\`\`\`Shell
kp get po -n envoy-gateway-system    

NAME                                                              READY   STATUS    RESTARTS   AGE
envoy-envoy-gateway-system-envoy-proxy-d7a43525-6b9d5bd96ffdzst   2/2     Running   0          150m
envoy-gateway-66b8cfcdc5-lkhdg                                    1/1     Running   0          166m
\`\`\`

### 2.2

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

## 配置

### 3.1 EnvoyProxy

\`\`\`YAML
apiVersion: gateway.envoyproxy.io/v1alpha1
kind: EnvoyProxy
metadata:
  annotations:
    kubectl.kubernetes.io/last-applied-configuration: |
      {"apiVersion":"gateway.envoyproxy.io/v1alpha1","kind":"EnvoyProxy","metadata":{"annotations":{},"name":"envoy-proxy-nodeport","namespace":"envoy-gateway-system"},"spec":{"provider":{"kubernetes":{"envoyDeployment":{"container":{"image":"registry.cn-hangzhou.aliyuncs.com/aliyun_doker_hub/envoyproxy/envoy:distroless-v1.40.2"},"patch":{"type":"StrategicMerge","value":{"spec":{"template":{"spec":{"imagePullSecrets":[{"name":"aliyun-docker-hub-registry-secret"}]}}}}}},"envoyService":{"externalTrafficPolicy":"Cluster","name":"envoy-proxy","patch":{"type":"StrategicMerge","value":{"spec":{"ports":[{"nodePort":30080,"port":80},{"nodePort":30443,"port":443}]}}},"type":"NodePort"}},"type":"Kubernetes"}}}
  name: envoy-proxy-nodeport
  namespace: envoy-gateway-system
spec:
  logging:
    level:
      default: warn
  provider:
    kubernetes:
      envoyDeployment:
        container:
          image: registry.cn-hangzhou.aliyuncs.com/aliyun_doker_hub/envoyproxy/envoy:distroless-v1.40.2
        patch:
          type: StrategicMerge
          value:
            spec:
              template:
                spec:
                  imagePullSecrets:
                  - name: aliyun-docker-hub-registry-secret
      envoyService:
        externalTrafficPolicy: Cluster
        name: envoy-proxy
        patch:
          type: StrategicMerge
          value:
            spec:
              ports:
              # 这里没配置 targetPort，原因在 2.2 
              - nodePort: 30080
                port: 80
              - nodePort: 30443
                port: 443
        type: NodePort
    type: Kubernetes
\`\`\`

### 3.2 GatewayClass

\`\`\`YAML
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata:
  annotations:
    kubectl.kubernetes.io/last-applied-configuration: |
      {"apiVersion":"gateway.networking.k8s.io/v1","kind":"GatewayClass","metadata":{"annotations":{},"name":"envoy-proxy"},"spec":{"controllerName":"gateway.envoyproxy.io/gatewayclass-controller"}}
  finalizers:
  - gateway-exists-finalizer.gateway.networking.k8s.io
  name: envoy-proxy
spec:
  controllerName: gateway.envoyproxy.io/gatewayclass-controller
\`\`\`

### 3.3 Gateway

\`\`\`YAML
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  annotations:
    kubectl.kubernetes.io/last-applied-configuration: |
      {"apiVersion":"gateway.networking.k8s.io/v1","kind":"Gateway","metadata":{"annotations":{},"name":"envoy-proxy","namespace":"envoy-gateway-system"},"spec":{"gatewayClassName":"envoy-proxy","infrastructure":{"parametersRef":{"group":"gateway.envoyproxy.io","kind":"EnvoyProxy","name":"envoy-proxy-nodeport"}},"listeners":[{"allowedRoutes":{"namespaces":{"from":"All"}},"name":"http","port":80,"protocol":"HTTP"},{"allowedRoutes":{"namespaces":{"from":"All"}},"name":"demo-https","port":443,"protocol":"HTTPS","tls":{"certificateRefs":[{"kind":"Secret","name":"demo-tls"}],"mode":"Terminate"}}]}}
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
  annotations:
    kubectl.kubernetes.io/last-applied-configuration: |
      {"apiVersion":"gateway.networking.k8s.io/v1","kind":"HTTPRoute","metadata":{"annotations":{},"name":"demo-api","namespace":"prod"},"spec":{"hostnames":["demo-api.demo.indi.cn"],"parentRefs":[{"name":"envoy-proxy","namespace":"envoy-gateway-system","sectionName":"demo-https"}],"rules":[{"backendRefs":[{"name":"demo-api","port":8888}],"matches":[{"path":{"type":"PathPrefix","value":"/"}}]}]}}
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
`;export{n as default};
