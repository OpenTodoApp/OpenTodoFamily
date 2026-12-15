import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./jsx-runtime-DclU3Yl9.js";import{o as n,s as r}from"./icons-CDApkb2Z.js";import{n as i,t as a}from"./cake-DF9huM60.js";import{n as o,t as s}from"./chevron-right-CmiA9ASS.js";import{n as c,t as l}from"./RoomIcon-CudxTRcN.js";import{f as u,n as d}from"./controls-B7loZp1c.js";import{i as f,t as p}from"./Face-C5UFItNJ.js";import{a as m,i as h,l as g,n as _,o as v,r as y,s as b,t as x}from"./layout-DTIp3xYv.js";var S,C,w,T,E,D,O,k,A,j;function M(){return(M=e((()=>{i(),o(),r(),u(),f(),b(),c(),S=t(),C={id:`sam`,name:`Sam`,icon:`leaf`,hue:`green`,account:!0},w={id:`bo`,name:`Bo`,icon:`turtle`,hue:`teal`,account:!1},T={title:`Components/Layout`,component:m,args:{title:`Dates`,children:null},decorators:[e=>(0,S.jsx)(`div`,{className:`flex max-w-xl flex-col gap-6`,children:e()})],parameters:{docs:{description:{component:`How a screen is put together: sections with a small heading, cards on the grey page, rows on a card, and what a
place says when it is empty.`}}}},E={render:()=>(0,S.jsxs)(S.Fragment,{children:[(0,S.jsx)(m,{title:`Who can?`,children:(0,S.jsx)(_,{children:(0,S.jsx)(`li`,{children:(0,S.jsx)(h,{title:`Take the bins out`,detail:`Kitchen`,end:(0,S.jsx)(d,{kind:`quiet`,children:`I'll take it`})})})})}),(0,S.jsx)(m,{title:`Dates`,action:(0,S.jsx)(v,{"aria-label":`Add a date`,children:`Add`}),children:(0,S.jsxs)(_,{children:[(0,S.jsx)(`li`,{children:(0,S.jsx)(h,{opens:!0,onClick:()=>{},start:(0,S.jsx)(a,{"aria-hidden":!0,className:`size-5 shrink-0 text-soft`,strokeWidth:1.75}),title:`Luce's birthday`,detail:`turns 8 · 26 October`,end:(0,S.jsx)(`span`,{className:`font-medium`,children:`In 12 days`})})}),(0,S.jsx)(`li`,{children:(0,S.jsx)(h,{opens:!0,onClick:()=>{},start:(0,S.jsx)(n,{"aria-hidden":!0,className:`size-5 shrink-0 text-soft`,strokeWidth:1.75}),title:`Bo's school play`,detail:`18 October`,end:(0,S.jsx)(`span`,{className:`font-medium`,children:`In 4 days`})})})]})})]})},D={render:()=>(0,S.jsxs)(_,{children:[(0,S.jsx)(`li`,{children:(0,S.jsx)(h,{onClick:()=>{},opens:!0,start:(0,S.jsx)(l,{name:`Kitchen`}),title:`Kitchen`,detail:`2 things to do`,end:(0,S.jsx)(p,{person:C})})}),(0,S.jsx)(`li`,{children:(0,S.jsx)(h,{onClick:()=>{},opens:!0,start:(0,S.jsx)(l,{name:`Garden`}),title:`Garden`,detail:`All is well`,end:(0,S.jsx)(`span`,{className:`text-soft`,children:`Anyone`})})}),(0,S.jsx)(`li`,{children:(0,S.jsx)(h,{href:`#`,title:`A row that is a link, with a title long enough to need a second line on a phone`})}),(0,S.jsx)(`li`,{children:(0,S.jsx)(h,{compact:!0,onClick:()=>{},title:`Bo's school`,end:(0,S.jsxs)(S.Fragment,{children:[(0,S.jsx)(p,{person:w}),(0,S.jsx)(s,{"aria-hidden":!0,className:`size-4 shrink-0 text-soft`,strokeWidth:1.75})]})})}),(0,S.jsx)(`li`,{children:(0,S.jsx)(h,{compact:!0,title:`Version`,end:(0,S.jsx)(`span`,{className:`text-soft`,children:`0.4.0`})})})]})},O={render:()=>(0,S.jsxs)(S.Fragment,{children:[(0,S.jsx)(y,{children:`Nothing on the list.`}),(0,S.jsx)(y,{action:(0,S.jsx)(d,{children:`Use it again`}),children:`All done. Everything is still here, ticked.`}),(0,S.jsx)(y,{above:(0,S.jsxs)(`div`,{className:`flex gap-1.5`,children:[(0,S.jsx)(p,{person:C,size:`m`}),(0,S.jsx)(p,{person:w,size:`m`})]}),children:`Nothing for today. Enjoy it.`}),(0,S.jsx)(y,{action:(0,S.jsx)(d,{kind:`main`,onClick:()=>{},children:`Make a plan`}),children:`Tell Family which rooms you have, and it shares out what they need.`})]})},k={render:()=>(0,S.jsxs)(S.Fragment,{children:[(0,S.jsx)(x,{children:`The demo has none. In your home, the address of your OpenTodo is here.`}),(0,S.jsxs)(x,{className:`flex flex-col items-start gap-3`,children:[(0,S.jsx)(`p`,{children:`The shopping list was deleted in OpenTodo.`}),(0,S.jsx)(d,{children:`Make it again`})]})]})},A={name:`Quiet links`,render:()=>(0,S.jsxs)(`a`,{href:`#`,className:g,children:[(0,S.jsx)(n,{"aria-hidden":!0,className:`size-5`,strokeWidth:1.75}),`On the kitchen tablet`]})},j=[`Sections`,`Rows`,`Empties`,`Cards`,`QuietLinks`],E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  render: () => <>
      <Section title="Who can?">
        <CardList>
          <li>
            <Row title="Take the bins out" detail="Kitchen" end={<Button kind="quiet">I'll take it</Button>} />
          </li>
        </CardList>
      </Section>
      <Section title="Dates" action={<SectionAction aria-label="Add a date">Add</SectionAction>}>
        <CardList>
          <li>
            <Row opens onClick={() => {}} start={<Cake aria-hidden className="size-5 shrink-0 text-soft" strokeWidth={1.75} />} title="Luce's birthday" detail="turns 8 · 26 October" end={<span className="font-medium">In 12 days</span>} />
          </li>
          <li>
            <Row opens onClick={() => {}} start={<Star aria-hidden className="size-5 shrink-0 text-soft" strokeWidth={1.75} />} title="Bo's school play" detail="18 October" end={<span className="font-medium">In 4 days</span>} />
          </li>
        </CardList>
      </Section>
    </>
}`,...E.parameters?.docs?.source},description:{story:`A heading and rows; the heading may have one quiet action beside it, which does not make it taller.`,...E.parameters?.docs?.description}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  render: () => <CardList>
      <li>
        <Row onClick={() => {}} opens start={<RoomIcon name="Kitchen" />} title="Kitchen" detail="2 things to do" end={<Face person={sam} />} />
      </li>
      <li>
        <Row onClick={() => {}} opens start={<RoomIcon name="Garden" />} title="Garden" detail="All is well" end={<span className="text-soft">Anyone</span>} />
      </li>
      <li>
        <Row href="#" title="A row that is a link, with a title long enough to need a second line on a phone" />
      </li>
      <li>
        <Row compact onClick={() => {}} title="Bo's school" end={<>
              <Face person={bo} />
              <ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />
            </>} />
      </li>
      <li>
        <Row compact title="Version" end={<span className="text-soft">0.4.0</span>} />
      </li>
    </CardList>
}`,...D.parameters?.docs?.source},description:{story:"Rows: 56 pixels, or 48 when `compact`. Something at the start, a title and a detail, something at the end.",...D.parameters?.docs?.description}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  render: () => <>
      <Empty>Nothing on the list.</Empty>
      <Empty action={<Button>Use it again</Button>}>All done. Everything is still here, ticked.</Empty>
      <Empty above={<div className="flex gap-1.5">
            <Face person={sam} size="m" />
            <Face person={bo} size="m" />
          </div>}>
        Nothing for today. Enjoy it.
      </Empty>
      <Empty action={<Button kind="main" onClick={() => {}}>
            Make a plan
          </Button>}>
        Tell Family which rooms you have, and it shares out what they need.
      </Empty>
    </>
}`,...O.parameters?.docs?.source},description:{story:`Nothing here: said kindly, in grey, with the one thing to do next when there is one.`,...O.parameters?.docs?.description}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  render: () => <>
      <Card>The demo has none. In your home, the address of your OpenTodo is here.</Card>
      <Card className="flex flex-col items-start gap-3">
        <p>The shopping list was deleted in OpenTodo.</p>
        <Button>Make it again</Button>
      </Card>
    </>
}`,...k.parameters?.docs?.source},description:{story:`A white surface with room inside, for a request or a notice.`,...k.parameters?.docs?.description}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  name: 'Quiet links',
  render: () => <a href="#" className={quiet}>
      <Star aria-hidden className="size-5" strokeWidth={1.75} />
      On the kitchen tablet
    </a>
}`,...A.parameters?.docs?.source},description:{story:`A quiet way somewhere, with its icon: reads as a link, sits on the page.`,...A.parameters?.docs?.description}}}})))()}M();export{k as Cards,O as Empties,A as QuietLinks,D as Rows,E as Sections,j as __namedExportsOrder,T as default};