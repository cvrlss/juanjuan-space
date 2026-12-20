# 🍠Agent开发框架

用来搭agent的开发框架想必大家都耳熟能详了，LangChain、Langgraph、LlamaIndex、AutoGen等。这个部分面试的时候一般是问你简历上的agent项目有用到的相关框架。比如说你项目用Langgraph，那才可能问你相关八股

## <span style="color:#2058a8">1.</span> <span style="color:#1c304b">什么情况下应该使用 LangChain、LangGraph，什么情况下应该自研 Agent 框架？</span> <!-- q:0-0 -->

:::info

- LangChain简单线性 Agent、快速原型、工具调用基础 RAG、一次性任务
- LangGraph适合多步骤、有循环 / 分支、多轮思考、需要人工干预、长任务、多智能体编排
- <span style="color:#2058a8"><strong>自研 Agent 框架</strong></span>适用于公司内网隔离、高并发 QPS、毫秒级调度，以及一些复杂的业务规则。

其实从我的实习经验来看，企业里大部分都是用的自研框架，LangChain、LangGraph我两段实习都没有用过

:::

## <span style="color:#2058a8">2.</span> <span style="color:#1c304b">LangGraph 为什么采用状态图而不是链式</span> <!-- q:0-1 -->

:::info

1. 解决复杂流转不可控的问题，LangChain 链式写多分支、多层循环会出现面条代码。状态图把逻辑拆成独立节点，流转规则和业务节点解耦。
2. 同时所有节点共享一份结构化状态，不用零散维护多个变量、记忆、中间结果。
3. 天然适配 Agent 思考模式，Agent 本身就是思考→动作→观测→再思考的循环，状态机完美匹配 ReAct、CoT 循环逻辑。
4. 与此同时，状态可以完整序列化落盘，任意节点暂停，重启读取状态继续跑，但是链式很难做到精准断点。

:::

## <span style="color:#2058a8">3.</span> <span style="color:#1c304b">如何在 LangGraph 中实现条件分支、循环、并行执行和动态路由？</span> <!-- q:0-2 -->

条件分支：根据 State 中的标识字段（如 need_tool、risk_level），函数返回不同节点名称，路由到不同路径。

```python
def route_by_risk(state):
    if state["risk_level"] > 7:
        return "human_review"  # 高危走人工
    else:
        return "llm_answer"    # 正常直接回答
# add_conditional_edges绑定路由函数
graph.add_conditional_edges("judge_risk", route_by_risk, ["human_review", "llm_answer"])
```

:::info

循环，ReAct 标准循环实现：工具执行完成后，路由函数判断「信息是否足够」。

- <strong>信息不足</strong>：路由回 LLM 思考节点，再次思考 + 选工具
- 信息充足：路由结束节点。 本质：有向图闭环，搭配最大循环次数防死循环。

并行执行（Fan-out/Fan-in 扇出扇入）

1. <strong>扇出 Fan-out</strong>：一个节点结束，同时走向多个并行 Node（同时调用搜索、SQL、知识库三个工具）
2. 多个并行节点独立执行，全部完成后通过 Reducer 汇总所有结果写入 State
3. 扇入 Fan-in：统一汇总节点接收所有并行输出，合并数据，继续后续流程。 依赖 Reducer 做字段合并，避免并行写冲突。

:::

动态路由

1. 运行时根据用户问题、State 内容，动态决定要启用哪些工具节点
2. 支持动态选择子图：比如法律问题走法律子图，医疗走医疗子图。 进阶：路由函数动态拼接节点名称，甚至动态构造子图，适配任意业务分类。

## <span style="color:#2058a8">4.</span> <span style="color:#1c304b">LangGraph 的 Checkpoint、Store 和 Thread 分别解决什么问题？</span> <!-- q:0-3 -->

Thread = 单次任务会话。Checkpoint = 本次任务每一步的状态快照。Store = 全应用全局长期公共存储。

:::info

Thread（会话线程 ID）

- 唯一会话标识，一次完整对话、任务对应一个 ThreadId
- 隔离多用户、多任务状态，不同 Thread 完全隔离 State，互不干扰
- 用来绑定 Checkpoint、记忆，是会话最顶层索引。

Checkpoint（状态快照、断点）

- <strong>作用</strong>：每个节点执行完成，自动把当前完整 State 序列化保存快照
- 存储：内存、Redis、SQL、文件均可
- 价值：支持回退任意历史节点、随时暂停、按快照恢复；每个 Thread 可以有多个 step checkpoint，记录每一步全量状态。

:::

Store（长期全局存储，区别于临时 Checkpoint）

- <strong>Checkpoint</strong>：绑定 Thread，存单次任务临时流转状态
- Store：全局 KV 存储，跨 Thread 共享数据，存放长期静态信息用户档案、知识库常量、配置、用户偏好、长期记忆
- 典型用法：所有会话共用 Store 读取用户基础信息，不用每个 Thread 重复存储。支持命名空间隔离，区分不同用户的长期资料。

## <span style="color:#2058a8">5.</span> <span style="color:#1c304b">如何实现 Agent 的中断恢复、人工审批和断点续跑？</span> <!-- q:0-4 -->

<span style="color:#2058a8">断点续跑 &amp; 中断恢复（依托 Checkpoint）</span>

1. 开启 LangGraph 持久化 Checkpoint（Redis/SQL 存储），每个节点执行完自动落盘快照
2. 主动中断：调用 graph.stop ()，当前 Step 状态完整保存
3. 恢复：使用同一个 ThreadId 调用 graph.resume ()，框架自动读取最新 Checkpoint，从上次中断节点继续执行，所有 State 不变
4. 支持历史回溯：指定 step 编号读取旧快照，回退到任意历史步骤重跑。

<span style="color:#2058a8">人工审批：人工节点阻塞</span>

:::color2

1. 流程走到human_approve节点，节点不做计算，仅标记 State：waiting_human=True
2. 节点执行完成后没有下一跳，Graph 主动挂起，写入 Checkpoint
3. 业务侧前端拉取阻塞的 Thread，展示待审批内容
4. 人工输入审批结果（通过 / 驳回 / 补充指令），更新到 State
5. 调用 resume，条件边根据审批结果路由不同分支：通过→继续，驳回→重生成。

:::

## <span style="color:#2058a8">6.</span> <span style="color:#1c304b">如何对 Agent 的执行链路进行日志记录、评测？</span> <!-- q:0-5 -->

日志分层记录

:::info

1. <strong>基础日志</strong>：用户 query、每个节点入参、出参、工具入参返回、耗时、报错、ThreadId、Step 编号。使用结构化 JSON 日志，存入 ELK。
2. LangChain/LangGraph Callback 回调：在节点开始、结束、工具调用前后埋点，自动采集全量事件。

自动化评测体系

（1）链路指标评测

- <strong>流转成功率</strong>：工具调用成功率、循环次数、人工介入率、报错率
- 性能指标：全链路耗时、各节点耗时 P95、token 消耗

（2）效果评测

1. <strong>离线批量</strong>：用测试数据集批量跑 Agent，评估召回、准确率、幻觉率
2. 人工标注：高危漏审、工具错调用、回答错误统计
3. 自动化 LLM 自评：用评判大模型打分：工具选择合理性、回答正确性

:::

（3）线上埋点评测

统计用户反馈点赞 / 踩，关联 TraceID，定位是哪一步节点出问题。

---
