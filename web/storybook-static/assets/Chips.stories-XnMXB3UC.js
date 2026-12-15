import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./react-Dl6wxFMh.js";import{t as n}from"./jsx-runtime-DclU3Yl9.js";import{n as r,t as i}from"./lock-CG8aNiE0.js";import{d as a,f as o,i as s,o as c}from"./controls-B7loZp1c.js";function l({options:e,first:t}){let[n,r]=(0,u.useState)(t);return(0,d.jsx)(s,{label:`When`,value:n,options:e.map(e=>({value:e,label:e})),onChange:r})}var u,d,f,p,m,h,g,_;function v(){return(v=e((()=>{r(),u=t(),o(),d=n(),f={title:`Components/Chips`,component:s,parameters:{docs:{description:{component:`One choice among a few, all in sight. More than six, and it is a list instead.`}}}},p={args:{label:``,options:[],value:void 0,onChange:()=>{}},render:()=>(0,d.jsx)(l,{options:[`Today`,`Tomorrow`,`Saturday`],first:`Today`})},m={name:`Nothing chosen yet`,args:p.args,render:()=>(0,d.jsx)(l,{options:[`Me`,`The whole home`]})},h={args:p.args,render:()=>(0,d.jsxs)(`nav`,{"aria-label":`Lists`,className:`flex gap-2 overflow-x-auto`,children:[(0,d.jsx)(`a`,{href:`#`,"aria-current":`page`,className:`${a} shrink-0`,children:`Shopping`}),(0,d.jsxs)(`a`,{href:`#`,className:`${a} shrink-0`,children:[(0,d.jsx)(i,{role:`img`,"aria-label":`Only you see it`,className:`size-4 shrink-0`,strokeWidth:1.75}),`Present for Sam`]}),(0,d.jsx)(`a`,{href:`#`,className:`${a} shrink-0`,children:`Bags for the trip`})]})},g={name:`Segmented`,args:p.args,render:()=>(0,d.jsx)(c,{label:`Meals`,current:`week`,views:[{value:`week`,href:`#`,text:`Week`},{value:`recipes`,href:`#`,text:`Recipes`}]})},_=[`Chosen`,`NothingChosen`,`Places`,`SegmentedViews`],p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    label: '',
    options: [],
    value: undefined,
    onChange: () => {}
  },
  render: () => <Choose options={['Today', 'Tomorrow', 'Saturday']} first="Today" />
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: 'Nothing chosen yet',
  args: Chosen.args,
  render: () => <Choose options={['Me', 'The whole home']} />
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: Chosen.args,
  render: () => <nav aria-label="Lists" className="flex gap-2 overflow-x-auto">
      <a href="#" aria-current="page" className={\`\${chip} shrink-0\`}>
        Shopping
      </a>
      <a href="#" className={\`\${chip} shrink-0\`}>
        <Lock role="img" aria-label="Only you see it" className="size-4 shrink-0" strokeWidth={1.75} />
        Present for Sam
      </a>
      <a href="#" className={\`\${chip} shrink-0\`}>
        Bags for the trip
      </a>
    </nav>
}`,...h.parameters?.docs?.source},description:{story:`The same look, as links to places: the lists, one of them current.`,...h.parameters?.docs?.description}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  name: 'Segmented',
  args: Chosen.args,
  render: () => <Segmented label="Meals" current="week" views={[{
    value: 'week',
    href: '#',
    text: 'Week'
  }, {
    value: 'recipes',
    href: '#',
    text: 'Recipes'
  }]} />
}`,...g.parameters?.docs?.source},description:{story:`Two views of one place, such as the week and the recipes.`,...g.parameters?.docs?.description}}}})))()}v();export{p as Chosen,m as NothingChosen,h as Places,g as SegmentedViews,_ as __namedExportsOrder,f as default};