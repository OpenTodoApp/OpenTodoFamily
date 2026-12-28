import type { Decorator, Preview } from '@storybook/react-vite'
import { Suspense, useLayoutEffect } from 'react'
import '../src/index.css'
import { showColour, tones } from '../src/app/colour'
import { showLook } from '../src/app/look'
import { MessagesContext, useLanguage, type Lang } from '../src/i18n'
import { freezeDate } from '../src/stories/clock'
import a11yRules from './a11y-rules.json'

// Every story sees the same moment, a Wednesday morning, so none changes with the day it is shown on.
freezeDate()

/** Light or dark, the home's colour, and a screen that the home shares: on the page, as the app puts them. */
const withLook: Decorator = (Story, { globals }) => {
  showLook(globals.theme === 'dark' ? 'dark' : 'light')
  showColour(globals.colour === 'green' ? undefined : (globals.colour as string))
  document.documentElement.toggleAttribute('data-shared', globals.shared === 'shared')
  return <Story />
}

function Words({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = useLanguage(lang)
  useLayoutEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  return <MessagesContext value={t}>{children}</MessagesContext>
}

/** The words of the language in the toolbar. */
const withWords: Decorator = (Story, { globals }) => (
  <Suspense>
    <Words lang={(globals.locale as Lang) ?? 'en'}>
      <Story />
    </Words>
  </Suspense>
)

const preview: Preview = {
  // The outer one first: the words are there before the look is put on the page.
  decorators: [withLook, withWords],
  loaders: [() => freezeDate()],
  globalTypes: {
    theme: {
      description: 'Light or dark',
      toolbar: {
        title: 'Look',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
    locale: {
      description: 'Language',
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'it', title: 'Italiano' },
          { value: 'de', title: 'Deutsch' },
          { value: 'ru', title: 'Русский' },
        ],
        dynamicTitle: true,
      },
    },
    shared: {
      description: 'A screen the whole home shares, such as the kitchen tablet: larger letters from 600px',
      toolbar: {
        title: 'Device',
        icon: 'tablet',
        items: [
          { value: 'own', title: 'Own phone' },
          { value: 'shared', title: 'Shared screen' },
        ],
        dynamicTitle: true,
      },
    },
    colour: {
      description: "The home's colour",
      toolbar: {
        title: 'Colour',
        icon: 'paintbrush',
        items: ['green', ...Object.keys(tones)].map((c) => ({ value: c, title: c })),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'light',
    locale: 'en',
    shared: 'own',
    colour: 'green',
    viewport: { value: 'phone', isRotated: false },
  },
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true },
    options: {
      storySort: { order: ['Introduction', 'Foundations', 'Components', 'Patterns', 'Screens'] },
    },
    viewport: {
      options: {
        phone: { name: 'Phone 390', styles: { width: '390px', height: '844px' }, type: 'mobile' },
        tablet: { name: 'Kitchen tablet 1180', styles: { width: '1180px', height: '820px' }, type: 'tablet' },
        desktop: { name: 'Computer 1440', styles: { width: '1440px', height: '900px' }, type: 'desktop' },
      },
    },
    a11y: { test: 'error', options: { runOnly: a11yRules.tags } },
  },
}

export default preview
