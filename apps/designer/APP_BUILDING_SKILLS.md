# App building skills

When asked for app building skills, answer with this list. Give each skill’s name and its description. Apply a skill when it is named.

## App style

Action buttons use the same pill everywhere in the app. The main action on a screen is `btn btn-primary`: a purple gradient, a white label, and a fully rounded shape. Any other action is `btn`: a white fill, a gray border, and a dark label, also fully rounded. A compact action in a table or a result row adds `btn-mini` and keeps that pill. Do not paint an action button with its own background color. Selectable filters stay on Button format 1 or FilterButton01. Sequence Operations uses this same treatment.

## Button format 1

Selectable buttons use the Sequence Operations filter pill. At rest the button is a white pill with a gray border and a muted label. When it is clicked or selected, the label turns purple, the fill turns soft purple, and the border picks up a blue tint. Add the class `button-format-1`. Mark the selected button with `is-on` or `active`. Use `buttonFormat1(selected)` from `src/buttonFormat1.ts`. Primary actions such as Save and Submit stay on `.btn` and `.btn-primary`. Screen tabs, chapter links, and list rows keep their own shapes and only borrow these selected colors where a control is a pill or a toggle.

## Filter01

Filtering uses one bar. The left side is a search. The right side has a dropdown for each category on that page. With nothing chosen, the dropdown reads All and the category, such as All Tests, All Status, and All Locations. Opening a dropdown shows that category’s values, and choosing a value filters the list. On the sample table, Status and Condition options show their icon immediately before the text. Every sample-table dropdown list is left aligned. A funnel button opens the same filters and can clear them. Export sits beside the bar and downloads the visible rows. On the sample list the search reads Search by sample ID, test, or patient. A star in the search matches any text. Use the `Filter01` component in `src/components/Filter01.tsx`.

## Tab01

The module tabs, such as Integrations and Attention. Each tab is a pill. At rest the pill is white with a gray border and a muted label. On hover, and when it is selected, the label turns purple, the fill turns soft purple, and the border picks up a blue tint. Add the class `tab01` to the tablist. Mark the selected control with `is-on`. A tab that can be closed, such as a new channel, is a `span` holding the label and an × button on the right of that label. Put `is-on` on the span, and give the button an accessible name that starts with Close.

## subtab01

The subtabs under a Tab01, such as Home and an open account or contact, and Activity, Documents, and Notes. A thin gray line runs under the row. Unselected labels are gray and sit on the line with no box. The selected label is purple, and a short red bar sits under it on the line. Add the class `subtab01`. Mark the selected control with `is-on`. A tab that can be closed, such as a new channel or an open account, is a `span` holding the label and an × button on the right of that label. Put `is-on` on the span, and give the button an accessible name that starts with Close.

## Tabview01

The card that opens beside a list when a record tab is selected, such as an instrument connection or a channel. The card grows tall enough to show its fields. On a new split, the list beside it is 300 pixels narrower than the page's usual split, and the tab view fills the width that remains. When the list and the card already have their widths, leave that split and add only the close button. A small × sits at the top right of the card and closes that tab. Add the class `tabview01` to the card. The close control is a button with an accessible name that starts with Close.

## sidetab01

The side tab that opens a record beside the page. Tab view is the default. The side tab starts at the same level as the overview or the first tab on the page, and it has a curved top edge. The page header, page buttons, and the view toggle extend to the right edge. Page buttons sit on the right of the page title. The line between the page and the side tab is hidden. The side tab scrollbar is thinner than the page scrollbar. Add the class `sidetab01` to the side tab. A record hyperlink opens that record in this side tab. A small × sits on the right of the side tab and closes it.

## SideView01

The side view that opens a record beside the page when a hyperlink is clicked. Accession ID, client, order ID, instrument, claim, and other record hyperlinks open here. The record does not open in a dialog. Tab view is the default. The side view starts at the same level as the overview or the first tab on the page, and it has a curved top edge. The page header, page buttons, and the view toggle extend to the right edge. The line between the page and the side view is hidden. The side view scrollbar is thinner than the page scrollbar. Add the class `sideview01` to the side view. A small × sits on the right of the side view. Its accessible name starts with Close.

## Basicworkflow01

The workflow that opens a record from a button as a tab, in tab view and in full screen view. New Instrument Connection is the reference, and both views keep the same screen. The button calls `sectionTabs.pin` with a kind, a record id, and a title. `SectionTabStrip` stays on the page. The list is the first tab. The new tab sits beside it with an × whose accessible name starts with Close. The view toggle uses Button format 1. Its labels are Tab view and Full screen view, and Tab view is the default. The tab strip has no scrollbar control beside that toggle. Add the class `basicworkflow01` to the tab strip row. In tab view, the docked screen starts at the same level as the overview or the first tab on the page, and the dock has a curved top edge. The page header, page buttons, and the view toggle extend to the right edge. Page buttons sit on the right of the page title. The line between the page and the dock is hidden. The dock scrollbar is thinner than the page scrollbar.

In tab view on Instrument Manager, the catalog or the connection sits in a card beside the connected-instruments list. The list is 300 pixels narrower, the card uses Tabview01, and it grows tall enough to show Protocol, Site, Status, Gateway, and Edit connection. A small × at the top right of the card closes the tab. Closing or leaving while the connection is being edited asks to save, and the tab stays open until it is saved. Instrument names stay purple links with no underline. Double-clicking a catalog instrument does the same as Connect Instrument.

Full screen view shows that same catalog or connection in place of the list. The module name stays above the tab strip, and the tab strip and the view toggle stay. The tab's × closes it. Switching between Tab view and Full screen view keeps the open tab and any unsaved edits. Choosing the list tab returns to the list and asks to save when the connection is being edited. A workflow that has steps fills the active step in the process flow above the screen.

## Top Priorities

The card and the bell flyout. No modules are shown until the signed-in person adds one. A plus beside the pin opens the main modules, and each choice uses that module’s menu icon and title. The chosen module stays on the card with its count. A note the person types, such as “remind me to do something,” is added to that person’s list. The pin keeps the card in the module header, on the right of the title, on every module and submodule page. The bell opens the card below it, and the card closes when the bell is clicked again or the person clicks away. While the card is pinned, the bell brings that header card forward.

## workflowUpdate01

When a workflow changes while the app is being designed, update the system workflows and the Workflow Designer in the same change. The Workflow Designer lists every module except itself. Under each module, list that module’s submodules. Under each submodule, list the unique workflows a person can finish there. A unique workflow is one path, with its stages, and it is not a copy of another path in that submodule. If a screen, button, or step changes, change the matching workflow’s stages and the cards on the Workflow Designer. If a submodule is added or renamed in navigation, add or rename it on that list. Do not leave a submodule with an empty workflow list. The list lives in `systemWorkflows.ts` and is shown by `systemWorkflowTree()` on the Workflow Designer.

## sampletable01

The sample table used on the Lab Operations main module under the queue chart, and on Home, Testing, Review, Release, and Storage Manager. Selecting a stage, condition, or priority on the Lab Operations chart filters this table. The Status dropdown shows each stage icon immediately before its label, and a priority mark immediately before a priority label. The Condition dropdown shows each condition mark immediately before its label. Every sample-table dropdown list is left aligned. A checkbox selects the row. Accession ID is a purple link with no underline, and that column sits close to the checkbox. Order ID shows the order and a folder for the scanned paperwork. Received, Client, Tests, Priority, Workflow Stage and Condition, TAT, Location, and Site follow. Client is a link. Clicking the client name, the accession ID, or the order ID opens that record in SideView01. The side view has an × on the right that closes it. The client screen sits directly under the tab strip, with no extra header space above the account card. Location shows the last two names of the location path, the box and the tray. Priority is a pill: STAT is red, Rush is orange, and Routine is gray. Workflow Stage and Condition uses the stage icon and the condition mark. TAT shows two lines. B is Business and L is Lab. Each line has a clock and the time left, or Overdue when that turnaround has passed. Business is the tighter promise. A line is orange when less than an hour remains and red when it is overdue. The Result column shows View Results only when that sample has results, and it opens the results. Review adds a Review type column and has no Flag column. A vertical three-dot button sits on the far right of every row, after Result. The menu includes View location, which opens a small dialog of the box or tray with the sample highlighted, plus the chain of custody and who moved the sample. The same TAT column, Result column, and three-dot button belong on every other table that lists these samples.

## FilterButton01

A row of pill buttons that filters a list, such as All, Success, Failed, Retrying, Held, Delivered, and Date range. Each pill is fully rounded. At rest the fill is light lavender and the label is dark purple. The selected pill is a darker purple with a white label. Add the class `filter-button-01`. Mark the selected button with `is-current`. Add `is-plus-1` for one size larger, or `is-plus-3` when the pills should be three sizes larger: the label is 1.125rem and the padding is roomier.
