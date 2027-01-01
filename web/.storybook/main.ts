import type { StorybookConfig } from '@storybook/react-vite'
import type { PluginOption } from 'vite'

// The design workbench, as OpenTodo's. Only for people who make Family: nothing here reaches dist or dist-demo.
const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.mdx', '../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
  // The sidebar's order.
  storySorts: [{ order: ['Introduction', 'Foundations', 'Components', 'Patterns', 'Screens'] }],
  core: { disableTelemetry: true },
  // vite.config.ts (React, Tailwind), without the plugin that writes the service worker.
  async viteFinal(cfg) {
    const strip = (list: PluginOption[]): PluginOption[] =>
      list
        .filter((p) => !(p && typeof p === 'object' && 'name' in p && p.name === 'offline'))
        .map((p) => (Array.isArray(p) ? strip(p) : p))
    return {
      ...cfg,
      plugins: strip(cfg.plugins ?? []),
      define: { ...cfg.define, __APP_VERSION__: '"0.0.0 (stories)"' },
    }
  },
}

export default config
