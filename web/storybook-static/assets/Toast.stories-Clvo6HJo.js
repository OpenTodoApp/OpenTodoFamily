import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./jsx-runtime-DclU3Yl9.js";import{f as n,n as r}from"./controls-B7loZp1c.js";import{n as i,r as a,t as o}from"./Toast-B1oYY3dv.js";function s({undo:e}){let t=a();return(0,u.jsx)(r,{onClick:()=>t(`Feed the cat is done`,e?()=>{}:void 0),children:e?`Tick, with Undo`:`Say something`})}function c({undo:e}){return(0,u.jsxs)(o,{onRefusal:()=>()=>{},children:[(0,u.jsxs)(`div`,{className:`flex gap-2`,children:[(0,u.jsx)(s,{undo:!0}),(0,u.jsx)(s,{})]}),(0,u.jsx)(l,{undo:e})]})}function l({undo:e}){let t=a();return(0,u.jsx)(`span`,{ref:n=>void(n&&setTimeout(()=>t(`Feed the cat is done`,e?()=>{}:void 0)))})}var u,d,f,p,m;function h(){return(h=e((()=>{n(),i(),u=t(),d={title:`Components/Toast`,component:o,parameters:{layout:`fullscreen`,docs:{description:{component:`One line above the bar that says what just happened, for seven seconds, with Undo when it can be taken back. Every
change says something: nothing happens without a word.`}}},decorators:[e=>(0,u.jsx)(`div`,{className:`h-[30rem] p-4`,children:e()})]},f={name:`With Undo`,args:{onRefusal:()=>()=>{},children:null},render:()=>(0,u.jsx)(c,{undo:!0})},p={name:`Just said`,args:f.args,render:()=>(0,u.jsx)(c,{})},m=[`WithUndo`,`JustSaid`],f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  name: 'With Undo',
  args: {
    onRefusal: () => () => {},
    children: null
  },
  render: () => <Shown undo />
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  name: 'Just said',
  args: WithUndo.args,
  render: () => <Shown />
}`,...p.parameters?.docs?.source}}}})))()}h();export{p as JustSaid,f as WithUndo,m as __namedExportsOrder,d as default};