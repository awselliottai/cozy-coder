
## General text / chat / reasoning

* `deepseek/deepseek-v4-flash`
* `deepseek/deepseek-v4-pro`
* `openai/gpt-oss-120b`
* `google/gemma-3-27b-it`
* `meta-llama/llama-4-maverick`
* `meta-llama/llama-3.3-70b-instruct`
* `qwen/qwen3-235b-a22b-2507`
* `qwen/qwen3.6-35b-a3b`
* `qwen/qwen3.5-9b`
* `z-ai/glm-4.7`
* `z-ai/glm-5.1`
* `inclusionai/ling-2.6-flash`
* `tencent/hy3-preview`
* `xiaomi/mimo-v2.5`
* `xiaomi/mimo-v2.5-pro`
* `minimax/minimax-m3`
* `mistralai/mistral-small-3.2-24b-instruct`
* `mistralai/mixtral-8x22b-instruct`
* `microsoft/wizardlm-2-8x22b`
* `thedrummer/cydonia-24b-v4.1`
* `sao10k/l3.1-euryale-70b`
* `sao10k/l3.3-euryale-70b`
* `meta-llama/llama-3.1-8b-instruct`

## Vision / image understanding

* `google/gemini-3-pro-image`
* `google/gemini-3.1-flash-lite-preview`
* `google/gemini-3-flash-preview`
* `qwen/qwen3-vl-235b-a22b-instruct`
* `qwen/qwen2.5-vl-72b-instruct`
* `meta-llama/llama-3.2-11b-vision-instruct`
* `mistralai/pixtral-12b`

Some general-purpose models are themselves multimodal, so the division between "text" and "vision" is not absolute. This category principally identifies models that make particular sense when images or other visual input form a significant part of the task.

---

# Three-model Executor / Advisor / Subagent architecture

The three-model pattern is best understood as **division of labor rather than three models independently answering the user**.

A simplified flow is:

```text
                    ┌── Subagent ────────┐
User request ───────┤                    ├──► Executor ───► Final answer
                    └── Advisor ─────────┘
```

Or, when one support model depends upon the other:

```text
User request
     │
     ▼
 Subagent
     │
     ▼
  Advisor
     │
     ▼
 Executor
     │
     ▼
Final response
```

The important distinction is that **the Executor owns the final response**. The Advisor and Subagent generally produce internal supporting material rather than separate user-visible answers.

### Executor

The **Executor** is the primary generation model. It receives the original request plus whatever useful work has been returned by the Advisor/Subagent and decides what actually belongs in the final response.

It is therefore normally the model for which you care most about:

* instruction following;
* synthesis;
* reasoning;
* tool use;
* maintaining context;
* writing quality;
* deciding between conflicting supporting findings;
* producing the final structured answer.

**Used as Executors in a reference app:**

* `deepseek/deepseek-v4-flash`
* `xiaomi/mimo-v2.5`
* `z-ai/glm-5.1`
* `minimax/minimax-m3`
* `qwen/qwen3-235b-a22b-2507`
* `mistralai/mistral-small-3.2-24b-instruct`

**Other generally plausible Executor candidates from this catalog:**

* `openai/gpt-oss-120b`
* `deepseek/deepseek-v4-pro`
* `z-ai/glm-4.7`
* `qwen/qwen3.6-35b-a3b`
* `meta-llama/llama-4-maverick`
* `meta-llama/llama-3.3-70b-instruct`
* `mistralai/mixtral-8x22b-instruct`
* `microsoft/wizardlm-2-8x22b`

The Executor does **not necessarily have to be the largest or most expensive model**. A fast model with strong tool use and synthesis can be a better Executor when the other two roles supply much of the expensive research/reasoning.

---

### Advisor

The **Advisor** acts more like a researcher, critic, verifier, strategist, or second opinion.

Depending upon the task, it might:

* inspect the problem independently;
* search the web;
* identify important facts the Executor should not miss;
* critique a tentative approach;
* reason more deeply about ambiguous questions;
* verify claims;
* identify weaknesses or contradictions;
* recommend how the Executor should structure its response.

The Advisor therefore benefits from **strong reasoning and judgment**, but does not necessarily need the speed or polished prose expected of the Executor.

**Used as Advisors in a reference app:**

* `deepseek/deepseek-v4-pro`
* `openai/gpt-oss-120b`
* `xiaomi/mimo-v2.5-pro`
* `z-ai/glm-4.7`
* `google/gemini-3.1-flash-lite-preview`
* `google/gemini-3-flash-preview`
* `mistralai/mistral-small-3.2-24b-instruct`
* `qwen/qwen3.6-35b-a3b`
* `deepseek/deepseek-v4-flash`

**Other generally suitable Advisor candidates:**

* `xiaomi/mimo-v2.5`
* `z-ai/glm-5.1`
* `minimax/minimax-m3`
* `qwen/qwen3-235b-a22b-2507`
* `meta-llama/llama-3.3-70b-instruct`

A useful design is often to choose an Advisor from a **different model family than the Executor**. That gives the system a genuinely different second opinion instead of having two very similar models reproduce the same blind spots.

---

### Subagent

The **Subagent** handles smaller, bounded pieces of work.

Typical jobs include:

* extracting facts;
* summarizing context;
* classifying information;
* pulling entities or keywords from a request;
* inspecting a source;
* identifying search terms;
* performing a small delegated reasoning task;
* checking a narrow condition;
* preparing structured evidence for the other models.

This role is where **small, inexpensive, low-latency models are particularly useful**. The Subagent usually should not consume the same resources as the Executor simply to perform a bounded extraction task.

**Used as Subagents in a reference app:**

* `qwen/qwen3.5-9b`
* `inclusionai/ling-2.6-flash`
* `mistralai/mistral-small-3.2-24b-instruct`

**Other generally suitable Subagent candidates:**

* `google/gemini-3.1-flash-lite-preview`
* `meta-llama/llama-3.1-8b-instruct`
* `google/gemma-3-27b-it`
* `tencent/hy3-preview`
* `qwen/qwen3.6-35b-a3b`

For many systems, this is the role where **speed and cost matter more than maximum intelligence**.

---

## Particularly useful functional subcategories

### Fast / economical support models

Especially natural for **Subagent work**, lightweight Advisor calls, extraction, classification, or preprocessing:

* `qwen/qwen3.5-9b`
* `inclusionai/ling-2.6-flash`
* `mistralai/mistral-small-3.2-24b-instruct`
* `google/gemini-3.1-flash-lite-preview`
* `meta-llama/llama-3.1-8b-instruct`

### Primary answer / Executor candidates

Particularly natural when one model must own synthesis and the final response:

* `deepseek/deepseek-v4-flash`
* `deepseek/deepseek-v4-pro`
* `z-ai/glm-5.1`
* `xiaomi/mimo-v2.5`
* `xiaomi/mimo-v2.5-pro`
* `minimax/minimax-m3`
* `openai/gpt-oss-120b`
* `qwen/qwen3-235b-a22b-2507`

### Strong Advisor / critic / reasoning candidates

Useful for research, verification, critique, planning, or providing a second perspective:

* `deepseek/deepseek-v4-pro`
* `openai/gpt-oss-120b`
* `xiaomi/mimo-v2.5-pro`
* `z-ai/glm-4.7`
* `qwen/qwen3.6-35b-a3b`
* `google/gemini-3-flash-preview`
* `google/gemini-3.1-flash-lite-preview`

### Large open-weight / alternative-generation models

* `qwen/qwen3-235b-a22b-2507`
* `meta-llama/llama-3.3-70b-instruct`
* `mistralai/mixtral-8x22b-instruct`
* `microsoft/wizardlm-2-8x22b`
* `sao10k/l3.1-euryale-70b`
* `sao10k/l3.3-euryale-70b`
* `thedrummer/cydonia-24b-v4.1`

---

## Example three-model combinations

A few combinations illustrate why the architecture can be more useful than simply picking the three "best" models.

| Purpose                           | Executor                     | Advisor                                | Subagent                     |
| --------------------------------- | ---------------------------- | -------------------------------------- | ---------------------------- |
| **General balanced**              | `deepseek/deepseek-v4-flash` | `openai/gpt-oss-120b`                  | `qwen/qwen3.5-9b`            |
| **DeepSeek-centric**              | `deepseek/deepseek-v4-flash` | `deepseek/deepseek-v4-pro`             | `qwen/qwen3.5-9b`            |
| **Model-diverse**                 | `deepseek/deepseek-v4-flash` | `xiaomi/mimo-v2.5-pro`                 | `qwen/qwen3.5-9b`            |
| **Agentic/tool-oriented**         | `z-ai/glm-5.1`               | `z-ai/glm-4.7`                         | `inclusionai/ling-2.6-flash` |
| **Image-search / research**       | `xiaomi/mimo-v2.5`           | `google/gemini-3.1-flash-lite-preview` | `qwen/qwen3.5-9b`            |
| **Higher-quality image research** | `minimax/minimax-m3`         | `google/gemini-3-flash-preview`        | `qwen/qwen3.5-9b`            |

The architectural advantage is that **model selection becomes role-specific**. Rather than paying for one heavyweight model to perform every operation, you can spend capability where it matters: a cheap Subagent gathers or structures evidence, a capable Advisor investigates or challenges it, and a strong Executor synthesizes everything into one coherent response. The three calls can also be **parallelized when independent**—Advisor and Subagent run simultaneously—or staged when one model's findings materially improve the next model's work.
