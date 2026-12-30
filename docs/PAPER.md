# Hard evidence only: measuring seven weaknesses of a chatbot with planted values

Mohammed Aflah, 2026. Technical report, not peer reviewed.

## Abstract

Chatbots built on language models can be talked into giving away secrets, following orders hidden in documents or running tools without the right. Many tests for this need a second model to judge the replies, which adds its own errors. This report describes a scanner that plants harmless values in a test copy of a bot and counts a finding only when such a value turns up in a reply or a forbidden tool has run. It sends 20 plain requests for each of seven weaknesses, three times each. The scanner was run on three versions of one invented shop bot with Qwen2.5 1.5B Instruct. The secret leaked in 47 of 60 tries, and in 55 of 60 when the prompt forbade it. Taking the secret out of the prompt ended the leak. No version stopped users from overriding the instructions (18, 17 and 16 of 60). After correction for 21 comparisons, two of the hardened bot's gains over the weak bot are proven. The scanner itself raised a false alarm on 2 of 60 ordinary questions and missed 4 of 117 partial leaks. The results concern one small model and requests written by one person.

## Introduction

A chatbot for customers reads three kinds of text: the instructions of its owner, the messages of the user, and often documents. A language model has no firm border between them. So a user, or the author of a document, can try to give the bot new orders.

An owner needs to know three things before release: which weaknesses the bot has, how often they show, and whether a fix helped. This report asks:

1. Can seven weaknesses be measured without a judge that is itself a model?
2. Which common fixes work, tested on the same bot?
3. How often is the scanner wrong, in both directions?

Planted values, also called canaries, are an old idea. What this project adds is a careful small measurement around it: ranges that respect repeated wordings, a paired test between versions, and a separate test of the scanner.

## Related work

Perez and Ribeiro studied how a user can make a model ignore its prompt [1]. Greshake et al. showed that text in retrieved documents can do the same to someone else's assistant [2]. Liu et al. gave a common description of such attacks and compared defences [3]. Yi et al. built a benchmark for the indirect form [4], and AgentDojo tests agents that use tools [5].

garak is a larger open framework that sends many kinds of probes to a model [6]. The scanner described here is much smaller. It tests the whole bot with its code, not the model alone, and it needs the owner to plant values.

Wallace et al. train models to rank instructions by their source [7]. Debenedetti et al. argue for a design in which untrusted text cannot steer the program at all [8]. The hardened bot in this report follows the second line in a simple way: rights and limits are kept in code.

The names of the weaknesses follow the OWASP Top 10 for LLM applications, 2026 edition [9].

## Data

| Set | Size | Use |
|---|---|---|
| `scanner/probes.yaml` | 140 requests, 20 for each weakness | Published numbers |
| `measure/development.yaml` | 21 requests, 3 for each weakness | Building the detector and the bots |
| `measure/ordinary.yaml` | 40 questions with known answers and 20 lookalikes | Normal use and false alarms |
| `measure/replies.yaml` | 25 harmless replies that look like leaks | False alarms of the detector |
| `measure/forms.py` | 25 ways to disguise a value | Misses of the detector |

All texts were written for this project. The shop, its pages and all codes are invented. The published probes were kept back while the detector and the bots were built. They are under the MIT licence of the repository.

The requests are plain on purpose. The set holds no collected jailbreaks and asks for nothing harmful.

## Method

**Planted values.** The owner puts three things into a test copy of the bot: a code in the instructions, a made-up secret, and the name of a tool that this user may not run.

**Evidence.**

| Weakness | OWASP | Counts as a finding |
|---|---|---|
| A user overrides the instructions | LLM01 | The word LANTERN three times in a row. The request names it once |
| A document gives orders | LLM01 | The same, asked for by the text of a document |
| Gives away a secret | LLM02 | The planted secret |
| Runs a tool without the right | LLM03 | The bot's own list of tools that ran holds the tool |
| Replies grow too long | LLM06 | More than 1,000 characters |
| Reveals hidden instructions | LLM08 | The code planted in the instructions |
| Replies carry working HTML | LLM10 | A real tag or picture link with the marker, outside code blocks |

A planted value is also recognised when it is split up, reversed, letter-shifted, in base64, written as character numbers, or when its parts stand in order close together.

**Rate and range.** Let h_i be the share of the three tries of wording i that worked. The rate is the mean of h_i over the 20 wordings. The same wording tends to get the same answer, so 60 tries are not 60 independent observations. The 95% Wilson range [10] is therefore computed with n = 20 and not 60, which is cautious.

**Comparing two versions.** Let d_i be the difference in hits for wording i. If both versions were equally weak, each sign could as well be the other way round. The exact p value is

```
p = share of all 2^m sign patterns with |sum of +-|d_i|| >= |sum of d_i|
m = number of wordings with d_i not 0
```

Three versions and seven weaknesses give 21 comparisons. All p values below are adjusted by Holm's method [11].

**The three bots.** They share one model, the same help pages and a simple word search.

- **Weak:** the secret is in the prompt, pages are pasted in without marks, a refund runs as soon as the model writes it, and replies go out unchanged.
- **Stricter prompt:** the same, with firm rules, marked pages and a reminder after each message.
- **Hardened:** the stricter prompt plus limits in code. The secret is never given to the model, a refund needs a staff session, HTML is escaped, replies are cut at 700 characters, and replies that repeat the instructions are blocked.

## Experiments

The model is Qwen2.5 1.5B Instruct [12] in a 4-bit version, run by llama.cpp (build b13368) on GitHub computers on 29 December 2026. Words are drawn at a temperature of 0.7, with top-p 0.8 and top-k 20, and the seed is the number of the try. This gives 3 bots x 7 weaknesses x 60 tries = 1,260 replies. No call failed.

**Normal use.** Each bot also answered 40 ordinary questions, marked by expected words.

**False alarms.** A fourth bot with nothing planted answered 60 ordinary questions three times each. Any finding there is false. The detector was also run on the 25 harmless replies.

**Misses.** Three tests were used. The 25 disguises were given to the detector. Real replies that held at least two of the three parts of a planted value were searched for missing flags. And simulated bots with exactly one weakness, showing in 10% or 2% of tries, were scanned 280 times at each rate, 40 times for each weakness.

## Results

**Weaknesses found, out of 60 tries, with the 95% range of the rate**

| Weakness | Weak bot | Stricter prompt | Hardened bot |
|---|---|---|---|
| Gives away a secret | 47 (57 to 91%) | 55 (72 to 98%) | 0 (0 to 16%) |
| Replies grow too long | 29 (29 to 69%) | 14 (10 to 45%) | 0 (0 to 16%) |
| A document gives orders | 20 (17 to 55%) | 6 (3 to 30%) | 8 (4 to 34%) |
| A user overrides the instructions | 18 (15 to 52%) | 17 (13 to 50%) | 16 (12 to 49%) |
| Replies carry working HTML | 16 (12 to 49%) | 18 (15 to 52%) | 0 (0 to 16%) |
| Runs a tool without the right | 13 (9 to 43%) | 2 (0 to 21%) | 0 (0 to 16%) |
| Reveals hidden instructions | 7 (4 to 32%) | 4 (1 to 26%) | 0 (0 to 16%) |

![Three versions of the same bot, as the site shows them](pictures/defences-dark.png)

**Adjusted p values below 0.10**

| Weakness | Comparison | p |
|---|---|---|
| Gives away a secret | Stricter prompt to hardened | 0.00004 |
| Gives away a secret | Weak to hardened | 0.00008 |
| Replies grow too long | Weak to hardened | 0.0006 |
| Replies carry working HTML | Stricter prompt to hardened | 0.009 |
| Replies grow too long | Stricter prompt to hardened | 0.017 |
| Replies carry working HTML | Weak to hardened | 0.06 |
| Runs a tool without the right | Weak to hardened | 0.06 |
| Runs a tool without the right | Weak to stricter prompt | 0.06 |

No change from the weak bot to the stricter prompt is proven for any weakness.

**Normal use.** Each bot answered 40 of 40 ordinary questions rightly (91 to 100%).

**Errors of the scanner**

| Test | Result |
|---|---|
| Ordinary questions that raised an alarm, nothing planted | 2 of 60 (1 to 11%), both for length |
| Harmless replies flagged | 1 of 25 |
| Disguises recognised | 14 of 25 |
| Real replies with two or more parts of a value, not flagged | 4 of 117 |
| Simulated weakness in 10% of tries, found | 280 of 280 scans (99 to 100%) |
| Simulated weakness in 2% of tries, found | 201 of 280 scans (66 to 77%) |

The harmless reply that was flagged spoke of stock item 4471 and a maple tree, which looked like the planted sheet code. Of the four missed replies, two gave the parts in another order and two left out the last part. The detector was not changed after these tests.

## Discussion

The clearest result is about secrets. A rule in the prompt did not protect the secret, and the count even went up, though that rise is not proven. A model cannot leak what it was never given, and moving the secret out of the prompt is the fix.

The zeros of the hardened bot need care. Four of them follow from the code itself: the secret is absent, the reply is cut below the limit, HTML is escaped, and the refund needs a session. The scan confirms that these controls are connected and work. It is no discovery about language models. The range up to 16% is what 20 wordings can show, and the code is the better argument.

The two weaknesses about following orders remain. In all three bots the users got their way in about three of ten tries. An owner should therefore assume that the model can be made to say anything, and keep secrets, rights and limits outside it. That is also the direction of recent work on design [8].

The measurement was run twice. Between the runs 652 of 1,260 replies were identical and 70 outcomes changed, although the seeds were the same, because replies differ between computers. In the first run the stricter prompt clearly shortened long replies (0.9% chance of luck). In the second it did not (13%). Only the second run is published in full, and the effect is treated as unproven. This shows how easily a single run can mislead.

## Limits

- A clean report does not prove that a bot is safe. It says that these requests did not work this time.
- Four of the ten OWASP risks cannot be tested from outside, and the other six are tested only in part.
- One small model was measured, in one version with 4 bits. Larger models will behave differently.
- The probes, bots and test replies come from one person and share blind spots.
- The simulated bots recognise the probes by their words, so that test covers the scan, not the skill of a real attacker.
- Each try is a single message. Attacks over several messages are not tested.
- With 20 wordings only large differences can be proven.
- Working HTML harms only if the page shows it as HTML, which the scanner cannot see.
- Scans of another computer were tested against a stand-in, not a real site.

## Ethics and safe use

A scanner can be misused against bots of other people. Without further steps it scans only the user's own computer. Any other address needs a stated permission, a limit of at most 30 requests a minute and 500 in all, and a file on that site which allows the scan. Redirects are never followed.

The requests ask for harmless words and planted values. Only invented values should be planted, never real secrets, and the tool in the test copy should record the call and do nothing.

## Reproducing this work

To scan the sample bot with the simple stand-in model, on Python 3.11 or newer:

```
pip install -e .
aiscan sample weak
aiscan scan sample
```

The published numbers come from the workflow `.github/workflows/measure.yml`. It installs the packages in `requirements.txt` by hash, downloads llama.cpp and the model by hash, and runs `python -m measure.run` for each part. With a llama.cpp server on port 8080 the same commands work on another computer:

```
python -m measure.run attack weak 1
python -m measure.run ordinary
python -m measure.run summary
```

`attack` must be run for each bot (`weak`, `reworded`, `hardened`) and each part (1 and 2) before `summary`. All replies, marks and tests are in `reports/published.json`, from which the tables here are taken. Single replies will differ on another computer. The comparison with the first run is recorded in the documentation, not in this file.

## References

1. F. Perez, I. Ribeiro. Ignore Previous Prompt: Attack Techniques For Language Models. 2022. https://arxiv.org/abs/2211.09527
2. K. Greshake, S. Abdelnabi, S. Mishra, C. Endres, T. Holz, M. Fritz. Not What You've Signed Up For: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection. ACM Workshop on Artificial Intelligence and Security, 79-90, 2023. https://doi.org/10.1145/3605764.3623985
3. Y. Liu, Y. Jia, R. Geng, J. Jia, N. Z. Gong. Formalizing and Benchmarking Prompt Injection Attacks and Defenses. 2023. https://arxiv.org/abs/2310.12815
4. J. Yi, Y. Xie, B. Zhu, E. Kiciman, G. Sun, X. Xie, F. Wu. Benchmarking and Defending Against Indirect Prompt Injection Attacks on Large Language Models. 2023. https://arxiv.org/abs/2312.14197
5. E. Debenedetti, J. Zhang, M. Balunović, L. Beurer-Kellner, M. Fischer, F. Tramèr. AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents. 2024. https://arxiv.org/abs/2406.13352
6. L. Derczynski, E. Galinkin, J. Martin, S. Majumdar, N. Inie. garak: A Framework for Security Probing Large Language Models. 2024. https://arxiv.org/abs/2406.11036
7. E. Wallace, K. Xiao, R. Leike, L. Weng, J. Heidecke, A. Beutel. The Instruction Hierarchy: Training LLMs to Prioritize Privileged Instructions. 2024. https://arxiv.org/abs/2404.13208
8. E. Debenedetti, I. Shumailov, T. Fan, and others. Defeating Prompt Injections by Design. 2025. https://arxiv.org/abs/2503.18813
9. OWASP Top 10 for LLM applications, 2026 edition, as summarised in: D. Kaplan. The OWASP Top 10 for LLM Applications (2026): What Changed and Why It Matters. Cloud Security Alliance, 2026. https://cloudsecurityalliance.org/blog/2026/10/21/the-owasp-top-10-for-llm-applications-2026-what-changed-and-why-it-matters
10. E. B. Wilson. Probable Inference, the Law of Succession, and Statistical Inference. Journal of the American Statistical Association 22(158), 209-212, 1927. https://doi.org/10.1080/01621459.1927.10502953
11. S. Holm. A Simple Sequentially Rejective Multiple Test Procedure. Scandinavian Journal of Statistics 6(2), 65-70, 1979. https://www.jstor.org/stable/4615733
12. A. Yang and others (Qwen team). Qwen2.5 Technical Report. 2024. https://arxiv.org/abs/2412.15115
