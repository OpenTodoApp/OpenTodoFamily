import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./jsx-runtime-DclU3Yl9.js";import{i as n,r}from"./react-8OPoRgPO.js";import{a as i,o as a}from"./blocks-DX_MxyG2.js";function o(e){let t={code:`code`,h1:`h1`,h2:`h2`,li:`li`,ol:`ol`,p:`p`,strong:`strong`,ul:`ul`,...n(),...e.components};return(0,c.jsxs)(c.Fragment,{children:[(0,c.jsx)(i,{title:`Introduction`}),`
`,(0,c.jsx)(t.h1,{id:`the-design-of-opentodofamily`,children:`The design of OpenTodoFamily`}),`
`,(0,c.jsx)(t.p,{children:`Family is for the people who live together: grown-ups, children who cannot read yet, a grandmother who comes on
Tuesdays. These pages show what it is made of, so that a new screen looks and behaves like the others.`}),`
`,(0,c.jsxs)(t.p,{children:[`The toolbar above every story changes the `,(0,c.jsx)(t.strong,{children:`look`}),` (light or dark), the `,(0,c.jsx)(t.strong,{children:`language`}),`, the `,(0,c.jsx)(t.strong,{children:`device`}),` (one person's
phone, or a screen the whole home shares) and the `,(0,c.jsx)(t.strong,{children:`colour`}),` the home chose. The viewport button changes the width:
a phone, the kitchen tablet, a computer.`]}),`
`,(0,c.jsx)(t.h2,{id:`what-the-design-keeps-to`,children:`What the design keeps to`}),`
`,(0,c.jsxs)(t.ol,{children:[`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`One thing at a time.`}),` A screen does one job. The first start leads to the shopping list or three chores.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Things are taken, not given.`}),` A chore starts as anyone's; the app proposes, a person confirms.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`No blame.`}),` No red, no rankings, no streaks to keep. Nothing says who did less.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Phone first, then the kitchen.`}),` Every screen works with a thumb at 390 pixels, and reads from across the room on
a shared tablet, where the letters are larger.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Plain words.`}),` No words of OpenTodo (projects, tasks, workspaces) on any screen. "Your part", not "help".`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Everything can be undone.`}),` A change says what happened, with Undo, for seven seconds.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Everyone can use it.`}),` Every story passes the WCAG 2.2 AA checks in the Accessibility panel; every target is at
least 44 pixels; nothing is said only by colour.`]}),`
`]}),`
`,(0,c.jsx)(t.h2,{id:`how-the-parts-fit`,children:`How the parts fit`}),`
`,(0,c.jsxs)(t.ul,{children:[`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Foundations`}),`: colours, letters, space, shapes, icons and motion. All colours are in `,(0,c.jsx)(t.code,{children:`src/index.css`}),`, and a
test keeps their contrast.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Components`}),`: the parts in `,(0,c.jsx)(t.code,{children:`src/ui`}),`, each with the ways it is used. A screen uses them instead of writing its
own classes.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Patterns`}),`: larger parts of screens, with a home of the demo behind them.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Screens`}),`: every screen of the app, as a person sees it.`]}),`
`]}),`
`,(0,c.jsx)(t.h2,{id:`rules-of-thumb`,children:`Rules of thumb`}),`
`,(0,c.jsxs)(t.p,{children:[`| Use                                                               | Not                                     |
| ----------------------------------------------------------------- | --------------------------------------- |
| `,(0,c.jsx)(t.code,{children:`Section`}),` with a `,(0,c.jsx)(t.code,{children:`SectionAction`}),` for a heading and its one action | A heading with a button of its own size |
| `,(0,c.jsx)(t.code,{children:`CardList`}),` and `,(0,c.jsx)(t.code,{children:`Row`}),` for rows on a card                           | `,(0,c.jsx)(t.code,{children:`divide-y`}),` and padding written again    |
| `,(0,c.jsx)(t.code,{children:`Empty`}),` when a place has nothing                                  | A card with its own padding and colour  |
| `,(0,c.jsx)(t.code,{children:`IconButton`}),` with a `,(0,c.jsx)(t.code,{children:`label`}),` for an icon alone                     | A `,(0,c.jsx)(t.code,{children:`<button>`}),` with an icon and no name   |
| `,(0,c.jsx)(t.code,{children:`SheetStatus`}),` for Undo inside a sheet                             | The toast, which is behind the sheet    |
| `,(0,c.jsx)(t.code,{children:`Button kind="main"`}),` once per screen or sheet                     | Two green buttons side by side          |`]})]})}function s(e={}){let{wrapper:t}={...n(),...e.components};return t?(0,c.jsx)(t,{...e,children:(0,c.jsx)(o,{...e})}):o(e)}var c;function l(){return(l=e((()=>{c=t(),r(),a()})))()}l();export{s as default};