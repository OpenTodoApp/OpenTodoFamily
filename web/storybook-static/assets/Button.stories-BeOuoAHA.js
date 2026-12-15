import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./jsx-runtime-DclU3Yl9.js";import{n,t as r}from"./arrow-left-B7AS9ITE.js";import{n as i,t as a}from"./ellipsis-B39NO90q.js";import{n as o,t as s}from"./layout-list-DCC1CW-i.js";import{n as c,t as l}from"./pencil-VgcK0c83.js";import{a as u,f as d,g as f,h as p,m,n as h,p as g}from"./controls-B7loZp1c.js";import{n as _,t as v}from"./shopping-basket-DR4DYDXP.js";var y,b,x,S,C,w,T,E,D,O;function k(){return(k=e((()=>{n(),i(),o(),c(),f(),_(),m(),d(),y=t(),b={title:`Components/Button`,component:h,args:{children:`I will`,kind:`main`},argTypes:{kind:{control:`inline-radio`,options:[`main`,`plain`,`quiet`]}},parameters:{docs:{description:{component:"A button says what it does in a few words. `main` is the one thing a screen or a sheet is for, and there is only one;\n`plain` is any other; `quiet` reads as a link, for what is less often needed."}}}},x={},S={args:{kind:`plain`,children:`Not now`}},C={args:{kind:`quiet`,children:`Use the recovery code`}},w={args:{disabled:!0}},T={name:`A choice`,render:()=>(0,y.jsxs)(`div`,{className:`flex flex-wrap gap-2`,children:[(0,y.jsx)(h,{kind:`main`,children:`I will`}),(0,y.jsx)(h,{children:`Not now`})]})},E={name:`With an icon`,render:()=>(0,y.jsxs)(h,{className:`flex items-center gap-2`,children:[(0,y.jsx)(v,{"aria-hidden":!0,className:`size-5`,strokeWidth:1.75}),`To the shopping list`]})},D={name:`Icon buttons`,render:()=>(0,y.jsxs)(`div`,{className:`flex flex-wrap items-center gap-2`,children:[(0,y.jsx)(u,{icon:l,label:`Change the list`}),(0,y.jsx)(u,{icon:s,label:`Aisles`}),(0,y.jsx)(u,{icon:a,label:`More`}),(0,y.jsx)(u,{icon:g,iconSize:`s`,label:`Take it off the list`}),(0,y.jsx)(u,{icon:r,iconSize:`l`,label:`Back to Today`,href:`#`}),(0,y.jsx)(u,{icon:p,label:`Add`,kind:`main`}),(0,y.jsx)(u,{icon:p,label:`New chore`,kind:`main`,size:`l`}),(0,y.jsx)(u,{icon:l,label:`Change`,disabled:!0})]})},O=[`Main`,`Plain`,`Quiet`,`Disabled`,`AChoice`,`WithAnIcon`,`IconButtons`],x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  args: {
    kind: 'plain',
    children: 'Not now'
  }
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  args: {
    kind: 'quiet',
    children: 'Use the recovery code'
  }
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  name: 'A choice',
  render: () => <div className="flex flex-wrap gap-2">
      <Button kind="main">I will</Button>
      <Button>Not now</Button>
    </div>
}`,...T.parameters?.docs?.source},description:{story:`The main action and its way out, side by side: the main one first.`,...T.parameters?.docs?.description}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  name: 'With an icon',
  render: () => <Button className="flex items-center gap-2">
      <ShoppingBasket aria-hidden className="size-5" strokeWidth={1.75} />
      To the shopping list
    </Button>
}`,...E.parameters?.docs?.source},description:{story:`An icon before the words, when it helps to find the button again.`,...E.parameters?.docs?.description}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  name: 'Icon buttons',
  render: () => <div className="flex flex-wrap items-center gap-2">
      <IconButton icon={Pencil} label="Change the list" />
      <IconButton icon={LayoutList} label="Aisles" />
      <IconButton icon={Ellipsis} label="More" />
      <IconButton icon={X} iconSize="s" label="Take it off the list" />
      <IconButton icon={ArrowLeft} iconSize="l" label="Back to Today" href="#" />
      <IconButton icon={Plus} label="Add" kind="main" />
      <IconButton icon={Plus} label="New chore" kind="main" size="l" />
      <IconButton icon={Pencil} label="Change" disabled />
    </div>
}`,...D.parameters?.docs?.source},description:{story:"An icon alone, round, 44 pixels. Its `label` is required: it is what a screen reader says. Large and main once: New\nchore, floating over Today.",...D.parameters?.docs?.description}}}})))()}k();export{T as AChoice,w as Disabled,D as IconButtons,x as Main,S as Plain,C as Quiet,E as WithAnIcon,O as __namedExportsOrder,b as default};