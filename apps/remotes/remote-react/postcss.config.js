import tailwindcss from '@tailwindcss/postcss'
import prefixSelector from 'postcss-prefix-selector'

export default {
  plugins: [
    tailwindcss(),
    prefixSelector({
      prefix: '#remote-react-root',
      exclude: [/^:root/, /^html/, /^body/, /^\*/, /^::before/, /^::after/],
      transform(prefix, selector, prefixedSelector) {
        if (selector === 'body' || selector === 'html') {
          return prefix
        }
        if (selector.includes(':root')) {
          return selector
        }
        return prefixedSelector
      },
    }),
  ],
}
