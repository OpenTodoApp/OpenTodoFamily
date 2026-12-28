import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Lang } from '../i18n'
import { Screen, type HomeParameters } from './session'

/** Every screen of the app, with a home of the demo. Change the language, the look and the device in the toolbar. */
const meta = {
  title: 'Screens',
  parameters: { layout: 'fullscreen', home: {} },
  render: (_, { globals, parameters }) => (
    <Screen
      at={parameters.at as string}
      lang={(globals.locale as Lang) ?? 'en'}
      home={parameters.home as HomeParameters}
      shared={globals.shared === 'shared'}
    />
  ),
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Today: Story = { parameters: { at: 'today' } }
export const Later: Story = { parameters: { at: 'today/days' } }
export const Shopping: Story = { parameters: { at: 'lists' } }
export const AList: Story = { name: 'A list', parameters: { at: 'lists/gift' } }
export const Cleaning: Story = { parameters: { at: 'cleaning' } }
export const Meals: Story = { parameters: { at: 'meals' } }
export const Recipes: Story = { parameters: { at: 'meals/recipes' } }
export const Home: Story = { parameters: { at: 'home' } }
export const Settings: Story = { parameters: { at: 'settings' } }
export const SettingsWithApps: Story = {
  name: 'Settings, with other apps',
  parameters: {
    at: 'settings',
    home: {
      apps: [
        { app: 'opentodo', url: 'https://todo.example.com' },
        { app: 'read', url: 'https://read.example.com' },
      ],
    },
  },
}
export const SettingsHome: Story = { name: 'Settings, the home', parameters: { at: 'settings/home' } }
export const SettingsAbout: Story = { name: 'Settings, about', parameters: { at: 'settings/about' } }
export const Flatmates: Story = { name: 'Today, flatmates', parameters: { at: 'today', home: { sample: 'flatmates' } } }
export const Crowd: Story = { name: 'Today, a large home', parameters: { at: 'today', home: { sample: 'crowd' } } }
export const KitchenTablet: Story = {
  name: 'Today, on the kitchen tablet',
  globals: { shared: 'shared', viewport: { value: 'tablet', isRotated: false } },
  parameters: { at: 'today' },
}
