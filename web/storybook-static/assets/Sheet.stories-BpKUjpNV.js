import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./react-Dl6wxFMh.js";import{t as n}from"./jsx-runtime-DclU3Yl9.js";import{c as r,f as i,i as a,n as o,s,u as c}from"./controls-B7loZp1c.js";function l(){let[e,t]=(0,d.useState)(!0),[n,r]=(0,d.useState)(`today`);return e?(0,f.jsxs)(s,{title:`New chore`,onClose:()=>t(!1),children:[(0,f.jsx)(c,{label:`What`,hint:`Water the plants`}),(0,f.jsx)(a,{label:`When`,value:n,onChange:r,options:[{value:`today`,label:`Today`},{value:`tomorrow`,label:`Tomorrow`}]}),(0,f.jsx)(o,{kind:`main`,onClick:()=>t(!1),children:`Add`})]}):(0,f.jsx)(o,{onClick:()=>t(!0),children:`Open the sheet`})}function u(){let[e,t]=(0,d.useState)({text:`Bo comes first`,undo:()=>{}});return(0,f.jsxs)(s,{title:`On the kitchen tablet`,onClose:()=>{},children:[(0,f.jsx)(`p`,{className:`text-soft`,children:`Each move is saved at once.`}),(0,f.jsx)(o,{onClick:()=>t({text:`Bo comes first`,undo:()=>{}}),children:`Move Bo up`}),(0,f.jsx)(r,{line:e,onUndo:()=>t({text:``})})]})}var d,f,p,m,h,g;function _(){return(_=e((()=>{d=t(),i(),f=n(),p={title:`Components/Sheet`,component:s,tags:[`!autodocs`],parameters:{layout:`fullscreen`,docs:{description:{component:`Everything that is changed opens in a sheet: from the bottom on a phone, in the middle of a larger screen. It closes
with the cross, Escape or a tap outside, and changes are saved as they are made, or with the main button at the end.`}}}},m={name:`A form`,args:{title:``,onClose:()=>{},children:null},render:()=>(0,f.jsx)(l,{})},h={name:`With Undo`,args:m.args,render:()=>(0,f.jsx)(u,{})},g=[`AForm`,`WithUndo`],m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  name: 'A form',
  args: {
    title: '',
    onClose: () => {},
    children: null
  },
  render: () => <Open />
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  name: 'With Undo',
  args: AForm.args,
  render: () => <Status />
}`,...h.parameters?.docs?.source},description:{story:`What just happened, with Undo, inside the sheet: the toast would be behind it.`,...h.parameters?.docs?.description}}}})))()}_();export{m as AForm,h as WithUndo,g as __namedExportsOrder,p as default};