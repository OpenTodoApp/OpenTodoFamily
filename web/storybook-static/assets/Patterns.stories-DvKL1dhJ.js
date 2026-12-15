import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./react-Dl6wxFMh.js";import{a as n,c as r,i,l as a,n as o,o as s,r as c,s as l}from"./session-Dh2qHwDX.js";import{a as u,n as d}from"./i18n-DFHJw1cs.js";import{t as f}from"./jsx-runtime-DclU3Yl9.js";import{i as p,r as m}from"./Dates-VZYdFJxk.js";import{i as h,s as g}from"./chores-CtWN1vcS.js";import{n as _,s as v}from"./layout-DTIp3xYv.js";import{i as y,n as b}from"./context-vQwn9Cpm.js";import{n as x,t as S}from"./useOneTap-F-8-VjW0.js";import{n as C,r as w,t as T}from"./chores-DJubOxVc.js";import{n as E,t as D}from"./Gone-D2fTpP2j.js";import{n as O,r as k}from"./items-Cun7Jcfh.js";function A(){let e=u(),{household:t,personId:n,today:r}=y(),{row:i,face:a,taker:o,around:s}=w(),c=h(t,n,r);return s((0,N.jsxs)(N.Fragment,{children:[(0,N.jsx)(T,{title:e.mine,children:c.mine.map(e=>i(e))}),(0,N.jsx)(T,{title:e.anyones,children:c.anyones.map(e=>i(e,o(e)))}),(0,N.jsx)(T,{title:e.others,children:c.others.map(e=>i(e,a(e)))})]}))}function j(){let e=x(),[t,n]=(0,M.useState)(()=>({bread:Date.now()}));return(0,N.jsx)(_,{children:[[`apples`,`1 kg`],[`carrots`],[`bread`,`2`]].map(([r,i])=>(0,N.jsx)(O,{name:r,detail:i,tickedAt:t[r],oneTap:e,onTick:e=>n({...t,[r]:e?Date.now():void 0})},r))})}var M,N,P,F,I,L,R,z,B,V,H,U,W,G;function K(){return(K=e((()=>{M=t(),g(),d(),o(),v(),S(),C(),b(),a(),p(),n(),E(),k(),l(),N=f(),P={title:`Patterns`,decorators:[e=>(0,N.jsx)(`div`,{className:`flex max-w-xl flex-col gap-6`,children:e()}),c],parameters:{docs:{description:{component:`Larger parts of screens, with a home of the demo behind them. What is changed here is gone when it is shown again.`}}}},F={name:`Chore rows`,render:()=>(0,N.jsx)(A,{})},I={name:`Item rows`,render:()=>(0,N.jsx)(j,{})},L={name:`The day`,render:()=>(0,N.jsx)(r,{})},R={name:`The day, as a strip`,render:()=>(0,N.jsx)(r,{strip:!0})},z={render:()=>(0,N.jsxs)(N.Fragment,{children:[(0,N.jsx)(m,{soon:!0}),(0,N.jsx)(m,{soon:!1})]})},B={name:`A request`,render:()=>(0,N.jsx)(s,{})},V=e=>({...e,chores:[]}),H={name:`First chores`,parameters:{home:{change:V}},render:()=>(0,N.jsx)(i,{})},U=e=>({...e,missing:[`shopping`]}),W={parameters:{home:{change:U}},render:()=>(0,N.jsx)(D,{list:`shopping`})},G=[`ChoreRows`,`ItemRows`,`TheDay`,`TheDayAsAStrip`,`Dates`,`ARequest`,`FirstChoresOfAHome`,`Deleted`],F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  name: 'Chore rows',
  render: () => <Chores />
}`,...F.parameters?.docs?.source},description:{story:`A chore: the tick on the left, its title and where it is, and at the end whose it is, or a way to take it. Tapping
the title opens it.`,...F.parameters?.docs?.description}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  name: 'Item rows',
  render: () => <Items />
}`,...I.parameters?.docs?.source},description:{story:`A thing on a list: tapping anywhere on it ticks it, and a ticked one is struck through.`,...I.parameters?.docs?.description}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  name: 'The day',
  render: () => <DayCard />
}`,...L.parameters?.docs?.source},description:{story:`What the day has besides chores, folded into one line on a phone.`,...L.parameters?.docs?.description}}},R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  name: 'The day, as a strip',
  render: () => <DayCard strip />
}`,...R.parameters?.docs?.source},description:{story:`On the kitchen tablet, one line above the columns until it is opened.`,...R.parameters?.docs?.description}}},z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  render: () => <>
      <NearDates soon />
      <NearDates soon={false} />
    </>
}`,...z.parameters?.docs?.source},description:{story:`The next dates: soon ones without a heading, then the others under Dates.`,...z.parameters?.docs?.description}}},B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  name: 'A request',
  render: () => <AreaRequests />
}`,...B.parameters?.docs?.source},description:{story:`Someone asked this person to look after a room.`,...B.parameters?.docs?.description}}},H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  name: 'First chores',
  parameters: {
    home: {
      change: noChores
    }
  },
  render: () => <FirstChores />
}`,...H.parameters?.docs?.source},description:{story:`A home with no chores yet starts with the usual ones, one tap each.`,...H.parameters?.docs?.description}}},W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  parameters: {
    home: {
      change: deleted
    }
  },
  render: () => <Gone list="shopping" />
}`,...W.parameters?.docs?.source},description:{story:`A list that was deleted in OpenTodo, where it would be.`,...W.parameters?.docs?.description}}}})))()}K();export{B as ARequest,F as ChoreRows,z as Dates,W as Deleted,H as FirstChoresOfAHome,I as ItemRows,L as TheDay,R as TheDayAsAStrip,G as __namedExportsOrder,P as default};