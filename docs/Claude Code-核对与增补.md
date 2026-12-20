# 卷卷空间 · Claude Code 核对与增补

2026 年 12 月 18 日　｜　[小林《图解 Claude Code》专栏](https://xiaolinnote.com/claudecode/)

按专栏目录核对了 25 篇文章的主题、实现示例和关键条件。沿用 10 篇长文、55 个小节和 1 篇面试串讲的结构，新增 50 段进阶讲解，补齐 80 道复习题中「想一想」的参考解答。正文有 86 处链接直达原文相关段落。

## 已经读过旧版，先看这几处

| 定位 | 值得再做一次的判断 |
| --- | --- |
| 第 01 篇 · Q08 | 第二次请求只显示 600 个普通输入 token，为什么实际总输入是 13,600？分别核对普通输入、写入缓存和读缓存的计数。 |
| 第 02 篇 · Q12、Q14 | 两条工具结果都有正确编号，接口仍可能拒绝。检查消息顺序，再判断一次读取能不能越过前面的写入。 |
| 第 03 篇 · Q21、Q23、Q28 | 把实验分支和全量摘要的触发条件画开。压缩后用不同来源的标记验证恢复情况，区分看见文件路径与读到正文。 |
| 第 04 至 05 篇 · Q33、Q43、Q45 | 没搜到、没有被选中、记录已经失效分别怎么查？用同一条旧接口的改名记录验证。 |
| 第 06 至 07 篇 · Q49、Q51、Q58 | 子任务共用哪些状态？新消息送达时旧请求是否在途？技能名还在时，模型是否仍能读到描述？ |
| 第 08 篇 · Q65、Q68、Q70 | 用独立样本查漏触发。沿 R7 核对跨设备排序。用相差一分钱的订单检验迁移中的舍入规则。 |
| 第 09 至 10 篇 · Q76、Q78、Q80 | 写入后响应丢失，版本冲突能证明什么？研究中的成功率和文本水印的统计信号各能支持什么判断？ |
| 第 11 篇 · 面试串讲 | 六组追问。最后用支付回调练习区分重复请求、重复响应和重复记账。 |

在「复习 80 问」输入题号，例如 `Q12`，也可以输入 `tool_use_id` 或 `if_version`。先回答「想一想」，再点「查看追问解答」。点「定位正文」回到对应小节，左侧目录可以继续跳到段落。

## 容易被当成固定规则的说法

- [架构篇的缓存分层](https://xiaolinnote.com/claudecode/source/cc_source.html#分割线与三级缓存)描述客户端组织输入的思路。[API 缓存说明](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)明确区分组织及工作区的缓存范围。
- [主循环的错误恢复](https://xiaolinnote.com/claudecode/source/cc_query_loop.html#三、主循环转一圈-到底跑了哪些动作)要结合[错误码定义](https://platform.claude.com/docs/en/api/errors)理解。HTTP 413 先查请求体字节数，上下文超长再查 token，输出截断另查停止原因。
- [架构总览中的读时投影](https://xiaolinnote.com/claudecode/source/cc_source.html#第-4-步-读时投影)与[压缩专篇的特性开关](https://xiaolinnote.com/claudecode/source/cc_compact.html#为什么要分-5-层)描述的条件不同。示例的 167K 触发线依赖假设，在实际版本中可查[上下文恢复说明](https://code.claude.com/docs/en/context-window)。
- [子任务通信](https://xiaolinnote.com/claudecode/source/cc_multi_agent.html#团队-agent-teams-模式-父子之间才真正双向对讲)、[技能描述长度](https://xiaolinnote.com/claudecode/source/cc_skill.html#第一层-常驻的只有「书脊」)和[钩子生效时间](https://xiaolinnote.com/claudecode/playbook/cc_skills.html#玩法三-挂只在-skill-激活期间生效的-hook)都容易随版本变化。正文分别链接了[子任务](https://code.claude.com/docs/en/sub-agents)、[技能](https://code.claude.com/docs/en/skills)和[钩子](https://code.claude.com/docs/en/hooks)的公开文档。
- 提示词两篇以流传文本为分析材料，只用来讨论设计取舍。会话研究按[研究原文](https://www.anthropic.com/research/claude-code-expertise)区分评价口径，保留观察性研究的限制。

## 25 篇原文与讲解位置

下表列出本次增补的主要位置。题号沿用网页中的编号。更完整的关联题目见站内「原文索引」。

| 原文 | 讲解位置 | 核对重点 |
| --- | --- | --- |
| [客户端整体架构](https://xiaolinnote.com/claudecode/source/cc_source.html) | 01 架构 Q04 / Q05 / Q06 / Q08、03 上下文 Q21、05 记忆 Q44 | 计划状态、提交失败、前缀缓存 |
| [Query 主循环](https://xiaolinnote.com/claudecode/source/cc_query_loop.html) | 02 主循环 Q09 / Q14 / Q15 / Q17 / Q18 | 流式调度、配对协议、终止与补救 |
| [Compact 上下文管理](https://xiaolinnote.com/claudecode/source/cc_compact.html) | 03 上下文 Q21 / Q23 / Q27 / Q29 / Q30 | 五层机制、触发条件与恢复边界 |
| [代码检索](https://xiaolinnote.com/claudecode/source/cc_grep.html) | 04 检索 Q31 / Q33 / Q35 | 检索范围、输出形式与否定性证据 |
| [Memory 记忆机制](https://xiaolinnote.com/claudecode/source/cc_memory.html) | 05 记忆 Q39 / Q40 / Q42 / Q43 / Q45 | 作用域、提取去重、候选选择与预取 |
| [多 Agent 协作](https://xiaolinnote.com/claudecode/source/cc_multi_agent.html) | 06 多 Agent Q47 / Q48 / Q49 / Q50 / Q51 / Q52 / Q54 | 权限、消息与恢复、Fork、协调者 |
| [Skill 加载原理](https://xiaolinnote.com/claudecode/source/cc_skill.html) | 07 技能 Q56 / Q58 / Q59 / Q60 | 同名解析、触发开关、参数与动态内容 |
| [入门实战](https://xiaolinnote.com/claudecode/basics/cc_use.html) | 03 上下文 Q23 / Q29 | 回退范围、切换任务与恢复原会话 |
| [互动课程 /powerup](https://xiaolinnote.com/claudecode/basics/cc_powerup.html) | 06 多 Agent Q50、08 工程实践 Q63 / Q69 | 访问控制、后台任务、远程执行和推理投入 |
| [六种工程化能力](https://xiaolinnote.com/claudecode/basics/cc_engineering.html) | 08 工程实践 Q62 / Q63 | MCP 调用、钩子时机、插件分发 |
| [CLAUDE.md 项目规范](https://xiaolinnote.com/claudecode/playbook/cc_claude_md.html) | 08 工程实践 Q64 | 路径条件与规约的删除实验 |
| [百万行代码库](https://xiaolinnote.com/claudecode/playbook/cc_large_codebase.html) | 08 工程实践 Q66 | 同名消歧、分批迁移和非标准仓库 |
| [Skill 工程实践](https://xiaolinnote.com/claudecode/playbook/cc_skills.html) | 08 工程实践 Q65 | 技能评审、漏触发统计与钩子寿命 |
| [规约驱动开发](https://xiaolinnote.com/claudecode/playbook/spec_driven_dev.html) | 08 工程实践 Q68 | 澄清需求与跨文档一致性检查 |
| [grill-me 需求访谈](https://xiaolinnote.com/claudecode/playbook/grill_me.html) | 08 工程实践 Q67 | 按依赖关系缩小决策范围 |
| [Superpowers 与 grill-me](https://xiaolinnote.com/claudecode/playbook/superpowers_vs_grillme.html) | 08 工程实践 Q67 | 快速试验与可交接的设计记录 |
| [ELI5 图解技能](https://xiaolinnote.com/claudecode/playbook/eli5_skill.html) | 08 工程实践 Q69 | 用反例检验图解的状态变化 |
| [Opus 5.5 长任务指南](https://xiaolinnote.com/claudecode/playbook/opus55_handbook.html) | 08 工程实践 Q69 | 长任务、人工决策点与生成速度 |
| [AI 原生研发流程](https://xiaolinnote.com/claudecode/playbook/anthropic_ai_native_sdlc.html) | 08 工程实践 Q69 | 从需求编号到线上回归测试 |
| [老项目改造](https://xiaolinnote.com/claudecode/playbook/claude_code_modernization.html) | 08 工程实践 Q70 | 差异回放、独立判据与迁移成本 |
| [Fable 5 提示词分析](https://xiaolinnote.com/claudecode/prompt/fable5_prompt_leak_cl4.html) | 09 提示词 Q71 / Q72 / Q73 / Q75 / Q77 | 追问时机、核实来源、起草和对外执行 |
| [Opus 5 提示词分析](https://xiaolinnote.com/claudecode/prompt/opus5_prompt_leak.html) | 09 提示词 Q73 / Q76 / Q77 | 工具路由、条件写入、并发冲突与隐私 |
| [40 万次编程会话研究](https://xiaolinnote.com/claudecode/insights/expertise_over_coding.html) | 10 行业观察 Q78 | 研究分组、成功口径与证据局限 |
| [上下文工程](https://xiaolinnote.com/claudecode/insights/claude5_context_engineering.html) | 10 行业观察 Q79 | 指令去重、按需加载和回归对照 |
| [文字水印](https://xiaolinnote.com/claudecode/insights/claude-text-watermark.html) | 10 行业观察 Q80 | 采样偏向、样本量和归因边界 |

## 范围与取舍

省略安装、登录、界面巡览、逐键操作和同类演示的重复步骤。涉及读写权限、上下文保留、任务恢复和验收结果的操作仍有说明。源码符号与阈值按文章分析的版本讲解，未独立复现其内部构建。新增时序、示例数据、故障案例与验证方案用于推演。需要查完整代码片段、原始截图或当时的产品界面时，可从正文链接回到原文。

保留 39 张配图和原有收藏、笔记的关联编号。正文变长后，旧阅读进度在同一节内恢复的位置可能有偏移。
