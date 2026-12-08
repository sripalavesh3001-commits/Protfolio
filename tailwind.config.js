export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Accessibility (WCAG AA 4.5:1 on the charcoal/forest surfaces): `crimson-text` and `muted` are the lighter tints used for TEXT.
  // Brand fills/borders keep #A31C1B. To restore the original look, set crimson.text to '#A31C1B' and muted to '#777777'.
  theme: { extend: {
    colors: { charcoal: '#171717', forest: '#06110C', crimson: { DEFAULT: '#A31C1B', text: '#E8605F' }, soft: '#B8B8B8', muted: '#8F8F8F' },
    fontFamily: { display: ['"Barlow Condensed"', 'sans-serif'], sans: ['Inter', 'system-ui', 'sans-serif'] },
  } },
  plugins: [],
}
