import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./react-Dl6wxFMh.js";import{t as n}from"./jsx-runtime-DclU3Yl9.js";import{f as r,l as i,r as a,t as o,u as s}from"./controls-B7loZp1c.js";function c(){let[e,t]=(0,u.useState)(!0);return(0,d.jsx)(a,{label:`Stays on`,hint:`The screen does not go dark in the kitchen`,on:e,set:t})}function l({floating:e}){let[t,n]=(0,u.useState)(e?`milk, 2 bread`:``);return(0,d.jsx)(o,{label:`What do we need?`,value:t,onChange:n,onAdd:()=>n(``),floating:e})}var u,d,f,p,m,h,g,_,v,y,b;function x(){return(x=e((()=>{u=t(),r(),d=n(),f={title:`Components/Fields`,component:s,args:{label:`Name`,hint:`Bo`},decorators:[e=>(0,d.jsx)(`div`,{className:`flex max-w-md flex-col gap-5`,children:e()})],parameters:{docs:{description:{component:`A field has its name above it, always in sight: a hint inside it is an example, not its name. A note under it says
what is not obvious; an error says what to do.`}}}},p={},m={name:`With a note`,args:{label:`Birthday`,type:`date`,note:`The day Bo was born. Family counts down to the next one.`}},h={name:`With an error`,args:{label:`Setup code`,defaultValue:`1234`,error:`This code is not the one in the log of the server.`}},g={render:()=>(0,d.jsx)(i,{label:`Done means`,hint:`Dishes away, sink wiped`})},_={render:()=>(0,d.jsx)(c,{})},v={name:`Add to a list`,render:()=>(0,d.jsx)(l,{})},y={name:`Add, floating`,render:()=>(0,d.jsx)(l,{floating:!0})},b=[`Text`,`WithANote`,`WithAnError`,`Area`,`Checkbox`,`AddToAList`,`AddFloating`],p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: 'With a note',
  args: {
    label: 'Birthday',
    type: 'date',
    note: 'The day Bo was born. Family counts down to the next one.'
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: 'With an error',
  args: {
    label: 'Setup code',
    defaultValue: '1234',
    error: 'This code is not the one in the log of the server.'
  }
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: () => <TextArea label="Done means" hint="Dishes away, sink wiped" />
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  render: () => <Check />
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  name: 'Add to a list',
  render: () => <Add />
}`,...v.parameters?.docs?.source},description:{story:`Something to add to a list: the round Add appears once something is typed.`,...v.parameters?.docs?.description}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  name: 'Add, floating',
  render: () => <Add floating />
}`,...y.parameters?.docs?.source},description:{story:`The same, floating over the bottom of a list, above the bar.`,...y.parameters?.docs?.description}}}})))()}x();export{y as AddFloating,v as AddToAList,g as Area,_ as Checkbox,p as Text,m as WithANote,h as WithAnError,b as __namedExportsOrder,f as default};