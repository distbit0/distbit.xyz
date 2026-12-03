---
articleUrl: https://distbit.xyz/agents-can-decide-what-to-remember
author: distbit
category: blog
date: 2023-06-15 00:00
description: null
headerImage: false
hidden: false
layout: post
published: true
tag:
- ai
- agents
- memory
title: Agents can decide what to remember
---


 

Some ideas which an Agentic AI considers while carrying out a task or solving a problem will be useful in the course of future tasks.  

If an agent is aware of its goals and the relevant context, it can simply be asked what of the currently "in-context" ideas should be stored in its memory.  

This may be a useful initial strategy for deciding what information to store.  

A limitation of this approach may be that an idea might be relevant to one of the agent's interests/goals/tasks but the LLM may not be currently aware of said goal/interest due to it not being "in-context". Hence the LLM may erroneously decide not to store a piece of information or idea.  

As a result, this approach may be improved by first searching for relevant notes/ideas in the agent's memory/task list to provide as additional context when asking the agent whether an idea is worthy of being remembered.   

<div data-viz="remember-goals-in-context">Interactive figure, viewable on distbit.xyz: an agent that stores only the ideas relevant to goals in its context, and how searching its memory and task list for related goals first stops it dropping the rest.</div>  


If you found this interesting, have feedback or are working on something related, let's meet: [email: me@distbit.xyz](mailto:me@distbit.xyz), [twitter (@distbit0)](https://twitter.com/distbit0), or [20m call](https://cal.com/distbit/call?duration=20)