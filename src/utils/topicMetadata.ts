// 专栏配置信息。priority 数值越大，在专栏列表中的位置越靠前。
export const TOPIC_CONFIGS: Record<string, { name: string; description: string; priority?: number }> = {
  AI: {
    name: 'AI',
    description: '这里将会放一些和 AI 相关的文档...',
    priority: 100,
  },
  kueue: {
    name: 'Kueue',
    description: 'Kueue 学习专栏，记录 Kubernetes 原生作业排队、资源配额与共享机制。',
    priority: 90,
  },
  'ai-gateway': {
    name: 'AI Gateway',
    description: '这里将会放一些和 AI Gateway 相关的文档...',
    priority: 70,
  },
  cloud_native: {
    name: '云原生',
    description: '这里将会放一些和云原生相关的文档...',
  },
  'design-pattern': {
    name: '设计模式',
    description: '设计模式是对软件系统中常用写法的总结与抽象',
  },
  finance: {
    name: '理财',
    description: 'About 理财',
  },
  music: {
    name: '音乐',
    description: '记录音乐学习的点点滴滴...',
  },
  microservice: {
    name: '微服务',
    description: '这里将会放一些和微服务相关的文档...',
  },
  // privacy_computing: {
  //   name: '隐私计算',
  //   description: '这里将会放一些和隐私计算相关的文档...',
  // },
  'spring-ai-alibaba-reactagent': {
    name: 'Spring AI Alibaba ReactAgent',
    description: 'Spring AI Alibaba ReactAgent 框架学习笔记，涵盖 Agent 核心概念、模型、消息、记忆、工具、Hooks、多智能体、上下文工程、工作流等主题。',
    priority: 80,
  },
};

