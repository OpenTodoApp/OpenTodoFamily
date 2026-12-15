import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./jsx-runtime-DclU3Yl9.js";import{i as n,n as r,o as i,t as a}from"./ChorePicture-D4jVzXBr.js";import{n as o,t as s}from"./Tick-BQP2S4ov.js";import{n as c,t as l}from"./types-CGxiAR47.js";var u,d,f,p,m,h;function g(){return(g=e((()=>{n(),c(),r(),o(),u=t(),d={title:`Components/Tick`,component:s,args:{label:`Feed the cat is done`,onClick:()=>{}},parameters:{docs:{description:{component:`The round button that says something is done: a 56 pixel target around a 24 pixel circle, filled for a moment.`}}}},f={},p={args:{done:!0}},m={render:()=>(0,u.jsxs)(`div`,{className:`flex flex-col gap-4`,children:[(0,u.jsx)(`div`,{className:`flex flex-wrap gap-2`,children:i.map((e,t)=>(0,u.jsx)(a,{picture:e,hue:l[t%l.length]},e))}),(0,u.jsxs)(`div`,{className:`flex items-center gap-2`,children:[(0,u.jsx)(a,{picture:`paw-print`,hue:`orange`}),(0,u.jsx)(a,{picture:`paw-print`,done:!0}),(0,u.jsx)(a,{}),(0,u.jsx)(a,{picture:`trash-2`,hue:`teal`,size:`xl`})]})]})},h=[`Open`,`Done`,`Pictures`],f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    done: true
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {pictures.map((p, i) => <ChorePicture key={p} picture={p} hue={hues[i % hues.length]} />)}
      </div>
      <div className="flex items-center gap-2">
        <ChorePicture picture="paw-print" hue="orange" />
        <ChorePicture picture="paw-print" done />
        <ChorePicture />
        <ChorePicture picture="trash-2" hue="teal" size="xl" />
      </div>
    </div>
}`,...m.parameters?.docs?.source},description:{story:`On the kitchen tablet, each chore has a picture in the colour of whose it is, so that someone who does not read yet
finds theirs; a tick once done; an empty frame when nothing fits.`,...m.parameters?.docs?.description}}}})))()}g();export{p as Done,f as Open,m as Pictures,h as __namedExportsOrder,d as default};