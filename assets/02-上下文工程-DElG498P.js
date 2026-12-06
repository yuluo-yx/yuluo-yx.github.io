const e=`---
title: 上下文工程（Context Engineering）
description: 学习如何通过上下文工程提高Agent的可靠性，包括模型上下文、工具上下文和生命周期上下文的管理
date: 2025-12-28
tags: [Spring AI Alibaba, ReactAgent, Context Engineering, Agent Reliability]
keywords: [上下文工程, Context Engineering, Agent可靠性, 模型上下文, 工具上下文, 生命周期上下文, LLM优化]
---

## 概述

构建 Agent 的难点在于使其足够可靠、效果足够好。虽然我们可以很容易写一个 Agent 示例，但要做一个能在生产环境中稳定使用、能解决实际问题的 Agent 并不容易。

### 为什么 Agent 会失败？

当 Agent 失败时，通常是因为 Agent 内部的 LLM 调用采取了错误的操作或者没有按我们预期的执行。LLM 失败的原因有两个：

1. 底层 LLM 能力不足
2. 没有向 LLM 传递"正确"的上下文

大多数情况下 —— 实际上是第二个原因导致 Agent 不可靠。

**上下文工程**是以正确的格式提供正确的信息和工具，使 LLM 能够完成任务。这是 AI 工程师的首要工作。

### Agent 循环

典型的 Agent 循环由两个主要步骤组成：

1. **模型调用** - 使用提示和可用工具调用 LLM，返回响应或执行工具的请求
2. **工具执行** - 执行 LLM 请求的工具，返回工具结果

此循环持续进行，直到 LLM 决定任务完成并退出。

### 你可以控制什么

要构建可靠的 Agent，你需要控制 Agent 循环每个步骤发生的事情，以及步骤之间发生的事情。

| 上下文类型 | 你控制的内容 | 瞬态或持久 |
| ---------- | ------------ | ---------- |
| **模型上下文** | 模型调用中包含什么（指令、消息历史、工具、响应格式） | 瞬态 |
| **工具上下文** | 工具可以访问和产生什么（对状态、存储、运行时上下文的读/写） | 持久 |
| **生命周期上下文** | 模型和工具调用之间发生什么（摘要、防护栏、日志等） | 持久 |

> - 瞬态上下文：LLM 在单次调用中看到的内容。你可以修改消息、工具或提示，而不改变状态中保存的内容。
> - 持久上下文：跨轮次保存在状态中的内容。生命周期钩子和工具写入会永久修改它。

### 数据源

在整个过程中，你的 Agent 访问（读/写）不同的数据源：

| 数据源 | 别名 | 范围 | 示例 |
| ------ | ---- | ---- | ---- |
| **运行时上下文** | 静态配置 | 会话范围 | 用户 ID、API 密钥、数据库连接、权限、环境设置 |
| **状态（State）** | 短期记忆 | 会话范围 | 当前消息、上传的文件、认证状态、工具结果 |
| **存储（Store）** | 长期记忆 | 跨会话 | 用户偏好、提取的见解、记忆、历史数据 |

### 工作原理

在 Spring AI Alibaba 中，**Hook**和**Interceptor**是实现上下文工程的机制。

它们允许你挂接到 Agent 生命周期的任何步骤并：
- 更新上下文
- 跳转到 Agent 生命周期的不同步骤

## 模型上下文（Model Context）

控制每次模型调用中包含的内容——指令、可用工具、使用哪个模型以及输出格式。这些决策直接影响可靠性和成本。

模型上下文的五种类型：
- **系统提示**：开发者对LLM的基础指令
- **消息**：发送给LLM的完整消息列表（对话历史）
- **工具**：Agent可以访问以采取行动的工具
- **模型**：要调用的实际模型（包括配置）
- **响应格式**：模型最终响应的架构规范

所有这些类型的模型上下文都可以从**状态**（短期记忆）、**存储**（长期记忆）或**运行时上下文**（静态配置）中获取。

### 系统提示（System Prompt）

系统提示设置 LLM 的行为和能力。不同的用户、上下文或对话阶段需要不同的指令。

#### 基于状态的动态提示

\`\`\`java
import com.alibaba.cloud.ai.graph.agent.ReactAgent;
import com.alibaba.cloud.ai.graph.agent.interceptor.ModelInterceptor;
import com.alibaba.cloud.ai.graph.agent.interceptor.ModelRequest;
import com.alibaba.cloud.ai.graph.agent.interceptor.ModelResponse;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.SystemMessage;

// 创建一个模型拦截器，根据对话长度调整系统提示
class StateAwarePromptInterceptor extends ModelInterceptor {
    @Override
    public ModelResponse interceptModel(ModelRequest request, ModelCallHandler handler) {
        List<Message> messages = request.getMessages();
        int messageCount = messages.size();

        // 基础提示
        String basePrompt = "你是一个有用的助手。";

        // 根据消息数量调整提示
        if (messageCount > 10) {
            basePrompt += "\\n这是一个长对话 - 请尽量保持精准简捷。";
        }

        // 更新系统消息
        SystemMessage enhancedSystemMessage;
        if (request.getSystemMessage() == null) {
            enhancedSystemMessage = new SystemMessage(basePrompt);
        } else {
            enhancedSystemMessage = new SystemMessage(
                request.getSystemMessage().getText() + "\\n\\n" + basePrompt
            );
        }

        ModelRequest enhancedRequest = ModelRequest.builder(request)
            .systemMessage(enhancedSystemMessage)
            .build();

        return handler.call(enhancedRequest);
    }

    @Override
    public String getName() {
        return "StateAwarePromptInterceptor";
    }
}

// 使用拦截器创建Agent
ReactAgent agent = ReactAgent.builder()
    .name("context_aware_agent")
    .model(chatModel)
    .interceptors(new StateAwarePromptInterceptor())
    .build();
\`\`\`

### 消息历史（Messages）

控制发送给 LLM 的消息列表。你可以：
- 过滤或修改消息
- 添加上下文或摘要
- 压缩长对话

#### 消息过滤

> 请注意这里的消息过滤只对当前这一次调用有效，不会影响整体持久存储的短期记忆，也就是下次推理调用过程不会感知到这里的过滤动作。

\`\`\`java
class MessageFilterInterceptor extends ModelInterceptor {
    private final int maxMessages;

    public MessageFilterInterceptor(int maxMessages) {
        this.maxMessages = maxMessages;
    }

    @Override
    public ModelResponse interceptModel(ModelRequest request, ModelCallHandler handler) {
        List<Message> messages = request.getMessages();

        // 只保留最近的N条消息
        if (messages.size() > maxMessages) {
            List<Message> filtered = new ArrayList<>();

            // 添加系统消息
            messages.stream()
                .filter(m -> m instanceof SystemMessage)
                .findFirst()
                .ifPresent(filtered::add);

            // 添加最近的消息
            int startIndex = Math.max(0, messages.size() - maxMessages + 1);
            filtered.addAll(messages.subList(startIndex, messages.size()));

            messages = filtered;
        }

        ModelRequest enhancedRequest = ModelRequest.builder(request)
            .messages(messages)
            .build();

        return handler.call(enhancedRequest);
    }

    @Override
    public String getName() {
        return "MessageFilterInterceptor";
    }
}
\`\`\`

> **瞬时消息更新 VS 持久消息更新**
>
> 1. 上述示例使用 \`ModelInterceptor\` 来实现临时更新 —— 修改单次调用时发送给模型的消息内容，而不会改变状态中保存的数据。
> 2. 对于需要持久更新状态的情况（例如生命周期上下文中的摘要示例），请使用如 ModelHook 等生命周期钩子来永久更新对话历史。

### 工具（Tools）

动态控制 Agent 可以访问哪些工具。以下示例展示基于用户角色动态选择工具：

\`\`\`java
class ContextualToolInterceptor extends ModelInterceptor {
    private final Map<String, List<ToolCallback>> roleBasedTools;

    public ContextualToolInterceptor(Map<String, List<ToolCallback>> roleBasedTools) {
        this.roleBasedTools = roleBasedTools;
    }

    @Override
    public ModelResponse interceptModel(ModelRequest request, ModelCallHandler handler) {
        String userRole = getUserRole(request);
        List<ToolCallback> allowedTools = roleBasedTools.getOrDefault(
            userRole, Collections.emptyList()
        );
        System.out.println("为角色 " + userRole + " 选择了 " + allowedTools.size() + " 个工具");
        return handler.call(request);
    }

    private String getUserRole(ModelRequest request) {
        return "user"; // 简化示例
    }

    @Override
    public String getName() {
        return "ContextualToolInterceptor";
    }
}

// 配置基于角色的工具
Map<String, List<ToolCallback>> roleTools = Map.of(
    "admin", List.of(readTool, writeTool, deleteTool),
    "user", List.of(readTool),
    "guest", List.of()
);

ReactAgent agent = ReactAgent.builder()
    .name("role_based_agent")
    .model(chatModel)
    .interceptors(new ContextualToolInterceptor(roleTools))
    .build();
\`\`\`

### 响应格式（Response Format）

使用结构化输出控制模型响应格式：

\`\`\`java
// 在Agent级别设置输出格式
ReactAgent agent = ReactAgent.builder()
    .name("structured_agent")
    .model(chatModel)
    .outputType(MyResponseClass.class) // 或 .outputSchema(jsonSchema)
    .build();
\`\`\`

## 工具上下文（Tool Context）

控制工具可以访问和修改的内容。

### 工具中访问状态

\`\`\`java
class StatefulTool implements Function<StatefulTool.Request, StatefulTool.Response> {
    public record Request(String query) {}
    public record Response(String result) {}

    @Override
    public Response apply(Request request, ToolContext toolContext) {
        // 从 Agent 持久状态读取信息
        OverAllState currentState = (OverAllState) toolContext.getContext().get("state");
        Optional<Object> messages = currentState.value("messages");

        // 从 Agent 运行上下文读取信息
        RunnableConfig config = (RunnableConfig) toolContext.getContext().get("config");
        Optional<Object> userContext = config.metadata("user_context_key");

        // 使用状态信息处理请求
        String result = processWithContext(request.query(), messages, userContext);
        return new Response(result);
    }
}
\`\`\`

### 工具修改状态

\`\`\`java
class StateModifyingTool implements Function<StateModifyingTool.Request, StateModifyingTool.Response> {
    public record Request(String data) {}
    public record Response(String status) {}

    @Override
    public Response apply(Request request, ToolContext toolContext) {
        Map<String, Object> extraState = (Map<String, Object>) toolContext.getContext().get("extraState");

        String processed = process(request.data());

        // extraState 是一个特殊设计，更新到 extraState 中的值会被持久化到 State 状态中
        extraState.put("processed_data", processed);

        return new Response("数据已处理并保存到状态");
    }
}
\`\`\`

## 生命周期上下文（Lifecycle Context）

使用 Hook 在 Agent 生命周期的不同阶段执行操作。

Spring AI Alibaba 支持以下 Hook 位置：
- \`BEFORE_AGENT\` - Agent 开始之前
- \`AFTER_AGENT\` - Agent 完成之后
- \`BEFORE_MODEL\` - 模型调用之前
- \`AFTER_MODEL\` - 模型调用之后

### 消息摘要 Hook

当对话历史过长时，自动生成摘要并替换旧消息：

\`\`\`java
import com.alibaba.cloud.ai.graph.agent.hook.HookPosition;
import com.alibaba.cloud.ai.graph.agent.hook.HookPositions;
import com.alibaba.cloud.ai.graph.agent.hook.messages.AgentCommand;
import com.alibaba.cloud.ai.graph.agent.hook.messages.MessagesModelHook;
import com.alibaba.cloud.ai.graph.agent.hook.messages.UpdatePolicy;
import com.alibaba.cloud.ai.graph.RunnableConfig;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;

@HookPositions({HookPosition.BEFORE_MODEL})
class SummarizationHook extends MessagesModelHook {
    private final ChatModel summarizationModel;
    private final int triggerLength;

    public SummarizationHook(ChatModel model, int triggerLength) {
        this.summarizationModel = model;
        this.triggerLength = triggerLength;
    }

    @Override
    public String getName() {
        return "summarization_hook";
    }

    @Override
    public AgentCommand beforeModel(List<Message> previousMessages, RunnableConfig config) {
        if (previousMessages.size() > triggerLength) {
            // 生成对话摘要
            String summary = generateSummary(previousMessages);

            // 创建包含摘要的上下文消息
            UserMessage summaryContextMessage = new UserMessage(
                "【上下文摘要】之前的对话摘要：" + summary
            );

            // 保留最近的几条消息
            int recentCount = Math.min(5, previousMessages.size());
            List<Message> recentMessages = previousMessages.subList(
                previousMessages.size() - recentCount, previousMessages.size()
            );

            // 构建新的消息列表
            List<Message> newMessages = new ArrayList<>();
            newMessages.add(summaryContextMessage);
            newMessages.addAll(recentMessages);

            // 使用 REPLACE 策略替换消息列表
            return new AgentCommand(newMessages, UpdatePolicy.REPLACE);
        }

        return new AgentCommand(previousMessages);
    }
}
\`\`\``;export{e as default};
