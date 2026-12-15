import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{r as t,t as n}from"./colour-bK_Lxafs.js";import{t as r}from"./jsx-runtime-DclU3Yl9.js";import{i,n as a,o,r as s}from"./ChorePicture-D4jVzXBr.js";import{n as c,t as l}from"./icons-CDApkb2Z.js";import{n as u,t as d}from"./RoomIcon-CudxTRcN.js";import{c as f,s as p}from"./layout-DTIp3xYv.js";import{n as m,t as h}from"./types-CGxiAR47.js";var g,_,v,y,b,x,S,C,w,T,E,D,O,k,A,j,M;function N(){return(N=e((()=>{n(),i(),m(),a(),c(),p(),u(),g=r(),_={title:`Foundations`,parameters:{layout:`padded`,docs:{description:{component:"What every part is made of. The values live in `src/index.css`; a test keeps their contrast."}}}},v=({title:e,note:t,children:n})=>(0,g.jsxs)(`section`,{className:`mb-8 flex flex-col gap-3`,children:[(0,g.jsx)(`h2`,{className:`text-lg font-semibold`,children:e}),t&&(0,g.jsx)(`p`,{className:`max-w-prose text-soft`,children:t}),n]}),y=({name:e,use:t,on:n})=>(0,g.jsxs)(`div`,{className:`flex items-center gap-3`,children:[(0,g.jsx)(`span`,{className:`grid size-14 shrink-0 place-items-center rounded-xl border border-line text-sm font-semibold`,style:{background:`var(--${e})`,color:n?`var(--${n})`:void 0},children:n&&`Aa`}),(0,g.jsxs)(`span`,{children:[(0,g.jsxs)(`code`,{className:`block text-sm`,children:[`--`,e]}),(0,g.jsx)(`span`,{className:`block text-sm text-soft`,children:t})]})]}),b=[[`page`,`The ground of every screen`],[`card`,`Cards, rows, fields`],[`well`,`A plain button; the current place in the bar`],[`tint`,`What is chosen: a chip, a view`],[`line`,`Between rows, around cards`],[`edge`,`Around a field or a tick`]],x=[[`ink`,`Text`],[`soft`,`Labels, details, what is done: 4.5 to 1`],[`link`,`Quiet actions and links`],[`act`,`The one main action`,`on-act`]],S={render:()=>(0,g.jsxs)(g.Fragment,{children:[(0,g.jsx)(v,{title:`Surfaces`,note:`Grey page, white cards. There is no red for what is late: nothing is late here.`,children:(0,g.jsx)(`div`,{className:`grid gap-3 sm:grid-cols-2`,children:b.map(([e,t])=>(0,g.jsx)(y,{name:e,use:t},e))})}),(0,g.jsx)(v,{title:`Text and actions`,children:(0,g.jsx)(`div`,{className:`grid gap-3 sm:grid-cols-2`,children:x.map(([e,t,n])=>(0,g.jsx)(`div`,{className:`flex items-center gap-3`,children:n?(0,g.jsx)(y,{name:e,use:t,on:n}):(0,g.jsxs)(g.Fragment,{children:[(0,g.jsx)(`span`,{className:`grid size-14 shrink-0 place-items-center rounded-xl bg-card text-2xl font-semibold`,style:{color:`var(--${e})`},children:`Aa`}),(0,g.jsxs)(`span`,{children:[(0,g.jsxs)(`code`,{className:`block text-sm`,children:[`--`,e]}),(0,g.jsx)(`span`,{className:`block text-sm text-soft`,children:t})]})]})},e))})}),(0,g.jsx)(v,{title:`People`,note:`Each person has a colour of their own, for their face and their column. Text in it uses the darker --on- colour, 4.5 to 1. A person is never only a colour: the face has a drawing or a letter, and a name for screen readers.`,children:(0,g.jsx)(`div`,{className:`flex flex-wrap gap-3`,children:h.map(e=>(0,g.jsx)(`span`,{className:`grid h-14 w-24 place-items-center rounded-xl text-sm font-medium`,style:{background:`var(--${e})`,color:`var(--on-${e})`},children:e},e))})}),(0,g.jsx)(v,{title:`The home's colour`,note:`Chosen in Settings. It changes the page, the tint and the main action, never the people's colours. Try them in the toolbar.`,children:(0,g.jsx)(`div`,{className:`flex flex-wrap gap-2`,children:[`green`,...Object.keys(t)].map(e=>{let[n,r]=t[e]??[160,1];return(0,g.jsxs)(`span`,{className:`flex flex-col items-center gap-1 text-sm text-soft`,children:[(0,g.jsx)(`span`,{className:`size-11 rounded-full`,style:{background:e===`green`?`#047857`:`oklch(0.5 ${.12*r} ${n})`}}),e]},e)})})})]})},C=[[`text-title font-semibold tracking-tight`,`Title · 28`,`The name of a place, once at the top`],[`text-xl font-semibold`,`Large · 20`,`A column on the shared screen, a recipe`],[`text-lg font-semibold`,`Heading · 18`,`The title of a sheet, of the week`],[`text-base`,`Body · 16`,`Rows, buttons, everything else. Fields never smaller, or phones zoom in`],[f,`Label · 14`,`Above a group, above a field`],[`text-sm text-soft`,`Detail · 14`,`Under a title in a row`],[`text-xs`,`Small · 12`,`Only under the icons of the bar`]],w={render:()=>(0,g.jsx)(v,{title:`Letters`,note:`Inter, from 100 to 900, kept with the app. Sizes are in rem, so the shared screen makes all of them larger at once. One at a time and the screen at rest use 2xl to 5xl, to be read from across the room.`,children:(0,g.jsx)(`div`,{className:`flex flex-col divide-y divide-line rounded-card bg-card`,children:C.map(([e,t,n])=>(0,g.jsxs)(`div`,{className:`flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-6`,children:[(0,g.jsx)(`span`,{className:`w-28 shrink-0 text-sm text-soft`,children:t}),(0,g.jsx)(`span`,{className:`min-w-0 flex-1 ${e}`,children:`Feed the cat`}),(0,g.jsx)(`span`,{className:`text-sm text-soft sm:w-64`,children:n})]},t))})})},T=[[`gap-2 · 8`,`Between a heading and its card; between chips`],[`gap-3 · 12`,`Inside a card or a row, between its parts`],[`gap-5 · 20`,`Between the parts of a sheet`],[`gap-6 · 24`,`Between the sections of a screen`],[`gap-8 · 32`,`Between the groups of Home and Settings, which are many and small`]],E=[[`rounded-card`,`16`,`Cards and lists`],[`rounded-xl`,`12`,`Buttons, chips, fields`],[`rounded-2xl`,`16`,`The top of a sheet on a phone`],[`rounded-full`,`round`,`Faces, ticks, icon buttons, the bar`]],D=[[`min-h-11 · 44`,`The smallest target: buttons, chips, icon buttons`],[`min-h-12 · 48`,`Fields; compact rows, as in Settings`],[`min-h-14 · 56`,`Rows; the tick is a 56 pixel target`],[`size-16 · 64`,`New chore, floating over Today`]],O={name:`Space and shape`,render:()=>(0,g.jsxs)(g.Fragment,{children:[(0,g.jsx)(v,{title:`Space`,children:(0,g.jsx)(`div`,{className:`flex flex-col gap-2`,children:T.map(([e,t])=>(0,g.jsxs)(`div`,{className:`flex items-center gap-4`,children:[(0,g.jsx)(`span`,{className:`h-4 shrink-0 rounded bg-act`,style:{width:`${Number(e.split(`· `)[1])*2}px`}}),(0,g.jsx)(`code`,{className:`w-24 shrink-0 text-sm`,children:e}),(0,g.jsx)(`span`,{className:`text-sm text-soft`,children:t})]},e))})}),(0,g.jsx)(v,{title:`Corners`,children:(0,g.jsx)(`div`,{className:`flex flex-wrap gap-4`,children:E.map(([e,t,n])=>(0,g.jsxs)(`div`,{className:`flex w-36 flex-col gap-2`,children:[(0,g.jsx)(`span`,{className:`h-16 border border-line bg-card ${e}`}),(0,g.jsxs)(`code`,{className:`text-sm`,children:[e,` · `,t]}),(0,g.jsx)(`span`,{className:`text-sm text-soft`,children:n})]},e))})}),(0,g.jsx)(v,{title:`Targets`,note:`Nothing a finger taps is smaller than 44 by 44 pixels, also when it looks smaller.`,children:(0,g.jsx)(`div`,{className:`flex flex-col gap-2`,children:D.map(([e,t])=>(0,g.jsxs)(`div`,{className:`flex items-center gap-4`,children:[(0,g.jsx)(`span`,{className:`w-14 shrink-0 rounded-xl border border-dashed border-edge`,style:{height:`${Number(e.split(`· `)[1])}px`}}),(0,g.jsx)(`code`,{className:`w-28 shrink-0 text-sm`,children:e}),(0,g.jsx)(`span`,{className:`text-sm text-soft`,children:t})]},e))})}),(0,g.jsx)(v,{title:`Shadow`,note:`Only what floats over the screen has one: the bar, the field of a list, New chore, the toast.`,children:(0,g.jsx)(`span`,{className:`h-14 w-64 rounded-full border border-line bg-card shadow-lg`})})]})},k=({name:e,children:t})=>(0,g.jsxs)(`span`,{className:`flex w-20 flex-col items-center gap-1 text-center text-xs text-soft`,children:[t,(0,g.jsx)(`span`,{className:`w-full truncate`,children:e})]}),A={render:()=>(0,g.jsxs)(g.Fragment,{children:[(0,g.jsx)(v,{title:`Faces`,note:`A person who has no photo chooses one of these, shown in their colour.`,children:(0,g.jsx)(`div`,{className:`flex flex-wrap gap-2`,children:Object.entries(l).map(([e,t])=>(0,g.jsx)(k,{name:e,children:(0,g.jsx)(`span`,{className:`grid size-11 place-items-center rounded-full bg-tint`,children:(0,g.jsx)(t,{"aria-hidden":!0,className:`size-[55%]`,strokeWidth:1.75})})},e))})}),(0,g.jsx)(v,{title:`Pictures of chores`,note:`For those who do not read yet: guessed from the title or the room, or chosen under More.`,children:(0,g.jsx)(`div`,{className:`flex flex-wrap gap-2`,children:o.map(e=>{let t=s[e];return(0,g.jsx)(k,{name:e,children:(0,g.jsx)(`span`,{className:`grid size-10 place-items-center rounded-xl bg-tint`,children:(0,g.jsx)(t,{"aria-hidden":!0,className:`size-[58%]`,strokeWidth:1.75})})},e)})})}),(0,g.jsx)(v,{title:`Rooms`,note:`Known by the words people use, in English and Italian; a house for any other.`,children:(0,g.jsx)(`div`,{className:`flex flex-wrap gap-2`,children:[`Kitchen`,`Bathroom`,`Living room`,`Kids room`,`Bedroom`,`Hall`,`Laundry`,`Pets`,`Garden`,`Attic`].map(e=>(0,g.jsx)(k,{name:e,children:(0,g.jsx)(`span`,{className:`grid size-11 place-items-center`,children:(0,g.jsx)(d,{name:e})})},e))})})]})},j={render:()=>(0,g.jsx)(v,{title:`Motion`,note:`Things arrive in 0.18 seconds from a little below (.arrives); a tick pops once (.pops), and the row goes 0.2 seconds later so the tick is seen. Nothing moves to call for attention.`,children:(0,g.jsxs)(`div`,{className:`flex gap-6`,children:[(0,g.jsx)(`span`,{className:`arrives rounded-xl bg-card px-4 py-3`,children:`.arrives`}),(0,g.jsx)(`span`,{className:`pops grid size-10 place-items-center rounded-full bg-act text-on-act`,children:`✓`})]})})},M=[`Colours`,`Type`,`SpaceAndShape`,`Icons`,`Motion`],S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  render: () => <>
      <Group title="Surfaces" note="Grey page, white cards. There is no red for what is late: nothing is late here.">
        <div className="grid gap-3 sm:grid-cols-2">
          {surfaces.map(([name, use]) => <Swatch key={name} name={name} use={use} />)}
        </div>
      </Group>
      <Group title="Text and actions">
        <div className="grid gap-3 sm:grid-cols-2">
          {inks.map(([name, use, on]) => <div key={name} className="flex items-center gap-3">
              {on ? <Swatch name={name} use={use} on={on} /> : <>
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-card text-2xl font-semibold" style={{
              color: \`var(--\${name})\`
            }}>
                    Aa
                  </span>
                  <span>
                    <code className="block text-sm">--{name}</code>
                    <span className="block text-sm text-soft">{use}</span>
                  </span>
                </>}
            </div>)}
        </div>
      </Group>
      <Group title="People" note="Each person has a colour of their own, for their face and their column. Text in it uses the darker --on- colour, 4.5 to 1. A person is never only a colour: the face has a drawing or a letter, and a name for screen readers.">
        <div className="flex flex-wrap gap-3">
          {hues.map(hue => <span key={hue} className="grid h-14 w-24 place-items-center rounded-xl text-sm font-medium" style={{
          background: \`var(--\${hue})\`,
          color: \`var(--on-\${hue})\`
        }}>
              {hue}
            </span>)}
        </div>
      </Group>
      <Group title="The home's colour" note="Chosen in Settings. It changes the page, the tint and the main action, never the people's colours. Try them in the toolbar.">
        <div className="flex flex-wrap gap-2">
          {['green', ...Object.keys(tones)].map(c => {
          const [hue, strength] = tones[c as keyof typeof tones] ?? [160, 1];
          return <span key={c} className="flex flex-col items-center gap-1 text-sm text-soft">
                <span className="size-11 rounded-full" style={{
              background: c === 'green' ? '#047857' : \`oklch(0.5 \${0.12 * strength} \${hue})\`
            }} />
                {c}
              </span>;
        })}
        </div>
      </Group>
    </>
}`,...S.parameters?.docs?.source},description:{story:`The colours of the interface, light or dark as the toolbar says. The home's colour tints them.`,...S.parameters?.docs?.description}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => <Group title="Letters" note="Inter, from 100 to 900, kept with the app. Sizes are in rem, so the shared screen makes all of them larger at once. One at a time and the screen at rest use 2xl to 5xl, to be read from across the room.">
      <div className="flex flex-col divide-y divide-line rounded-card bg-card">
        {sizes.map(([className, name, use]) => <div key={name} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-6">
            <span className="w-28 shrink-0 text-sm text-soft">{name}</span>
            <span className={\`min-w-0 flex-1 \${className}\`}>Feed the cat</span>
            <span className="text-sm text-soft sm:w-64">{use}</span>
          </div>)}
      </div>
    </Group>
}`,...w.parameters?.docs?.source},description:{story:`One font, Inter, in a few sizes. On a shared screen from 600 pixels, every size is 22/16 larger.`,...w.parameters?.docs?.description}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  name: 'Space and shape',
  render: () => <>
      <Group title="Space">
        <div className="flex flex-col gap-2">
          {spaces.map(([name, use]) => <div key={name} className="flex items-center gap-4">
              <span className="h-4 shrink-0 rounded bg-act" style={{
            width: \`\${Number(name.split('· ')[1]) * 2}px\`
          }} />
              <code className="w-24 shrink-0 text-sm">{name}</code>
              <span className="text-sm text-soft">{use}</span>
            </div>)}
        </div>
      </Group>
      <Group title="Corners">
        <div className="flex flex-wrap gap-4">
          {shapes.map(([className, px, use]) => <div key={className} className="flex w-36 flex-col gap-2">
              <span className={\`h-16 border border-line bg-card \${className}\`} />
              <code className="text-sm">
                {className} · {px}
              </code>
              <span className="text-sm text-soft">{use}</span>
            </div>)}
        </div>
      </Group>
      <Group title="Targets" note="Nothing a finger taps is smaller than 44 by 44 pixels, also when it looks smaller.">
        <div className="flex flex-col gap-2">
          {heights.map(([name, use]) => <div key={name} className="flex items-center gap-4">
              <span className="w-14 shrink-0 rounded-xl border border-dashed border-edge" style={{
            height: \`\${Number(name.split('· ')[1])}px\`
          }} />
              <code className="w-28 shrink-0 text-sm">{name}</code>
              <span className="text-sm text-soft">{use}</span>
            </div>)}
        </div>
      </Group>
      <Group title="Shadow" note="Only what floats over the screen has one: the bar, the field of a list, New chore, the toast.">
        <span className="h-14 w-64 rounded-full border border-line bg-card shadow-lg" />
      </Group>
    </>
}`,...O.parameters?.docs?.source},description:{story:`Space on a scale of 4 pixels, few radii, and targets for a finger.`,...O.parameters?.docs?.description}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  render: () => <>
      <Group title="Faces" note="A person who has no photo chooses one of these, shown in their colour.">
        <div className="flex flex-wrap gap-2">
          {Object.entries(faceIcons).map(([name, Icon]) => <Tile key={name} name={name}>
              <span className="grid size-11 place-items-center rounded-full bg-tint">
                <Icon aria-hidden className="size-[55%]" strokeWidth={1.75} />
              </span>
            </Tile>)}
        </div>
      </Group>
      <Group title="Pictures of chores" note="For those who do not read yet: guessed from the title or the room, or chosen under More.">
        <div className="flex flex-wrap gap-2">
          {pictures.map(name => {
          const Icon = pictureIcons[name];
          return <Tile key={name} name={name}>
                <span className="grid size-10 place-items-center rounded-xl bg-tint">
                  <Icon aria-hidden className="size-[58%]" strokeWidth={1.75} />
                </span>
              </Tile>;
        })}
        </div>
      </Group>
      <Group title="Rooms" note="Known by the words people use, in English and Italian; a house for any other.">
        <div className="flex flex-wrap gap-2">
          {['Kitchen', 'Bathroom', 'Living room', 'Kids room', 'Bedroom', 'Hall', 'Laundry', 'Pets', 'Garden', 'Attic'].map(name => <Tile key={name} name={name}>
              <span className="grid size-11 place-items-center">
                <RoomIcon name={name} />
              </span>
            </Tile>)}
        </div>
      </Group>
    </>
}`,...A.parameters?.docs?.source},description:{story:"Lucide icons, drawn with a line of 1.75 at 20 pixels (16 for a cross, 24 at the top of a screen). An icon is never\nalone without a name: beside a word, or in an `IconButton` with a `label`.",...A.parameters?.docs?.description}}},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  render: () => <Group title="Motion" note="Things arrive in 0.18 seconds from a little below (.arrives); a tick pops once (.pops), and the row goes 0.2 seconds later so the tick is seen. Nothing moves to call for attention.">
      <div className="flex gap-6">
        <span className="arrives rounded-xl bg-card px-4 py-3">.arrives</span>
        <span className="pops grid size-10 place-items-center rounded-full bg-act text-on-act">✓</span>
      </div>
    </Group>
}`,...j.parameters?.docs?.source},description:{story:`Short, and only where it says something. With reduced motion asked for, there is none.`,...j.parameters?.docs?.description}}}})))()}N();export{S as Colours,A as Icons,j as Motion,O as SpaceAndShape,w as Type,M as __namedExportsOrder,_ as default};