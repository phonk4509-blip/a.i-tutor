# Graph Report - ai tutor  (2026-11-04)

## Corpus Check
- 335 files · ~282,844 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .css 2, .example 1)

## Summary
- 1214 nodes · 2656 edges · 62 communities (52 shown, 10 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 24 edges (avg confidence: 0.87)
- Token cost: 1,200 input · 350 output

## Community Hubs (Navigation)
- Choreography & Board Layout
- Motion Graphics Video Rendering
- Dependencies & Project Config
- Timeline Qa
- Assemble Film Compile.Test
- Dependencies & Project Config
- Gsap.Min
- Chat UI & AI Streaming Route
- Common Windows
- Timeline
- Deck Auto Reference
- Words Preview
- Units
- Brief Common
- Canvas Animation Engine
- Canvas Animation Engine
- Dependencies & Project Config
- Drizzle Database & Schema
- Canvas Animation Engine
- Components
- Dependencies & Project Config
- Dependencies & Project Config
- Dependencies & Project Config
- Model Context Protocol Integration
- Canvas Animation Engine
- Board Sync
- Tsconfig
- Dependencies & Project Config
- Drizzle Database & Schema
- Export Make Gifs
- Dependencies & Project Config
- Gsap.Min
- Dependencies & Project Config
- Local RAG & Knowledge Base
- Timeline Check
- Gsap.Min
- Dependencies & Project Config
- Gsap.Min
- Layout Tooltip
- Motion Boards Motion Boards.Test
- Dependencies & Project Config
- Node:Dns Web
- Gsap.Min
- Dependencies & Project Config
- Dependencies & Project Config
- Dependencies & Project Config
- Gsap.Min
- Units
- Readme
- Gsap.Min
- Gsap.Min
- Setup
- Setup
- Dependencies & Project Config
- Dependencies & Project Config
- Brief
- Setup Check
- Gsap.Min
- Gsap.Min

## God Nodes (most connected - your core abstractions)
1. `Board` - 35 edges
2. `main()` - 29 edges
3. `react` - 27 edges
4. `Button()` - 25 edges
5. `check_board()` - 25 edges
6. `cn` - 19 edges
7. `lucide-react` - 18 edges
8. `log()` - 18 edges
9. `_render_board()` - 18 edges
10. `McpSection()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `buildShotSheet()` --calls--> `compileBrief()`  [EXTRACTED]
  src/lib/anime-film.ts → vendor/html-anime/harness/compile.js
- `GET()` --calls--> `prepareBoardHtml()`  [EXTRACTED]
  src/app/api/animations/[id]/route.ts → src/lib/motion-boards.ts
- `POST()` --calls--> `composeAnimationFromIdea()`  [EXTRACTED]
  src/app/api/animations/generate/route.ts → src/lib/animation-ideas.ts
- `POST()` --calls--> `saveAnimation()`  [EXTRACTED]
  src/app/api/animations/route.ts → src/lib/animations.ts
- `POST()` --calls--> `buildMcpTools()`  [EXTRACTED]
  src/app/api/chat/route.ts → src/lib/mcp/client.ts

## Import Cycles
- None detected.

## Communities (62 total, 10 thin omitted)

### Community 0 - "Choreography & Board Layout"
Cohesion: 0.06
Nodes (27): Board, said_as(), build_board(), _center(), _core(), _dist(), find_gappy(), find_phrase() (+19 more)

### Community 1 - "Motion Graphics Video Rendering"
Cohesion: 0.08
Nodes (27): assemble_track(), _black_clip(), _black_parts(), board_items(), board_name(), clip_path(), _concat_line(), count_frames() (+19 more)

### Community 2 - "Dependencies & Project Config"
Cohesion: 0.08
Nodes (41): ai@^7.0.162, ai, describeError(), maxDuration, POST(), GET(), GET(), providerPatchSchema (+33 more)

### Community 3 - "Timeline Qa"
Cohesion: 0.08
Nodes (29): _anchor_t(), _anchor_words(), appeared_at(), _bbox(), _bg(), _box_px(), _brief_board(), check_board() (+21 more)

### Community 4 - "Assemble Film Compile.Test"
Cohesion: 0.08
Nodes (29): assembleFilm(), parseRate(), run(), validateProbe(), validateTimeline(), ASPECTS, clock(), compileBrief() (+21 more)

### Community 5 - "Dependencies & Project Config"
Cohesion: 0.06
Nodes (42): dependencies, @ai-sdk/anthropic@^4.0.96, @ai-sdk/google@^4.0.111, @ai-sdk/openai@^4.0.108, @ai-sdk/openai-compatible@^3.0.84, @ai-sdk/react@^4.0.166, cheerio@^1.2.0, class-variance-authority@^0.7.1 (+34 more)

### Community 6 - "Gsap.Min"
Cohesion: 0.06
Nodes (15): ia(), ie(), ja(), Mc(), Nd(), oa(), Oc(), Od() (+7 more)

### Community 7 - "Chat UI & AI Streaming Route"
Cohesion: 0.11
Nodes (23): Home(), ChatApp(), errorMessage(), Attachment, GroupState, ModelPicker(), Props, Props (+15 more)

### Community 8 - "Common Windows"
Cohesion: 0.10
Nodes (16): norm(), probe_duration(), read_json(), tokens(), write_json(), align(), boundary_table(), compute() (+8 more)

### Community 9 - "Timeline"
Cohesion: 0.13
Nodes (18): _clipitem(), cut_path(), fcp7_center(), fcpxml_position(), _file(), _motion(), _pathurl(), probe() (+10 more)

### Community 10 - "Deck Auto Reference"
Cohesion: 0.11
Nodes (19): attrs_of(), children(), cls_of(), descendants_with_m(), element_span(), find_anchor(), find_phrase(), inner_text() (+11 more)

### Community 11 - "Words Preview"
Cohesion: 0.13
Nodes (13): frames_for(), log(), parse_fps(), run(), seconds_for(), which_ffmpeg(), run(), decode_16k() (+5 more)

### Community 12 - "Units"
Cohesion: 0.11
Nodes (17): _area(), board_files(), board_number(), _clamp_ink(), classify(), element_span(), _get(), _inside() (+9 more)

### Community 13 - "Brief Common"
Cohesion: 0.15
Nodes (19): _board_from(), _clean(), _dedupe_numbers(), _field_key(), _get(), _infer_role(), _num_values(), parse() (+11 more)

### Community 14 - "Canvas Animation Engine"
Cohesion: 0.19
Nodes (20): AnimationPlayer(), Props, AnimationsDialog(), Props, KnowledgeDialog(), Props, Stats, StatusBadge() (+12 more)

### Community 15 - "Canvas Animation Engine"
Cohesion: 0.12
Nodes (27): aurora(), bounce(), COLOR_FALLBACKS, COLOR_WORDS, composeAnimationFromIdea(), ComposedAnimation, database(), doc() (+19 more)

### Community 16 - "Dependencies & Project Config"
Cohesion: 0.16
Nodes (15): drizzle-orm, GET(), Params, patchSchema, createSchema, GET(), getConversationWithMessages(), listConversations() (+7 more)

### Community 17 - "Drizzle Database & Schema"
Cohesion: 0.16
Nodes (22): DELETE(), GET(), maskEnv(), PATCH(), POST(), serialize(), ServerInput, serverSchema (+14 more)

### Community 18 - "Canvas Animation Engine"
Cohesion: 0.15
Nodes (19): bodySchema, POST(), DELETE(), GET(), Params, createSchema, GET(), POST() (+11 more)

### Community 19 - "Components"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 20 - "Dependencies & Project Config"
Cohesion: 0.10
Nodes (20): eslintConfig, devDependencies, drizzle-kit@^0.31.11, eslint@^9, eslint-config-next@16.4.4, tailwindcss@^4, @tailwindcss/turbopack@^4, @types/node@^20 (+12 more)

### Community 21 - "Dependencies & Project Config"
Cohesion: 0.13
Nodes (19): highlight.js@^11.12.0, react-markdown@^10.1.0, rehype-highlight@^7.0.2, remark-gfm@^4.0.1, highlight.js, react-markdown, rehype-highlight, remark-gfm (+11 more)

### Community 22 - "Dependencies & Project Config"
Cohesion: 0.18
Nodes (15): radix-ui, initialKeyForm(), KeyForm, Props, SettingsForm(), SettingsSheet(), Label(), Separator() (+7 more)

### Community 23 - "Model Context Protocol Integration"
Cohesion: 0.17
Nodes (15): emptyForm, envToText(), McpSection(), McpServer, TestResult, textToEnv(), Input(), Select() (+7 more)

### Community 25 - "Canvas Animation Engine"
Cohesion: 0.18
Nodes (18): looksLikeHtmlDocument(), attr(), buildShotSheet(), expandHex(), inlineScripts(), SheetInput, SheetResult, OPTS (+10 more)

### Community 26 - "Board Sync"
Cohesion: 0.14
Nodes (8): browsers(), build_ctx(), check_env(), check_inputs(), clean_path(), load_stage(), main(), run_stage()

### Community 27 - "Tsconfig"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 28 - "Dependencies & Project Config"
Cohesion: 0.20
Nodes (15): zod, DELETE(), GET(), ingestSchema, collect(), cosineSimilarity(), EMBEDDING_DIM, embedPassages() (+7 more)

### Community 29 - "Drizzle Database & Schema"
Cohesion: 0.17
Nodes (13): DELETE(), deleteQuery, GET(), POST(), chunks, deleteDocument(), listDocuments(), MAX_FILE_BYTES (+5 more)

### Community 30 - "Export Make Gifs"
Cohesion: 0.26
Nodes (4): main(), plan(), render_part(), run()

### Community 31 - "Dependencies & Project Config"
Cohesion: 0.14
Nodes (15): gsap, playwright, dependencies, gsap@3.14.2, playwright@1.56.1, name, private, scripts (+7 more)

### Community 32 - "Gsap.Min"
Cohesion: 0.18
Nodes (16): cb(), dc(), Fo(), gb(), hb(), jb(), kb(), ob() (+8 more)

### Community 33 - "Dependencies & Project Config"
Cohesion: 0.22
Nodes (9): vitest@^3.2.7, vitest, CHECKPOINT_FRAMES, errorMessage(), REQUIRED_PATTERNS, runAnimationSmokeTest(), SmokeResult, validateAnimationForChat() (+1 more)

### Community 34 - "Local RAG & Knowledge Base"
Cohesion: 0.21
Nodes (10): POST(), documents, chunkText(), splitLong(), TextChunk, toBlob(), doIngest(), inFlight (+2 more)

### Community 35 - "Timeline Check"
Cohesion: 0.27
Nodes (7): box(), check_fcp7(), check_fcpxml(), _contiguity(), main(), rt(), tc()

### Community 36 - "Gsap.Min"
Cohesion: 0.21
Nodes (13): _assertThisInitialized(), Hc(), Ic(), jc(), t(), ta(), Timeline(), Tween() (+5 more)

### Community 38 - "Gsap.Min"
Cohesion: 0.23
Nodes (12): _a(), Be(), $d(), de(), fe(), ka(), ma(), me() (+4 more)

### Community 39 - "Layout Tooltip"
Cohesion: 0.22
Nodes (5): geistMono, geistSans, metadata, RootLayout(), TooltipProvider()

### Community 40 - "Motion Boards Motion Boards.Test"
Cohesion: 0.33
Nodes (9): BOARD_DIR, BOARD_IDS, BoardEdit, extractVisibleTexts(), getMotionBoard(), loadMotionBoardHtml(), MOTION_BOARDS, MotionBoard (+1 more)

### Community 41 - "Dependencies & Project Config"
Cohesion: 0.36
Nodes (7): class-variance-authority, react, Composer(), Props, Badge(), badgeVariants, Textarea()

### Community 42 - "Node:Dns Web"
Cohesion: 0.33
Nodes (6): decodeDdgRedirect(), fetchPageText(), fetchWithTimeout(), isPrivateHostname(), SearchResult, webSearch()

### Community 43 - "Gsap.Min"
Cohesion: 0.28
Nodes (9): Aa(), Animation(), Ca(), Da(), la(), na(), Ua(), Va() (+1 more)

### Community 45 - "Dependencies & Project Config"
Cohesion: 0.25
Nodes (8): scripts, build, db:push, dev, lint, start, test, typecheck

### Community 47 - "Dependencies & Project Config"
Cohesion: 0.33
Nodes (6): allowScripts, better-sqlite3@13.0.3, esbuild@0.18.20, esbuild@0.25.12, esbuild@0.28.2, onnxruntime-node@1.21.0

### Community 48 - "Dependencies & Project Config"
Cohesion: 0.33
Nodes (6): mammoth@^1.13.0, unpdf@^2.1.0, mammoth, unpdf, extensionOf(), extractText()

### Community 49 - "Gsap.Min"
Cohesion: 0.33
Nodes (6): Context(), Db(), Eb(), fb(), ib(), Jw()

### Community 50 - "Units"
Cohesion: 0.47
Nodes (4): _abs_url(), rewrite_urls(), attr(), css()

### Community 51 - "Readme"
Cohesion: 0.40
Nodes (5): Universal AI Assistant, Canvas Animations, Local RAG Knowledge Base, MCP Connectors, Streaming Chat

### Community 52 - "Gsap.Min"
Cohesion: 0.40
Nodes (5): ae(), ga(), ha(), oe(), pe()

### Community 53 - "Gsap.Min"
Cohesion: 0.40
Nodes (5): Sd(), Wd(), Xd(), zd(), ze()

### Community 55 - "Setup"
Cohesion: 0.80
Nodes (4): setup.sh script, have(), say(), uv_ok()

### Community 56 - "Dependencies & Project Config"
Cohesion: 0.50
Nodes (3): nextConfig, next@16.4.4, next

## Knowledge Gaps
- **4 isolated node(s):** `Streaming Chat`, `Local RAG Knowledge Base`, `MCP Connectors`, `Canvas Animations`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 409 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Dependencies & Project Config` to `Dependencies & Project Config`, `Dependencies & Project Config`, `Chat UI & AI Streaming Route`, `Layout Tooltip`, `Canvas Animation Engine`, `Card`, `Dependencies & Project Config`, `Dependencies & Project Config`, `Model Context Protocol Integration`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **What connects `Streaming Chat`, `Local RAG Knowledge Base`, `MCP Connectors` to the rest of the system?**
  _4 weakly-connected nodes found - possible missing edges._
- **Should `Choreography & Board Layout` be split into smaller, more focused modules?**
  _Cohesion score 0.05700852189244784 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `Dependencies & Project Config` to `Dependencies & Project Config`, `Dependencies & Project Config`, `Dependencies & Project Config`, `Drizzle Database & Schema`, `Canvas Animation Engine`, `Canvas Animation Engine`, `Drizzle Database & Schema`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `Motion Graphics Video Rendering` be split into smaller, more focused modules?**
  _Cohesion score 0.08246753246753247 - nodes in this community are weakly interconnected._
- **Why does `ai` connect `Dependencies & Project Config` to `Dependencies & Project Config`, `Chat UI & AI Streaming Route`, `Dependencies & Project Config`, `Drizzle Database & Schema`, `Dependencies & Project Config`, `Canvas Animation Engine`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `Dependencies & Project Config` be split into smaller, more focused modules?**
  _Cohesion score 0.07764705882352942 - nodes in this community are weakly interconnected._