# ::Full-Stack Engineer Assessment — Multi-Entity Tagging & Semantic Search::

> > Hiring intimation - [https://s.craft.me/mODW1JdUMOn4C1](https://s.craft.me/mODW1JdUMOn4C1)

## Why This Assessment

Gistr helps people turn scattered content — YouTube videos, articles, PDFs, podcasts — into a personal knowledge system. A user might save a MongoDB tutorial today and a database indexing article next week. Gistr's job is to recognise these are related and surface that connection — **without the user manually linking them.**

Tags are the connective tissue that makes this possible. They aren't just labels; they're the signals that power search, recommendations, and the knowledge graph that helps users build expertise over time.

👉  This assignment asks you to build the **tagging and search layer** that makes this connection engine work.

> ## Context: How This System Serves the User

> Imagine a user named Priya. She's learning backend engineering.

1. > She saves a YouTube video on **MongoDB indexing**. The system auto-tags it: `mongodb`, `database`, `indexing`, `backend`.
2. > She highlights a key section and saves it as a **Snippet**. That snippet inherits the video's tags and she manually adds `performance`.
3. > She asks Gistr's AI a question. The **AI Response** gets tagged based on the topics it covers: `mongodb`, `query-optimization`.

> Two weeks later, Priya searches for `database`. She should see:

- > The original video (`Source`)
- > Her highlighted snippet (`Snippet`)
- > The AI answer (`AIResponse`)
- > **And** other content tagged `postgresql`, `sql`, or `nosql` — because those are semantically related to `database`, even though she never explicitly searched for them.

> **Your task is to build the backend that makes Priya's experience work.**

## Supported Entity Types

You must support **at least three** entity types:

- `Source` — A saved content item (e.g., a YouTube video, article, PDF). Think of this as the raw material a user brings into Gistr.
- `Snippet` — A user-created highlight, note, or excerpt from a Source. This is where active learning happens.
- `AIResponse` — An AI-generated answer or summary produced within Gistr's chat interface.

> **Extensibility requirement:** Adding a new entity type (e.g., `Collection`, `Playlist`) must not require schema changes.

## 🏷️ Where Tags Come From

Tags in this system have **two origins**. Your design must account for both:

1. **System-generated tags** — When a YouTube video is added as a Source, YouTube's API returns categories, topics, and keywords. These should be auto-attached as tags to the Source (and optionally propagated to its Snippets).
2. **User-generated tags** — A user manually attaches additional tags to any entity via the API. For example, adding `"interview-prep"` to a Snippet because they're saving it for a specific goal.

Your system should handle both seamlessly. You do **not** need to integrate with YouTube's API — you can simulate system-generated tags via seed data — but your schema and attach logic must support this dual-source model.

---

## 🧰 Tech Stack

- **Node.js**
- **TypeScript**
- **NestJS** (preferred, but not mandatory)
- **MongoDB** (required)

👉  No frontend is required.

## 🌱 Seed data

Provide seed data that populates **all three entity types** (`Source`, `Snippet`, `AIResponse`) plus their tags and relationships.

- You **may use AI tools (e.g., ChatGPT)** to generate seed JSON/documents to save time.
- If you do, include in README: (a) the prompt you used or a short description of your approach, (b) what you manually adjusted and why.
- Seed data should include at least 2–3 examples where tags overlap across entity types (so search + analytics are meaningful).

---

## ⭐ Core Requirements

### 1. Attach Tags to Any Entity

```other
POST /tags/attach
```

**Behaviour:**

- Normalize tags (lowercase, trim, deduplicate)
- Prevent duplicate tag attachments on the same entity
- Idempotent — the same request sent twice produces the same result
- Safe under concurrent requests (two users tagging the same entity simultaneously)

### 2. Search Entities by Tags — The Core Challenge

```sql
GET /entities/search
```

**Query Parameters:**

| Parameter  | Example          | Description                    |
| ---------- | ---------------- | ------------------------------ |
| entityType | snippet          | Filter by entity type          |
| tags       | mongodb,database | Comma-separated tags to search |
| mode       | and / or         | Match all tags or any tag      |
| page       | 1                | Page number                    |
| limit      | 20               | Results per page               |

**Requirements:**

- `AND` mode → entity must match **all** specified tags
- `OR` mode → entity must match **any** specified tag
- Query must be **index-friendly** and paginated

**The real question we're evaluating:** When a user searches for `mongodb`, should they also see content tagged `database`, `nosql`, or `backend`? How would you surface semantically related content — not just exact matches?

You are **not required** to implement full semantic search. But you must address this question in your README: *How would you extend this system so that searching for one tag surfaces related content?* Propose at least one concrete approach (e.g., tag taxonomy/hierarchy, namespace grouping, embedding-based similarity) and explain the trade-offs.

**Bonus:** If you choose to implement any form of related-tag resolution (even a simple parent-child hierarchy or namespace lookup), that will be noted positively.

### 3. Tag Analytics

```other
GET /tags/analytics
```

**Must return:**

- Total usage count per tag
- Usage count broken down by entity type
- Top tags in the last `N` days (N is a query parameter)

**Requirements:**

- Use at least one **MongoDB aggregation pipeline**
- Explain your index strategy for analytics queries

### 4. Tag Lifecycle: Soft Delete & clean up strategy *::(optional, high signal)::*

When an entity is deleted:

- Tag relationships must be cleaned up
- Usage counts must be updated correctly
- Hard deletes are **not required** — the tag record should remain in the DB because other entities may reference it, and removing it could break the tag graph

**If you attempt this, explain in your README:**

- Sync vs. async cleanup: which approach and why
- How you handle partial failure (e.g., entity marked deleted but tag count update fails)

### 5. Prevent Tag Explosion *::(choose at least one)::*

As the system grows, unchecked tagging leads to noise — 50 variations of `javascript` (`js`, `JavaScript`, `java-script`, `JS`) degrade search quality and the user's knowledge graph.

Implement **at least one** prevention strategy:

- Maximum tags per entity
- Tag approval / promotion threshold (e.g., a tag must be used N times before it becomes a "real" tag)
- Similar-tag detection (fuzzy matching, Levenshtein distance)
- Namespaced tags (e.g., `lang/javascript`, `db/mongodb`)

Explain **why** you chose this approach, what it handles well, and where it falls short.

### 6. Performance & Indexing

You must:

- Add **compound indexes** that support your queries
- Explain in your README:
   - Read vs. write trade-offs of your index strategy
   - Cardinality risks (what happens when you have 100K tags? 1M entities?)
   - How your queries scale as data grows

---

## Non-Functional Requirements

- TypeScript everywhere — no `any` escape hatches
- Clean module boundaries
- Reasonable error handling (not just `try/catch` with generic messages)
- At least **one test** (unit or integration) — we care more about *what* you chose to test than coverage percentage
- Clear, meaningful commit history — we read your commits

---

## 📦  Deliverables

1. **GitHub repository** (public or private with access granted)
2. **README.md** that answers:
   - Why did you choose this schema?
   - How do tag searches work internally?
   - How would you extend search to surface semantically related tags?
   - Where does this system break first under scale?
   - What would you improve with more time?
1. **Seed data** that demonstrates your system working (include a few Sources, Snippets, and tags that show related-tag scenarios)
2. **Deployed project** is a plus, but not required

## Time Expectation

We value clarity of thinking over completeness — a well-reasoned README with an honest "here's what I'd do next" is better than a rushed implementation that covers everything poorly.

**Submission deadline: 3 days from when you receive this.**

---

## 🏆 Evaluation Criteria

| Area                 | What We Look For                                                                     |
| -------------------- | ------------------------------------------------------------------------------------ |
| Schema Design        | Polymorphic, extensible — can handle a 4th entity type without migration             |
| MongoDB Usage        | Correct queries, meaningful aggregation pipelines — not just find()                  |
| Search & Relatedness | Thoughtful approach to surfacing connected content, even if not fully implemented    |
| Indexing             | Intentional, justified — you can explain why each index exists                       |
| Concurrency          | Idempotency, atomic operations — safe under real-world conditions                    |
| Scalability Thinking | Honest about limits — where it breaks, what you'd change                             |
| User Thinking        | Evidence that you considered how this system serves a real person learning something |
| Code Quality         | Clean, readable, well-structured — code that a teammate can review easily            |

---

## A Note on Approach

We're not looking for a perfect system. We're looking for an engineer who:

- **Designs for extensibility**, not just today's requirements
- **Thinks about the person using the system**, not just the API contract
- **Communicates trade-offs clearly**, not just ships code
- **Knows what they don't know** and says so honestly

Good luck. We're excited to see how you think.

