# Desk and CRM UX Patterns: Attio, Folk, Linear, Superhuman, HubSpot, Salesforce, Pipedrive, Front/Missive (as of Dec 2026)

Scope note: research used official help docs and changelogs where they were reachable. Several Superhuman help pages returned HTTP 403 and some Attio help URLs returned 404, so Superhuman details partly rely on search-result excerpts from its help center plus one third-party cheat sheet (flagged where used). About 22 tool calls were used. Items without a source appear under Gaps or Inferences.

## Q1. What do Attio's and Folk's record pages and list views contain, element by element?

### Takeaway
Attio's record page (redesigned 28 May 2026) puts the record name, key info and primary actions at the top-left. A resizable details panel on the left holds a searchable attribute list plus Lists cards. Tabs on the right are Overview (AI summary, then up to 6 highlight widgets), Activity, Notes, Tasks, Emails, Files and relationship tabs. Folk keeps it simpler: each object tab (People, Companies, Deals) has a Views panel of table and pipeline views, and filters, sort and column order save automatically into the view.

### Cited Findings
**Attio record page**
- Redesign, 28 May 2026: the headline and primary actions moved to the top-left, putting the record name, key info and actions together. The detail panel moved to the left "where attributes are the first thing users see". Sections can be resized by dragging. Comments open in a header sidebar without leaving the record. The full attribute list is searchable by name. List cards toggle between a compact view and a standard view with in-place editing. Automation events in Activity are collapsed by default to cut noise. — [Attio changelog: Record page redesign](https://attio.com/changelog/2026/record-page-redesign)
- Record page config is per object and controls which attributes, tabs, emails and actions appear. Tabs can be added, removed and reordered by dragging or with the ⋮ menu's Move left/right. Example tabs: Overview, Activity, Notes, Tasks, Emails, Files. Some default tabs can't be removed. — [Attio: Configure record pages](https://attio.com/help/reference/managing-your-data/records/configure-record-pages)
- The Overview tab has highlight widgets at the top: up to six attributes. — [Attio: Configure record pages](https://attio.com/help/reference/managing-your-data/records/configure-record-pages.md)
- Details panel: a "Record Details" section is mandatory, and its default is the first five attributes of the object. The Lists section can't be removed. Each list the record belongs to gets a sub-section showing the first three list attributes. — [Attio: Configure record pages](https://attio.com/help/reference/managing-your-data/records/configure-record-pages.md)
- Relationship tabs (for example, Team on Companies) show linked records as a table. Members can filter, sort and add columns, but those changes aren't saved to the config. Multiple Emails tabs are possible, each sourced from an email attribute or a company domain. Action icons sit top-left and can be reordered via Edit. A ⋮ menu at top-right holds "Configure page". — [Attio: Configure record pages](https://attio.com/help/reference/managing-your-data/records/configure-record-pages.md)
- The Activity tab shows "a timeline of interactions and updates related to the record". — [Attio: Configure record pages](https://attio.com/help/reference/managing-your-data/records/configure-record-pages)
- **AI record summary placement:** at the top of the Overview tab, above highlights, under a heading named after the object (for example "Deal summary"). It also appears at the top of record previews opened from a table or kanban, and in hover cards on a record name or kanban card. It shows a generated-at timestamp and an "Update summary" icon next to the heading. It can't be edited or given instructions. It says when there isn't enough information. It is on by default for Deals and toggled per object. It uses no credits. Plans: Plus, Pro, Enterprise, Ultra. — [Attio: Record summaries](https://attio.com/help/reference/managing-your-data/records/record-summaries)
- A separate "Summarize record" AI attribute stores a summary in a text attribute that can be shown in views. It accepts Guidance and costs one credit per record per recalculation. — [Attio: Record summaries (search excerpt)](https://attio.com/help/reference/managing-your-data/records/record-summaries.md)
- **Ask Attio:** a chat assistant that searches calls, notes, emails and records, and can research the web. It can create and update records, but "All suggested changes require your approval before being applied". It has a model picker ("Auto"). Native dictation was added 25 Aug 2026. Per-thread credit usage shows in the menu (23 Sep 2026). — [Attio: Chat with Ask Attio](https://attio.com/help/reference/attio-ai/ask-attio/chat-with-ask-attio); [Attio changelog Aug 25 2026](https://attio.com/changelog/2026/changelog-august-25-2026); [Attio changelog Sep 23 2026](https://attio.com/changelog/2026/changelog-september-23-2026)

**Folk views**
- Each tab (People, Companies or a custom object such as Deals) has its own views. A new tab starts with an "All" table view and a pipeline view grouped by Status. To create a view: Views panel, then **+**, then a name, then Table or Pipeline. For a pipeline, choose a Group-by field, and its options become the columns. You can create a new field inline by typing its name. — [folk: Create views](https://help.folk.app/en/articles/4998224-create-views)
- Filter, sort and column-order changes "are saved to that view automatically" (no explicit Save step). Views can be dragged to reorder, searched, and hidden or shown in the Views panel. At least one view must remain. Deleting a view removes it for all group members and unpublishes any shared link. "Expand views" under a group in the left sidebar opens its views. — [folk: Create views](https://help.folk.app/en/articles/4998224-create-views)
- A group is a contact database that can be private or shared. Pipeline views are created from a group's "Create new view". Only table views can be published or shared; pipeline views can't yet. — [folk: Create custom pipeline views](https://help.folk.app/en/articles/6044821-create-custom-pipeline-views); [folk: Share a view](https://intercom.help/folk-app/en/articles/6505030-share-a-view)

### Inferences
- Attio's layout order is a useful template for a manager desk's lead record. Top-left: name, status chip and primary actions. Left: a searchable fields panel with list memberships. Right: tabs, with the AI summary first, then highlights, then activity.
- AI summaries in both Attio and HubSpot are labelled and timestamped, have a manual refresh, and can't be edited. They are clearly framed as derived rather than authoritative. Copy this approach.
- Folk's auto-saving views mean less friction, but changes can surprise other people. Linear's model is safer: changes stay personal until "Set as default".

### Gaps
- I couldn't retrieve Folk's contact/record page anatomy or its bulk actions from official docs.
- Attio's bulk actions bar and table column-config details weren't retrieved (the help URLs returned 404).

## Q2. How do Linear's triage/inbox and Superhuman's split inbox work, and which shortcuts do they use?

### Takeaway
Linear Triage is a per-team intake queue with numbered single-key decisions: 1 accept, 2 decline, 3 duplicate, H snooze. Linear Inbox is a personal notification list with Priority and Other tabs, J/K navigation, U read/unread, H snooze and Backspace delete. Superhuman uses E (Done), H (Remind Me) and Cmd+K. Its split inbox has a recommended cap of about 7 splits, and Tab/Shift+Tab move between splits (that last point is third-party sourced). Missive and Front add assignment keys for shared inboxes.

### Cited Findings
**Linear Triage**
- Turned on per team (Team Settings > Automations > Triage), and appears under the team in the sidebar. It receives integration-created issues (Slack, Sentry), issues created in Triage, and issues from non-team members. It can require a priority before an issue leaves Triage. — [Linear docs: Triage](https://linear.app/docs/triage)
- Actions:
  - Accept `1`: moves the issue into the workflow.
  - Decline `2`: sets it to Canceled, with an optional comment.
  - Duplicate `3` or `MM`: pick the canonical issue; attachments and customer requests move over.
  - Snooze `H`: hidden until a chosen time *or new activity*, whichever comes first. It is also hidden from others, and View Options can show snoozed issues.
  - Request more info: comment and keep the issue in Triage.

  — [Linear docs: Triage](https://linear.app/docs/triage)
- Triage responsibility rotates auto-assignment, skipping out-of-office members, but doesn't balance workload. Triage rules run top-to-bottom, can route to other teams, and flag conflicts. Triage Intelligence (AI) suggests assignee and labels and surfaces likely duplicates and related issues. — [Linear docs: Triage](https://linear.app/docs/triage)

**Linear Inbox**
- Open it with `G` then `I`. It has two tabs: **Priority** (default) and **Other**. Clicking a notification opens the issue in a dedicated Inbox view, where it can be edited. — [Linear docs: Inbox](https://linear.app/docs/inbox)
- Shortcuts:
  - `J`/`K` or arrow keys: navigate
  - `H`: snooze
  - `U`: read/unread
  - `Alt+U`: mark all as read
  - `Backspace`: delete
  - `Shift+Backspace`: delete all read
  - `Shift+S`: unsubscribe
  - `Cmd+F`: quick search, which filters by title, ID, type, assignee, team, project and priority
  - `Esc`: clear search

  — [Linear docs: Inbox](https://linear.app/docs/inbox)
- Display options: Show snoozed, Show unread first, badge count, and preferred grouping. The cap is 2,000 open notifications. Reminders set with `H` on an issue arrive in the Inbox and appear at the top of the issue, where they can be rescheduled. — [Linear docs: Inbox](https://linear.app/docs/inbox)

**Superhuman**
- `E` marks Done (Checkmark on mobile). Done mail goes to a Done folder, reachable with Cmd+K → Go to Done. `H` is Remind Me ("H" for the hour it returns), also available through Cmd+K. — [Superhuman help: Achieve Inbox Zero (search excerpt)](https://help.superhuman.com/hc/en-us/articles/45295217605523-Achieve-Inbox-Zero)
- To see all shortcuts: Cmd+K → Shortcuts. Hovering a button shows its shortcut. Desktop shortcuts aren't customizable. On mobile, swipes and taps replace shortcuts, and a two-finger tap opens Command. — [Superhuman help: Speed Up With Shortcuts (search excerpt)](https://help.superhuman.com/hc/en-us/articles/46005789591693-Speed-Up-With-Shortcuts)
- Split Inbox is configured via Cmd+K → Split Inbox Settings. Custom splits use queries (from:, subject:, domain, joined with OR). Superhuman advises "no more than seven" splits. — [Superhuman help: Split Inbox (search excerpt)](https://help.superhuman.com/article/441-splits); [Custom Split Inboxes](https://help.superhuman.com/article/558-custom-split-inboxes)
- Tab moves to the next split and Shift+Tab to the previous one (third-party PDF, not confirmed in official docs). — [Superhuman Shortcuts PDF (tutorialtactic)](https://tutorialtactic.com/wp-content/uploads/2023/08/Superhuman-Shortcuts-PDF.pdf)

**Missive / Front (shared inboxes)**
- Missive defaults, with Gmail-preset keys in brackets:
  - Archive: Backspace [E]
  - Close: Shift+Backspace [Shift+E]
  - Snooze: Cmd+Shift+J [O]
  - Assign: Cmd+Shift+K [H]
  - Assign to me: Cmd+D [Q]
  - Label: Cmd+Shift+L [L]
  - Move: [V]
  - Command palette: Cmd+K
  - Undo: Cmd+Z [Z]
  - Navigate: J/K
  - Go to Team Inboxes: G U
  - Go to Assigned to me: G K
  - Sidebar items: Cmd+1–9

  Close and Archive are separate states. Hovering a toolbar button shows its current shortcut. — [Missive docs: Shortcuts](https://missiveapp.com/docs/advanced-features/shortcuts)
- Front has 4 shortcut modes, including a Gmail-style set and a set with no single-key shortcuts:
  - `E`: archive/unarchive
  - `S` or Cmd+S: snooze
  - Cmd+Shift+L: snooze on send
  - `Q`: assign to self
  - Shift+G: assign to a teammate
  - `V`: move

  — [Front: Keyboard shortcuts (search excerpt)](https://help.front.com/en/articles/2189)

### Inferences
- A reusable triage grammar for a manager's lead-intake desk: `J/K` move, `1/2/3` accept/decline/duplicate, `E` done, `H` snooze/remind (with snooze also lifting on new activity, as Linear does), `A` or `Q` assign, `Z` undo, `Cmd+K` for everything else. The keys are consistent across Linear, Superhuman, Missive and Front.
- Linear's "snooze until time or new activity, whichever first" fits leads especially well, because a lead who replies should resurface on its own.
- Split inboxes work best with a small fixed number of buckets (≤7), defined by queries.

### Gaps
- I couldn't fetch the full official Superhuman shortcut list (403) or details of the zero-inbox celebration imagery.
- Linear's docs pages I read don't describe the Inbox split-pane layout or empty state.
- I didn't retrieve details of the Front shared-inbox assignment UI beyond the shortcuts.

## Q3. What bulk actions and saved-view mechanics are standard?

### Takeaway
The standard pattern has five parts:
- a view is a named bundle of filters, sort, group-by and visible properties;
- views are scoped personal, team or workspace;
- views can be starred into the sidebar and shared by URL;
- display changes stay personal unless someone promotes them to default;
- multi-select opens a bulk-edit panel to change a field, delete, email or enroll in a sequence.

Pipedrive's bulk edit can't be undone and runs automations by default, with a warning when a large number of automations would fire.

### Cited Findings
- Linear custom views: create from Views → New view, or save any filtered list with `Alt+V` (the Save icon appears after one filter is added). Relative "Today/Yesterday" filters roll over daily in the creator's time zone. Views have an owner, can be edited or duplicated, and are scoped as Workspace views or Team views. The star adds a view to the sidebar. Copy view URL is available, but sharing a link doesn't grant access. Subscribing gives notifications (personal or Slack) when issues enter or complete the view. `Space` toggles a peek preview. In lists, `t` collapses a group. — [Linear docs: Custom views](https://linear.app/docs/custom-views)
- Linear display options (`Shift+V`):
  - Layout: list or board, toggled with `Cmd+B`.
  - Grouping: by status, assignee, project, priority, cycle, label or team.
  - Sub-grouping: becomes swim lanes on boards, with sticky headers.
  - Ordering: by status, manual, priority, dates or links, and reversible.
  - Display properties: shown or hidden without filtering.
  - Show empty groups toggle.
  - Group headers show a count or a total estimate (click to switch).

  Changes are personal unless "Set as default" is used. — [Linear docs: Display options](https://linear.app/docs/display-options)
- Pipedrive list view has a filter dropdown at top-right with premade filters and owner filters. Filters are specific to an item type. Bulk edit works like this: select items, the bulk edit panel opens, choose a field, "Edit current value", then confirm. It "can't be undone". "Run automations" is on by default, with a warning if many automations would fire. Other bulk actions are delete, group email, sequences, conversions and linking products. — [Pipedrive: List view: filter and bulk edit items](https://support.pipedrive.com/en/article/bulk-editing-and-filtering)
- HubSpot sales workspace tables (Companies, Leads, Deals) have filters, a column editor and clickable record names. The Tasks tab has a left sidebar of saved views. — [HubSpot KB: Manage sales activities in the updated sales workspace (updated 5 Aug 2026)](https://knowledge.hubspot.com/sales-workspace/manage-sales-activities-in-the-updated-sales-workspace)
- folk: view changes auto-save, and deleting a view affects all members (see Q1). — [folk: Create views](https://help.folk.app/en/articles/4998224-create-views)

### Inferences
- A bulk-action bar should give a clear count ("12 selected"), a field-change action, assign, a status change and delete. It should also warn before any irreversible bulk edit, given Pipedrive's no-undo pattern. Prefer toast-with-undo where it's feasible (as Missive and Superhuman do with `Z`).

### Gaps
- I couldn't fetch official docs for the exact selection shortcuts (Linear `X` / Shift-click) or for Attio's and Folk's bulk bars.

## Q4. What do HubSpot's and Pipedrive's mobile apps show a rep on the home screen?

### Takeaway
Pipedrive mobile opens on a "Focus view". It has a widget counting overdue activities and deals (including rotten deals and deals past their close date), then today's and upcoming activities by day, plus deals closing this week, with a + button to add activities. HubSpot mobile opens on a Home screen of reorderable widgets, with upcoming tasks completed by a checkmark, a + menu for logging and tasks, and an optional phone home/lock-screen widget for call tasks.

### Cited Findings
- Pipedrive's Focus view is "built to show you information related to the most pressing matters of the day right when you open up your mobile app". On iOS the top widget shows counts of overdue activities and deals (open and rotten, or past expected close). Below it are activities due today and in the following days, plus deals with an expected close date this week. A + icon at the top right, or under each day, adds activities. The calendar view is under the activities icon in the bottom nav, then the Calendar tab. — [Pipedrive: Focus view in the mobile app](https://support.pipedrive.com/en/article/focus-view-in-the-mobile-app); [Pipedrive: Calendar view in the mobile apps](https://support.pipedrive.com/en/article/calendar-view-in-the-mobile-apps)
- In HubSpot mobile, Home is the default screen and lets users view and complete upcoming tasks. The bottom-bar Tasks item shows all tasks. Tapping the checkmark to the left of a task completes it. Follow-up tasks can be created when logging a note, call, meeting or email, and the + icon then Task creates one. Sources disagree on Android support for creating and editing tasks. — [HubSpot KB: Use tasks in the HubSpot mobile app](https://knowledge.hubspot.com/mobile/use-tasks-in-the-hubspot-mobile-app)
- HubSpot Home widgets can be reordered via "Reorder widgets" at the bottom of Home (beta). — [HubSpot KB: Reorder homepage widgets](https://knowledge.hubspot.com/account-management/reorder-homepage-widgets-in-the-hubspot-mobile-app)
- A HubSpot phone widget lists upcoming call tasks, so reps can call and complete them from the device home screen. — [HubSpot KB: Add a HubSpot widget to your mobile home and lock screen](https://knowledge.hubspot.com/calling/add-a-hubspot-widget-to-your-mobile-home-and-lock-screen)

### Inferences
- The rep mobile home is a "today list": overdue count on top, then today, then upcoming by day, each row one tap to call or complete, with a persistent + for quick log or capture. Pipedrive's "rotten" deal flag (stale for too long) is a strong pattern for leads that have gone cold.

### Gaps
- I didn't retrieve Folk mobile app documentation.
- I didn't retrieve HubSpot mobile business-card scan or Pipedrive mobile capture docs.

## Supplementary: HubSpot and Salesforce record page anatomy, the HubSpot workspace, and visual style

### Takeaway
HubSpot's Universal record page (a private beta) has a header with up to 5 properties, activity buttons, a + menu and an Actions menu that includes Summarize. The center has Overview (AI Summary and Health), Activities, Revenue and Intelligence tabs. The right sidebar holds About, Associations and Attachments. Salesforce Lightning uses a Highlights panel (from the compact layout), a Path stage bar, an Activity timeline tab and a Related tab.

### Cited Findings
- **HubSpot record page (Universal record page beta)**
  - Header: up to 5 admin-chosen properties, an avatar, two quick activity buttons, a + menu to create or log, and an Actions dropdown (customize, follow, history, merge, clone, delete, **Summarize** via Breeze Assistant, with results and suggested next actions shown in the right panel). It also has a record-type tag, pagination between records, and breadcrumbs.
  - Center tabs:
    - Overview has collapsible Summary (AI insights from emails and notes) and Health (sentiment, challenges, positive feedback) sections.
    - Activities has quick filters (Emails, Notes), search, date, owner and property filters, and expand/pin.
    - Revenue.
    - Intelligence (enrichment, website visits).
  - Right sidebar: About this record, Associations (list or chip toggle), and Attachments.

  — [HubSpot KB: Understand the default record layout](https://knowledge.hubspot.com/records/understand-the-default-record-layout)
- **HubSpot sales workspace (formerly prospecting; applies from 27 Apr 2026)**
  - Tabs: Summary, Companies, Leads, Deals, Tasks, Schedule (day/week/month), and an optional Dashboard.
  - Right panel: a Feed tab (activity timeline with filters) and an Insights tab (weekly activity counts).
  - Summary cards: Tasks (with "Start tasks" and "Create task", plus counts by category that open filtered work), Suggested tasks, Outreach activities, and Follow up on meetings. Cards can be reordered by dragging and collapsed.
  - Schedule sidebar: "Upcoming meetings" and "Follow-up opportunities" (kept 7 days).

  — [HubSpot KB: Updated sales workspace](https://knowledge.hubspot.com/sales-workspace/manage-sales-activities-in-the-updated-sales-workspace)
- HubSpot's prospecting queue launches from Summary for working through tasks in sequence. The prospecting agent (paid with credits) writes research to a Research tab. — [HubSpot KB: Use the prospecting queue](https://knowledge.hubspot.com/prospecting/use-the-prospecting-queue); [HubSpot KB: Use the prospecting workspace](https://knowledge.hubspot.com/prospecting/use-the-prospecting-workspace)
- **Salesforce Lightning**
  - The Highlights panel's fields come from the compact layout, not the page layout.
  - Path is a stage bar placed below the highlights. Admins caution against using it for non-linear processes.
  - The Activity timeline (Activity tab) replaced the Open Activities and Activity History lists. Expanded items use the task and event compact layouts.
  - Related lists are grouped on a Related tab as cards showing a few fields, with "View All".

  — [Trailhead: Customize the User Interface](https://trailhead.salesforce.com/content/learn/modules/lex_migration_customization/lex_migration_customization_layouts_ui); [Trailhead: Build a custom record page](https://trailhead.salesforce.com/content/learn/modules/lightning_app_builder/lightning_app_builder_recordpage)

### Inferences
- There is a converging record-page template: header (name, ≤5 key fields, a stage/Path bar, primary actions such as Call, Note, Task and a + menu), left or right field panel, center tabs (Overview with AI summary and highlights, then Activity with type filter chips), and associations or related records in a side rail.
- Activity timelines filter by type chips (Emails, Notes, Calls, Tasks), collapse system or automation events by default (Attio), and let users pin items (HubSpot).
- Manager desks pair a list of work with a right-side feed or preview panel (HubSpot workspace Feed; Linear `Space` peek).

### Gaps
- I found no authoritative sources on the topics below, so they are left out rather than guessed:
  - visual style (density, typography, status colour, "avoiding AI look");
  - skeleton and loading states;
  - toast and undo specifics beyond the Z/Cmd+Z shortcuts;
  - workspace switchers;
  - the full action list of each product's Cmd+K palette (Linear's display-options page mentions only "Show display options" as a command menu entry);
  - zero-inbox illustrations;
  - activity-feed day grouping and actor icons.

  A follow-up pass could use design write-ups such as Linear's "How we redesigned the Linear UI" blog and Attio's design posts.
